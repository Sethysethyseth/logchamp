# HANDOFF - current state

> **Dec 31, 2026 (cloud): THE NEXT RELEASE IS READY ON `dev`. TWO STEPS LEFT, ON A DESKTOP WITH `C:\dev\secrets`:**
> 1. Seth says **"migrate prod"**: `node scripts/prod-db.mjs status`, then `apply 20261230180000_drop_sets` (one nullable column, `WorkoutSet.drops`).
> 2. Seth says **"push to main"**. Change `date` of the top entry in `client/src/data/whatsNew.js` to that day first if it is not Dec 31.
> - **In it:** drop sets, Analytics weeks always showing, the lift graph's label, animations on switching (archive, top entry), What's New written
>   (Seth let Claude write the hello), and the "LeBron is gone" note: throw it any way, or leave it 7 seconds, and its pixels turn into the dunk,
>   hold, and crumble (`dunkPixels.js`; reduced motion: it just goes). Seth saw the film and said ship it.
> - **Seth signed off on staging Dec 31.** Pre-main review (subagent): PASS WITH FIXES.
>   Fixed the same day, replayed in a browser on a local database: Finish could lose a new set's drops; opening another drop set's Edit lost what was
>   just typed; a bodyweight drop vanished (weight 0 counts now); offline drops looked erased; "+ Add set" pointed the button at the old set; no 11th drop.
> - **Left from that review, small:** no rest timer on a lift while a drop set is left open; "Add RIR" at Finish folds the card on the first digit; the
>   finished workout's Reps total leaves drops out while Volume has them; the assistant's training summary does not say sets include drops.
> - **Deploy order:** wait for Render to be live on the new code before trying drop sets (Vercel is faster; the old server refuses drops).
> - **The dunk is a press photo made small, in a PUBLIC repo**, like the sunshine. Seth was told; swap or remove any time (`dunk-pixels.png`).
> - **SMOKE on prod after:** log a drop set, reload; Analytics 8w, 12w; press the sunshine, Hide LeBron, throw the note.

> **BEING BUILT: the lock screen card and voice logging.** Start at "Pick up here" in `docs/specs/voice-logging.md`. The Android test app is
> `phone-lab/` (its README: how Seth installs it, no computer or store). It is not the real app and never talks to our server.
> - **Proved Dec 31 on a locked Android 16 phone in the cloud:** the card's buttons work and Android opens the mic, without unlocking.
>   Real speech has not gone through it: the cloud phone cannot be given sound.
> - **The goal is 95% right.** A second pass (`phone-lab/www/understand.js`) corrects what the listener heard. On sealed computer voices, the best pair
>   of listeners: 98% quiet, 92% gym noise, 81% loud. Not measured with a real person.
> - **Waiting on Seth:** install it on his Pixel, say about 30 sets in his gym, tap "Send results".

> **ON PROD: `main` = `1a7e2e4`, shipped Dec 29** (five tabs, gear models, new icon, left / right on the lift page, the search line). Vercel is
> live on it. Render's deploy of it was never confirmed: Seth, Render > `workout-db` > Events should say live on `1a7e2e4`.
> - **Seth's phone smoke on prod is still open:** "Smoke on PROD" below. The notes for each piece: archive, top entry.
> - **Wording he has not raised yet:** Home still says "Browse templates" (Saved everywhere else); "same effort, 1 rep left"; "9 days off" on
>   Muscles; "Plan and what you did". Blocks: leave it alone for now (his words), including its 1RM lines.
> - **Offered, not decided:** the left / right gap in the Lifts list. Turned down: new records by arm on Home, "Play the climb".
> - **Known:** in a superset, logging both lefts and then the SECOND right first can still pair it with the first left.

> **AFTER THAT: THE PHONE APP, THEN THE LOCK SCREEN CARD (planned with Seth Dec 28, 2026).** Read `docs/specs/phone-app.md` first: what is
> decided, what is not, the steps for Android and Apple.
> - **Capacitor: yes (Seth, Dec 31).** GitHub builds the app, so neither his computer nor a Mac is needed.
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

1. **The top note, in its order** (smoke, What's New, "migrate prod", "push to main"). Then the phone app. Waiting on Seth: the ~30 rarer lifts (`docs/specs/missing-lifts.md` section 2, NOT approved: he
   picks). Known and left alone: an assistant's on-plan number counts differently from "Sets done"; wrong muscle guesses for some
   made-up names. When search changes, compare `similarLift` on many names.
2. New user-visible work goes in ONE new What's New entry, not written yet (`2026-12-five-tabs` shipped Dec 29).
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

- **From the Dec 29 release:** remove the old LogChamp icon, add it again. Tap a lift in the middle of the list, then Back (same place, no
  redraw). A one-arm lift: Graph > Left and right; Records and Rep maxes switch sides. The same lift with Repeat last on: log 2 sets, delete the
  right of set 2, log set 3, tap away: set 2 has only its left. Search for a lift, open it, Back: the search is still there. In a workout type
  "Hack Squat Machine", "Not tracked - add?": it offers Hack Squat. Blocks > Progress, the big graph, then a lift; start the next block day from
  Blocks. Swipe through all five tabs; tap the gear on a few machine lifts.
- Open the app cold: the crown loader holds until the server answers, the
  crown can be grabbed on the first try, a tap elsewhere skips, then login
  (installed Android app especially). This was Seth's bug on his Pixel; tested
  only on an emulated phone and the staging link.
- What's New pops up once (prod only): read it, close it, press the sunshine, rate a page, check `/dev/feedback`. Arena is the look on a fresh device.
- Dec 2 security pass: change password on one device -> the other is signed out.

## Open branches (work NOT on main) - verified Dec 31 from git

`dev` (home branch) is ahead of `main` by the release in the top note.

| Branch | State | What happens next |
|---|---|---|
| `claude/bold-curie-s6vatv` | Lock screen card + tiny HUD + audio logging idea. Not on `dev`. | Merge it when the phone app starts: see the top. |
| `claude/exciting-galileo-a1sro8` | Draft PR 4: the first version of the same card. All of it is in the branch above. | Close PR 4 when that one lands. |
| `claude/hopeful-archimedes-n3j89l` | PR 25: connector time zone, units, plans, exercise lookup, workout drafts. Has a migration. | Seth decides; staging migrates when it merges. |
| `claude/trusting-bardeen-6dzasc` | Merged (PRs 34 to 59). | Prune from the desktop. |
| Merged or superseded, still on GitHub | `node scripts/prune-branches.mjs` lists them; `claude/laughing-hawking-5jgf10` is 1 old docs commit. | Prune from the desktop, but KEEP `ai-connector-wave` (WorkOS points at its preview). |

## Repo / deploy state (checked Dec 31)

- **`main` = `1a7e2e4`** (Dec 29; before it `f649d46`). Any push to `main` is prod-bound (gate 2).
- **Prod Render** `workout-db` (`srv-d7fsvlhj2pic73bq5rd0`): branch `main`,
  last confirmed live on the Dec 27 push; the Dec 29 deploy still needs a look (top note). Build never migrates. Root dir `server`: it only
  redeploys when `server/` changes.
- **Staging Render** `workout-db-staging` (`srv-d7gnb2vavr4c73ae3pu0`): branch
  `dev`, STAYS there. Its build runs `prisma migrate deploy` (a staging deploy
  is a staging migration, so a cloud session can do one: after "migrate staging", merge the PR; done Dec 30). If staging looks stale, check Settings -> Branch.
- **Prod Vercel** `https://workout-db-psi.vercel.app` builds from `main`.
- **Prod migrations: `20261230180000_drop_sets` is waiting.** Before it, applied and verified Dec 23 ("migrate prod", `scripts/prod-db.mjs`):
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
  JWT_SECRET for the unit lane. Timing animations: fetch each answer once and replay it with a fixed delay
  (several pages at once on staging are too slow and look like missing animations). Also REFERENCE "Cloud smoke rig".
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
- **Desktop test rig (`Sethj`):** REFERENCE, "Desktop test rig".
- **Desktop Node:** 22 in `C:\Program Files\nodejs`. Stale
  `.git/worktrees/merge-main*` dirs print `Permission denied`: harmless.
- **`claudefiledrop/`**: old smoke drops; deleting them is Seth's call.
- **Staging WorkOS External Sign-in URI** is pinned to the
  `ai-connector-wave` Vercel preview host, so that branch must stay.
- **Layout lesson:** a layout change is not checked until
  `documentElement.scrollWidth` equals the screen width under a PHONE
  device profile.

**Updated:** December 31, 2026 (cloud: drop sets, Analytics weeks, graph label, animations on switching). Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
