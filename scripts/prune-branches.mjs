#!/usr/bin/env node
// prune-branches.mjs - delete remote branches that have no purpose left.
//
//   node scripts/prune-branches.mjs            preview only (default)
//   node scripts/prune-branches.mjs --apply    tag + delete for real
//   node scripts/prune-branches.mjs --days 14  idle threshold (default 14)
//
// Run it from the DESKTOP: cloud sessions can push only their own branch,
// so they cannot tag or delete others. Branch deletion is gate item 4 -
// Seth runs --apply, or tells an agent to.
//
// Rules (Seth, Dec 5, 2026: deleting dead branches is normal practice):
// - KEEP main, the integration branch, anything staging Render or the
//   staging WorkOS preview depends on (KEEP below), and any branch with a
//   commit in the last --days (an agent may still be on it).
// - A branch fully contained in main is deleted outright.
// - A branch with ANY commit main lacks is first tagged archive/<name>
//   (pushed), then deleted - nothing becomes unreachable.

import { execFileSync } from 'node:child_process';

const KEEP = new Set([
  'main',
  'dev', // the integration branch, if/when it exists
  'ai-connector-wave', // staging WorkOS sign-in URI is pinned to its preview
]);

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const di = args.indexOf('--days');
const days = di >= 0 ? Number(args[di + 1]) : 14;

const git = (...a) =>
  execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

if (git('rev-parse', '--is-shallow-repository') === 'true') {
  console.log('Shallow clone - fetching full history first (ahead counts lie otherwise).');
  git('fetch', '--quiet', '--unshallow', 'origin');
}
git('fetch', '--quiet', '--prune', 'origin');

// Whatever staging Render deploys must stay. Name it here if you know it,
// or pass --keep <branch> (repeatable).
args.forEach((a, i) => { if (a === '--keep') KEEP.add(args[i + 1]); });

const cutoff = Date.now() / 1000 - days * 86400;
const rows = git('for-each-ref', '--format=%(refname:short)|%(committerdate:unix)|%(committerdate:short)', 'refs/remotes/origin')
  .split('\n').filter(Boolean)
  .map((l) => { const [ref, ts, date] = l.split('|'); return { ref, b: ref.replace(/^origin\//, ''), ts: Number(ts), date }; })
  .filter((r) => r.ref.startsWith('origin/') && r.b !== 'HEAD');

const plan = [];
for (const r of rows) {
  if (KEEP.has(r.b)) { console.log(`keep    ${r.b} (protected)`); continue; }
  if (r.ts >= cutoff) { console.log(`keep    ${r.b} (active ${r.date})`); continue; }
  const ahead = Number(git('rev-list', '--count', `origin/main..${r.ref}`));
  plan.push({ ...r, ahead });
  console.log(`${ahead ? 'archive' : 'delete '} ${r.b} (${r.date}${ahead ? `, ${ahead} commit(s) not on main -> tag archive/${r.b}` : ', fully on main'})`);
}

if (!apply) {
  console.log(`\nPreview only. ${plan.length} branch(es) would go. Re-run with --apply.`);
  process.exit(0);
}

const tags = plan.filter((p) => p.ahead).map((p) => {
  git('tag', '-f', `archive/${p.b}`, p.ref);
  return `refs/tags/archive/${p.b}`;
});
if (tags.length) git('push', 'origin', ...tags); // tags land BEFORE any delete
if (plan.length) git('push', 'origin', ...plan.map((p) => `:refs/heads/${p.b}`));
console.log(`\nDone: ${tags.length} archived as tags, ${plan.length} branch(es) deleted.`);
