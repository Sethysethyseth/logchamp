# TASK ui10: History, Library and Profile rooms in 3D

STATUS: QUEUED
MODEL: sonnet

CONTEXT:
Home and Analytics are one 3D arena (`arena/room/`). The other three tabs still
draw flat rooms (`arena/hall.js`). Seth wants them to match. The new rooms are
already drawn and working in `docs/design/mocks/tabs-3d/` (look at `halls.png`,
then `halls.js`): this unit moves that renderer into the app and wires it.

FILES TO TOUCH:
- client/src/components/arena/room/halls.js   (new: port of the mock)
- client/src/components/arena/room/gear.js    (only: export `shade`, `cyl`, `box`, `post`)
- client/src/components/arena/hall.js         (keep the rail, drop the flat rooms)
- client/src/components/arena/arenaEngine.js  (wiring)
- client/src/components/arena/ArenaStage.jsx  (only what the wiring needs)
- client/src/lib/arenaBoards.js               (new pure `hallLines`)
- server/test/lib/arenaBoards.test.js, server/test/lib/arenaHalls.test.js (new)
Do NOT modify anything outside these files. Never import from docs/.

CHANGE:
1. Port `docs/design/mocks/tabs-3d/halls.js` to `room/halls.js`, imports pointing
   at `./pix.js`, `./room.js`, `./gear.js`. Pictures must be pixel-identical to
   the mock. Its unused exports go. Keep it pure (no DOM).
2. Places. Each hall is now one full view wide, like the bowl: bowl, History,
   Library, Profile side by side, `cam.x` = place index x W, with today's wall
   between two rooms drawn at every seam. `HALL_PLACES`, `HALL_L/R`, `hallX` and
   the hall's world units go. A walk from History to Profile passes Library. Keep
   `WALK_MS`, the curve, the scrub (sideways drag) behaviour and the bowl's fly
   logic exactly as they are, including "out of sight, the bowl just takes the
   right seat".
3. Drawing. Keep one finished fine picture per hall (`drawHall` costs 50 to 130 ms
   on a desktop, so NEVER call it inside a moving frame twice for the same facts):
   cache by name + size + facts + `from`-independent key; a changed fact redraws
   only that hall. Draw a hall the first time it is needed, and pre-draw the other
   two one at a time in idle time (`requestIdleCallback`, falling back to a
   timeout) once the arena has settled, so the first swipe has no hitch. A colour
   change only re-blits. Flashes light a few fans' heads on History and nothing
   else.
4. Facts to `drawHall`: `lines` from the new `hallLines(place, facts)`:
   history -> [String(workouts), "WORKOUTS"] ("WORKOUT" for 1);
   library -> with a block [block.label, ""] and its `cells`; without
   ["PROGRAMS", "NONE YET"];
   profile -> ["STREAK", "8 WEEKS"] ("1 WEEK"); streak 0 ->
   ["WORKOUTS", String(workouts)].
   `crowd`, `spot` from the engine's `s.crowd` / `s.spot` (STAND_WEEKS is 11, the
   same as STAND_ROWS), `earned` from `banners(seats)`. ArenaStage already has the
   streak: pass it with the other facts. More fans than seats in a row: the row is
   full, no overflow; if the open workout's seat is past the end, stand up the
   last fan of its row.
5. A closer look (hold / pinch) works in the halls as it does in the bowl: room
   pixels inside the view, clamped to it. The Log and `tapLog` stay bowl-only.
6. The folded rail (`hall.rail`) looks and reads exactly as today. Move only what
   it needs; delete the rest of `hall.js`.
7. Update the header comments that describe the flat hall.

STATE MATRIX (cover each in the report): no workouts at all; 1 workout; 24 in one
week; an open workout older than 11 weeks (no spot); no block; 1, 6 and 12-week
blocks, 2 to 7 days; streak 0 / 1 / 12; live workout on; 360, 412 and 1280 px
wide; reduced motion; full view and open size (`rows`); swipe between all five
tabs and let go half way; resize; palette change while on a hall.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run test:unit` green from server/ with new tests: `hallLines` for every
  case above; `drawHall` from the app equals `drawHall` from the mock byte for byte
  for the four pictures in `halls.png` (103 x 120), and the same input twice gives
  the same picture.
- client `npm run build` clean; `npx eslint` clean on touched files;
  `node scripts/check-hex.mjs` nothing new.
- Screenshots at 412 x 839 of the three tabs (open and full view) from a local run
  with a stubbed API, saved outside the repo, paths in the report. Playwright is
  preinstalled (`require('playwright')`). If you cannot get a run, say so.
- Report the longest frame during one Home -> Profile walk after settling.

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
