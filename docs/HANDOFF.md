# HANDOFF - current state

> **Dec 28, 2026 (cloud): NEXT WAVE, PLANNING. App code: only the editor fix below.** Seth wants to start with History + Library in
> one tab and Analytics split in two; later the home screen workout card, then audio logging.
> - **Five tabs preview, round 5,** waiting for his yes: Home | Analytics (Lifts, Muscles) | Blocks (Up next, Progress) | Workouts | Profile.
>   Block progress sits in the Blocks tab, in the weight room, with one graph for the whole block; weight stacks light up what you added. Link, what goes where and known
>   gaps: `docs/design/mocks/five-tabs/README.md`. It answers item 6 below. Do not build before he says yes.
> - **Page editor fix, on `dev` (app code, `EditBoard.jsx`):** while editing Home or Analytics, hidden cards list under everything
>   that shows. Their saved place is untouched, so Show puts a card back where it was. SMOKE: Edit Home, move a card to the end.
> - **REMIND SETH: he wants to critique some of the Analytics wording** (asked Dec 28). Bring it up before Analytics is built.
> - **39 missing gear models:** Seth said yes to all but the high cable (Dec 28). An agent is polishing them and adding 38 to the app: `docs/design/mocks/gear-models/README.md`.

**START HERE (next agent): THE BIG UPDATE SHIPPED Dec 27, 2026. MERGED TO MAIN `f649d46` (ff, 179 commits), Render prod live.**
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
6. **Analytics tabs:** `/analytics`, scroll down, tap the four tabs from there. Is this what he meant by "like Mississippi Muscle"?
   Do the tabs need to START higher (four number tiles sit above them)? Where should Regular / Blocks / Everything and the week
   buttons go? That last one is his "another problem": agree a design before building. Code: `AnalyticsPage.jsx`
   (`LayoutViewTabs`), `lib/pinnedTabs.js`.
7. **PR 25 (connector)** has a migration: "migrate prod" before it ever reaches `main`; merging to `dev` migrates staging.
Never open the files in `C:\dev\secrets`; `node scripts/prod-db.mjs` reads them.

> **Dec 26, 2026 (desktop): the whole wave, one note.** On `main` since Dec 27, no migration. Full notes: archive, top entries.
> - **Sunshine** (`SlopSun.jsx`): press him, rate the page 1 (slop) to 10 (wicked), note, send. Rows in `Feedback`, category
>   `Slop`, read on `/dev/feedback` by reviewers. What is typed stays on the device (`slop-draft`, never sent by itself); a
>   failed send waits in `slop-waiting` (`lib/slopDraft.js`).
> - **Crowns:** every one can be thrown (AGENTS.md rule). A second finger never takes one, so a pinch on the scoreboard works.
>   The finish crown lands on the arena board when its card is off screen, white while the board says SAVED, only on Home.
> - **Back from `main`:** Execution says when a block is left out, hold the mouse to look closer, numbers roll after a swipe,
>   the due muscle on the board, sets on the week card, arrow keys in the look picker, "Yours" on a saved palette.
> - **A set that gets no answer** keeps what you typed, a changed set and a new one, and shows "A set didn't save / Try again"; Finish
>   sends it first and will not close the workout without it (`unsavedRef`, `createFailuresRef`, `SessionDetailPage.jsx`). Leaving
>   the page still loses it. Was silent on `main` too.
> - **Waiting says so:** Analytics, History and Library glances (`useSkeletonWords`), login while the server wakes; a hall's
>   board shows its name until its numbers are in (`known` in `hallLines`).
> - **PRE-MAIN REVIEW: PASS WITH FIXES** (Dec 26 review of `main..dev`, then a last look at `d183c70..239cff8` by the cloud, Dec 27).
>   The last look read that diff and tried saves without signal in a phone-size browser on a local copy. Found and fixed:
>   - "Try again" tapped straight from the field put the OLD number back over the one just typed.
>   - A NEW set that did not save was wiped off the screen (quick logs and block days), and Finish closed the workout without it.
>   **`main` vs `dev`:** no fuller write-up exists, only item 2 above, "Back from `main`" and 8bcd5ec. Compared again: all of it
>   holds (read in the code, not on a phone). One more loss, fixed: Strength says "same effort, 8 RPE" again for sets logged in RPE.
>   Left for Seth: item 2 only.
>   **Efficiency:** fixed: opening the app loaded every workout twice (`TabWarm.jsx`, `SessionsPage` `warm`). Later: `/sessions/mine`
>   3x bigger, polled every 20 s; Analytics numbers fetched on every open, then again on arrival (`prefetchAnalytics.js`); a lift in
>   Regular reads all sets twice (`analyticsAccess.js` `loadExerciseDetail`); a summary waits for its first queries before the
>   all-time one (`loadSummary`, same on `main`); the Library warm-up repeats calls Home made; matching own lifts is slow once per
>   server start (`exerciseController.js:265`); app code 943 -> 1,089 kB (gzip 273 -> 336), no page loads on demand.
>   Also left: focus is not held inside the Start picker or the exercise sheet (same on `main`).
> - **NOT checked:** a real phone, Safari, how the tune sounds, the phone keyboard over the note box, integration tests on the Dec 27 fixes (client only).

**New to try, on a phone:** throw every crown you see; finish a workout with the Start card moved low; scroll down Analytics and tap through its four tabs from there; put a second finger down half
way through a tab swipe and an arena pull; airplane mode, log a set, tap Finish, signal back, Try again; type a made-up exercise name and tap Done (it must not save); delete a right side, then + Add set.

**Smoke list.** His "looks good" was about the preview as a whole; he did not say which of
these he tried. Shipped Dec 27 without a word on them; still worth a pass:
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

1. **START HERE at the top.** No word yet = item 4, or the ~30 rarer lifts
   (`docs/specs/missing-lifts.md` section 2, NOT approved: he picks). Known and left alone: an assistant's
   on-plan number counts differently from "Sets done"; wrong muscle guesses for some made-up names.
   The Exercises wave (se1-se10) is all on `dev` and staging; how each part works:
   archive, the December 22 entries. Lift names stay as they are (Seth). When search changes, compare
   `similarLift` on many names. Open: a heavier assisted dip or pull-up reads as progress
   though the number is help; told Seth Dec 22, not asked for.
2. **The big update: SHIPPED Dec 27** (`f649d46`). His staging smoke of Block Lens (checklist: HANDOFF-ARCHIVE, "ARCHIVED
   December 5, 2026 (desktop session, dev merge)") was never confirmed. New user-visible work starts a NEW What's New entry.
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
- What's New pops up once (prod only): read it, close it, press the sunshine, rate a page, check `/dev/feedback`. Arena is the look on a fresh device.
- Dec 2 security pass: change password on one device -> the other is signed out.

## Open branches (work NOT on main) - verified Dec 27 from git

Shipped to `main` Dec 27: everything on `dev` (home branch, stays).

| Branch | State | What happens next |
|---|---|---|
| `claude/hopeful-archimedes-n3j89l` | PR 25: connector time zone, units, plans, exercise lookup, workout drafts. Has a migration. | Seth decides; staging migrates when it merges. |
| `claude/bold-curie-s6vatv` | PARKED Dec 23 (Seth): tiny workout HUD mock + audio logging idea. Docs only. | Later, on his word. |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR 4 into `dev`. | Seth's notes on the design; do not merge yet. |
| `se6-gear-models`, `se8-gear-pick`, `se9-search`, `se10-everyday-lifts`, `claude/fervent-edison-4ikq8z`, `bl6-block-views`, `ai-set-fixes`, `claude/sweet-meitner-wx80ze`, `claude/magical-pasteur-5ofge9`, `claude/vibrant-planck-wb5y3c` | Merged. | Prune from the desktop once idle, with the `worktree-agent-*` worktrees (wn1's delivery is on `dev`). |
| `claude/laughing-hawking-5jgf10` | 1 old docs commit, superseded. | Prune from the desktop. |

## Repo / deploy state (checked Dec 27)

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

**Updated:** December 27, 2026 (`Sethj` desktop, shipped to `main`). Before that: December 27 (cloud, last look).
Before that: December 26 (`Sethy`, the sunshine and the crowns), December 25 (`Sethy` computer set up; the tour).
Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
