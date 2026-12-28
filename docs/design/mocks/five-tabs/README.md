# Five tabs: Home | Analytics | Blocks | Workouts | Profile (proposal, round 3, Dec 28, 2026)

**Status: a preview for Seth, waiting for his yes. Nothing in the app changed.**
Preview (private): https://claude.ai/artifact/GJFqn379sjXrRJU4MvxAAd
It is the real client on saved answers from the staging `test` account, clock held at Dec 28, 2026.
Nothing saves. The sunshine photo is left out on purpose.

![Round 3](five-tabs.webp)

Round 1 (Lifts | Muscles | Training) was turned down: blocks were squeezed in with History and Library. Round 2 (`5c2b12d`) got the
direction right; Seth then asked for the graphs back in the rows, the lift's tabs under its model with no second model, smoother
moves, block analytics out in the open, a visible block switch, and the 7 days on Home. That is round 3.
History + Library in one tab is agreed.

## What goes where

| Tab | Holds | Room |
|---|---|---|
| Home | Start, next in block, This week (7 days, trained ones lit and tappable; tap a number, then a row, to land on that exact thing) | the bowl |
| Analytics (`/analytics`) | **Lifts** (Strength + Exercises), **Muscles** (`?view=muscles`), **Blocks** (`?view=blocks&block=`) | the bowl: gear, the figure in a mirror, or a stack of plates a week |
| Blocks (`/blocks`) | next day with "beat last time", How it is going (goes to Analytics > Blocks), every week, other blocks, New / Import | the weight room |
| Workouts (`/sessions`) | History (block workouts too), Saved (`?show=saved`) with how each lift went against the plan | the stands |

## Lifts

- **List:** Going up / Slipping / Holding steady / Not in the last N weeks. A row is its gear, name, top set, small graph, one number.
  Five a group, then "more". One line of controls: weeks, Block workouts switch, find.
- **One lift** (`?exercise=`) fits on one screen: the room is a little shorter (46svh), then number, four tabs, one panel.
  Graph | Records | Rep maxes | Sets a week. A tap on a record or a rep max loads **the model already standing there** and the board says it.
- **In a block** (`?view=blocks&lift=`) the same page: Plan and you | What's next | Each week.

## The moves

- A lift grows out of its row (name, set, number, graph, gear) and goes back into it: the browser's View Transitions, in
  `morph.js`. The list stays mounted, so Back finds the same scroll and open groups. No support, or reduced motion: it just changes.
- Tabs and views come in from the side you tapped toward (`slideIn.js`). Anything that opens grows (`Reveal.jsx`).

## Known gaps if this is built

- Custom exercises have no home yet: a "Yours" line in Lifts, or Find. Their edit cards still have to move from Library.
- Old addresses need redirects: `/analytics?view=strength|exercises|execution`, `?scope=`, and `/templates`.
- "Edit Analytics" is not in here; the stored section ids in `screenLayout.js` need a plan.
- Copy that still says History, Library or Analytics (Profile > Layout, a finished one-time workout, the block page).
- Not drawn: Blocks with no block running, and a brand new account.
- On short screens (under about 670 px of page) a panel can still need a small scroll.
- Checked in Chromium only: phone sizes 360 to 412 px, desktop, Champ dark and light, Chill, Crimson, Iron, reduced motion.
  Not on a real phone or in Safari.

## Rebuild it

1. Copy `client/` at `0f507b6`, then `git apply five-tabs.prototype.diff` inside the copy (paths start at `client/`).
2. `PREVIEW_LOGIN=... PREVIEW_PASSWORD=... node record.mjs` writes `fixtures.json` (not in git: test data, 900 KB);
   put it in `src/preview/`.
3. `npx vite build`, then `node shot.cjs <outdir> name=/path` for pictures.
