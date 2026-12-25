# TASK wn2-tour-walks-the-app: the What's New tour walks you through the real app

STATUS: LANDED b2d3aaa
MODEL: sonnet            <!-- the builder -->

CONTEXT:
Today each card of the What's New tour shows a drawn picture. Seth, Dec 25: "I
would rather have them walk through the app because you can't tell how slop it
is based off a picture", and "quick, like yo, new arena, over to analytics,
here's all the new stuff, a couple taps, boom boom boom". So the tour opens each
real screen and rides along on it. Base must already contain wn1 (the ghost,
`client/src/lib/tourGhost.js`); if that file is missing, stop.

FILES TO TOUCH:
- `client/src/components/whatsnew/` (`WhatsNewTour.jsx`, `WhatsNewGate.jsx`,
  new files; delete `TourPicture.jsx`)
- `client/src/styles/whats-new-tour.css` (delete `whats-new-tour-pictures.css`)
- `client/src/data/whatsNew.js` (ONLY the `tour` of `2026-12-arena-floor` and the
  `tour` part of the header comment; the hello title and lines stay as they are)
- `client/src/pages/profile/WhatsNewPage.jsx` (start the tour, no longer host it)
- `client/src/pages/AnalyticsPage.jsx` (ONLY a way to arrive on Regular or Blocks
  without saving it)
- `client/src/lib/` (new small tour files only), `server/test/lib/` (their tests)
Do NOT modify anything outside these files.

CHANGE:
1. ONE host. The tour changes page, so it cannot live inside one. `WhatsNewGate`
   (mounted in `Layout`) hosts it; the pop-up on prod, the "Tap through it"
   button and the ghost all start that same tour through a small store in the
   style of `lib/arenaTour.js`. The pop-up opening by itself stays prod-only, and
   never opens by itself on `/log-workout` or `/sessions/<id>`.
2. Hello and the last card stay as they are now: a dialog over the page. Every
   stop between them is a DOCKED card on the real screen: no dark overlay, the
   page behind it scrolls, swipes and takes taps as normal. It is not modal: no
   focus trap, no `aria-modal`, no body scroll lock. Moving to a stop announces
   its title.
3. The docked card: progress dashes and X, title, one line, the slop row, Back
   and Next/Skip. On a phone it sits above the bottom nav, full width, and is at
   most 230px tall at 375x812. The page gets enough bottom room that its last
   content scrolls clear of it. On a computer it is about 24rem wide in the
   bottom right. On the `arrange` stop the edit bar owns the bottom, so the card
   goes to the top. A small button folds it to one thin bar (title + unfold), so
   the screen can be looked at. It never covers the nav or the edit bar.
4. A stop has `beats`: `[{ to, state?, line }]`, one or more. Next goes to the
   next beat, then to the next stop; Back undoes that. The slop row belongs to the
   stop and shows on every beat. Scoring moves on to the next STOP, as now
   (`REACT_MS`, `SETTLE_MS`, the late-tap guard stay).
5. Stops, in this order. Ids are a stored contract: do not rename them. Words
   exactly as written:
   - `flow`, arenaOnly, "Yo, new arena"
     - `/`: "Every tab is a room in it now. Swipe around, it's all there."
     - `/sessions`: "History is the stands. Every workout puts more people in them."
   - `analytics`, "Over to Analytics"
     - Strength, Regular: "One green number per lift: what you actually gained."
     - Exercises: "Every lift you do, best gains first. Tap one."
     - Muscles: "What you've been hitting, and what you've been skipping."
   - `blocks`, "Blocks got their own page"
     - Blocks: "You against the plan. And a deload can't wreck your regular trends anymore."
   - `search`, "Some things changed too"
     - `/templates`: "Search finds the lift even if you butcher it. Plus 66 new ones."
       This beat also has a "Try the search" button.
   - `ai`, "Bring your own AI"
     - `/profile/ai`: "Coach chat is gone. Hook up Claude or ChatGPT and it reads your training, drafts blocks and fixes typos."
   - `arrange`, "Oh, and you can edit screens"
     - `/` in edit mode: "Drag stuff, hide stuff. It's your page, go nuts."
6. "Try the search" opens the REAL `ExercisePicker`. Picking or closing just
   shuts it and brings the docked card back; the docked card is out of the way
   while it is open. The tour must never create a workout, template, block or
   exercise, so the picker's add-to-library path is not offered.
7. Edit mode is reached with the existing `{ state: { editLayout: true } }`
   (`useLayoutEdit`). What they change there is really saved: that is the point.
   Leaving the stop leaves edit mode.
8. Showing Regular or Blocks for the tour never changes the choice the person
   saved (`analyticsScopePref.js`). The `blocks` stop is left out for someone who
   has never started a block, as `flow` is on Classic. Dashes count only the
   stops shown.
9. If the person wanders to another page the card stays with them, and Next still
   goes on. Navigate through `useGuardedNav` so a live workout's typed sets are
   kept. When the tour ends or is closed, go back to the page it started on,
   unless they wandered off by themselves. Reload = the tour is over; the
   existing draft and ghost rules apply.
10. Existing behaviour that stays: drafts, sending, `onClose(helped)` and ghost
    rules, Escape closes, the `ignoreLateTap` guard, reduced motion. The full view
    of the arena (`setArenaTour`) must not swallow or hide the docked card.
    Tokens only; all 5 palettes, light and dark, Arena and Classic.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run test:unit` green from `server/`, with new tests for the step order as a
  pure function (no imports, run like `slopCheck.test.js`): 6 stops / 9 beats with
  Arena and blocks; 5 stops without Arena; 5 without blocks; Next and Back across a
  beat and across a stop; scoring on beat 1 of `analytics` lands on `blocks`.
- `npm run build` clean from `client/` with `VITE_API_URL=http://localhost:3000` set.
- `node scripts/check-hex.mjs` reports nothing new.
- `grep -rn "TourPicture\|wn-pic" client/src` finds nothing.
- State matrix, saying where each is handled: idle; live workout running; edit
  mode on; search open with the keyboard up; arena full view; Classic; phone on
  its side; computer width; reduced motion; new account with no workouts.

STOP CONDITION (standing footer - keep verbatim in every block):
Stop when the acceptance criteria are met. If a criterion cannot be met,
stop and explain why instead of guessing.
- Before stopping, run every lane this block allows and give the delivery
  report as your final message (worktree path; files touched; verbatim test
  output; each acceptance criterion with the evidence that proved it; any
  deviations from this block, with reasons).
- Do NOT commit, push, or touch git in any way - leave the working tree
  for review.
- Do NOT edit docs/HANDOFF.md, AGENTS.md, CLAUDE.md, this task file, or
  anything under docs/tasks/ - state is the reviewer's job.
- Do NOT add dependencies or refactor unrelated code.
- Do NOT start another task file when done - end your turn.
