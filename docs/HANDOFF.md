# HANDOFF — current state

**Next action (Seth):** on your phone, try Edit Analytics, switching tabs,
and the Arena without its name signs (Dec 21 note, item 4). Still open:
smoke the Block Lens wave on staging (checklist: HANDOFF-ARCHIVE, "ARCHIVED
December 5, 2026 (desktop session, dev merge)") and say ship or park.

> **Read this first, every session (desktop or cloud).** This file only
> knows what is on `dev` (the integration branch; `main` = what is live
> on prod). Work in flight lives on other branches. Run
> `node scripts/open-work.mjs` (fetches, then lists every branch with
> unmerged commits from the last 45 days plus its HANDOFF top note) before
> trusting anything below. If it shows a branch this file does not list,
> that branch's own HANDOFF is newer than this one.

> **Dec 21 (desktop, Opus 5.6).** (1) WORKFLOW: Cursor retired; Opus plans
> and reviews, a Sonnet `builder` builds (CLAUDE.md "How we work"). First
> block through it: fl1. (2) fl1 LANDED: Home is arranged on Home. Hold a
> card (or Edit Home / Profile, Home layout): drag in x + y, two cards per
> line, drag to the bar to hide. A hidden card keeps its place as a strip
> while editing. Model: optional `join: true` on a `workoutdb-layout` home
> row, still `v: 1`; hidden rows keep their order (`lib/homeBoard.js`).
> (3) This desktop has Node 22 now. Unit lane from a `.claude/worktrees`
> path finds no tests (jest testMatch): run it on a copy outside `.claude`.
> (4) Follow-up, in-seat: the editor is shared (`components/board/`:
> `EditBoard`, `EditDock`, `useLayoutEdit`), and Analytics is arranged on
> Analytics. Range, block chips, all four view tabs and each view's main
> card always stay (`locked` in `screenLayout.js`; Seth, Dec 21); only
> Headline numbers, Ask the coach, Balance and Data quality can be hidden.
> No editing in block scope. The old Customize canvas is deleted.
> Arena name signs removed. Phone tab switches: page + camera are one 460ms
> push (`WALK_MS` in arenaEngine must match `shell-motion.css`).

## Open branches (work NOT on main) - verified Dec 5 from git + Render

| Branch | State | What happens next |
|---|---|---|
| `dev` | **Integration branch + GitHub default (Dec 5).** = Block Lens wave (6/6 landed Nov 20, light smoke 10/10, no migration) + all of `main` (merged in Dec 5, doc conflicts kept both sides) + the Fable review notes. Main is behind it, so shipping is a fast-forward. | Seth: smoke Block Lens on staging (now deploying `dev`); then `push-to-main` from `dev`. |
| `claude/laughing-hawking-5jgf10` | 1 docs commit (HANDOFF note on the Dec 5 push-to-main change) - superseded by this rewrite. | Nothing; pruned once idle. |
| `claude/sweet-meitner-wx80ze` | Dec 5 docs reorganization - merged to main `bb77683`, plus this HANDOFF. | Prune once idle. |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR #4 into `dev`. | Seth's notes on the design; do not merge yet. |

**What Block Lens is (one paragraph):** the arena room now runs in tab
order (Home, Analytics, History, Library, Profile) and the coach's corner
is gone (the coach itself stays, on Home's board). Home is built from
sections (Start / Up next, This week, Beat last time, Highlights, Recent).
Analytics gets block chips: pick a training block and the page scopes to
it - progress ring, since-week-1 tiles, sets vs plan, per-lift charts with
planned lines. Appearance splits into Look and Customize, where you hide,
show and drag-reorder Home and Analytics sections (saved per device). Plus
its What's New entry. Gate fuel for whoever reviews it is listed in that
branch's HANDOFF top note.

## Repo / deploy state (verified Dec 5 from the Render API)

- **`main` = `bb77683`** (Dec 5 docs reorganization, ff; client CSS
  only drops unused rules - nothing visible). Any push
  to `main` is prod-bound (gate 2).
- **Prod Render** `workout-db` (`srv-d7fsvlhj2pic73bq5rd0`): branch `main`,
  live on `8353a8f` (Dec 5). Build never migrates. Root dir `server`:
  Render only redeploys when `server/` changes, so docs / client-only
  merges leave it on the older commit (correct, not a failure).
- **Staging Render** `workout-db-staging` (`srv-d7gnb2vavr4c73ae3pu0`):
  branch `dev` (repointed Dec 5 by Seth; first deploy should be `158c940`
  or later - verify in Events). Its build runs `prisma migrate deploy` (a
  staging deploy is a staging migration). It STAYS on `dev`.
- **Prod Vercel** `https://workout-db-psi.vercel.app` builds from `main`.
- **No schema change** since `coach_key_and_history` (Oct 9). Prod
  migration-history drift: PICK UP HERE 2.
- Stable topology (env, WorkOS, verify-from-services): REFERENCE ->
  "Deploy topology".

## On main, NOT yet seen on a phone

- **Dec 2 security pass** (`8353a8f`): sign in on prod + a preview;
  change password on one device -> the other is signed out; a coach reply
  works (cursor SDK bump). Detail: archive, Dec 5 entry.
- **Nov 17 crown warm-up** (`dad6102`) + **Nov 20 crown hold fix**
  (`6a032a5`): cold prod open holds the crown loader until the DB answers,
  then login (installed Android app especially).
- **Nov 15-16 Arena work** (detail: archive, Nov 16 entry): Arena default
  on a fresh device; the What's New pop-up once (prod only); Appearance
  Look = Arena | Classic; pull the full view in / out; drag sideways
  between tabs; the Analytics body map + loaded bar; crown as a rigid body
  (check the FIRST grab), stepped-M wordmark, Finish gap, fold through a
  rail-only page.

## PICK UP HERE (next session)

1. **Block Lens** - see Open branches. After Seth's smoke: merge main into
   it, optional `pre-main-review` if Seth asks, then `push-to-main`.
2. **Prod migration-history drift. Reconcile under "migrate prod" before
   anyone points `prisma migrate deploy` at prod** (found Oct 9):
   - prod HAS the schema for `20260929120000_blocks_v2` and
     `20261006200000_block_exercise_per_side` but NO `_prisma_migrations`
     rows for them. Fix: insert the two rows with staging's checksums.
   - older Sept 26 drift: checksums differ on `20260325143000_block_weeks`
     and `20260707130000_add_exercise_fk_linkage`; staging alone carries a
     stray `20260527120000_add_exercise_catalog` row and a DUPLICATE
     `20260707120000_add_exercise_catalog` row.
   - method: RUNBOOK section 3 ritual, one transaction, never print the URL.
3. **Next wave: Seth picks.** Candidates: MX units still TODO in
   `docs/design/mocks/motion/ROADMAP.md` (re-check each against the Arena
   first); the Arena's "room to grow" ideas (seats fill with history,
   plates match the last top set, milestone banners); QUEUE "Candidates";
   small fixes offered Nov 10, not re-checked under the Arena (nav
   highlights History while logging, exercise header truncates early,
   logger X means discard, notes box open by default, RPE helper repeated
   per set, two near-duplicate Finish hints). Two ways to build - CLAUDE.md
   "Two ways to work".
4. **Follow-ups (not blockers, none authored):**
   - Arena: folded strip not keyboard-reachable; login / signup look
     Classic (outside Layout).
   - coach: no per-user cap on saved conversations; `/coach` 2 MB JSON
     parser runs before auth; paging cursors on `updatedAt` alone;
     `/coach/stop` counts against the coach limiter; a dropped connection
     no longer aborts a hung provider stream.
   - no rate limiter on `/block-templates/import*` or `/block-runs`.
   - carried: qol13 cold-server "Loading session" for logged-out visitors;
     qolf1 bar column matched by pathname; qolf1 ConfirmPanel focus ring on
     tap; qol11 `scripts/smoke-coach.mjs --key` inert; STOWED summary
     endpoint should exclude unfinished sessions (qolf7).
   - Dec 2: server prod deps still carry the Prisma 7 CLI advisory chain
     (deliberately left).

## Open questions for Seth (decisions, not work)

- Block Lens: does "Top set / Top gain leave Home" include the Arena
  scoreboard's Home faces (`arenaBoards.js` weekFaces still cycles them)?
- Coach answers: crown on coach answers + the Analytics coach card, or the
  bubble everywhere?
- `/coach/status` and `/coach/stop` count against the coach limit. OK?
- Tapping outside the "still answering" sheet counts as Open. Fine?
- "N sets have no RIR" sheet default button ("Finish anyway" vs "Add RIR").
- R6 tagline pick; FP8 icon PNGs; the `docs/parked/*` ruling; BK0's facts
  (operator name, contact email, US state).

## Stowed (none authored)

- **Exercise search synonyms** - HELD for Seth's own change ("single" vs
  "one"; likely `server/data/exercise-aliases.json` + rationale doc).
- **Swap an exercise for today on a block day** - PARKED by Seth.
- **Privacy page + ToS (BK0)** - DRAFT until Seth supplies the facts; copy
  must change first (qol10 STORES coach chat; qol11 makes "encrypted at
  rest" true for BYO keys).
- **CP3** only if prod Render spins down when idle.
- **CR2 polish** - predates MX + ARENA; re-check before authoring.

## Open on prod - Seth's checks, none blocking

- **F/E-wave PROD smoke** (staging passed Aug 4; four months old - do it
  or drop it): login; template with RIR on; effort lock + RIR 0 counts as
  filled; old sessions demand nothing; Analytics effort rationale line.

## Housekeeping

- **Staging WorkOS External Sign-in URI** is pinned to the
  `ai-connector-wave` Vercel PREVIEW host. If staging looks stale, check
  Render -> Settings -> Branch FIRST.
- **Desktop only:** stale `.git/worktrees/merge-main*` admin dirs (OneDrive
  lock) print `Permission denied` on git ops. Harmless; `git worktree prune`.
- **`claudefiledrop/`**: old smoke drops; deleting them is Seth's call.
- **Branch prune RAN Dec 5 (desktop):** 35 remote branches deleted, 9 with
  unique commits tagged `archive/<name>` first (incl. `archive/motion-wave`).
  Remote now: `main`, `dev` (Block Lens pruned after),
  `ai-connector-wave`, `claude/laughing-hawking-5jgf10`,
  `claude/sweet-meitner-wx80ze`. Rerun the script any time to prune again.
- **Desktop has no `node` on PATH** (Dec 5): the prune ran with the
  `node.exe` bundled in Visual Studio (MSBuild/Microsoft/VisualStudio/NodeJs).

## Lanes + verification

- **Cloud:** smoke rig `scripts/cloud-smoke-up.sh` + `scripts/smoke-rig.cjs`
  (REFERENCE "Cloud smoke rig").
  A cloud session cannot reach onrender.com /
  vercel.app pages - the Render API works.
- **Desktop (last known Nov 9 - verify before use):** lanes under
  `C:\dev\worktrees\`; lane 2 `server` has its own install with
  `@cursor/sdk`; lane 3 `node_modules` are junctions into lane 1 and it
  holds three untracked mock PNGs - never stage them. Local real-app
  recipe: REFERENCE. `client/.env` = PROD - never use it for testing.
- **Cursor is retired as a BUILDER only.** The live coach still runs on a
  Cursor API key on prod (`COACH_PROVIDER=cursor`): do not cancel that
  account or revoke the key before moving the coach to another provider.
- **Staging accounts:** `test123` / `password` (Seth's - READ-ONLY for
  agents); `demo.critic@example.com` / `CriticDemo!2026` (writable; no
  custom exercises - leave it that way).
- **Layout lesson:** a layout change is not checked until
  `documentElement.scrollWidth` equals the screen width under a PHONE
  device profile.

**Updated:** December 5, 2026 (desktop session, `dev` + prune). Log:
- Dec 5 (desktop): on Seth's go, created `dev` from Block Lens `e9f32a3`,
  made it the GitHub default branch, ran `prune-branches.mjs --keep
  claude/wonderful-gauss-xxyvet --apply` (35 deleted, 9 archive tags).
  Staging Render repointed to `dev` by Seth the same evening.
  Then pruned `claude/wonderful-gauss-xxyvet` (tag
  `archive/claude/wonderful-gauss-xxyvet` = `e9f32a3`; all of it is in `dev`).
- Dec 5 (desktop, later): merged main (via `claude/sweet-meitner-wx80ze`)
  + the Fable review notes into `dev` (CI green); rewrote AGENTS.md,
  CLAUDE.md, RUNBOOK section 2 and the land-unit / dispatch-unit /
  pre-main-review / push-to-main skills for the `dev` branch model.
- Dec 5 (desktop, later still): cloud-seat rules - finish with a PR into
  `dev`, never push to `main`, hand migrations + pruning to the desktop
  (CLAUDE.md, AGENTS.md, push-to-main). `open-work.mjs` now compares
  against `dev` and reports what `dev` holds that prod does not.
- Dec 5: Seth asked for a review of skills / handoff / instructions for
  stale state. Found main's HANDOFF stale (Nov 9 footer, no Block Lens,
  the Nov 16 cleanup never merged). Merged `claude/festive-volta-wyyzva`
  in, rewrote this file from Render + git, moved main's Dec 2 + Nov 17
  notes verbatim to the archive, added `scripts/open-work.mjs`, slimmed
  CLAUDE.md (relay history moved verbatim to the dispatch spec), split
  AGENTS.md OS rules desktop / cloud, aligned the skills with the Dec 5
  no-gate `push-to-main`.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
