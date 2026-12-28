# Gear models (38 built, high cable open, Dec 28, 2026)

**Status: 38 are in the app (Seth: "all but high cable are good"). The high cable waits for his pick, A or B.**
Page (private): https://claude.ai/artifact/SATWx4wUH6hzfHiYh8y3dn - every model, tap one for a rep, the 12 redrawn ones first.

- The code: `client/src/components/arena/room/gearMore.js` (the 38), `gearParts.js` (shapes, plates, stacks, motions both files use),
  `BY_NAME` in `client/src/lib/liftGear.js` (which lift gets which, first match wins), `gearKinds.js` in client AND server (same order).
- 252 lifts got a new model, 22 more a better one the app already had. A lift named for its dumbbells keeps the dumbbells
  (Dumbbell Hip Thrust, Dumbbell Seated One-Leg Calf Raise), and Barbell Seated Calf Raise keeps its bar: `assign.mjs` had moved those three.
- **High cable:** `hicable.mjs` draws A (tall tower, rope) and B (lower stack, bent neck, short bar). Until he picks, pushdowns, face
  pulls and cable crunches keep the lat pulldown.
- Weakest three: rotary torso (busy when small), back extension (a small rep), standing leg curl (dark roller).
- No lift in the catalog yet, so a migration comes first: Swiss bar, lower back machine, standing hip machine, neck machine,
  cambered bar, Viking press, seated tib raise.

`models.mjs`, `assign.mjs`, `setup.mjs`, `render.mjs`, `page.mjs` are the proposal it grew from, kept as history.
