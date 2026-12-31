# Drop sets (built Dec 30, 2026)

**Status: BUILT, on `dev` since Dec 30, 2026 (PR 54). Prod still needs its migration. This page is the why; the code is the truth.**
Preview (private): https://claude.ai/artifact/JXMABWKDU5Pp4U1DvjtcD5
It is the real client and the real analytics engine on twelve made-up leg days, most ending in a drop set. Nothing saves. The
sunshine photo is left out on purpose.

![Log it, end it, see it improve](drop-sets.webp)

Seth's ask: an option at the top with the other ones; when on, a small icon at the top of every exercise that acts on the set
you are on; volume goes up but it never reads as a decline; and a way to see drop sets improve.

## How it works

- **Where:** a "Drop sets" chip in the row with RIR, Exercise notes, Repeat last and Timer, and a switch in Setup and Profile. Off by
  default. Under 400px "Exercise notes" says "Notes" so the row fits.
- **The button:** on every exercise, next to the trash can, just the words "Drop set": outlined, solid while one is open, dim when the set
  you are on is a finished one. No icon (Seth, Dec 30: bars read as wifi, then steps with an arrow looked goofy). The set count leaves that
  header to make room, and under 380px the "tracked" tick does too.
- **Which set:** the set the button acts on (screen readers hear its number; you see it light up). In order: the drop set that
  is open, the set you were last in, the next empty set, the last set. Only ever this exercise. "+ Add set" makes the new set the one you
  are on. No sets yet: it adds the first one. A drop set as the LAST set works because the last set stays the one you are on.
- **While open:** the set grows in place, the other sets stay visible. Drop weights fill in from last time (else about 20% less, to the
  nearest 5); last time's reps are hints, never filled. No rest between drops; rest starts at End. End with no drops undoes it.
- **Finished:** still highlighted, dimmer than an open one, so it stands out from plain sets (Seth, Dec 30). The steps sit side by side,
  "150 x 10 | 120 x 9 | 95 x 8", then lbs lifted and how it did against last time's. The first version drew them as shrinking bars.
  The finished workout tints the same rows.

## What counts

| | Starting set | Drops |
|---|---|---|
| Top set, records, 1RM guess, Going up / Slipping, plan and next target | counts like any set | never seen |
| Sets in the workout | 1 | 0 |
| Lbs lifted | yes | yes |
| Sets a week, per muscle | 1 (by effort, as today) | **a full set each** (Seth, Dec 30) |

- A drop set with two drops is 3 sets a week. Drops count as sets to failure whatever the starting set's RIR was. It is a choice, not a
  measured number: studies find drop sets grow about as much muscle as normal sets in less time (Sodal 2023, PMC10390395; Coleman 2022),
  not what one drop is worth. Half a set was offered first.
- The bars under a lift's graph show it: solid is normal sets, the paler top is drops. Tap a week: "3 sets + 2 drops".
- The workout itself still says one set (header, "N sets logged", history), because it is one row.
- **Improvement:** drop sets are compared only with drop sets. A lift that has had one gets "Top set | Drop sets" under its Graph:
  one line per step, up or down in percent once there are 3 workouts. Each step is scored on weight and reps together (the app's 1RM formula),
  on the steps both have. Scoring by lbs lifted was tried first and dropped: moving up from 145 to 150 read "Down 6%".

## How it is stored

- One nullable JSON column, `drops`, on `WorkoutSet`: `[{ weight, reps }]`, at most 10, weight 0 for bodyweight (`20261230180000_drop_sets`). The row stays the
  starting weight and reps, so everything that reads sets cannot see the drops; only volume code adds them
  (`server/src/analytics/dropSets.js`). Replaces the `dropOfSetId` rows idea in `docs/parked/logging-reward-brainstorm-2026-07-10.md`.
- **"migrate prod" before `main`.** Staging runs it in its own build, before the new code starts; prod's build never does. Prisma reads every column, so code
  ahead of the column breaks every workout.
- Assistants see `drops` in `get_workout` and `dropSets` in `get_exercise_detail`; they cannot change them.
- **Not covered:** block days (their own rows, `components/blocks/log`), timed sets, the Table layout. What's New waits for the release.

## Checked

- 1319 unit tests; all 62 database tests on a throwaway local Postgres with this migration applied.
- The real client on the real server and that database: turn a new exercise into a drop set, reload, edit, remove a drop, add a set, finish
  with a drop set still open (it saves), see it in Analytics.
- Phone-size Chromium, 412 and 360 wide, Champ, Iron, Forest and Crimson (arena, so always dark). No page errors, no sideways scroll.
- Not checked: a real phone, Safari, the old non-arena look.

## Rebuild the preview

1. Copy `client/` from the commit that built this, `git apply drop-sets.prototype.diff` in the folder above it (only the made-up account and
   its fake API; the feature itself is in the app).
2. Copy `server/src/analytics/*.js` to `client/src/preview/engine/` (keep the diff's own `catalog.js`), and the six files it names from
   `server/data/` to `client/src/preview/data/`.
3. `npx vite build`. `check.cjs` opens `w/client/dist` next to it in a phone-size browser: `run(async (page, shot) => ...)`.
