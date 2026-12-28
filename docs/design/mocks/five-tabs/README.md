# Five tabs: Home | Analytics | Blocks | Workouts | Profile (built Dec 28, 2026, from round 5)

**Status: BUILT in the app Dec 28, 2026 (Seth: "start building"). This page is the why; the code is the truth now.**
The preview it was built from (private): https://claude.ai/artifact/GJFqn379sjXrRJU4MvxAAd
It is the real client on saved answers from the staging `test` account, clock held at Dec 28, 2026.
Nothing saves. The sunshine photo is left out on purpose.

![Round 5](five-tabs.webp)

Round 1 (Lifts | Muscles | Training) was turned down: blocks were squeezed in with History and Library. Round 2 (`5c2b12d`) got the
direction right. Round 3 (`2892a24`) put graphs back in the rows, a lift on one screen, smooth moves, the 7 days on Home; Seth said
Analytics "is looking good". Round 4 is his next ask: block progress lives in the Blocks tab, in the weight room instead of the
arena, with the whole block as one graph on top of the lift by lift ones.
Round 5: What's next and Each week are pictures you can tap, not text and a table; a weight stack shows what you added.
History + Library in one tab is agreed.

**Owed to Seth: he wants to critique some of the Analytics wording. Remind him.**

## What goes where

| Tab | Holds | Room |
|---|---|---|
| Home | Start, next in block, This week (7 days, trained ones lit and tappable; tap a number, then a row, to land on that exact thing) | the bowl |
| Analytics (`/analytics`) | **Lifts** (Strength + Exercises) with the Block workouts switch, **Muscles** (`?view=muscles`) | the bowl: gear, or the figure in a mirror |
| Blocks (`/blocks`) | **Up next**: the next day, beat last time, Start, the whole plan, other blocks, New / Import. **Progress** (`?view=progress&block=`): whole block graph, then every lift Ahead / On plan / Behind | the weight room, with real gear on its mat |
| Workouts (`/sessions`) | History (block workouts too), Saved (`?show=saved`) with how each lift went against the plan | the stands |

## Lifts

- **List:** Going up / Slipping / Holding steady / Not in the last N weeks. A row is its gear, name, top set, small graph, one number.
  Five a group, then "more". One line of controls: weeks, Block workouts switch, find.
- **One lift** (`?exercise=`) fits on one screen: the room is a little shorter (46svh), then number, three tabs, one panel.
  A tap on a record or a rep max loads **the model already standing there**, and the board and the big number say it.
  - Graph: the top set, with sets a week as bars under it on the same dates. A line between weeks; the week you tap lights up.
  - Records: Heaviest and Most reps, then the climb, one step for each time the heaviest went up (`weightClimb` from the server).
  - Rep maxes: the bars, or the 1RM guess over time. The 1 IS that guess. A 1RM guess is never a record (Seth, Dec 28).

## Blocks > Progress

- **Whole block** (`blockOverall.js`): every lift counts the same. A week is how far the lifts are above where the plan set them in
  week 1, in percent. Solid = you, dashed = the plan, shaded = our guess (from the forecasts the server already sends), small bars =
  what we guessed before each week. A half-logged week goes by how the logged lifts did against their own plan, is drawn as a hollow
  dot, and says "so far, 3 of 11 lifts". Under each week are its training days. No server work needed.
- Open it (`&lift=all`): Graph (tap a week) | Days | Numbers. A stack of plates a week stands on the mat.
- **One lift** (`&lift=<key>`), three pictures of the same weeks. Tap a week in any of them and that week's set is on the bar and the board.
  - Graph: you, the plan, our guess. What's next: the end of that graph up close, "1RM 321 to ~327 in week 5", with the set to go for
    under each coming week (it loads the next one). Gone once a block has ended.
  - Each week (`Stairs.jsx`): top sets as stairs. Solid = lifted, dashed = planned.
- **Weight stacks** (`gear.js` in the diff: `stack`, `gained`): small add-ons on top so every 2.5 lb shows (it was every 10), and what you
  added since the first week, or since the start of the weeks shown in Analytics, stands a shade brighter and comes up as the stack settles.
- **The room** (`rackLayer` in `arenaEngine.js`): the weight room's own bar is no longer painted into its picture. What stands there is
  published as the `rack` fact, drops in, turns under a finger and does a rep on a tap, like the arena's. In Up next, tapping a lift sets it up.
  On a short stage its board comes down so the crown is never cut (`hallDrop`).

## The moves

- A lift grows out of its row (name, set, number, graph, gear) and goes back into it: the browser's View Transitions, in
  `morph.js` + `useOpenLift.js`. The list stays mounted, so Back finds the same scroll and open groups. No support, or reduced
  motion: it just changes.
- Tabs and views come in from the side you tapped toward (`slideIn.js`). Anything that opens grows (`Reveal.jsx`).

## Known gaps

- Settled in the build: custom exercises live in Workouts > Saved, old addresses go on to their new place, no running block and a
  brand new account are drawn, "Edit Analytics" is gone (`resolveAnalyticsLayout` in `screenLayout.js` is still there, unused by a page).
- On short screens (under about 670 px of page) a panel can still need a small scroll.
- Checked in Chromium only: phone sizes 360 to 412 px, desktop, Champ dark and light, Chill, Crimson, Iron, reduced motion.
  Not on a real phone or in Safari.

## Rebuild it

1. Copy `client/` at `0f507b6`, then `git apply five-tabs.prototype.diff` inside the copy (paths start at `client/`).
2. `PREVIEW_LOGIN=... PREVIEW_PASSWORD=... node record.mjs` writes `fixtures.json` (not in git: test data, 900 KB);
   put it in `src/preview/`.
3. `npx vite build`, then `node shot.cjs <outdir> name=/path` for pictures.
