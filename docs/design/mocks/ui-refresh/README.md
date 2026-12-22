# UI refresh (Dec 21, 2026) - design of record

`index.html` is a clickable preview (open it in a browser). `now-*.jpg` are
the app's screens before the refresh. Reference only: never import from here
into `client/src/`. Nothing here is built in the app yet.

Rule for the build (Seth): change the look, not the functions. Nothing on
today's pages gets dropped. Compare against `now-*.jpg` and the live page,
not only against this preview.

## Locked (Seth, Dec 21)

- **Home.** The arena from the stands: whole ring, crowd around it, EMPTY
  platform. Scoreboard on top cycles sets, workouts, records. Starting a
  workout keeps today's sequence: towers click on one by one, the board
  widens to name, clock and set, the room folds to a strip, REST counts down
  on the board, SAVED at the end. The "Home zoom" slider is preview-only;
  .74 is the default.
- **Strength.** The gear arena: the picked lift's equipment on the platform,
  loaded to its top set, drag to turn, lift and top set on the board. One
  large chart with dates.
- **New best card.** Kept, but a Home section that is OFF by default. Adds a
  new id to `HOME_SECTIONS` (`defaultOn: false`), shown in the existing
  editor. No second editor.
- **Removed.** The in-app coach (page, bubble, cards, saved chats). AI file
  fix and the palette maker stay.

## Changed in round 9, waiting for Seth's OK

- **Muscles board.** Today's sprite (`BODY_FRONT` / `BODY_BACK`), same
  figure and board, drawn at 2.6x: rounded edges, muscles split and lit.
  The realistic 2D lifter from round 8 was rejected.
- **Muscles page.** Today's page kept: headline tiles, Bars / Trend / Table,
  both values per bar, axis, Balance sliders, Data quality. New: tap a muscle
  (body or list) to outline it and open its weeks in the row.
- **Strength rows.** Graph fills the row between the gear picture and the
  gain, with first and last weight, shaded fill, every session marked.
  Chart / Table stays.
- **Exercises.** Today's page kept: own board with the loaded bar, Active /
  All, search, row opens in place with all seven parts (stats, targets, top
  sets, weekly volume, matched effort, e1RM history, records). New: e1RM
  history is a full chart, first in the list; the board loads the open lift.
- **Execution.** Its own board and Chart / Table.

## Notes for the build

- Preview data is the local rig's `test` account.
- Turning the Strength gear ran about 21 fps at 4x CPU slowdown in round 8:
  cache the gear or drop its resolution while dragging.
- Every colour comes from the palette accent, 5 palettes x 2 modes.
