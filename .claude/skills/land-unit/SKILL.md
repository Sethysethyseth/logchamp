---
name: land-unit
description: Opus reviews and lands one Sonnet builder delivery - re-run lanes fresh, audit DELIVERY.md against tree and block, commit with SHA verify, push to staging, QUEUE/HANDOFF upkeep. Use when Seth says "review <unit>" or a delivery is awaiting review.
---

# Land a unit (the per-unit audit + land ritual)

Opus seat only - the builder never runs this. One unit =
one commit, even when reviewing a batch. Verify-before-trust holds at
every step: the delivery report is trusted for narrative, NEVER for
green tests.

Fan-out (v5.2): parallel lanes may DELIVER concurrently, but they land
ONE AT A TIME through this ritual - fan-out multiplies executors,
never reviewers. REPORT-lane deliveries (recon/research/audit blocks)
have no code to land: audit = verify the lane tree is porcelain-empty
(the no-edits contract), read the report, spot-check 1-2 claims
directly, then either preserve it as a `-FINDINGS.md` doc commit (FP0
precedent, wave units) or fold it into the HANDOFF session log
(session-scoped lanes).

## 0. Preconditions

- Read the task block (`docs/tasks/<unit>.md`) and `DELIVERY.md` (the
  `## <unit-id>` section when units were batched).
- The delivery sits uncommitted in the builder's own worktree (path in its
  report; `git worktree list` finds it). Audit and run the lanes THERE.
  "DELIVERY.md" below means the builder's final report.
- Two-agents check: `git status --untracked-files=all` immediately before
  any commit, in whichever tree the commit happens - untracked DIRECTORIES
  collapse to one line and hide new files. Desktop only: OneDrive lags
  (main tree only; the lane worktree lives outside OneDrive): a stale-looking file is
  usually sync lag; let writes settle.

## 1. Re-run the cheap lanes FRESH

- Run them in the tree that holds the delivery (the lane worktree for
  dispatched units, this tree otherwise). `npm ci` first if it has none.
- `npm run test:unit` from `server/` (DB-free lane).
- `npm run build` from `client/`.
- NEVER `npm test` on a migration-carrying block (`pretest` runs
  `prisma migrate deploy`).
- Integration-lane failures: check whether `main` fails the same way
  before treating it as a regression (shared-staging FK pollution).

## 2. Audit DELIVERY.md against the tree and the block

- **Scope:** every changed file is inside FILES TO TOUCH - including
  test, CSS, and barrel/index files. An unexpected file is the #1 red flag.
- **Spot-check 1-2 acceptance criteria by hand** (grep, node eval,
  browser) - "Done" is not evidence.
- **Deviations:** verify each claimed deviation is real and sane. An
  UNREPORTED deviation found in review is an automatic bounce.
- **UI-touching units:** run `node scripts/check-hex.mjs` - flags raw
  hex/rgb/hsl added outside `client/src/index.css` (tokens-only rule,
  8 palette x mode combos). Hits are a review signal to judge, not an
  auto-fail.
- A report that doesn't match the tree is itself the loudest signal.

**UI units with a design of record (Nov 13, after the ARENA smoke - a
headless pass on the idle page let a vanished Coach box ship):** before
landing, the reviewer runs the block's STATE MATRIX in the cloud smoke
rig (or the delivery's own matrix, re-driven by hand on at least the
riskiest states): start a live workout and walk every touched route,
open the keyboard and TYPE into every text box, and press each primary
button. Then look at a contact sheet pairing the app with the artifact
in the same states - app screenshots alone are not a visual audit. A
missing or unusable control is a bounce, however good it looks.

**Things a green build CANNOT catch** (from the July 11 Opus audit;
backported here July 28 - the build and the unit lane both pass on every
one of these, so they only get caught by looking):

- **Contract seams - API shape vs client read.** When a unit touches both
  sides, diff the server's response shape against what the client
  actually destructures: a renamed/nested/removed field compiles fine on
  both sides and fails only at runtime with real data. Same for a
  resolver's return shape vs its callers.
- **CSS `var()` tokens actually RESOLVE.** `check-hex.mjs` catches raw hex
  ADDED; it does not catch `var(--color-typo)` that was never defined.
  An undefined custom property is silently transparent/inherited - the
  build is green and the surface is subtly wrong in some of the 8 combos.
  Grep each new `var(--...)` name against `client/src/index.css`.
- **Dangling refs after a rename or delete.** An export, prop, route, or
  helper removed in this unit but still referenced elsewhere - grep the
  old identifier repo-wide before landing. Dynamic/string-keyed uses
  never fail the build.

## 3. Decide: fix, bounce down, or bounce up

- **Trivia:** fix it yourself; note the fix in the HANDOFF session log.
- **Rework:** flip the unit to BOUNCED in QUEUE.md and send the findings
  to the SAME builder (SendMessage). If the contract itself was wrong,
  fix the block first.
- **Ambiguity:** if the delivery and the spec disagree in a way the block
  doesn't settle, Opus rules on it and writes the ruling into the block;
  a product call goes to Seth. Read directly, never on the report alone: schema/migration design,
  security or cross-user isolation surfaces, prod incidents, root-cause
  debugging that won't close.

## 4. Land

- Stage files INDIVIDUALLY - never `git add .` (untracked junk exists).
- ASCII-only commit message; hyphens, never em-dashes.
- One commit per unit, even in a batch.
- Commit in the builder's worktree on its branch, rebase onto `dev` if
  `dev` moved (re-run the lanes if it did), then ff-merge onto `dev` and
  push from the main tree. The leftover worktree and branch are cleaned up
  under gate item 4 (ask), or later by `prune-branches`.
- SHA verify: `git log --oneline -1`.
- Push to `dev` - staging Render deploys it (allowed without asking;
  prod-bound pushes and main are gated). Confirm arrival:
  `git log origin/<branch> -1 --oneline` - a redeploy rebuilds the OLD
  HEAD until the push lands.

## 5. Bookkeeping

- `docs/tasks/QUEUE.md`: flip the unit to `LANDED <sha>` (or BOUNCED).
- **What's New ledger (Oct 8, Seth's ask):** if the unit changed anything
  a lifter can notice, append ONE entry to the current wave section of
  `docs/releases/UNRELEASED.md`, in the format its header gives. Write it
  in plain words from the user's side, not the block's. Internal-only
  units get none. When a What's New unit (`_WHATS_NEW.md`) lands, move the
  sections it consumed VERBATIM to `docs/releases/RELEASED.md` and reset
  the ledger to its header. Spec: `docs/specs/quality-of-life-wave.md`
  section 4.
- `docs/HANDOFF.md`: update, keep capped (~200 lines); keep this wave
  branch's row in the "Open branches" table current; move aged session
  logs VERBATIM (never summarized) to `docs/HANDOFF-ARCHIVE.md`,
  newest first.
- **"Next action (human):" line** (top of HANDOFF, standing): refill it
  on EVERY rewrite - one sentence, the single thing SETH does next, never
  empty and never deferred to "see below". If nothing is blocked on him,
  say that explicitly rather than leaving the last one to rot. A stale
  line is worse than none: he acts on it without re-reading state.
- Smoke list (standing ask - Seth tests on the staging-branch Vercel
  deploy, never local dev): write the unit's smoke items into the HANDOFF
  session log, and in a resident relay session CARRY THEM FORWARD - Seth
  smokes ONCE per wave against the consolidated checklist handed over at
  wave end, not after every unit. A hand-relayed or single-unit session
  still gives its list immediately.
- Wave progress line (Seth's standing ask, July 16): end the landing
  report with "n/N - <one-line result>" where N = the wave's total
  block count in QUEUE.md and n = units landed so far; the final unit
  says "N/N complete" instead. Same count as the
  dispatch message.
- **Keep the landing report BRIEF.** Seth reads these mid-wave, one per
  unit: what landed (one line), the SHA, anything he needs to know
  (fixes applied, deviations accepted, bounces), the n/N line. Do NOT
  paste test output, diffs, or file lists - the audit happened; report
  its conclusion. Detail belongs in the HANDOFF session log, and the
  full read belongs to the pre-main gate. Exception: a bounce or an
  escalation gets the evidence inline, because Seth is being asked to
  judge it.
- Loop: free width remaining (2 default / 3 cap) and QUEUE.md has a QUEUED unit whose
  serialization notes allow it -> dispatch it via `dispatch-unit` in this
  same session.

## 6. Wave end - HARD STOP for smoke

When n == N (every block in the wave LANDED, nothing QUEUED or in
flight), the relay session's job is DONE. In one message:

**First, the reviewer's own light smoke (Seth, Nov 13 - skipped once,
and a Coach box that could not be typed into reached his phone):**
before the checklist goes out, run the consolidated smoke list in the
cloud smoke rig. WHO (Seth, Nov 13): a SONNET subagent (Agent tool,
`model: sonnet`) runs it and reports back; the reviewer reads its report
and contact sheets and files the findings. Run it (REFERENCE, "Cloud smoke rig") on the wave
branch's HEAD - with the state matrix (live workout running, keyboard
open and typing in every text box, resting, finished, full view, strip)
and side by side with the design of record. The builder's per-unit
screenshots do NOT count. Defects found go back into the wave as
diagnosis/fix blocks (or the wave's critique ledger) BEFORE Seth
smokes; the checklist he gets lists only what a headless browser cannot
judge (feel, haptics, real long-press, frame rate on the phone) plus
anything you could not reproduce.

- "N/N complete" plus a one-line-per-unit recap.
- The CONSOLIDATED smoke checklist: every landed unit's smoke items
  carried forward into one list, against the staging Vercel deploy
  (never local dev), with `origin/<branch>` confirmed so Seth knows the
  deploy has the code.
- An explicit ask for smoke sign-off.
Then STOP. Do NOT roll into the pre-main gate, do NOT run
`/code-review`, do NOT start reading the branch diff, do NOT schedule a
wakeup to do it later. Seth smoking the wave comes FIRST, always - his
findings are review input, and a gate run before smoke gets partly
re-run after it.

After Seth signs off (or explicitly waives smoke) the next step is his:
`push-to-main` directly, or first the OPTIONAL gate (`pre-main-review`,
Opus seat only - recommend it in one line for a relay wave; since Dec 5
it is no longer required). `push-to-main` ships `dev`; main never gets
commits `dev` lacks, so it is a plain fast-forward.
