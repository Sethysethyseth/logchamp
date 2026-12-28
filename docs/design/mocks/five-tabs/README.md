# Five tabs: Home | Analytics | Blocks | Workouts | Profile (proposal, round 2, Dec 28, 2026)

**Status: a preview for Seth. He likes the direction; the calm Analytics is what he is judging now. Nothing in the app changed.**
Preview (private): https://claude.ai/artifact/GJFqn379sjXrRJU4MvxAAd
It is the real client on saved answers from the staging `test` account, clock held at Dec 28, 2026.
Nothing saves. The sunshine photo is left out on purpose.

![Round 2](five-tabs.webp)

Round 1 (Lifts | Muscles | Training) was turned down: blocks were squeezed into Training next to History and Library, and had
an analytics page of their own in there. It is in git at `5542ede`. History + Library in one tab is agreed either way.

## What goes where

| Tab | Holds | Room |
|---|---|---|
| Home | Start, next in block, This week (tap a number, then a row, to land on that exact thing) | the bowl |
| Analytics (`/analytics`) | **Lifts** (Strength + Exercises) and **Muscles** (`?view=muscles`), switch in the glance too | the bowl: gear, or the figure in a mirror |
| Blocks (`/blocks`) | next day with "beat last time", Plan vs. done (`/blocks/plan`), every week, other blocks, New / Import | the weight room, block weeks on the board |
| Workouts (`/sessions`) | History (block workouts too), Saved (`?show=saved`) with how each lift went against the plan | the stands |

## How Lifts stays calm

Strength + Exercises is not one pile: the list only says which lift is moving, and one lift is its own page.

- **List:** grouped Going up / Slipping / Holding steady / Not in the last N weeks. A row is a picture, a name, the top set and one
  number. No charts, boxes, tiles or sort buttons. Five rows a group, then "8 more".
- **Lift page** (`?exercise=`): its gear lands on the platform; the numbers and one chart under it; then three closed lines that
  already say the answer (Records, What to load, Sets a week). Back puts the list where it was.
- **Controls:** one quiet line, "Last 4 weeks". The week buttons and the Block workouts switch are behind it. Find is a magnifier.
- **Muscles** is the same: one bar a row, a tap opens its weeks; Balance, Week by week and Effort logged are closed lines.

## Known gaps if this is built

- Custom exercises have no home yet: a "Yours" line in Lifts, or Find. Their edit cards still have to move from Library.
- Old addresses need redirects: `/analytics?view=strength|exercises|execution`, `?block=`, `?scope=`, and `/templates`.
- "Edit Analytics" is not in here; the stored section ids in `screenLayout.js` need a plan.
- Copy that still says History, Library or Analytics (Profile > Layout, a finished one-time workout, the block page).
- Not drawn: Blocks with no block running, and a brand new account.
- Checked in Chromium only: phone, 360 px, desktop, light and dark on Champ. Not on a real phone, Safari or the other palettes.

## Rebuild it

1. Copy `client/` at `0f507b6`, then `git apply five-tabs.prototype.diff` inside the copy (paths start at `client/`).
2. `PREVIEW_LOGIN=... PREVIEW_PASSWORD=... node record.mjs` writes `fixtures.json` (not in git: test data, 900 KB);
   put it in `src/preview/`.
3. `npx vite build`, then `node shot.cjs <outdir> name=/path` for pictures.
