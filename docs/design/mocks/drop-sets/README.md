# Drop sets (preview, Dec 30, 2026)

**Status: a preview on the side. Nothing here is in the app. Waiting on Seth.**
Preview (private): https://claude.ai/artifact/JXMABWKDU5Pp4U1DvjtcD5
It is the real client and the real analytics engine on a made-up leg day. Nothing saves. The sunshine photo is left out on purpose.

![Log it, end it, see it improve](drop-sets.webp)

Seth's ask: an option at the top with the other ones; when on, a small icon at the top of every exercise that acts on the set
you are on; volume goes up but it never reads as a decline; and a way to see drop sets improve.

## How it works

- **Where:** a "Drop sets" chip in the row with RIR, Exercise notes, Repeat last and Timer, and a switch in Setup and Profile. Off by
  default. On, every exercise header gets a staircase button next to the trash can. Under 400px "Exercise notes" says "Notes" so the row fits.
- **Which set:** the number on the button is the set it will act on ("3", or "1L" / "1R" on a one-arm lift). In order: the drop set that
  is open, the set you were last in, the next empty set, the last set. Only ever this exercise. "+ Add set" makes the new set the one you
  are on. No sets yet: it adds the first one. A drop set as the LAST set works because the last set stays the one you are on.
- **While open:** the set grows in place, the other sets stay visible. Drop weights fill in from last time (else about 20% less, to the
  nearest 5); last time's reps are hints, never filled. No rest between drops; rest starts at End. End with no drops undoes it.
- **Folded:** a staircase, lbs lifted, and how it did against last time's drop set.

## What counts

| | Starting set | Drops |
|---|---|---|
| Top set, records, 1RM guess, Going up / Slipping, plan and next target | counts like any set | never seen |
| Sets in the workout | 1 | 0 |
| Lbs lifted | yes | yes |
| Sets a week, per muscle | 1 (by effort, as today) | half a set each. **SETH TO CONFIRM** |

- Half a set is a choice, not a measured number. Studies find drop sets grow about as much muscle as normal sets in less time
  (Sodal 2023, PMC10390395; Coleman 2022); they do not say what one drop is worth. Assisting muscles already count half here.
- **Improvement:** drop sets are compared only with drop sets. A lift that has had one gets "Top set | Drop sets" under its Graph:
  one line per step, up or down in percent once there are 3 workouts. Each step is scored on weight and reps together (the app's 1RM formula),
  on the steps both have. Scoring by lbs lifted was tried first and dropped: moving up from 145 to 150 read "Down 6%".

## Building it for real

- One nullable JSON column, `drops`, on `WorkoutSet`: `[{ weight, reps }]`. The row stays the starting weight and reps, so everything that
  reads sets today cannot see the drops; only volume code adds them. Replaces the `dropOfSetId` rows idea in
  `docs/parked/logging-reward-brainstorm-2026-07-10.md`.
- **It needs a migration, so the desktop runs "migrate staging" BEFORE the code reaches `dev`.**
- Also needed: validation on save, the set export, what AI assistants see, What's New.
- **Not in the preview:** block days (their own rows, `components/blocks/log`), timed sets, the Table layout.

## Checked

Phone-size Chromium, 412 and 360 wide, Champ, Iron, Forest and Crimson (arena, so always dark): log, end, edit, remove a drop, undo,
one-arm, no sets yet, "+ Add set", finish and find it in Analytics, Records and history. No page errors, no sideways scroll.
Not checked: a real phone, Safari, the old non-arena look, saving to a server.

## Rebuild it

1. Copy `client/` at `46c1b31`, `git apply drop-sets.prototype.diff` in the folder above it (paths start at `client/`).
2. Copy `server/src/analytics/*.js` to `client/src/preview/engine/`, `patch -p4` with `engine.prototype.diff` in there, and the six files
   `engine/catalog.js` names from `server/data/` to `client/src/preview/data/`.
3. `npx vite build`. `check.cjs` opens `w/client/dist` next to it in a phone-size browser: `run(async (page, shot) => ...)`.
