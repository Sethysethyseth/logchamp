# HANDOFF - current state

> **Dec 30, 2026 (cloud): DROP SETS ARE BUILT AND ON `dev` (PR 54). Prod does not have the migration: "migrate prod" BEFORE the next "push to main".**
> Migration `20261230180000_drop_sets`: one nullable column, `WorkoutSet.drops`. Staging has it (its build ran it on the merge, Seth said "migrate staging"; saving and reading drops checked on the live API). Why, what counts, what was checked:
> `docs/design/mocks/drop-sets/README.md`. Preview (private): https://claude.ai/artifact/JXMABWKDU5Pp4U1DvjtcD5
> - A "Drop sets" chip puts a "Drop set" button on every exercise; it acts on the set you are on. Finished ones stay dimly lit. Each drop is a full set a week and
>   lbs lifted (Seth), never a top set, a record or a decline. Lift page: paler tops on the bars, and Graph > Drop sets.
> - **NEXT:** 1) Seth's smoke on staging, 2) "migrate prod", 3) What's New entry, 4) "push to main".
>   Not covered: block days, timed sets, the Table layout. What's New is not written yet.
> - **SMOKE (staging):** turn on Drop sets, log a set, tap the button, add two drops, End: it folds, rest starts. Reload: still there. Finish,
>   open the lift in Analytics.

> **Dec 29, 2026 (desktop, `Sethj`): THE FIVE TABS RELEASE IS MERGED TO MAIN `1a7e2e4` (ff, 59 commits). Vercel prod live on it (seen in its bundle).**
> Prod API `/health` and `/health/db` answer ok, but Render's deploy of `1a7e2e4` was NOT confirmed: no Render key on this computer and the
> dashboard was signed out. Seth: Render > `workout-db` > Events should say live on `1a7e2e4`. No migration, no package change.
> - **Next: Seth's phone smoke on prod** (the SMOKE lines below, on the prod link), and the new icon: remove the old LogChamp icon, add it again.
> - Every "on `dev`, not on prod" / "part of the next release" below now means shipped. The next What's New goes in a NEW entry.

> **Dec 30, 2026 (cloud): Analytics weeks (2w / 4w / 8w / 12w) always show**, in place of the "Last N weeks" fold Seth found hard to
> spot. `Cover` in `AnalyticsPage.jsx`. No migration. Same release fixes the lift graph's label running off the right edge (live app has it).
> - **SMOKE (staging):** Analytics, tap 12w on Lifts, then Muscles: same range. Open a lift, tap the last block: the whole label shows.
> - **Dec 31: switching ranges always animates.** The "Back from a lift stays still" memory (`still`) was never cleared, so the range (or block)
>   you had opened a lift on never played again; and a second visit rushed the range it started on. Fixed in `AnalyticsPage` and `BlocksPage`.
>   **SMOKE:** on 12w open a lift, Back (nothing replays), 8w, 12w: both draw in. Same on Blocks with two blocks.

> **Dec 29, 2026 (cloud): Analytics search is a quiet line above the lifts** ("Find any of your N lifts"), in place of the icon Seth kept
> missing. `FindLift` in `AnalyticsPage.jsx`; styled by id because the arena boxes every input in. Part of the next release, no migration.
> - **SMOKE (staging):** Analytics, tap the line, type part of a name, open a lift, Back: the search is still there.

> **Dec 29, 2026 (cloud): LEFT AND RIGHT on the lift page: graph, records, rep maxes. On `dev` (PR 52, Seth said add it), part of the next release.**
> Any lift with left / right sets gets "Top set | Left and right" under its Graph, like a lift in Blocks: each side's best 1RM guess per
> workout, the space between filled in, and the difference in percent under it. Wording and limits are the ones settled in
> `docs/specs/strength-score-per-side.md` (under 5% balanced, over 10% leads, 3 workouts with both sides), except it covers the weeks picked
> on the page, not a fixed 8. Code: `buildSideHistory` (`server/src/analytics/sides.js`, sent as `sides` with the lift, so AI assistants
> see it too), `client/src/lib/sideGap.js`, `SidesHistory.jsx`. No migration. Seen in Champ, Crimson, Forest, Iron, light and dark.
> - **Records and Rep maxes by arm too** (Seth asked, same PR): a Left | Right switch on top of both, plus Both when some sets were logged
>   without a side (kept apart: on a machine that is usually both legs together). Before, they were always the stronger arm's. `buildBySide`
>   in `exerciseDetail.js`, sent as `bySide`. On these lifts the 1RM guess over time is in Graph > Left and right, not in Rep maxes.
> - Still counted for the whole lift, not by arm: the top number and its gain, the Lifts list, and which new records Home announces.
> - Preview on made-up numbers (private): https://claude.ai/artifact/3Q6mi3o1woxjsxrEcoMsdQ
> - `test` on staging has a one-arm lift to try it on: One-Arm Dumbbell Row, the left catching up to the right on Dec 28.
> - In What's New (`2026-12-five-tabs`, "Left and right"). Seth turned down new records by arm on Home (clutter): it stays by lift. Offered, not decided: the gap in the Lifts list.
> - **SMOKE (staging):** Analytics, open a one-arm lift: Graph > Left and right, drag along it; Records and Rep maxes: switch sides, tap one
>   to load it. A normal lift has no switch.

> **Dec 29, 2026 (cloud): left/right logging fixed again (Seth's report), part of the next release. No migration.** A side is now saved right next to its partner (`orderForSide`, `client/src/lib/quickSetSlots.js`), so a pair
> stays a pair whatever was deleted or logged since; two halves of different sets no longer merge; a deleted side or set stays gone
> with Repeat last on, also after a reload (`quickRowChoices.js`, on the device), and "+ Right side" / "+ Left side" brings it back;
> lowering Pairs or Sets only hides empty rows. Block days use their own rows and did not change. Checked in a phone-size browser.
> Known: in a superset, logging both lefts and then the SECOND right first can still pair it with the first left.
> - **SMOKE (staging):** a one-arm lift with Repeat last on: log 2 sets, delete the right of set 2, log set 3 both sides, tap away: set 2
>   has only its left. Tap "+ Right side" and log it. Then lower Pairs: no set is added.

> **Dec 29, 2026 (desktop, `Sethj`): `dev` was ready for "push to main" (now pushed), checked on `144a3cd` with the left / right work and the search line in.**
> Fast-forwards onto `main` `f649d46`; no migration, package or env change; 1300 unit tests and the client build pass; CI green; staging API healthy.
> PR 25 has the only waiting migration and is not in this push. What's New is dated `2026-12-29`.
> - **Real saves checked** on the local rig (throwaway Postgres, phone-size Chromium, Champ dark): start the next block day from Blocks, log,
>   finish, see it in Progress; start a saved workout, log, finish, open the lift, Back; left / right with Repeat last (delete the right of
>   set 2, reload, log set 3: pairs hold); a copy of an existing lift is refused; Change gear on your own exercise saves. Every tab opens with no
>   page errors and no sideways scroll.
> - **Still NOT checked:** a real phone and Safari. see the top.

> **Dec 28, 2026 (cloud): no custom copy of a lift that already exists (Seth). Part of the next release below. No migration.**
> Exact names and aliases were refused already; now so is the same lift said another way ("Incline DB press", "Hack Squat Machine",
> "Cable Lateral Raise"), from the catalog or your own list, on create and rename. `server/src/analytics/sameLift.js` (whole words only:
> typos and extra words still pass), sent to the sheet as `existing` on `/exercises/similar`. Custom exercises made before are left alone,
> and what logged names count toward did not change.
> - **SMOKE (staging):** in a workout type "Hack Squat Machine", tap "Not tracked - add?": it offers Hack Squat, tap "Use it". A made-up
>   name still saves. Saved > Your own exercises > Edit: renaming one to "Incline DB press" is refused.

> **Dec 28, 2026 (cloud): THE NEXT RELEASE IS ON `dev` AND STAGING, not on prod. No migration, no new packages.** The five tabs, 39 gear
> models, the app icon, and Seth's critique of the lift page (PRs 34 to 47). Why each thing is where it is:
> `docs/design/mocks/five-tabs/README.md`, `docs/design/mocks/gear-models/README.md`. Code map and what was checked: archive, top entry.
> - **NEXT: Seth finishes his critique of the tabs' wording, then "push to main".** Not raised by him yet: Home still says "Browse
>   templates" (Saved everywhere else); "same effort, 1 rep left"; "9 days off" on Muscles; "Plan and what you did". Blocks: leave it
>   alone for now (his words), including its 1RM lines.
> - **Done from the critique:** a lift has three tabs, Graph (top set, sets a week under it, weeks split), Records (`LiftRecords.jsx`, server
>   `weightClimb`), Rep maxes (with the 1RM guess graph). The 1 rep max is the 1RM guess itself, and a logged single is its own 1RM
>   (`setMetrics.js`; guesses that came from a single drop about 3%). 1RM guesses are records nowhere (`getSummary` drops them once).
>   No "Play the climb" (he turned it down).
> - **What's New is written** (`2026-12-five-tabs`, his message word for word: don't tidy it). Set its date to the ship day.
>   Staging: `/profile/whats-new?preview=1`.
> - **Clickable copy for the critique** (private, saved answers from `test`): https://claude.ai/artifact/LQWYsjNCpQUUarLMiVZ9JQ
> - **NOT checked:** a real phone, Safari, real writes from the new pages.
> - **SMOKE (staging):** tap a lift in the middle of the list, then Back (same place, no redraw); drag along its graph; tap records and rep
>   maxes; Muscles, tap one; Blocks > Progress, the big graph, then a lift; Home > This week, each number, then a row; start the next
>   block day from Blocks; start a saved workout; throw the crown in the weight room; swipe through all five tabs; tap the gear on a
>   few machine lifts; Change gear on one of your own exercises.

> **AFTER THAT: THE PHONE APP, THEN THE LOCK SCREEN CARD (planned with Seth Dec 28, 2026).** Read `docs/specs/phone-app.md` first: what is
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
>   People who already installed it: What's New tells them how ("Getting the new icon"); findings in the same README.
> - Then audio logging: `docs/ideas/audio-logging.md` on the same branch. `client/vercel.json` blocks the microphone today.

**PROD BEFORE THAT: THE BIG UPDATE SHIPPED Dec 27, 2026. MERGED TO MAIN `f649d46` (ff, 179 commits), Render prod live.**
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

1. **Phone smoke on prod: the top.** Then the phone app. Waiting on Seth: the ~30 rarer lifts (`docs/specs/missing-lifts.md` section 2, NOT approved: he
   picks). Known and left alone: an assistant's on-plan number counts differently from "Sets done"; wrong muscle guesses for some
   made-up names. When search changes, compare `similarLift` on many names.
2. New user-visible work goes in ONE new What's New entry (`2026-12-five-tabs` shipped Dec 29: start another).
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

`dev` (home branch) is ahead of `main` only by the note that records the Dec 29 push.

| Branch | State | What happens next |
|---|---|---|
| `claude/bold-curie-s6vatv` | Lock screen card + tiny HUD + audio logging idea. Not on `dev`. | Merge it when the phone app starts: see the top. |
| `claude/exciting-galileo-a1sro8` | Draft PR 4: the first version of the same card. All of it is in the branch above. | Close PR 4 when that one lands. |
| `claude/hopeful-archimedes-n3j89l` | PR 25: connector time zone, units, plans, exercise lookup, workout drafts. Has a migration. | Seth decides; staging migrates when it merges. |
| `claude/trusting-bardeen-6dzasc` | Merged (PRs 34 to 54). | Prune from the desktop. |
| Merged or superseded, still on GitHub | `node scripts/prune-branches.mjs` lists them; `claude/laughing-hawking-5jgf10` is 1 old docs commit. | Prune from the desktop, but KEEP `ai-connector-wave` (WorkOS points at its preview). |

## Repo / deploy state (checked Dec 29)

- **`main` = `1a7e2e4`** (Dec 29; before it `f649d46`). Any push to `main` is prod-bound (gate 2).
- **Prod Render** `workout-db` (`srv-d7fsvlhj2pic73bq5rd0`): branch `main`,
  last confirmed live on the Dec 27 push; the Dec 29 deploy still needs a look (top note). Build never migrates. Root dir `server`: it only
  redeploys when `server/` changes.
- **Staging Render** `workout-db-staging` (`srv-d7gnb2vavr4c73ae3pu0`): branch
  `dev`, STAYS there. Its build runs `prisma migrate deploy` (a staging deploy
  is a staging migration). If staging looks stale, check Settings -> Branch.
- **Prod Vercel** `https://workout-db-psi.vercel.app` builds from `main`.
- **Prod migrations: `20261230180000_drop_sets` is waiting.** Before it: Applied and verified Dec 23 ("migrate prod", `scripts/prod-db.mjs`):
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

- **More depth in exercise / muscle group tracking** (Seth, Dec 28: "potentially", for later). Today: 17 muscles, each main or assists
  on a custom exercise. Not scoped: ask him what he wants to see before designing.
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
- **Staging accounts:** `test` / `password` (Seth's smoke login; 73
  workouts, 10 of them "One-arm rows" added Dec 29 for left / right (ids 645-654), 10 "Leg day + drop sets" added Dec 30, a week apart to Dec 29 (ids 655-664: Leg Extensions, Hammer Curls),
  27 of them in two blocks added Dec 23: "Winter Strength" running, "Fall Base
  Builder" ended; 16 week streak); `test123` /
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

**Updated:** December 28, 2026 (cloud: the lift page after Seth's critique, What's New, app icon, phone app plan). Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
