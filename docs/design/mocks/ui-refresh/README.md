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

## Round 10 (Seth, Dec 21: "you can start orchestrating work")

- **One Analytics shot.** All four tabs use the Strength seat, with the small
  hung scoreboard. Only what stands on the platform changes. The room is one
  closed bowl, so Home and Analytics are the same place.
- **Strength is the first tab** and the default. The Analytics nav opens it.
- **Home to Analytics is a camera move** (720 ms in, 560 ms out): the wide Home
  shot moves down to the platform, the board's text changes halfway, the lights
  stay up, then the gear lands. Reduced motion cuts.
- **Strength / Exercises:** the picked lift's gear; board = lift and top set.
  Switching between the two moves nothing. Opening a lift picks it.
- **Muscles:** today's sprite (`BODY_FRONT` / `BODY_BACK`) at 2.6x, front and
  back on the platform. Board = top or tapped muscle and its sets a week. No
  big board. The realistic 2D lifter (round 8) was rejected.
- **Execution:** one stack of plates per planned lift, five plates = every
  planned set, a bar across at the plan. Bright = on plan. Board = % on plan.
- **One green number per lift:** the gain at the same effort. The graph's two
  ends already show the raw change. "Same effort" is said once above the list.
  With no matched effort, show the top-set change and label it "top set".
- **Strength rows:** picture, name, top set, green number on the first line;
  the graph takes the full width under them (one line on wide screens).
- **Muscles page:** today's page, plus tap a muscle (body or row) to open its
  weeks in place.
- **Exercises page:** today's page, all seven parts of an opened lift; e1RM
  history moves first and becomes a full chart.
- **Execution page:** unchanged.

## Notes for the build

- Preview data is the local rig's `test` account.
- Turning the Strength gear ran about 21 fps at 4x CPU slowdown in round 8:
  cache the gear or drop its resolution while dragging.
- Every colour comes from the palette accent, 5 palettes x 2 modes.
