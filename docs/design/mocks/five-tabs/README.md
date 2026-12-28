# Five tabs: Home | Lifts | Muscles | Training | Profile (proposal, Dec 28, 2026)

**Status: a preview for Seth, not approved, nothing in the app changed.**
Preview (private): https://claude.ai/artifact/GJFqn379sjXrRJU4MvxAAd
It is the real client on saved answers from the staging `test` account, clock held at Dec 28, 2026.
Nothing saves. The sunshine photo is left out on purpose.

![The five tabs](five-tabs.webp)

## What goes where

| Tab | Holds | Room |
|---|---|---|
| Home | Start, next in block, This week | the bowl |
| Lifts (`/analytics`) | Strength + Exercises as one list; tap a lift for everything; your own exercises | the bowl, gear on the platform |
| Muscles (`/muscles`) | volume, waiting longest, balance, data quality; always counts every workout | the weight room, with the figure in its mirror (tap a muscle) |
| Training (`/sessions`) | next workout with "beat last time", then Done (was History) / Plans (was Library) | the stands, block weeks on the board |
| Plan vs. done (`/training/plan`) | was Blocks + Execution; opened from Training and the block page | - |

- Regular / Blocks / Everything is gone. Lifts keeps one switch, "Block workouts": light block bench drags a bench trend.
- This week: tap Records, Sets or Workouts and the rows open under it. A row goes to the exact thing: that record inside
  that lift (`?exercise=&pr=`), that muscle open and lit (`/muscles?muscle=`), that workout. The landing spot flashes.
- Beat last time, Highlights and Recent workouts leave Home by default (still in Edit Home).

## Known gaps if this is built

- Custom exercises on Lifts are a line of names here: the edit cards still have to move over from Library.
- Old addresses need redirects: `/analytics?view=...`, `?block=`, `?scope=`, and `/templates`.
- "Edit Analytics" is not in Lifts or Muscles; the stored section ids in `screenLayout.js` need a plan.
- Copy that still says History, Library or Analytics (Profile > Layout, a finished one-time workout, the block page).
- Profile has a page called Training too (units, rest timer): one of them needs another name.
- Checked in Chromium only: phone, 360 px, desktop, light and dark on Champ. Not on a real phone, Safari or the other palettes.

## Rebuild it

1. Copy `client/` at `0f507b6`, then `git apply five-tabs.prototype.diff` inside the copy (paths start at `client/`).
2. `PREVIEW_LOGIN=... PREVIEW_PASSWORD=... node record.mjs` writes `fixtures.json` (not in git: test data, 900 KB);
   put it in `src/preview/`.
3. `npx vite build`, then `node shot.cjs <outdir> name=/path` for pictures.
