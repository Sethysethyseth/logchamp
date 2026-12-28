# Gear models (39 built, Dec 28, 2026)

**Status: all 39 are in the app.**
Page (private): https://claude.ai/artifact/SATWx4wUH6hzfHiYh8y3dn - every model, tap one for a rep, the 12 redrawn ones first.

- The code: `client/src/components/arena/room/gearMore.js` (the 39), `gearParts.js` (shapes, plates, stacks, motions both files use),
  `BY_NAME` in `client/src/lib/liftGear.js` (which lift gets which, first match wins), `gearKinds.js` in client AND server (same order).
- 272 lifts got a new model, 22 more a better one the app already had. A lift named for its dumbbells keeps the dumbbells
  (Dumbbell Hip Thrust, Dumbbell Seated One-Leg Calf Raise), and Barbell Seated Calf Raise keeps its bar: `assign.mjs` had moved those three.
- **High cable (`hicable`):** Seth picked B, "but it goes straight down like A": low stack, bent neck, plumb cable, short bar. 20 lifts:
  pushdowns, face pulls, cable crunches, straight-arm pulldowns. Real lat pulldowns keep the seat.
- Weakest three: rotary torso (busy when small), back extension (a small rep), standing leg curl (dark roller).
- No lift in the catalog yet, so a migration comes first: Swiss bar, lower back machine, standing hip machine, neck machine,
  cambered bar, Viking press, seated tib raise.

`models.mjs`, `assign.mjs`, `setup.mjs`, `render.mjs`, `page.mjs` are the proposal it grew from, kept as history.
