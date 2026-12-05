#!/usr/bin/env node
// open-work.mjs - which branches carry work that is NOT on dev?
//
// Run at the start of every session, desktop or cloud:
//   node scripts/open-work.mjs            (last 45 days)
//   node scripts/open-work.mjs --days 120
//   node scripts/open-work.mjs --no-fetch
//
// Dec 5, 2026: `dev` is the integration branch (falls back to main if it
// is missing). docs/HANDOFF.md on dev only knows what landed there. Cloud
// sessions each work on their own claude/* branch, so in-flight state lives
// there. This lists every origin branch with commits dev lacks, newest
// first, plus the top of that branch's HANDOFF when it differs from dev's,
// and what dev holds that main (prod) does not yet. Read-only.

import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const daysIdx = args.indexOf('--days');
const days = daysIdx >= 0 ? Number(args[daysIdx + 1]) : 45;
const doFetch = !args.includes('--no-fetch');

const git = (...a) =>
  execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tryGit = (...a) => {
  try { return git(...a); } catch { return null; }
};

if (doFetch) {
  try {
    // Cloud checkouts are shallow (last ~50 commits): ahead/behind counts
    // are wrong until the full history is here.
    if (tryGit('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--quiet', '--unshallow', 'origin');
    git('fetch', '--quiet', '--prune', 'origin');
  }
  catch (e) { console.log(`(fetch failed - showing last known refs: ${String(e.message).split('\n')[0]})`); }
}

const MAIN = tryGit('rev-parse', '--verify', '--quiet', 'origin/dev') ? 'origin/dev' : 'origin/main';
const BASE = MAIN.replace(/^origin\//, '');
const cutoff = Date.now() / 1000 - days * 86400;
const mainHandoff = tryGit('show', `${MAIN}:docs/HANDOFF.md`);
const current = tryGit('rev-parse', '--abbrev-ref', 'HEAD');

console.log(`${BASE} = ${git('log', '-1', '--format=%h %cs %s', MAIN)}`);
if (MAIN !== 'origin/main') {
  const unshipped = Number(git('rev-list', '--count', `origin/main..${MAIN}`));
  const mainAhead = Number(git('rev-list', '--count', `${MAIN}..origin/main`));
  console.log(`main = ${git('log', '-1', '--format=%h %cs %s', 'origin/main')}`);
  console.log(`  ${unshipped} commit(s) on ${BASE} not yet on main (prod)` + (mainAhead ? `; WARNING: main has ${mainAhead} commit(s) ${BASE} lacks - push-to-main will not fast-forward` : ''));
}
console.log(`you are on: ${current}\n`);

const refs = git('for-each-ref', '--sort=-committerdate',
  '--format=%(refname:short)|%(committerdate:unix)|%(committerdate:short)|%(subject)',
  'refs/remotes/origin')
  .split('\n').filter(Boolean)
  .map((l) => { const [ref, ts, date, ...s] = l.split('|'); return { ref, ts: Number(ts), date, subject: s.join('|') }; })
  .filter((r) => r.ref !== MAIN && r.ref !== 'origin/main' && r.ref !== 'origin/HEAD' && r.ref !== 'origin' && r.ts >= cutoff);

let shown = 0;
for (const r of refs) {
  const ahead = Number(git('rev-list', '--count', `${MAIN}..${r.ref}`));
  if (ahead === 0) continue;
  const behind = Number(git('rev-list', '--count', `${r.ref}..${MAIN}`));
  shown++;
  const ff = behind === 0 ? 'fast-forwardable' : `${behind} behind ${BASE}`;
  console.log(`== ${r.ref.replace(/^origin\//, '')}  (${r.date}, ${ahead} ahead, ${ff})`);
  console.log(`   last: ${r.subject}`);
  const h = tryGit('show', `${r.ref}:docs/HANDOFF.md`);
  if (h && h !== mainHandoff) {
    const top = h.split('\n').slice(1).filter((l) => l.trim()).slice(0, 6);
    console.log(`   HANDOFF top (differs from ${BASE}'s):`);
    for (const l of top) console.log(`     ${l}`);
  }
  console.log('');
}

if (!shown) console.log(`No branch has unmerged commits from the last ${days} days. ${BASE}'s HANDOFF is current.`);
