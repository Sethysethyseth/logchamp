# AGENTS.md  (LogChamp - shared agent context, SINGLE SOURCE)

> Read by ALL agents. Cursor reads this file directly at session start;
> Claude Code imports it from CLAUDE.md (`@AGENTS.md`). Shared conventions,
> architecture, and the command-running gate live HERE and ONLY here - do not
> duplicate them into CLAUDE.md or HANDOFF. Current work-state lives in
> `docs/HANDOFF.md`, never in this file.

---

## Project

LogChamp (formerly WorkoutDB) - an analytics-first weightlifting tracker for
intermediate lifters. Differentiates on the insight layer (volume analytics, PR
detection, 1RM estimation, progressive-overload trends), not logging UX. Sole
dev: Seth. Claude = planning/review partner, Cursor = code-execution agent,
Claude Code = mechanical jobs + DB inspection + repo hygiene.

Anti-goals worth knowing before adding scope: no max-data-for-its-own-sake, no
out-featuring Strong/Hevy on logging UX.

Motion stance (Seth, Oct 9, 2026 - REPLACES the old "no over-built motion,
~150-250ms, restraint" anti-goal): push it. Motion, graphics and transitions
should feel wicked where they earn it - analytics first. Bounds: never
overbearing, never delays input on logging surfaces, smooth on a mid-range
phone, and `prefers-reduced-motion` always honored. The motion direction of
record is whatever the MX wave's design doc settles
(`docs/design/mocks/motion/`).

**Rename boundary (WorkoutDB -> LogChamp is DISPLAY-LAYER ONLY):** never rename
for a rebrand - Render/Neon/Vercel service names, env var names,
`package.json` name fields, cookie names (`workoutdb.sid`), localStorage keys
(`workoutdb-theme`, `workoutdb-palette`), route paths, component filenames,
CSS class prefixes, internal identifiers, migration content, API messages.
Rebrand text lives in: rendered UI, `<title>`, PWA manifest name fields.
One deliberate exception (Seth, Nov 10, 2026): the GitHub repo itself was
renamed `workout-db` -> `logchamp` so work can run from GitHub off the
laptop. GitHub redirects the old URL. The local folder name stays
`workout-db`.

## Stack

- Frontend: React + Vite (Vercel)
- Backend: Express + Node (Render), Prisma 6 - config in `prisma.config.ts`,
  not `package.json`
- Database: PostgreSQL via Neon - SEPARATE prod and staging projects
- Repo: Sethysethyseth/logchamp (renamed from workout-db, Nov 10, 2026)
- Branches (Seth, Dec 5, 2026): **`dev` = the integration branch and the
  GitHub default**; staging Render deploys it. **`main` = prod only** - it
  moves solely by fast-forward to `dev` (the `push-to-main` skill), never
  by a direct commit. New work starts from `dev` and lands on `dev`; a
  session that cannot push `dev` (cloud) works on its own branch cut from
  `dev` and opens a PR into `dev` for Seth to merge; it never pushes to
  `main`, and it hands migrations to a desktop session (no DB secrets in
  the cloud). `scripts/prune-branches.mjs`
  clears dead branches and always keeps `main` + `dev`.
- Auth: cookie-based sessions (primary) + JWT Bearer (fallback)

## How to run / test

- Server (from `server/`): `npm install` -> copy `.env.example` to `.env` ->
  `npm run prisma:generate` -> `npm run prisma:migrate` -> `npm run dev`
  (listens on `localhost:3000`)
- Client (from `client/`): `npm install` -> `npm run dev` (calls API at
  `localhost:3000` by default; `npm run dev:mobile` for LAN/phone testing)
- Tests, two lanes (from `server/`):
  - `npm run test:unit` - pure-function tests (`test/analytics/**`), NO DB,
    no migrate, safe anywhere. Runs in CI on every push.
  - `npm test` - both lanes; `pretest` runs `prisma migrate deploy` and the
    integration lane resets the staging DB. Integration suite is known-flaky
    on shared staging (FK pollution, not the code under test) - check whether
    `main` fails the same way before treating a failure as a regression.
- CI (`.github/workflows/ci.yml`): client build + server unit tests on every
  push. No secrets, no DB. Integration stays manual/local by design.
- Build: `npm run build` from `client/` (Vite)

## Structure

- `client/src/components` - UI components
- `client/src/context` - `ThemeContext` owns both `data-theme` and
  `data-palette` axes via the `useTheme()` accessor
- `client/src/assets/scenes` - palette scene rasters (champ, iron, chill,
  forest, crimson). Champ is the arena: two generated stills (`champ.png`,
  `champ-live.png`, from `scripts/gen-champ-arena.cjs`). Shipping assets ONLY - design references live in
  `docs/design/mocks/` and must never be imported from `client/src/`.
- `server/` - Express API, Prisma schema, migrations
- `server/src/analytics/` - the analytics engine: pure, composable,
  fixture-tested functions (no DB, no Prisma imports - keep it that way)
- `server/data/` - exercise catalog + muscle-weights curation + rationale
  docs, vendored not hot-linked. Rationale docs update in the SAME commit as
  any value change.
- `docs/HANDOFF.md` - current state + next unit, rewritten every session
  that changes state, CAPPED (~200 lines). THE work-state channel for all
  agents. It only knows what MERGED: its "Open branches" table plus
  `node scripts/open-work.mjs` show work living on other branches.
- `docs/HANDOFF-ARCHIVE.md` - append-only history tier: aged session logs
  move there VERBATIM (never summarized) when HANDOFF is rewritten, newest
  first. The frontier seat (Opus) greps it for pre-main review and
  big-picture planning; Sonnet and Cursor never load it. Same single
  writer as HANDOFF.
- `docs/REFERENCE.md` - standing context split out of HANDOFF (Oct 7,
  2026): what still governs from past waves, deploy topology, lane
  lessons, the workflow backlog, and the DURABLE GOTCHAS. Any agent may
  read it; it changes rarely. Same single writer as HANDOFF.
- `docs/tasks/` - file-dispatched task queue: Claude Code authors unit blocks
  as files and dispatches them to Cursor itself (relay v5, July 14 - headless
  CLI in a lane worktree as the backbone, Cloud Agents API as the gated
  exception; design in `docs/specs/autonomous-cursor-dispatch.md`). Seth
  pointing Cursor at a block by hand still works - both paths execute the
  same block verbatim. Protocol in its README; Cursor never edits anything
  under `docs/tasks/`.
- `docs/RUNBOOK.md` - copy-paste command rituals (schema deploys, merges, etc.)
- `docs/specs/` - architecture specs (analytics engine, schema sentinel)
- `WORKOUTDB_MASTER_PROMPT_17.md` - full stable context for planning work

## UI architecture - palettes/tokens (load-bearing, read before touching styles)

- Two independent axes on `<html>`: `data-theme` (light/dark/system) x
  `data-palette` (`champ | iron | chill | forest | crimson`, plus `custom` -
  an AI-generated palette applied per device as inline tokens). Absent/unknown
  palette renders as champ.
- **Tokens-only.** Never hardcode colors - every surface must render correctly
  across all 5 palettes x 2 modes (10 combos). New colors go through the CSS
  custom properties in `client/src/index.css`.
- Accent-adjacent states (rings, nav-active, pills) derive from
  `--color-interactive` via `color-mix` - follow this pattern so new palettes
  inherit them for free.
- Palette surfaces are hand-authored hexes per palette, not algorithmic tints
  (a `color-mix`-tint mechanism was built and replaced - reads as "a hue over
  it," not a distinct environment).
- `card--live` (accent L-bar) means exactly one thing: a live in-progress
  workout. Don't reuse it for other emphasis - the semantics are the point.
- Scene layer is a fixed `body::before` (full-viewport, `z-index 0`); `#root`
  is `position: relative; z-index: 1` as the stacking fix - check anything
  rendered via portal (outside `#root`) against this.

## Division of labor (one writer for git and state)

- **Cursor writes code, self-verifies, and stops.** It does NOT commit,
  push, or edit `docs/HANDOFF.md` - it implements the current task block,
  gets tests green, writes the delivery report to `DELIVERY.md` at the repo
  root (gitignored; files touched, verbatim test output, per-criterion
  evidence, deviations - format in `cursor-task-block-template.md`), and
  ends its turn. This holds identically when the block arrives via the
  autonomous dispatch channel (headless CLI in the lane worktree) - the
  block's STOP CONDITION footer governs; the cloud-agent channel's
  `cursor/<slug>` branch + PR-body report is the one accepted delivery
  exception. (The gate below says local commits are *permitted* without
  asking; this rule says committing is *Claude Code's job*, so two agents
  never race one working tree - see the two-agents gotcha.)
- **Claude Code owns git and state:** audits each delivery report against
  the working tree and the block (re-running the unit lane + client build
  fresh - the report is never trusted for green tests), commits with SHA
  verification, pushes to `dev` (= staging), and keeps HANDOFF current (aged session
  logs move verbatim to `docs/HANDOFF-ARCHIVE.md`). Exact ritual: the
  `land-unit` skill in `.claude/skills/` - Claude Code only; Cursor does
  not load skills, which is why this summary stays here.
- **Bugs get a Cursor diagnosis block first:** root cause with evidence
  (file:line, mechanism, why it explains the exact symptom) + proposed fix
  in `DELIVERY.md`, NO code changes; the reviewer verifies the reasoning,
  then green-lights a fix block or escalates. Stated exception, so it
  doesn't drift: when diagnosis was ~95% of the work and the fix is
  trivial, the diagnosing agent ships it directly - anything where
  implementation is the bulk of the work goes to Cursor, however small.
- **Fan-out (relay v5.2, July 18):** multiple Cursor agents may run in
  PARALLEL - one agent per worktree, always (`C:\dev\worktrees\
  cursor-lane`, `-2`, `-3`). REPORT lanes (audits, recon, research,
  diagnosis - report file only, zero repo edits) parallelize freely;
  CONTENT lanes only when FILES TO TOUCH are fully disjoint (in doubt =
  collide = serialize). Many hands, ONE gate: all deliveries land
  serially through the single Claude Code reviewer; width cap 3. Design:
  `docs/specs/autonomous-cursor-dispatch.md`, "Fan-out (relay v5.2)".
- Seth personally approves everything the gate marks ask-first (main
  merges, prod, migrations): agents run those only behind the trigger
  phrase, one command at a time, each approved by him.

## Conventions

- Match existing component/file patterns before inventing new ones.
- Scope discipline: only touch files named in the current task. Don't refactor
  unrelated code. Stop when acceptance criteria are met.
- ASCII-only commit messages; hyphens, never em-dashes (PowerShell mangles
  non-ASCII in `-m`).
- Stage files individually - never `git add .`.
- Branch hygiene (Seth, Dec 5, 2026): dead branches get deleted as normal
  practice - `node scripts/prune-branches.mjs` (preview; `--apply` from
  the DESKTOP, since cloud sessions can push only their own branch).
  Anything with commits main lacks is tagged `archive/<name>` first.
- Two environments: DESKTOP = Windows + PowerShell (chain with `;` not
  `&&`), repo under OneDrive; CLOUD (Claude Code cloud sessions) = Linux +
  bash, fresh clone, one `claude/*` branch per session. Rules marked
  "desktop" below don't apply in the cloud.

## Command-running gate (HANDS-OFF by default)

Default is HANDS-OFF. Agents (Cursor, Claude Code) run commands freely WITHOUT
asking - including staging files, local commits, AND `git push` to staging.
Only the items below stop and ask first. Everything not listed runs automatically.

ASK BEFORE RUNNING (the short gate):

1. MERGE INTO `main` - gated behind a trigger phrase. Do not start the
   merge/push sequence until Seth says "push to main" verbatim or runs
   `/push-to-main`. Since Nov 17, 2026 (Seth) that ONE approval covers the
   whole sequence, including the prod-deploying push (item 2): Claude Code
   runs the `push-to-main` skill end to end without per-command approval,
   halting only on its hard stops (unpushed or dirty branch, not a
   fast-forward, red lanes, push rejected). Since Dec 5, 2026 (Seth) it
   no longer requires a gate PASS or stops on schema / dependency
   changes - it flags them in the report. It never covers a migration
   (item 3), so a schema change still needs "migrate prod" for prod. After the push lands, report exactly what was
   merged (commits, SHAs, confirmed `origin/main` HEAD) before considering
   the task done. Cursor never runs it.
2. PRODUCTION touches - prod Neon (`ep-solitary-sea-an56mioq`), prod Render
   (`workout-db-l3gc`), any prod data operation, or any `git push` that deploys
   to production. Staging pushes are fine; prod-bound pushes ask first
   (a main merge under item 1's trigger counts as asked).
3. MIGRATIONS - split by environment since August 5, 2026. Code push != DB
   migrate in either case, and the ordering invariant below is absolute.
   - **STAGING migrations: trigger-phrase tier** (same shape as item 1). Do
     not start until the user says "migrate staging" verbatim. Then run ONE
     command at a time, waiting for explicit approval before each next one -
     never batch, never auto-run the sequence. Report what applied
     (migration name, target host, `prisma migrate status` output) before
     considering it done. The safety here is mechanical, not procedural:
     `dbHostGuard.assertSafeForBoot()` already makes it impossible for
     `server/.env` to point at prod, so the gate governs sequencing, not
     blast radius.
   - **PRODUCTION migrations: trigger-phrase tier too** (changed by Seth,
     October 9, 2026; was "Seth runs them personally"). Do not start until
     the user says "migrate prod" verbatim. Then Claude Code runs ONE
     command at a time, and Seth approves each one at the permission
     prompt - never batch, never auto-run. Item 2 stacks on top of this.
     Cursor never touches prod. The prod connection string lives OUTSIDE
     the repo and OneDrive (`C:\dev\secrets\prod-db.env`, Seth's file); it
     is read only at run time, never printed, never copied into the repo or
     `server/.env`. Method is the RUNBOOK "Schema-change deploy" ritual
     (SQL + a `_prisma_migrations` row with staging's checksum), NOT
     `prisma migrate deploy` - prod's history has known checksum drift
     (HANDOFF, Housekeeping). Report what applied (migration name, prod host, the
     verify query output) before considering it done. A bad prod migration
     corrupts live data and is not locally reversible.

   **Ordering invariant (both environments, never relaxed):** the DB
   migration lands BEFORE the code that depends on it deploys. Code ahead of
   DB crashes login. Steps: `docs/RUNBOOK.md` -> "Schema-change deploy."
4. LOCAL-DESTRUCTIVE / IRREVERSIBLE ops - `reset --hard`, `git clean`,
   `push --force`, branch deletion. These can destroy work on disk.
5. DEPENDENCY installs - anything mutating `package.json` / lockfiles.
   (Adding an npm SCRIPT is a normal scoped edit; adding a PACKAGE asks first.)

Everything else - reads, dev server, scoped file edits, branch creation,
individual staging, local commits, and pushes to `dev` / staging - runs without asking.

Schema changes: see gate item 3 above - it carries the environment split, the
trigger phrase, and the ordering invariant in one place.

## Verify-before-trust (still holds, even when hands-off)

- SHA check after every commit via `git log --oneline`.
- Confirm the commit reached `origin` before treating a deploy as evidence
  (`git log origin/<branch> --oneline`). A redeploy rebuilds the OLD HEAD until
  the push lands.
- Render Events tab confirms the right commit deployed.
- Smoke on device - build-passing + diff-looking-right do NOT prove the visual.

## Current state / next up

Read `docs/HANDOFF.md`. It is rewritten every session, capped, and is the
work-state channel - this file never carries state, and the DB is app data
only (never route work-state through it). Aged session logs live verbatim
in `docs/HANDOFF-ARCHIVE.md` (frontier-seat reading only - Opus, for
pre-main review and big-picture work).

## Durable gotchas

- **Two agents, one working tree:** if Cursor and Claude Code are active
  simultaneously, check `git status --untracked-files=all` immediately before
  every commit (untracked directories collapse to one line and hide new
  files), let writes settle, and let only ONE agent commit at a time.
- Desktop: the repo lives under OneDrive: expect sync lag on file writes (a
  stale-looking file is usually that) and occasional file-lock hangs
  (`git stash` once hung; use `git worktree` for merge mechanics).
- Never commit `.env` or hardcode secrets. `server/.env` only ever points at
  staging or localhost, never prod. `dbHostGuard` enforces this two ways:
  `assertSafeForBoot()` runs automatically at server boot (`server.js`);
  `assertSafeForReset()` covers the test/reset path (`test/jest.setup.js`)
  and must be called explicitly by any new DB-connecting script at the top
  of `main()`.
- Migrations are a separate track from deploys - pushing code does not migrate
  any DB. Who runs them is gate item 3: staging behind the "migrate staging"
  trigger phrase, prod behind "migrate prod" (each command approved by Seth).
