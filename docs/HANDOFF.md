# HANDOFF - current state

> **Dec 22, 2026 (cloud, close-out): UI refresh 2 is done and on `dev`.** Seth:
> "this all looks good for now". Units ui9-ui15, PRs 5 to 11, table in
> `docs/tasks/QUEUE.md`. How the arena is put together now: REFERENCE "Arena
> map". Nothing is half built and no migration is waiting. `main` (prod) has
> none of it: everything since Dec 5 waits for the one big push.

**Next action: the workout search** (PICK UP HERE 1). Seth asked for it as the
next chat's job.

> **Read this first, every session (desktop or cloud).** This file only
> knows what is on `dev` (the integration branch; `main` = what is live
> on prod). Work in flight lives on other branches. Run
> `node scripts/open-work.mjs` (fetches, then lists every branch with
> unmerged commits from the last 45 days plus its HANDOFF top note) before
> trusting anything below. If it shows a branch this file does not list,
> that branch's own HANDOFF is newer than this one.

**Staging site = THE preview (Seth, Dec 22):**
https://workout-db-git-dev-sethysethyseths-projects.vercel.app
Always the newest `dev`; asks for Seth's Vercel login once per device. Give him
this link for every smoke. Work not on `dev` yet: the PR's own branch link.
Never a one-deploy link (`workout-<9 characters>-...`): it is frozen.
Staging API = `workout-db-staging` on Render, also `dev`.

## PICK UP HERE (next session)

1. **Update the workout search algorithm** (Seth, Dec 22). He gave no detail:
   first ask which searches annoy him. Read as the exercise search used while
   logging, in the block builder and in the add-exercise sheet.
   - Code: ranking in `server/src/analytics/searchCatalog.js` (pure; tests in
     `server/test/analytics/searchCatalog.test.js`), called by
     `searchExercises` in `exerciseController.js` (GET /exercises/search).
     Aliases: `server/data/exercise-aliases.json`; its rationale doc changes in
     the same commit. No schema change needed.
   - What it does today, run on the real catalog Dec 22 with no history:
     - **Finds nothing:** `latpulldown`, `benchpress`, `dumbel press`,
       `romainian deadlift` (typos and missing spaces), `bulgarian`.
     - **Odd lifts first:** `row` -> Inverted, Shotgun, Sled, Suspended;
       `pull up` -> Scapular, Band Assisted (plain Pullups is missing from the
       top 4); `bb row` -> dumbbell rows ("bb" sits inside "dumbbell");
       `bench` -> Barbell Bench, then Rollout and Squat To A Bench.
     - **Spelling splits results:** `pullup` 2 hits, `pull up` 8; `single arm
       row` 1, `one arm row` 7; `chest fly` 1 (Dumbbell Flyes).
     - Good already: `rdl`, `ohp`, `skull`, `leg ext`, `lateral raise(s)`.
   - Likely shape: one normal form for spacing, hyphens, plurals and
     abbreviations; small typo tolerance as a last tier; a popularity prior so
     common lifts beat rare ones before you have history (your own used lifts
     already rank first). The synonym list ("single" vs "one") was HELD for
     Seth's own change: ask before writing it.
2. **The big update** (only when Seth says "push to main"). Before it:
   - his staging smoke of Block Lens (checklist: HANDOFF-ARCHIVE, "ARCHIVED
     December 5, 2026 (desktop session, dev merge)"), not confirmed yet;
   - real dates on the two unreleased What's New entries (`whatsNew.js`:
     `2026-12-arena-floor`, `2026-12-block-lens`); new user-visible work goes
     into the first one;
   - `pre-main-review` is optional, if Seth asks.
   What prod gains besides the looks: `/templates/public` and
   `/block-templates/public` stop sending authors' emails to anyone without a
   login, and the opening crown can be thrown.
3. **Prod migration-history drift. Reconcile under "migrate prod" before
   anyone points `prisma migrate deploy` at prod** (found Oct 9):
   - prod HAS the schema for `20260929120000_blocks_v2` and
     `20261006200000_block_exercise_per_side` but NO `_prisma_migrations`
     rows for them. Fix: insert the two rows with staging's checksums.
   - older Sept 26 drift: checksums differ on `20260325143000_block_weeks`
     and `20260707130000_add_exercise_fk_linkage`; staging alone carries a
     stray `20260527120000_add_exercise_catalog` row and a DUPLICATE
     `20260707120000_add_exercise_catalog` row.
   - method: RUNBOOK section 3 ritual, one transaction, never print the URL.
4. **Next wave: Seth picks.** Candidates: MX units still TODO in
   `docs/design/mocks/motion/ROADMAP.md` (re-check against the Arena first);
   QUEUE "Candidates"; the lock screen workout card (parked, PR 4); small fixes
   offered Nov 10, not re-checked under the Arena (nav highlights History while
   logging, exercise header truncates early, logger X means discard, notes box
   open by default, RPE helper repeated per set, two near-duplicate Finish
   hints). How to build: CLAUDE.md "How we work".
5. **Follow-ups (not blockers, none authored):**
   - Home shows "Start a workout" for a moment on load while a workout is live
     (sessions still loading). Seen Dec 22.
   - Arena: folded strip not keyboard-reachable.
   - `/coach` 2 MB JSON parser (AI file fix) runs before auth.
   - no rate limiter on `/block-templates/import*` or `/block-runs`.
   - carried: qol13 cold-server "Loading session" for logged-out visitors;
     qolf1 bar column matched by pathname; qolf1 ConfirmPanel focus ring on
     tap; qol11 `scripts/smoke-coach.mjs --key` inert; STOWED summary
     endpoint should exclude unfinished sessions (qolf7).
   - Dec 2: server prod deps still carry the Prisma 7 CLI advisory chain
     (deliberately left).

## Smoke on PROD after the big push

- Open the app cold: the crown loader holds until the server answers, the
  crown can be grabbed on the first try, a tap elsewhere skips, then login
  (installed Android app especially). This was Seth's bug on his Pixel; tested
  only on an emulated phone and the staging link.
- What's New pops up once (prod only). Arena is the look on a fresh device.
- Dec 2 security pass: change password on one device -> the other is signed out.

## Open branches (work NOT on main) - verified Dec 22 from git

| Branch | State | What happens next |
|---|---|---|
| `dev` | **Integration branch + GitHub default.** Block Lens wave, on-page editors, UI refresh 1 + 2. No migration. `main` is behind it, so shipping is a fast-forward. | `push-to-main` only on Seth's word (one big update). |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR 4 into `dev`. | Seth's notes on the design; do not merge yet. |
| `claude/fervent-edison-4ikq8z`, `claude/sweet-meitner-wx80ze` | Merged. | Prune from the desktop once idle. |
| `claude/laughing-hawking-5jgf10` | 1 old docs commit, superseded. | Prune from the desktop. |

## Repo / deploy state (`main` checked Dec 22 from git; prod Render last checked Dec 5)

- **`main` = `bb77683`** (Dec 5). Any push to `main` is prod-bound (gate 2).
- **Prod Render** `workout-db` (`srv-d7fsvlhj2pic73bq5rd0`): branch `main`,
  live on `8353a8f`. Build never migrates. Root dir `server`: it only redeploys
  when `server/` changes (the big push does change it).
- **Staging Render** `workout-db-staging` (`srv-d7gnb2vavr4c73ae3pu0`): branch
  `dev`, STAYS there. Its build runs `prisma migrate deploy` (a staging deploy
  is a staging migration). If staging looks stale, check Settings -> Branch.
- **Prod Vercel** `https://workout-db-psi.vercel.app` builds from `main`.
- **No schema change** since `coach_key_and_history` (Oct 9).
- Stable topology (env, WorkOS, verify-from-services): REFERENCE ->
  "Deploy topology".

## Open questions for Seth (decisions, not work)

- **AI key:** the AI file fix and the palette maker run on a Cursor key on prod
  (`COACH_PROVIDER=cursor`). Do not cancel that account first. To move:
  `COACH_PROVIDER=anthropic` + `COACH_API_KEY`; Seth creates and enters the key.
- OK for one real test draft through the connector to his live account?
- "N sets have no RIR" sheet default button ("Finish anyway" vs "Add RIR").
- R6 tagline pick; FP8 icon PNGs; the `docs/parked/*` ruling; BK0's facts
  (operator name, contact email, US state).

## Stowed (none authored)

- **Swap an exercise for today on a block day** - PARKED by Seth.
- **Public programs** - hidden Dec 22 (Seth): `client/src/lib/featureFlags.js`
  `PUBLIC_PROGRAMS = false`; flip it to work on sharing. The server lists work,
  with the author's `displayName`.
- **Privacy page + ToS (BK0)** - DRAFT until Seth supplies the facts; copy
  must change first (the coach chat is gone but its old tables are kept;
  qol11 encrypts BYO keys).
- **CP3** only if prod Render spins down when idle.
- **CR2 polish** - predates MX + ARENA; re-check before authoring.

## Lanes + verification

- **Cloud:** reaches the staging API (`workout-db-staging.onrender.com`), not
  the vercel.app pages. Browser check: build the client with
  `VITE_API_URL=https://workout-db-staging.onrender.com`, `vite preview` on port
  5173, Playwright through the session's proxy with localhost bypassed.
  Integration tests: throwaway local Postgres + `prisma/seed.js`; don't export
  JWT_SECRET for the unit lane. Also REFERENCE "Cloud smoke rig".
- **Staging accounts:** `test` / `password` (Seth's smoke login; its 24
  workouts are all dated Dec 22, so History shows one section); `test123` /
  `password` (Seth's, READ-ONLY for agents); `demo.critic@example.com` /
  `CriticDemo!2026` (writable; no custom exercises, leave it that way).
- **Desktop (last known Nov 9 - verify before use):** lanes under
  `C:\dev\worktrees\`; lane 2 `server` has its own install with
  `@cursor/sdk`; lane 3 `node_modules` are junctions into lane 1 and it
  holds three untracked mock PNGs - never stage them. Local real-app
  recipe: REFERENCE. `client/.env` = PROD - never use it for testing.
- **Desktop test rig (Dec 21), `C:\dev\logchamp-rig` (outside the repo):**
  throwaway local Postgres + Playwright, never staging or prod. In Git Bash:
  `. ./env.sh`, `node db.mjs`; then the API from `server/`
  (`node src/server.js`, `PORT=3001`, `CLIENT_ORIGIN_MOBILE=http://<lan-ip>:5173`);
  then Vite from `client/` with `VITE_API_URL=http://<lan-ip>:3001`,
  `--host 0.0.0.0 --port 5173`. Local login `test` / `password`. Seth likes the
  app open in the side pane while we test. Checks in `fl1/`: `stress3.cjs`
  (random drags), `ghost.cjs` (hide / show), `lock.cjs` (Analytics; `smooth`
  = frame times), `misc.cjs` (swipe, desktop, reduced motion), `tabs.cjs`.
- **Desktop Node:** 22 in `C:\Program Files\nodejs`. Stale
  `.git/worktrees/merge-main*` dirs print `Permission denied`: harmless.
- **`claudefiledrop/`**: old smoke drops; deleting them is Seth's call.
- **Staging WorkOS External Sign-in URI** is pinned to the
  `ai-connector-wave` Vercel preview host, so that branch must stay.
- **Layout lesson:** a layout change is not checked until
  `documentElement.scrollWidth` equals the screen width under a PHONE
  device profile.

**Updated:** December 22, 2026 (cloud session, UI refresh 2 close-out).
Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
