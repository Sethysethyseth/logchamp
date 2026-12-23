# HANDOFF - current state

> **Dec 23, 2026 (cloud, connector): assistants see more and know the units.** On branch
> `claude/hopeful-archimedes-n3j89l`, NOT on `dev`: it has a migration, and merging would
> run it on staging. Dates are in the user's time zone; the account knows lb or kg; four new
> tools (look up exercises, read plans, read one plan, draft a single workout); plans and
> notes are behind a new switch, off by default. No logging by assistants (Seth). How it
> works: `docs/specs/ai-layer.md` 4.2. Newest before this: archive, top entry.
> **NOT checked:** a real Claude or ChatGPT talking to it (tools driven by a test client).

**Next action (agent): the pre-main review.** Seth tried the preview on Dec 23 and said
"looks good", so it can start now: "PICK UP HERE" item 1.

**Smoke list.** His "looks good" was about the preview as a whole; he did not say which of
these he tried. Not blockers for the review; worth a pass before "push to main":
- Tap and swipe through all five tabs with the arena open: the lights dip and come up, the
  scoreboard stays lit, on Analytics the lift lands after. Stop a swipe half way and let go.
- Pull the page part way up, swipe through all five tabs and back, slowly and fast: the
  arena never comes back down by itself. Same with a workout running, and by tapping.
- Each tab with the arena open: the short version, then pull up slowly and let go partway
  (the content finishes, the page stays put). Library: Open block and Pick another.
- History: a 15 week streak on `test`; tap the cat, then pick it up and drop it on someone.
- Profile > AI access: turn on "Let assistants see and fix sets", ask Claude to fix a set
  (it must show the change and wait for a yes), then Undo it under "Fixes by assistants".
  If Claude does not see the new tools, reconnect the connector.
- Connector branch, once on staging (reconnect Claude first): pick lbs or kg on AI access;
  turn on plans and notes, ask "what's my next workout"; ask for a single workout, then
  Library > Workouts > Review > Save to library; ask what you did "yesterday" after an
  evening workout.
- Analytics: switch Regular / Blocks / Everything, leave, come back (same one opens).
- Blocks: Lifts (open one, slide along its graph, Table), Days (tap the board), Switch block.
- Block page > Analytics opens that block; one tap returns to Regular. Days is its own page.
- Still open from the Exercises wave: a made-up lift mid-workout (gear line, Change,
  Auto, Plain plates), "Bulgarian split squat" and "assisted dips", a leg press in
  Analytics, search ("assisted pull up", "single leg rdl", "landmine row"), left/right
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

1. **Start here: the pre-main review** (Seth asked for it Dec 23; Opus seat, skill
   `pre-main-review`). His sign-off is in (Dec 23, "looks good"): start, no need to ask.
   The verdict goes to him; fixes land on `dev`.
   - **What:** `origin/main` (`bb77683`, Dec 5) to `origin/dev`: about 140 commits, 430
     files. Seven waves, each with its notes in the archive's December entries: Block Lens
     and the on-page editors, UI refresh 1 + 2 (arena, coach chat removed), Exercises
     (se1-se10), Block analytics, assistant set fixes, tab changes, stands and streaks.
   - **Read these yourself first:** the four migrations and `schema.prisma`;
     `ai/setChangeAccess.js` + `aiController.js` (an assistant changing sets: one account's
     data only, off by default, undo); `sessionController.js`; `coachController.js` and
     `coachRoutes.js` after the chat came out; `previewOrigin.js` (login from preview
     links); the public templates lists (no author emails).
   - **Then the seams:** `workoutDay.js` (streaks, stands, Home, History must agree);
     Regular / Blocks / Everything counts; `arenaEngine.js` + `ArenaStage.jsx` + `glance.js`
     (many changes in few days); `hallWorker.js` is the app's first web worker.
   - **No agent has reviewed yet:** the stands, the cat, workout days, the tab lights
     (own tests only).
   - "push to main" = item 2, after "Waiting for prod". No word yet = item 4, or the ~30
     rarer lifts (`docs/specs/missing-lifts.md` section 2, NOT approved: he picks).
   The Exercises wave (se1-se10) is all on `dev` and staging; how each part works:
   archive, the December 22 entries. Lift names stay as they are (Seth). When search changes, compare
   `similarLift` on many names. Open: a heavier assisted dip or pull-up reads as progress
   though the number is help; told Seth Dec 22, not asked for.
   **This desktop:** checkout `C:\Users\Sethj\logchamp`, no `server/.env`, no
   `C:\dev\secrets`: "migrate prod" needs Seth's secrets file back first.
2. **The big update** (only when Seth says "push to main"). Before it:
   - his staging smoke of Block Lens (checklist: HANDOFF-ARCHIVE, "ARCHIVED
     December 5, 2026 (desktop session, dev merge)"), not confirmed yet;
   - real dates on the two unreleased What's New entries (`whatsNew.js`:
     `2026-12-arena-floor`, `2026-12-block-lens`); new user-visible work goes
     into the first one;
   - the pre-main review (item 1).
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

## Open branches (work NOT on main) - verified Dec 23 from git

| Branch | State | What happens next |
|---|---|---|
| `dev` | **Integration branch + GitHub default.** Block Lens wave, on-page editors, UI refresh 1 + 2, Exercises wave, Block analytics, assistant set fixes, tab changes + growing stands. Four migrations (se4 rows, se8 column, se10 rows, AI set changes), on staging, NOT on prod. `main` is behind it, so shipping is a fast-forward. | `push-to-main` only on Seth's word (one big update). |
| `claude/hopeful-archimedes-n3j89l` | Connector upgrade (top note). Done and tested; open PR into `dev`. One migration, `20261223180000_assistant_plans_and_prefs`. | After the pre-main review, on Seth's "migrate staging" (desktop): migrate, then merge. |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR 4 into `dev`. | Seth's notes on the design; do not merge yet. |
| `se6-gear-models`, `se8-gear-pick`, `se9-search`, `se10-everyday-lifts`, `claude/fervent-edison-4ikq8z`, `bl6-block-views`, `ai-set-fixes`, `claude/sweet-meitner-wx80ze`, `claude/magical-pasteur-5ofge9` | Merged. | Prune from the desktop once idle, with the two `worktree-agent-*` worktrees. |
| `claude/laughing-hawking-5jgf10` | 1 old docs commit, superseded. | Prune from the desktop. |

## Repo / deploy state (`main` checked Dec 23 from git; prod Render last checked Dec 5)

- **`main` = `bb77683`** (Dec 5). Any push to `main` is prod-bound (gate 2).
- **Prod Render** `workout-db` (`srv-d7fsvlhj2pic73bq5rd0`): branch `main`,
  live on `8353a8f`. Build never migrates. Root dir `server`: it only redeploys
  when `server/` changes (the big push does change it).
- **Staging Render** `workout-db-staging` (`srv-d7gnb2vavr4c73ae3pu0`): branch
  `dev`, STAYS there. Its build runs `prisma migrate deploy` (a staging deploy
  is a staging migration). If staging looks stale, check Settings -> Branch.
- **Prod Vercel** `https://workout-db-psi.vercel.app` builds from `main`.
- **Waiting for prod, in this order, BEFORE `push-to-main`** ("migrate prod", RUNBOOK
  section 3): `20261222210000_add_missing_exercises` (18 rows),
  `20261223010000_user_exercise_gear` (one nullable column; custom exercises break
  without it), `20261223020000_add_everyday_lifts` (48 rows),
  `20261223030000_ai_set_changes` (AI access breaks without it). If the connector branch
  ships too: `20261223180000_assistant_plans_and_prefs` (AI access and saved workouts
  break without it).
- Stable topology (env, WorkOS, verify-from-services): REFERENCE ->
  "Deploy topology".

## Open questions for Seth (decisions, not work)

- **AI key: BROKEN, Seth's call.** His Cursor Pro ended. Tested on staging Dec 23: the AI
  file fix fails with Cursor's "not available for free users". `/coach/status` still says
  available, so the button shows, and the user reads "provider_error". The palette maker
  uses the same key. Prod has the same setup and still has the coach chat (not tested there).
  Either remove `COACH_API_KEY` (the buttons hide; own keys still work), or
  `COACH_PROVIDER=anthropic` + `COACH_API_KEY`, which Seth creates and enters.
  Imports without AI, block export and the connector don't use it.
- OK for one real test draft through the connector to his live account?
- "N sets have no RIR" sheet default button ("Finish anyway" vs "Add RIR").
- R6 tagline pick; FP8 icon PNGs; the `docs/parked/*` ruling; BK0's facts
  (operator name, contact email, US state).

## Stowed (none authored)

- **Workouts in and out of other apps** (Seth, Dec 23, "probably more lucrative"):
  researched, nothing approved. `docs/specs/app-connections.md`; waits for his answers there.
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
- **Staging accounts:** `test` / `password` (Seth's smoke login; 51
  workouts, 27 of them in two blocks added Dec 23: "Winter Strength" running, "Fall Base
  Builder" ended; 15 week streak); `test123` /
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
  `--host 0.0.0.0 --port 5173`. Local login `test` / `password`. Block test logins
  (database `logchamp_blocks`, all `password`): `blocks@`, `blockonly@`, `blockfresh@`,
  `plain@` example.com. Seth likes the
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

**Updated:** December 23, 2026 (cloud session, tab changes and glances).
Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
