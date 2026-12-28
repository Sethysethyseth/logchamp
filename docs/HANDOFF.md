# HANDOFF - current state

> **NEXT: THE PHONE APP, THEN THE LOCK SCREEN CARD (planned with Seth Dec 28, 2026).** Read `docs/specs/phone-app.md` first: what is
> decided, what is not, the steps for Android and Apple.
> - **Waiting on his computer:** he has no access to it for now. When he is back: ask for his OK on Capacitor (new package, gate item 5),
>   then a bare Android app on his Pixel to prove the card's buttons work while it is locked.
> - **Decided:** app first; the ONE-ROW card (it replaces the bigger card, the pinned one is out); Apple-style on both phones; room to grow.
> - **Earlier work is on `claude/bold-curie-s6vatv`** (spec, two mocks, a working demo, shared logic + tests). It holds all of
>   `claude/exciting-galileo-a1sro8` (draft PR 4), so PR 4 can close once it lands. Start: branch from `dev`, merge it. Tried Dec 28 on
>   `5ed9744`: one conflict, this file (keep `dev`'s).
> - **Changed since that spec (Dec 23):** a set that does not save now keeps what was typed, offers "Try again" and holds Finish back
>   (`unsavedRef`, `createFailuresRef` in `SessionDetailPage.jsx`, `BlockSetRow.jsx`). App and card sharing one save path
>   must keep that; `lockScreenCard.js` does not know about it yet.
> - **App icon PICKED (Seth, Dec 28): "Light inside"**, `docs/design/mocks/app-icon/README.md`. Also the web app's home screen icon now
>   (manifest, apple-touch, tab icon), on `dev`, no migration. SMOKE after "push to main", on his phone: remove the old LogChamp icon,
>   add it again. The staging link asks for a Vercel login, so its install may not show the icon.
>   **TODO (Seth):** get the new icon to people who already installed LogChamp from the browser, if possible. Findings and an idea: the
>   same README, last section. Decide it with the What's New entry, before "push to main".
> - **What's New is written, on `dev`** (`2026-12-five-tabs`, his message word for word; set its date to the ship day). The icon TODO is
>   answered there as a detail ("Getting the new icon"), not as a home-screen-only line. See it on staging: `/profile/whats-new?preview=1`.
> - **NEXT: Seth critiques the wording on the tabs (asked Dec 28), BEFORE "push to main".** Seen for it: Home still says "Browse templates".
>   Done from it so far: the 1 rep max is the 1RM guess itself (was 3% under: Epley run backwards), a logged single is its own 1RM
>   (`setMetrics.js`; best 1RM guesses that came from a single drop about 3%), the number on a lift follows what you tap, the 1RM guess graph
>   moved from Graph to Rep maxes (Graph is the top set only), Sets a week is bars under the line in Graph
>   (its tab is gone, three left), Records is two boards and the climb (`LiftRecords.jsx`,
>   server `weightClimb`), 1RM guesses are not records anywhere (`getSummary` drops them once), What's New shows his message.
>   Clickable copy for the critique (private): https://claude.ai/artifact/LQWYsjNCpQUUarLMiVZ9JQ
> - Then audio logging: `docs/ideas/audio-logging.md` on the same branch. `client/vercel.json` blocks the microphone today.

> **Dec 28, 2026 (cloud): THE FIVE TABS ARE BUILT, on `dev`. No migration.** Seth said "start building" after preview round 5.
> Home | Analytics (Lifts, Muscles) | Blocks (Up next, Progress) | Workouts (History, Saved) | Profile. What goes where and why:
> `docs/design/mocks/five-tabs/README.md`.
> - **Code:** `pages/{AnalyticsPage,BlocksPage,WorkoutsPage}.jsx`, `components/{lifts,workouts,blocks/progress}/`, `styles/five-tabs.css`.
>   A row growing into its lift: `components/motion/{morph,useOpenLift}.js` (`data-vt` names the pieces). Charts wait until you
>   scroll to them: `useHoldUntilSeen.js` (`whenSeen`), now on Home's week too.
> - **Old addresses go on:** `/templates` -> `/sessions?show=saved`; Analytics' `scope=blocks` or `block=` -> Blocks, Progress;
>   `view=execution` -> Saved.
> - **Gone on purpose:** Analytics' own Edit (lists fold instead; Edit Home stays), its four number tiles, its Table buttons on
>   muscles and strength, Library's visibility filter, Home's separate day strip. Home starts with Beat last time, Highlights and
>   Recent hidden (Edit Home brings them back); a layout someone already saved is kept.
> - **Checked** in Chromium with saved answers from the staging `test` account: 360, 412 and 1280 px, four palettes, no block / no
>   workouts / failed calls, reduced motion, films of every entrance. **NOT checked:** a real phone, Safari, real writes from the new pages.
> - **SMOKE (staging):** tap a lift in the middle of the list, then Back (same place, no redraw); Muscles bars charge with the bright
>   tip, tap one; Blocks > Progress, tap the big graph, then a lift, all three tabs; Home > This week, tap each number, then a row;
>   start the next block day from Blocks; start a saved workout; throw the crown in the weight room; swipe through all five tabs.
> - **REMIND SETH: he wants to critique some of the Analytics wording** (asked Dec 28).
> - **39 gear models, on `dev`, no migration:** pec deck, belt squat, chest supported row, trap bar, ... each with a landing and a rep.
>   272 lifts got a new model. `docs/design/mocks/gear-models/README.md`. SMOKE: open a few of your machine lifts, tap the gear; Change
>   gear on one of your own exercises now offers 60.
> - **On `dev` and staging, NOT on prod** (PRs 34, 35, 36). Seth has not smoked it on his phone yet.

**PROD: THE BIG UPDATE SHIPPED Dec 27, 2026. MERGED TO MAIN `f649d46` (ff, 179 commits), Render prod live.**
Vercel prod live on it, checked by its text. No migration was needed. AI access now speaks to any AI that supports MCP, not just Claude.
What is left, one at a time with Seth:
1. **Prod smoke on his phone:** "Smoke on PROD after the big push" below. Not done yet.
2. **Dev feedback on prod:** he adds `VITE_FEEDBACK_REVIEWER_EMAILS` on Vercel (Production; missing Dec 25; needs a redeploy) and
   checks `FEEDBACK_REVIEWER_EMAILS` on Render prod. Until then ratings from the sunshine are stored but he cannot see that page.
3. **Custom exercise sheet, his call (asked Dec 26, and Dec 27):** bring back the plain summary ("Mostly chest - assists triceps") and
   the Upper body / Core / Lower body headings? Lost in commit b0a4414; the old version is in `bb77683` (the previous `main`).
4. **What's New list, offered Dec 27, not answered:** 12 bullets, the file's own rule is five. He shipped it as it was.
5. **The sunshine** is an edited photo of LeBron James, live on prod, in a PUBLIC repo; Seth calls it temporary. The old tour's files
   are unhooked but still here (`WhatsNewTour.jsx`, `TourGhost.jsx`, `TourRestart.jsx`, `lib/tourSteps.js`, `lib/useTourHaunted.js`,
   the `tour` block in `whatsNew.js`): delete on his OK.
6. **PR 25 (connector)** has a migration: "migrate prod" before it ever reaches `main`; merging to `dev` migrates staging.
Never open the files in `C:\dev\secrets`; `node scripts/prod-db.mjs` reads them.

**Still worth a pass on a phone (shipped Dec 27, never confirmed):** throw every crown; swipe through all five tabs with the arena open, half pulled
and with a workout running; airplane mode, log a set, tap Finish, signal back, Try again; a made-up exercise mid-workout (gear line, Change,
Auto); left / right sets; the custom exercise sheet; Profile > AI access: ask Claude to fix a set, then Undo it; the History cat. The full old
list, in the words of the old tabs: archive, Dec 28.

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

1. **The phone app and its icon, at the top.** Waiting on Seth: the ~30 rarer lifts (`docs/specs/missing-lifts.md` section 2, NOT approved: he
   picks). Known and left alone: an assistant's on-plan number counts differently from "Sets done"; wrong muscle guesses for some
   made-up names. When search changes, compare `similarLift` on many names.
2. New user-visible work goes in ONE new What's New entry (written Dec 28: add to it until it ships).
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
   QUEUE "Candidates"; small fixes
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
- What's New pops up once (prod only): read it, close it, press the sunshine, rate a page, check `/dev/feedback`. Arena is the look on a fresh device.
- Dec 2 security pass: change password on one device -> the other is signed out.

## Open branches (work NOT on main) - verified Dec 28 from git

`dev` (home branch) is about 20 commits ahead of `main`: the five tabs and the gear. No migration among them.

| Branch | State | What happens next |
|---|---|---|
| `claude/bold-curie-s6vatv` | Lock screen card + tiny HUD + audio logging idea. Not on `dev`. | Merge it when the phone app starts: see the top. |
| `claude/exciting-galileo-a1sro8` | Draft PR 4: the first version of the same card. All of it is in the branch above. | Close PR 4 when that one lands. |
| `claude/hopeful-archimedes-n3j89l` | PR 25: connector time zone, units, plans, exercise lookup, workout drafts. Has a migration. | Seth decides; staging migrates when it merges. |
| `claude/trusting-bardeen-6dzasc` | Merged (PRs 34, 35, 36, the five tabs and the gear). | Prune from the desktop. |
| Merged or superseded, still on GitHub | `node scripts/prune-branches.mjs` lists them; `claude/laughing-hawking-5jgf10` is 1 old docs commit. | Prune from the desktop, but KEEP `ai-connector-wave` (WorkOS points at its preview). |

## Repo / deploy state (`dev` checked Dec 28, prod Dec 27)

- **`main` = `f649d46`** (Dec 27; before it `bb77683`). Any push to `main` is prod-bound (gate 2).
- **Prod Render** `workout-db` (`srv-d7fsvlhj2pic73bq5rd0`): branch `main`,
  live on the Dec 27 push (seen by a route only the new code has, not in the Render dashboard). Build never migrates. Root dir `server`: it only
  redeploys when `server/` changes.
- **Staging Render** `workout-db-staging` (`srv-d7gnb2vavr4c73ae3pu0`): branch
  `dev`, STAYS there. Its build runs `prisma migrate deploy` (a staging deploy
  is a staging migration). If staging looks stale, check Settings -> Branch.
- **Prod Vercel** `https://workout-db-psi.vercel.app` builds from `main`.
- **Prod migrations: nothing waiting.** Applied and verified Dec 23 ("migrate prod", `scripts/prod-db.mjs`):
  `20261222210000_add_missing_exercises`, `20261223010000_user_exercise_gear`,
  `20261223020000_add_everyday_lifts` (66 of 66 lifts there, 939 in all),
  `20261223030000_ai_set_changes` (column, table, cascade key there).
- Stable topology (env, WorkOS, verify-from-services): REFERENCE ->
  "Deploy topology".

## Open questions for Seth (decisions, not work)

- **AI key:** the AI file fix and the palette maker run on a Cursor key on prod
  (`COACH_PROVIDER=cursor`). Do not cancel that account first. To move:
  `COACH_PROVIDER=anthropic` + `COACH_API_KEY`; Seth creates and enters the key.
- OK for one real test draft through the connector to his live account?
- "N sets have no RIR" sheet default button ("Finish anyway" vs "Add RIR").
- R6 tagline pick; the `docs/parked/*` ruling; BK0's facts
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
- **Staging accounts:** `test` / `password` (Seth's smoke login; 51
  workouts, 27 of them in two blocks added Dec 23: "Winter Strength" running, "Fall Base
  Builder" ended; 15 week streak); `test123` /
  `password` (Seth's, READ-ONLY for agents); `demo.critic@example.com` /
  `CriticDemo!2026` (writable; no custom exercises, leave it that way).
- **Two computers (Dec 25; rules in CLAUDE.md):** run `node scripts/sync.mjs` on either.
  - **`Sethy` (host MSI):** `C:\Users\Sethy\logchamp`, set up Dec 25. Has `server/.env`
    (staging) and `C:\dev\secrets`, so it can migrate. `client/.env` no longer points at
    prod. The retired OneDrive checkout and its three Cursor lanes in `C:\dev\worktrees` were
    deleted Dec 26 on `Sethy` (Seth's yes); loose leftovers are in `C:\dev\workout-db-leftovers`.
  - **`Sethj`:** `C:\Users\Sethj\logchamp`. As of Dec 23: no `server/.env`; prod string in
    `C:\dev\secrets`. Has the test rig below.
- **Desktop test rig (Dec 21, `Sethj` computer), `C:\dev\logchamp-rig` (outside the repo):**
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

**Updated:** December 28, 2026 (cloud: phone app plan, app icon concepts; before that five tabs and 39 gear models). Before that: December 27 (shipped to
`main`). Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
