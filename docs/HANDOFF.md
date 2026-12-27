# HANDOFF - current state

**START HERE (next agent): finish the Dec 26 wave with Seth, then ship.**
1. **The sunshine replaced the What's New tour** (Seth, Dec 26). On `dev`, and it STAYS: he said
   trash it, then changed his mind the same night. The picture is an edited photo of LeBron James and this repo is
   PUBLIC; he calls it temporary. The tour's files are unhooked but still here (`WhatsNewTour.jsx`, `TourGhost.jsx`,
   `TourRestart.jsx`, `lib/tourSteps.js`, `lib/useTourHaunted.js`, the `tour` block in `whatsNew.js`): delete on his OK.
2. **Out with agents (three, report-only):** basics that work on `main` but got lost on `dev`. Seth wants an itemized
   list with screenshots or videos; new `dev` features do not belong in it. The crown work has LANDED (note below).
   Ask him: had he moved the Start card down Home when the finish crown went missing?
3. **Then the Analytics tabs:** `/analytics`, scroll down, tap the four tabs from there. Is this what he meant by
   "like Mississippi Muscle"? Do the tabs need to START higher (four number tiles sit above them)? Where should
   Regular / Blocks / Everything and the week buttons go? That last one is his "another problem": agree a design
   before building. Code: `AnalyticsPage.jsx` (`LayoutViewTabs`), `lib/pinnedTabs.js`.
4. **Then he says "push to main".** Before it: set the release `date` in `whatsNew.js` to the day it ships; he adds
   `VITE_FEEDBACK_REVIEWER_EMAILS` on Vercel (Production; confirmed missing Dec 25, so Dev feedback is hidden there)
   and checks `FEEDBACK_REVIEWER_EMAILS` on Render prod; he decides on PR 25 (connector). The pre-main review is a PASS up to
   `ab5e311`; everything after it has NOT had that review. Prod's database is ready (checked Dec 25).
   Never open the files in `C:\dev\secrets`; `node scripts/prod-db.mjs` reads them.
5. **For the pre-main review (Seth's ask, Dec 26):** check that this wave's code is dynamic, not hardcoded, and does
   not break at the edges: no data, long names, slow or failed requests, small screens, a second release after this one.

> **Dec 26, 2026 (desktop): the sunshine.** No migration. A cut-out in the top left of every page (it scrolls away with the page) except the
> logging ones (`SlopSun.jsx`, `styles/slop-sun.css`, `assets/sunshine.webp`): press it, rate the page you are on
> 1 (straight slop) to 10 (wicked), type a note, send. THE SCALE TURNED ROUND: 10 used to be the slop end, so rows
> now start "Rating " and old "Slop check " test rows are left out of the `/dev/feedback` averages (`lib/slopCheck.js`).
> The pop-up (`UpdateHello.jsx`) is his message word for word (`hello` in `whatsNew.js`), then the bullets. By
> itself only on prod; on staging `/profile/whats-new?preview=1`, "Show me the card".
> His head can be thrown (`useCrownThrow` with `threshold`, so a tap still opens the meter). Swipe the open meter and it
> breaks into his colours and flies back into his head (`scatterBar` `picture` / `into`) to a soft tune
> (`lib/sunshineTune.js`; an original, because "You Are My Sunshine" is under copyright). "Hide LeBron" sends him down
> the drain into Profile (`suckIntoProfile.js`); Profile > Help then shows his picture; tap it and he is back (`lib/sunshine.js`, per device and release).
> Critiques are rows in the `Feedback` table, category `Slop`, read on `/dev/feedback` by reviewers only.
> Checked in a phone-size browser: rating sent and stored, open, swipe, throw, hide, bring back, Classic, light, dark, two other palettes, desktop.
> NOT checked: a real phone, how the tune sounds, the phone keyboard over the note box, a failed send.
> New rule in AGENTS.md: wherever there is a crown, you can throw it.
> The Dec 25 tour notes: archive, top entry.

> **Dec 26, 2026 (desktop): pre-main review, data and server slice.** No blockers, no migration. Fixed, most of them on `main` too:
> two sets saved in one round trip both save (server takes the next free place, `createSetForSession`); weekly averages no
> longer divide by an extra week when a range crosses the fall clock change (`CLOCK_SLACK_MS`); a failed 20 s refresh keeps
> the running workout; a blocked or broken saved layout no longer changes on every read; 61.25 stays 61.25; days are counted
> as calendar days (`daysBefore`). LEFT: `/sessions/mine` repeats the lift name per set and is polled every 20 s (about
> 1.2 MB at 600 workouts); worth a lighter query later.

> **Dec 26, 2026 (desktop): pre-main review, sunshine and feedback slice.** No blockers, no migration. Fixed: what is typed in the
> meter is kept on the device (`slop-draft`, never sent by itself); a failed one waits in a list (`slop-waiting`), so a second
> critique cannot replace it, and changing or clearing the note withdraws it (`lib/slopDraft.js`); the meter closes when a
> workout opens; Classic between 720 and 820 px starts the page below him; no dead picture in Profile once `hello` is gone.
> When the tour files are deleted, keep `lib/tourGhost.js` (`isGhostRoute`) and `whats-new-tour.css` (the score row).

> **Dec 26, 2026 (desktop): five things back from `main` (Seth: "Do all five").** No migration. Execution under Regular says
> the block is left out and offers "Count everything"; a mouse held on the arena looks closer (touch still pinches);
> Analytics numbers roll after a swipe too (the swipe picture shows them at zero, `data-count-from`); the Muscles board
> turns between the top muscle and who is due (5+ days, `dueLines`; reduced motion keeps the first; it counts what the
> view counts, so Regular ignores block workouts); Home's week card has Sets again. Checked in phone, 320px and
> desktop browsers. NOT checked: a real phone.

> **Dec 26, 2026 (desktop): crowns.** No migration. Login wears the same crown as Home's board (`PixelCrown art="board"`,
> one grid in `room/pix.js`). Every crown can be picked up and thrown: boards on all five tabs, the logger strip, Profile's
> shelf, Home's title, the desktop nav, Classic's wordmark, the saved stamp, the AI wait. Anything that can be thrown
> carries `data-throw`, which tab swipe, arena pull and card drag leave alone. Crowns painted in a room: `arena.crowns()`.
> NOT throwable, his call: the 5px crowned fans, the constellation, crown rain, the login-to-Home walk, Classic's backdrop.
> The finish crown was never lost in code: it landed off screen when Home's Start card sits low (only `dev` can move it).
> Now it lands on the arena board, and Classic scrolls to the card. Also back from `main`: while the board reads
> SAVED the house lights go past full and its crown turns white (`SAVED_POWER`, `lit`; lost in the 3D rewrite, f27abfa). NOT checked: a real phone, Safari, finishing a
> block's workout, the History cat, hold-to-drag on Home cards.

**New to try, on a phone:** throw every crown you see; finish a workout with the Start card moved low; scroll down Analytics and tap through its four tabs from there; put a second finger down half
way through a tab swipe and an arena pull; type a made-up exercise name and tap Done (it must not save); delete a right side, then + Add set.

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

1. **START HERE at the top, then ship it** (item 2). No word yet = item 4, or the ~30 rarer lifts
   (`docs/specs/missing-lifts.md` section 2, NOT approved: he picks). Known and left alone: an assistant's
   on-plan number counts differently from "Sets done"; wrong muscle guesses for some made-up names.
   The Exercises wave (se1-se10) is all on `dev` and staging; how each part works:
   archive, the December 22 entries. Lift names stay as they are (Seth). When search changes, compare
   `similarLift` on many names. Open: a heavier assisted dip or pull-up reads as progress
   though the number is help; told Seth Dec 22, not asked for.
2. **The big update** (only when Seth says "push to main"). Before it:
   - his staging smoke of Block Lens (checklist: HANDOFF-ARCHIVE, "ARCHIVED
     December 5, 2026 (desktop session, dev merge)"), not confirmed yet;
   - a real date on the unreleased What's New entry (`whatsNew.js`:
     `2026-12-arena-floor`); new user-visible work goes into it.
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
- What's New pops up once (prod only): read it, close it, press the sunshine, rate a page, check `/dev/feedback`. Arena is the look on a fresh device.
- Dec 2 security pass: change password on one device -> the other is signed out.

## Open branches (work NOT on main) - verified Dec 23 from git

| Branch | State | What happens next |
|---|---|---|
| `dev` | **Integration branch + GitHub default.** Block Lens wave, on-page editors, UI refresh 1 + 2, Exercises wave, Block analytics, assistant set fixes, tab changes + growing stands. Four migrations (se4 rows, se8 column, se10 rows, AI set changes), on staging and prod. `main` is behind it, so shipping is a fast-forward. | `push-to-main` only on Seth's word (one big update). |
| `claude/exciting-galileo-a1sro8` | PARKED Dec 21 (Seth): lock screen workout card - idea, spec, tappable preview. Docs only. Draft PR 4 into `dev`. | Seth's notes on the design; do not merge yet. |
| `se6-gear-models`, `se8-gear-pick`, `se9-search`, `se10-everyday-lifts`, `claude/fervent-edison-4ikq8z`, `bl6-block-views`, `ai-set-fixes`, `claude/sweet-meitner-wx80ze`, `claude/magical-pasteur-5ofge9`, `claude/vibrant-planck-wb5y3c` | Merged. | Prune from the desktop once idle, with the `worktree-agent-*` worktrees (wn1's delivery is on `dev`). |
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

**Updated:** December 26, 2026 (desktop `Sethy`, the sunshine and the crowns).
Before that: December 25 (`Sethy` computer set up; the tour).
Older logs: archive, top entry.

**Rule:** rewritten at the end of every working session that changes
state, on the branch that session works on; kept CAPPED (~200 lines).
Aged notes move VERBATIM to `docs/HANDOFF-ARCHIVE.md`, newest first. The
"Open branches" table is the cross-branch index - a session that leaves
work unmerged adds or updates its row. If this file's date is > ~2 weeks
old, verify from git + Render before trusting it.
