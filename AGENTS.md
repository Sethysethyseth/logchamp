# AGENTS.md  (LogChamp - shared agent context, SINGLE SOURCE)

> Read by ALL agents: Claude Code imports it from CLAUDE.md
> (`@AGENTS.md`), and the Sonnet builder reads it first. Shared conventions,
> architecture, and the command-running gate live HERE and ONLY here - do not
> duplicate them into CLAUDE.md or HANDOFF. Current work-state lives in
> `docs/HANDOFF.md`, never in this file.

---

## Project

LogChamp (formerly WorkoutDB) - an analytics-first weightlifting tracker for
intermediate lifters. Differentiates on the insight layer (volume analytics, PR
detection, 1RM estimation, progressive-overload trends), not logging UX. Sole
dev: Seth. Opus = planning + review, a Sonnet agent = building (see
"Division of labor").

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
laptop. GitHub redirects the old URL. Since Dec 25, 2026 the local folder is
`logchamp` too; the old `workout-db` folder under OneDrive was deleted Dec 26, 2026.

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
  `dev`, opens a PR into `dev` and merges it once CI is green (Seth, Dec
  22, 2026; not when it needs a migration first); it never pushes to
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
  big-picture planning; the builder never loads it. Same single
  writer as HANDOFF.
- `docs/REFERENCE.md` - standing context split out of HANDOFF (Oct 7,
  2026): what still governs from past waves, deploy topology, lane
  lessons, the workflow backlog, and the DURABLE GOTCHAS. Any agent may
  read it; it changes rarely. Same single writer as HANDOFF.
- `docs/tasks/` - task queue: Opus writes unit blocks as files and hands
  each to a Sonnet builder. Protocol in its README; the builder never edits
  anything under `docs/tasks/`. Blocks from before Dec 21, 2026 say
  "Cursor"; read that as "the builder".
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
- **Wherever there is a crown, you can pick it up and throw it** (Seth, Dec
  26, 2026). Any crown a user can see, on any screen, uses the one shared
  drawing (`PixelCrown.jsx`) and the one shared throw (`useCrownThrow.js`).
  A new crown ships throwable, or it does not ship.
- The Home layout is edited on the page through one shared
  editor, `client/src/components/board/`. What exists and what can never be
  hidden (`locked`) is the registry in `client/src/lib/screenLayout.js`;
  ids there are a stored contract. Never build a second editor.
- A chart plays its entrance when you scroll to it (`useHoldUntilSeen.js`),
  and never twice when you come Back to it (`data-still`). Showing
  something else (another range, view or block) always plays in full. Keep both when
  you touch a page with charts (Seth, Dec 28, 2026: never lose animations).
- Scene layer is a fixed `body::before` (full-viewport, `z-index 0`); `#root`
  is `position: relative; z-index: 1` as the stacking fix - check anything
  rendered via portal (outside `#root`) against this.

## Division of labor (one writer for git and state)

Since Dec 21, 2026 (Seth): Cursor is no longer used. Opus plans and
reviews, a Sonnet agent builds.

- **Opus (the session Seth talks to)** owns planning, design, task blocks,
  review, git and state. It audits each delivery against the working tree
  and the block, re-runs the unit lane + client build fresh (a report is
  never trusted for green tests), commits with SHA verification, pushes to
  `dev` (= staging), and keeps HANDOFF current (aged session logs move
  verbatim to `docs/HANDOFF-ARCHIVE.md`). Ritual: the `land-unit` skill.
- **The Sonnet builder** (`.claude/agents/builder.md`) implements one task
  block in its own worktree, runs the lanes, reports (files touched,
  verbatim test output, per-criterion evidence, deviations) and stops. It
  does NOT commit, push, or edit HANDOFF or `docs/tasks/`.
- **Small work stays in-seat:** when briefing costs more than doing, Opus
  does it directly.
- **Bugs get a diagnosis first:** root cause with evidence (file:line,
  mechanism, why it explains the exact symptom) + proposed fix, no code
  changes. Opus verifies the reasoning, then sends a fix block - or ships
  the fix itself when diagnosis was most of the work.
- **Parallel builders:** one agent per worktree, always. Report-only
  blocks parallelize freely; code blocks only when FILES TO TOUCH are
  fully disjoint (in doubt = serialize). Width cap 3; deliveries land one
  at a time through Opus.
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
  `&&`), clone at `~\logchamp`, outside OneDrive; CLOUD (Claude Code cloud sessions) = Linux +
  bash, fresh clone, one `claude/*` branch per session. Rules marked
  "desktop" below don't apply in the cloud.

## Command-running gate (HANDS-OFF by default)

Default is HANDS-OFF. Agents run commands freely WITHOUT
asking - including staging files, local commits, AND `git push` to staging.
Only the items below stop and ask first. Everything not listed runs automatically.

ASK BEFORE RUNNING (the short gate):

1. MERGE INTO `main` - gated behind a trigger phrase. Do not start the
   merge/push sequence until Seth says "push to main" verbatim or runs
   `/push-to-main`. Since Nov 17, 2026 (Seth) that ONE approval covers the
   whole sequence, including the prod-deploying push (item 2): Claude Code
   runs the `push-to-main` skill end to end without per-command approval,
   halting only on its hard stops (unpushed or dirty branch, not a
   fast-forward, red lanes, push rejected, and since Dec 23, 2026 (Seth)
   any migration prod does not have yet: "migrate prod" comes first).
   Since Dec 5, 2026 (Seth) it no longer requires a gate PASS or stops on
   dependency changes - it flags them in the report. It never covers a
   migration (item 3). After the push lands, report exactly what was
   merged (commits, SHAs, confirmed `origin/main` HEAD) before considering
   the task done. The builder never runs it.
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
     The builder never touches prod. The prod connection string lives OUTSIDE
     the repo and OneDrive (any file in `C:\dev\secrets\`, Seth's folder); only
     `node scripts/prod-db.mjs` reads it (check / status / apply). Never open,
     print or copy that file, into the repo or `server/.env` or anywhere else. Method is the RUNBOOK "Schema-change deploy" ritual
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

- **Two agents, one working tree:** builders get their own worktree for
  this reason. If two agents ever share a tree, check `git status --untracked-files=all` immediately before
  every commit (untracked directories collapse to one line and hide new
  files), let writes settle, and let only ONE agent commit at a time.
- Desktop: never put a checkout under OneDrive (sync lag on writes, file-lock
  hangs; `git stash` once hung). Two computers share this repo through GitHub
  only: `node scripts/sync.mjs` when you sit down, `--check` before you leave.
- Never commit `.env` or hardcode secrets. `server/.env` only ever points at
  staging or localhost, never prod. `dbHostGuard` enforces this two ways:
  `assertSafeForBoot()` runs automatically at server boot (`server.js`);
  `assertSafeForReset()` covers the test/reset path (`test/jest.setup.js`)
  and must be called explicitly by any new DB-connecting script at the top
  of `main()`.
- Migrations are a separate track from deploys - pushing code does not migrate
  any DB. Who runs them is gate item 3: staging behind the "migrate staging"
  trigger phrase, prod behind "migrate prod" (each command approved by Seth).
