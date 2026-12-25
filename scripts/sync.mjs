#!/usr/bin/env node
// sync.mjs - make this computer match GitHub.
//
//   node scripts/sync.mjs           pull dev, refresh installs, report problems
//   node scripts/sync.mjs --check   report only (fetches, changes nothing else)
//
// Seth works from more than one computer. GitHub is the only thing that
// carries work between them. Run this when you sit down and before you leave:
// it says out loud what would otherwise strand work on one machine.
//
// It only ever fast-forwards `dev`. It never commits, pushes, stashes,
// switches branch or migrates, and it never prints a value from an env file.

import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const PROD_API = 'workout-db-l3gc';

const problems = [];
const ok = (m) => console.log(`  ok    ${m}`);
const did = (m) => console.log(`  done  ${m}`);
const bad = (m) => { problems.push(m); console.log(`  FIX   ${m}`); };

const git = (...a) =>
  execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tryGit = (...a) => { try { return git(...a); } catch { return null; } };
const count = (range) => Number(tryGit('rev-list', '--count', range) ?? 0);
const firstLine = (e) => String(e.stderr || e.message).trim().split('\n')[0];

// A lane worktree can share node_modules with another one, so installing
// there could wipe both. Only the main checkout is managed here.
if (statSync(join(ROOT, '.git')).isFile()) {
  console.log('This is a worktree. Run sync from the main checkout.');
  process.exit(1);
}

console.log('Code');
let fetched = true;
try { git('fetch', '--quiet', '--prune', 'origin'); }
catch (e) { fetched = false; bad(`could not reach GitHub, so everything below may be old: ${firstLine(e)}`); }

const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
const behind = count('HEAD..origin/dev');
if (branch !== 'dev') {
  bad(`you are on "${branch}", not dev (${behind} commit(s) behind dev)`);
} else if (behind === 0) {
  if (fetched) ok('dev matches GitHub');
} else if (checkOnly) {
  bad(`dev is ${behind} commit(s) behind GitHub: run node scripts/sync.mjs`);
} else {
  try {
    git('merge', '--ff-only', '--quiet', 'origin/dev');
    did(`pulled ${behind} commit(s) into dev`);
  } catch (e) {
    bad(`dev is ${behind} commit(s) behind and could not fast-forward: ${firstLine(e)}`);
  }
}

const dirty = git('status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).length;
if (dirty) bad(`${dirty} uncommitted file(s): they exist only on this computer`);
const stranded = tryGit('log', '--branches', '--not', '--remotes', '--tags', '--format=%h %s');
if (stranded) {
  const lines = stranded.split('\n');
  bad(`${lines.length} commit(s) not pushed: they exist only on this computer`);
  lines.slice(0, 5).forEach((l) => console.log(`          ${l}`));
}
if (!dirty && !stranded) ok('nothing is stuck on this computer');

console.log('Installs');
const [major, minor] = process.versions.node.split('.').map(Number);
if (major === 22 && minor >= 13) ok(`Node ${process.versions.node}`);
else bad(`Node ${process.versions.node}: the server needs 22.13 or later, not 23`);

// Each install is stamped with a hash of the file it came from, so a change
// that arrives by git is noticed even when node_modules already exists.
function refresh(dir, source, stampName, command, label) {
  const modules = join(ROOT, dir, 'node_modules');
  const stamp = join(modules, stampName);
  // Line endings differ between machines; the content does not.
  const text = readFileSync(join(ROOT, dir, source), 'utf8').replace(/\r\n/g, '\n');
  const want = createHash('sha256').update(text).digest('hex');
  if (existsSync(stamp) && readFileSync(stamp, 'utf8') === want) return ok(`${label} up to date`);
  if (checkOnly) return bad(`${label} out of date: run node scripts/sync.mjs`);
  try {
    execSync(command, { cwd: join(ROOT, dir), encoding: 'utf8', stdio: 'pipe' });
    writeFileSync(stamp, want);
    did(`${label} refreshed`);
  } catch (e) {
    bad(`${label}: "${command}" failed in ${dir}/ (stop the dev server and retry): ${firstLine(e)}`);
  }
}
const CI = 'npm ci --no-audit --no-fund';
refresh('server', 'package-lock.json', '.sync-lock', CI, 'server packages');
refresh('server', 'prisma/schema.prisma', '.sync-prisma', 'npx prisma generate', 'Prisma client');
refresh('client', 'package-lock.json', '.sync-lock', CI, 'client packages');

console.log('This computer');
if (/onedrive/i.test(ROOT)) bad('this checkout is inside OneDrive: clone to a plain folder such as ~/logchamp');
if (tryGit('config', 'user.name') && tryGit('config', 'user.email')) ok('git name and email set');
else bad('git user.name / user.email not set: commits would fail or carry the wrong name');

if (existsSync(join(ROOT, 'server/.env'))) ok('server/.env present');
else bad('server/.env missing: no local API or staging migrations here (copy it from the other computer, never by git)');

const clientEnv = ['.env', '.env.local'].map((f) => join(ROOT, 'client', f)).filter(existsSync);
if (clientEnv.some((f) => new RegExp(`^\\s*VITE_API_URL=.*${PROD_API}`, 'm').test(readFileSync(f, 'utf8')))) {
  bad('client env points local dev at the PROD API: remove VITE_API_URL from it');
} else ok('local client does not point at prod');

if (process.platform === 'win32') {
  if (existsSync('C:\\dev\\secrets')) ok('prod secrets folder present');
  else console.log('  note  no C:\\dev\\secrets: "migrate prod" cannot run from this computer');
}

console.log(problems.length ? `\n${problems.length} thing(s) to fix, listed above.` : '\nReady.');
process.exit(problems.length ? 1 : 0);
