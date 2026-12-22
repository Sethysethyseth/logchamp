# HANDOFF — current state

> **Dec 22, last (cloud, in-seat; Seth's second round of nitpicks, [ui15]):**
> - **Full view = the top of the scroll.** No tap or hold opens or closes it.
>   Scroll up past the top (one drag, or a fresh push of the wheel) opens it,
>   scrolling down closes it and carries on into the page; the nav closes it;
>   Enter still toggles for the keyboard (`ArenaStage.jsx bindSwipe`).
> - **History / Library / Profile are parts of the arena with depth**, not the
>   bowl again (`room/halls.js`): the stands (a row per week, smaller as they
>   climb), the weight room under the stands (gate opens on the platform), the
>   locker room. `lens` + `shell` look every pixel up in a real room; `furnish`
>   ray-traces racks and lockers. Library and Profile are built once per size.
> - **Plates match the board** (`gear.js`: thicker, dark line between them, up
>   to 12 a side; stacks are 12 slabs of 20 lb, more hangs on the pin). Exercises:
>   tapping a rep max loads it, on a small stage in the card (`gearShow.js`,
>   shared with Home's New best) and on the platform (`arenaPick.js` `target`).
> - Still true from before: tap on the gear = a rep; `/profile/layout` is the
>   one layout page; login moonshot takes three throws, the fourth flies home by
>   jetpack, board says MOON STORMED until it lands. The login artifact runs the
>   real code (not in the repo). Test account's workouts are all dated Dec 22.
>
> **Dec 22 (cloud, Opus 5.6): UI refresh 2 is on `dev`** (PR 5), 5/5, waits on
> Seth's phone smoke. After it, in-seat: the login crown is the loader's own
> (page element on the board, `useCrownThrow`), throwable; thrown up fast
> (`lib/moonshot.js`, 1900 px/s) it hits the plate moon: crack, chunk, halves,
> until reload. **Cloud sessions now merge their own PRs into `dev`** (CLAUDE.md). ui9
> (arena polish) is in; ui10 (3D rooms for History / Library /
> Profile: `arena/room/halls.js`, drawn once each and kept) is in; ui11 (Library + History pages) is in, its History pictures need the
> server half (`sessionExercise` in GET /sessions/mine) deployed; ui12 (login city, open arena,
> Seth's pick) is in: `arena/cityEngine.js` + `LoginCity.jsx`; ui13 (What's New) is in. Table: `docs/tasks/QUEUE.md`, top. This overrides three old rulings:
> figures now stand on a board, Home has no live bar, tab order is Strength,
> Exercises, Muscles, Execution.
> **Public programs are hidden (Seth, Dec 22):** `client/src/lib/featureFlags.js`
> `PUBLIC_PROGRAMS = false`; flip it to work on sharing. The server lists still
> work, now with the author's `displayName`, never the email. PROD still sends
> emails from `/templates/public` and `/block-templates/public` with no login,
> until the next push to main.
> Integration tests run in the cloud: throwaway local Postgres + `prisma/seed.js`
> (60/60 on Dec 22); don't export JWT_SECRET for the unit lane.
> A long-running vite dev server can hold two copies of `crownIntroStore.js`
> after edits (the crown then misses the board): test the opening on a build.

**Next action:** Seth smokes on STAGING ("SMOKE LIST 2", then the older
list). Fix what he finds, land on `dev`. Nothing goes
to `main` until he says so.

## SMOKE LIST 2 - UI refresh 2 (on the phone)

1. Close and open the app: throw the crown, let it land on the board. Smooth?
2. Log out: the city. Throw the crown; flick it up hard for the moon, four
   times (three break it, the fourth goes round it and home by jetpack). Is the flick too hard or too easy? Log in: the walk down.
3. Tap and swipe through all five tabs. On each, keep scrolling up past the top:
   it should open into the full view in one go, and scroll back down the same way.
   Tapping the room does nothing.
4. History: a gear picture on each row. Open a workout: its fan stands.
5. Analytics: Strength, scroll down, pick a lift, scroll up. Bench. Muscles.
   Exercises, open a lift, tap 1RM / 3RM / 5RM: do the plates and the sign match?
6. Library: no Community, no Make public.

**Staging site = THE preview (Seth, Dec 22):**
https://workout-db-git-dev-sethysethyseths-projects.vercel.app
Always the newest `dev`; asks for Seth's Vercel login once per device. Give him
this link for every smoke. Work not on `dev` yet: the PR's own branch link.
Never a one-deploy link (`workout-<9 characters>-...`): it is frozen.
Staging API = `workout-db-staging` on Render, also `dev`.

**Shipping plan (Seth, Dec 21):** keep landing changes on `dev`; do NOT
push to `main` until he says so - he wants one big update. Before that push:
his staging smoke of Block Lens (checklist: HANDOFF-ARCHIVE, "ARCHIVED
December 5, 2026 (desktop session, dev merge)") and of the UI refresh, and
real dates on the two unreleased What's New entries (`whatsNew.js`:
`2026-12-arena-floor`, `2026-12-block-lens`). No migration is waiting.

> **Read this first, every session (desktop or cloud).** This file only
> knows what is on `dev` (the integration branch; `main` = what is live
> on prod). Work in flight lives on other branches. Run
> `node scripts/open-work.mjs` (fetches, then lists every branch with
> unmerged commits from the last 45 days plus its HANDOFF top note) before
> trusting anything below. If it shows a branch this file does not list,
> that branch's own HANDOFF is newer than this one.

> **Dec 21 UI refresh wave (ui1-ui8): landed**, detail in HANDOFF-ARCHIVE, top
> entry. Still open from it:
> - **AI key:** the two kept AI uses run on a Cursor key on prod. Seth is moving
>   to Claude Max; LogChamp takes `COACH_PROVIDER=anthropic` + `COACH_API_KEY`.
>   Seth creates and enters the key himself.
> - Needs his OK: one real test draft through the connector to his live account.
> - `WALK_MS` (460) must match `shell-motion.css`.
> - Home shows "Start a workout" for a moment on load while a workout is live
>   (sessions still loading). Seen Dec 22, not fixed.

## SMOKE LIST - UI refresh (staging, on the phone)

1. Home, tap Analytics, back: the camera move feels smooth, no hitch.
2. Swipe between all five tabs with a finger; stop half way and let go.
3. Strength: tap lifts, drag sideways on the arena to turn the gear.
4. Muscles: tap a muscle on the figure (hits the one you meant?), then a row.
5. Exercises: open a lift, read the big chart. Execution: the plate stacks.
6. Hold a Start button on Home (the crowd gets up), start a workout, tick
   sets, rest timer on the board, finish.
7. Edit Home, New best, Show: the card, and drag its bar.
8. Profile, AI access: reads right, connect steps clear.
9. Your own accent colour if you use one: arena and icons follow it.

## FIXED Dec 22 (cloud), needs Seth's phone: the opening crown can be thrown

Was: touching the crown on app open skipped to the login form (prod still
does). The boot intro (`CrownIntro.jsx`) covers the loader's throwable crown
and read every press as "skip". Now a press on its crown swaps in a real one
on the same physics (`useCrownThrow`, options `canGrab` / `onPlay`), and the
intro waits for it to land; a tap elsewhere still skips. Also after sign-in.
Tested on an emulated Pixel 7 with a stubbed API, not on a real phone.
Smoke: open the app, grab the crown and throw it; open again, tap below it.

Same PR (Seth: keep people on the crown until the server is up): `warm()`
now retries `/health/db` until it answers (cap 75 s, was one try / 20 s;
offline is not waited on), Login on a form left open while the
server slept wakes it and retries (was "Failed to fetch"), a boot `/auth/me` that fails with anything but 401
is asked again after the wake instead of dropping to login, and `/login` +
`/register` opened directly wait on the crown too. Tested against simulated
refused / 502 / 503 servers; which one prod actually does was not measured
(cloud cannot reach prod). Smoke on prod after the push: open it cold.

Also: the API refused previews opened by their one-deploy link
(`workout-<9 chars>-...vercel.app`), so every call read "Failed to fetch" and
the app sat on the crown; only `workout-db-git-...` links worked. Now both do
(`server/src/lib/previewOrigin.js`). Takes effect once this is on `dev`.

Staging login for smoke: username `test` (8 weeks of workouts to Dec 18).

## Open branches (work NOT on main) - verified Dec 21 from git + Render

| Branch | State | What happens next |
|---|---|---|
| `dev` | **Integration branch + GitHub default.** Block Lens wave + on-page editors + the UI refresh wave. No migration. `main` is behind it, so shipping is a fast-forward. | Seth: smoke on staging; `push-to-main` only on his word (one big update). |
| `claude/fervent-edison-4ikq8z` | Merged into `dev` (PR 5, then the moonshot PR). | Nothing. |
| `claude/laughing-hawking-5jgf10` | 1 docs commit (HANDOFF note on the Dec 5 push-to-main change) - superseded by this rewrite. | Nothing; pruned once idle. |
| `claude/sweet-meitner-wx80ze` | Dec 5 docs reorganization - merged to main `bb77683`, plus this HANDOFF. | Prune once idle. |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR #4 into `dev`. | Seth's notes on the design; do not merge yet. |

**What Block Lens is (one paragraph):** the arena room now runs in tab
order (Home, Analytics, History, Library, Profile) and the coach's corner
is gone. Home is built from
sections (Start / Up next, This week, Beat last time, Highlights, Recent).
Analytics gets block chips: pick a training block and the page scopes to
it - progress ring, since-week-1 tiles, sets vs plan, per-lift charts with
planned lines. Appearance splits into Look and Customize (Customize now opens the on-page
editors, Dec 21 note). Plus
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

1. **The big update** - see the shipping plan at the top. `pre-main-review`
   is optional, if Seth asks.
   - Tab switches: the Dec 21 arena runs smoother than the old one in the same
     slowed-down phone test (Home to Analytics 8 -> 46 fps). Judge on a phone.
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
   first); QUEUE "Candidates";
   small fixes offered Nov 10, not re-checked under the Arena (nav
   highlights History while logging, exercise header truncates early,
   logger X means discard, notes box open by default, RPE helper repeated
   per set, two near-duplicate Finish hints). How to build:
   CLAUDE.md "How we work".
4. **Update the workout search algorithm** (Seth, Dec 22: "note this for a
   later chat"). No detail given: ask what feels wrong first (which searches,
   what came up). Read as the exercise search used while logging and in the
   block builder: ranking in `server/src/analytics/searchCatalog.js`, called by
   `searchExercises` in `exerciseController.js`. Take "Exercise search synonyms"
   (Stowed, below) with it.
5. **Follow-ups (not blockers, none authored):**
   - Arena: folded strip not keyboard-reachable.
   - `/coach` 2 MB JSON parser (AI file fix) runs before auth.
   - no rate limiter on `/block-templates/import*` or `/block-runs`.
   - carried: qol13 cold-server "Loading session" for logged-out visitors;
     qolf1 bar column matched by pathname; qolf1 ConfirmPanel focus ring on
     tap; qol11 `scripts/smoke-coach.mjs --key` inert; STOWED summary
     endpoint should exclude unfinished sessions (qolf7).
   - Dec 2: server prod deps still carry the Prisma 7 CLI advisory chain
     (deliberately left).

## Open questions for Seth (decisions, not work)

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
- **Desktop Node:** 22 in `C:\Program Files\nodejs` (Dec 21). An app or
  shell opened before the install may not see it: restart it, or prefix PATH.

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
- **Desktop test rig (Dec 21), `C:\dev\logchamp-rig` (outside the repo):**
  throwaway local Postgres + Playwright, never staging or prod. In Git Bash:
  `. ./env.sh`, `node db.mjs`; then the API from `server/`
  (`node src/server.js`, `PORT=3001`, `CLIENT_ORIGIN_MOBILE=http://<lan-ip>:5173`);
  then Vite from `client/` with `VITE_API_URL=http://<lan-ip>:3001`,
  `--host 0.0.0.0 --port 5173`. Local login `test` / `password`. Seth likes the
  app open in the side pane while we test. Checks in `fl1/`: `stress3.cjs`
  (random drags), `ghost.cjs` (hide / show), `lock.cjs` (Analytics; `smooth`
  = frame times), `misc.cjs` (swipe, desktop, reduced motion), `tabs.cjs`.
- **Cursor is retired as a BUILDER only.** The AI file fix and the
  palette maker still run on a Cursor API key on prod (`COACH_PROVIDER=cursor`): do not cancel that
  account or revoke the key before moving them to another provider.
- **Staging accounts:** `test123` / `password` (Seth's - READ-ONLY for
  agents); `demo.critic@example.com` / `CriticDemo!2026` (writable; no
  custom exercises - leave it that way).
- **Layout lesson:** a layout change is not checked until
  `documentElement.scrollWidth` equals the screen width under a PHONE
  device profile.

**Updated:** December 21, 2026 (desktop session, UI refresh wave close-out).
Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
