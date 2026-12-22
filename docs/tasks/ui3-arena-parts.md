# TASK ui3: The 3D arena's drawing parts, as modules

STATUS: DISPATCHED
MODEL: sonnet

CONTEXT:
The arena becomes one room with depth, seen from two seats (Home, Analytics).
The approved look is `docs/design/mocks/ui-refresh/index.html`; its README is
the design of record. This unit ports the preview's drawing code into new
modules, exactly as it looks, without wiring them in. `ui4` wires them into
`ArenaStage` / `arenaEngine.js`.

FILES TO TOUCH (new files only):
- `client/src/components/arena/room/` (new: `pix.js`, `room.js`, `gear.js`,
  `body.js`)
- `client/src/lib/liftGear.js` (new, imports nothing)
- `server/test/lib/liftGear.test.js` (new; load the file the way
  `arenaPick.test.js` does)
Do NOT modify anything outside these files. Do not import from `docs/`.
`room/body.js` needs the app's own sprite rows (`BODY_FRONT`, `BODY_BACK` in
`arenaEngine.js`): copy them, note in a comment that ui4 removes the originals.

CHANGE:
Source functions, by name, in the preview's script: `HR` / `homeRamp`, `BAY`,
`FONT` (use the app's letters where both have one; add `%` and `:`), `CROWN`,
`seatCam`, `ringPt`, `rise`, `crowd`, `roomDraw`, `roomTo`, `boardOver`,
`cyl` / `box` / `barbell` / `stack` / `GEAR` (with `GEAR.plan`), `STAND`,
`trace` / `scan` / `bundle` / `eye`, `shade`, `gearOn`, `figArt`, `drawBody`,
`shadow`, `lights`, `fly` (the seat blend only). Skip `drawFigure`,
`bigBoard`, `loadPic`, `slab`, `BOARDS`, `drawBest`'s seat is `BEST_SEAT`.
1. **Indexed colour.** Draw palette steps 0..8 into a `Uint8Array`, never RGB.
   `pix.js`: `makePix(w, h)`, `rampFor([r, g, b])` (nine steps, same mixes as
   `homeRamp`), and `blit(pix, imageData, ramp)` through a `Uint32Array`. A
   theme change is then only a new ramp. No colour literals outside
   `rampFor`'s mixes.
2. **No globals.** The preview keeps the seat in `VW` and state in `st`. Pass
   everything in. No DOM, no React, no `window` in any of these modules: they
   must import and run in plain Node.
3. **`room.js`**
   - `seat("home" | "analytics" | "best", { w, h, yaw })` returns the camera for
     a canvas of any size. The preview's canvases are 100 x 108 and 100 x 100;
     the app's are taller on phones and much wider on desktop. The platform's
     size on screen depends on zoom only; the platform's row is measured from
     the BOTTOM (home `h - 28`, analytics `h - 20.5`), extra height goes to the
     dark upper stands, extra width to the sides. At the preview's sizes the
     output must equal the preview's.
   - `blendSeat(a, b, t)` for the camera move (see `fly`).
   - `drawRoom(pix, seat, { power, towers, board, dim })`. `board` is
     `{ w, y, l1, l2, days, rest, bar, hide }`; `days` is seven booleans, not the
     preview's `DAYS`. The board's width grows to fit its text (see `shot`).
     Return the board's rectangle.
   - Expose `project(seat, x, y, z)` and the towers' lamp positions, so the
     engine can hang its extras on them.
4. **`gear.js`**
   - `gearLayer({ kind, weight, unit, t, seat, power, fast })` renders the
     gear into its OWN 2x layer (steps plus a mask) cropped to its bounding box,
     and `paintLayer(pix, layer)` puts it on the frame. Rendering a still gear
     twice must cost one render: cache by everything that affects the picture,
     keep the last 6.
   - `planLayer({ stacks: [{ done, ok }], t, seat, ... })`: 1 to 6 stacks,
     `done` 0..1.4 (rounded to plates, five plates = 1), spacing shrinks so six
     fit on the platform.
   - `gearIcon(kind, weight, unit)` returns a 90 x 69 pix with its mask, as the
     preview's `canvas[data-gear]` draws it.
   - Plates: lb set as in the preview with a 45 bar; kg set
     25/20/15/10/5/2.5/1.25 with a 20 bar (kg plates take the size of the
     nearest lb plate). A weight below the bar draws the bare bar. More than
     8 plates a side draws 8.
   - A new kind `peg` for lifts with no gear of their own: one upright peg on a
     base, loaded with plates for the weight, same materials.
5. **`body.js`**: `drawBody(pix, side, x, y, heat, selected, hit)`, `hit` is a
   `Uint8Array` of muscle indexes and `MUSCLE_KEYS` names them (the preview's
   `PART` names, which are the server's muscle names). `heat` 0..1 per muscle.
   Plus the ground shadow.
6. **`lib/liftGear.js`**: `gearFor(name)` returns a kind from the exercise's
   name alone, case-insensitive: any dumbbell or kettlebell lift is `db`;
   barbell bench presses (flat, incline, decline, close-grip, floor) `bench`;
   squats and other racked barbell leg work `rack`; standing or seated barbell
   overhead presses `stand`; pull-ups, chin-ups, dips `belt`; pulldowns and
   high-cable work `pulldown`; seated cable rows `row`; deadlifts, bent-over
   rows, curls, shrugs, hip thrusts and other barbell lifts `floor`; anything
   else `peg`. Also `boardName(name)`: the LED name, at most 9 characters, from
   the preview's `LED` map first, else dropping words such as "barbell",
   "dumbbell", "- medium grip", then cutting at a word.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run build` clean from `client/`; `npx eslint` clean on the new files;
  `npm run test:unit` green from `server/` including `liftGear.test.js` with at
  least 40 names taken from `server/data/exercises.json` (every equipment kind;
  include all eleven names in the preview's `LED` map).
- PARITY: a throwaway script (keep it outside the repo) opens the preview in
  Playwright (`C:/dev/logchamp-rig/node_modules/playwright`), reads the canvas
  for the finished frame of `#home`, `#strength` (each of the 11 lifts),
  `#muscles` (none picked, and chest picked) and `#execution`, maps colours back
  to steps, and compares with your modules run at the same inputs. At least
  99.5% of pixels equal in every frame. Report the table and explain any
  frame under 100%.
- Runs in plain Node: `node -e "import('./src/components/arena/room/room.js')"`
  and the same for the other three, from `client/`.
- TIMINGS in Node, median of 20: full room at 100 x 125 room pixels, each gear
  kind still and `fast`, plan with 6 stacks, both bodies. Report the table. Target
  under 8 ms for the room and under 25 ms for any still gear; if one misses,
  make it faster without changing the picture, or report why not.
- No `Math.random`, no Date: the same input always gives the same picture.
- `node scripts/check-hex.mjs` reports nothing new.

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
