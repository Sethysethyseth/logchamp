# HANDOFF - current state

> **Dec 22, 2026 (cloud, in-seat): Exercises wave, se1-se5.** On `dev`, no
> migration: [se1] search ranking, [se2] left/right sets, [se3] search knows
> other names for a lift (`exercise-search-terms.json`, search only, never the
> resolver), [se5] the custom exercise sheet is one screen that opens filled in:
> `similarLift.js` guesses the muscles from the name and stays quiet when unsure
> (`GET /exercises/similar`). Details of se1 + se2: HANDOFF-ARCHIVE.
> [se4] 18 missing lifts: PR 17 merged `4d32186`; staging migrated by its Render
> build (log read Dec 22: `20261222210000_add_missing_exercises` applied, then the
> server started). Prod still needs it. [se6] gear models: ten machines, 95 lifts
> off the plain peg, on `dev`.
> [se7] your own exercises are drawn with the gear of the closest known lift, on `dev`.
> [se8] optional gear pick, on `dev`; staging migrated by its build.
> [se9] search is forgiving (`searchCatalog.js`), on `dev`, no migration.

**Next action (Seth):** smoke on staging: add a made-up lift
mid-workout (gear line, Change, Auto, Plain plates), log "Bulgarian split squat" and "assisted
dips" (both say Tracked), a leg press or cable lift in Analytics, search, left/right
sets, the custom exercise sheet.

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

1. **Exercises wave, what is left** (Seth, Dec 22).
   - **[se4] on prod:** same migration under "migrate prod", RUNBOOK section 3,
     BEFORE `push-to-main`. Prod's build does not migrate by itself. See item 3.
   - **This desktop (Dec 22):** the checkout is now `C:\Users\Sethj\logchamp`; no
     `server/.env` (staging DB) in it and no `C:\dev\secrets`. Staging migrates
     through Render's build on a merge to `dev` (still behind "migrate staging").
     "migrate prod" needs Seth's secrets file back.
   - How se4 works: lifts live in `server/data/exercises-added.json` (rules in
     `server/data/README.md`). A custom exercise of the same name wins over an
     added lift (`resolve.js`), so nobody's history moves. Checked: 904 unit
     tests, migration on a throwaway local DB. Integration suite NOT run.
   - **[se6] Gear models, LANDED** on `dev` Dec 22. New kinds in `room/gear.js`: smith, legpress, hack, legext,
     legcurl, chest, shoulder, calf, cable (two towers), lowcable. Name rules:
     `MACHINES` + `LOW_CABLE` in `liftGear.js`. Old gear is pixel-identical; 939
     unit tests; seen in the app on the rig (login `gear`, `seed-gear.mjs`).
     Still on the peg, by choice: seated calf raise, dip machine, machine rows /
     curls / lateral raise, thigh machines, belt squat, and bodyweight lifts. A
     seated leg curl is drawn as the lying one.
   - **[se7] Gear for custom exercises, LANDED.** `customGearFor` (`liftGear.js`): the
     name wins when it says its gear, else the lift `similarLift` finds (`like` on
     `GET /exercises/custom`), never a barbell for a "machine". Pages read it through
     `useGear` (`lib/customGear.js`), loaded once per sign-in in `Layout`.
   - **[se8] Pick it yourself, LANDED** (Seth: must be skippable, no
     clutter mid-workout): one line under the muscles, "Change" opens a grid with Auto
     and Plain plates first. Migration `20261223010000_user_exercise_gear` adds a
     nullable `UserExercise.gear`; staging has it (Render log, Dec 22). PROD: this
     migration too, BEFORE `push-to-main` (custom exercises break without the column).
   - Names stay as they are ("Barbell Bench Press - Medium Grip"): Seth, Dec 22.
   - **[se9] Search, LANDED.** A name with a word too many ("seated hammer curl") drops
     set-up words (`looseness`) and answers `fuzzy`: never picked without a tap. So do bare
     muscle names. 148 queries it had not seen: right lift first 106 -> 130, missed 41 -> 10
     (139 and 3 after fixing what they showed). `similarLift` uses search: compare it on many names when search changes.
   - **Missing lifts:** `docs/specs/missing-lifts.md`, ~50 everyday + ~30 rare, against
     three bigger databases. A LIST ONLY: Seth picks, then it is a data migration like se4.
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
| `dev` | **Integration branch + GitHub default.** Block Lens wave, on-page editors, UI refresh 1 + 2, Exercises wave. Two migrations (se4 rows, se8 column), on staging, NOT on prod. `main` is behind it, so shipping is a fast-forward. | `push-to-main` only on Seth's word (one big update). |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR 4 into `dev`. | Seth's notes on the design; do not merge yet. |
| `claude/fervent-edison-4ikq8z` | Merged (PR 17). | Prune once idle. |
| `se8-gear-pick` | Merged. | Prune once idle. |
| `se6-gear-models` | Merged. | Prune once idle. |
| `claude/sweet-meitner-wx80ze` | Merged. | Prune from the desktop once idle. |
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
- **Waiting for prod:** `20261222210000_add_missing_exercises` (18 rows) and
  `20261223010000_user_exercise_gear` (one nullable column).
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

**Updated:** December 22, 2026 (cloud session, exercise search).
Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
