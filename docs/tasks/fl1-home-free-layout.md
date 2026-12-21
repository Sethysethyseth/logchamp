# TASK fl1: Rearrange Home by hand, on Home, in the Arena

STATUS: LANDED 55013d9 (its files later moved to `client/src/components/board/`)
MODEL: sonnet

CONTEXT:
Today Home's cards are reordered in Profile > Appearance > Customize, on a
vertical rail (`SortableList.jsx` only writes a y offset) and always full
width. Seth wants to grab a card on Home, carry it anywhere, and set two
side by side. The Arena (`html[data-arena]`) is the default look and the one
this is judged in; Classic must also work.

DESIGN OF RECORD
- FEEL and RULES: `docs/design/mocks/customize-free/index.html` (read its
  script: lift, hit-test against the resting layout, springs, drop, hide,
  keyboard, undo). Port the behavior, not the DOM: real cards have natural
  heights, the prototype's are fixed.
- LOOK: the app's own Arena skin (`client/src/styles/arena-skin.css`), NOT
  the prototype's rounded filled cards. See "Look" below.

FILES TO TOUCH:
- `client/src/lib/screenLayout.js`, `client/src/lib/layoutPref.js`
- new `client/src/lib/homeBoard.js` (pure: rows, targets, moves)
- new `client/src/components/home/HomeBoard.jsx` + `useBoardDrag.js` (split
  further inside `components/home/` if it reads better)
- new `client/src/styles/home-board.css`
- `client/src/pages/DashboardPage.jsx` (renderSections -> HomeBoard only)
- `client/src/components/home/*Section*.jsx` (class hooks for the compact
  face only)
- `client/src/components/prefs/customize/CustomizePanel.jsx`; delete
  `HomeCustomizeCanvas.jsx` if nothing uses it; `PreviewOverlay.jsx` only if
  its Home branch becomes dead
- new `server/test/lib/homeBoard.test.js` (tests of client libs live there:
  follow `coachPalette.test.js` for importing from `client/src/lib`)
Do NOT modify anything else. ArenaStage and useTabSwipe need no edits: see
"Gestures".

CHANGE

1. Saved layout. A Home row gains optional `join: true` = "shares its line
   with the shown row before it, on its right". Same storage key, still
   `v: 1`: saves without `join` load exactly as today. A line holds at most
   two. `resolveLayout` keeps `join`; a join that cannot hold (first shown
   row, line already full, hidden row) is dropped. Analytics rows never carry
   it. Defaults: no joins, so nobody's Home changes until they move something.
   `homeBoard.js` converts saved rows <-> lines (`[["start"],["week","beat"]]`)
   and does the moves (insert before line n, join line n on side l/r, hide,
   show at the end). Hidden rows keep their place at the end of the save.

2. HomeBoard replaces `renderSections()`. ONE flat list of keyed cells in a
   two-column CSS grid (a full cell spans both), so moving a card never
   remounts it: Beat and Due must not refetch on a move. A cell whose section
   renders nothing takes no space and its line partner spans full width. While
   a workout is live the Start cell is always full width (its partner drops to
   its own line on screen only; the save is untouched). Desktop (>= 720px)
   keeps today's Start | Up next side-by-side when both are alone on adjacent
   lines and Up next is the card or its placeholder. View mode must look
   exactly like today for a default layout.

3. Compact face at half width, by container query on the cell (no size
   props), usable down to a 360px screen, no clipped or overlapping text:
   - Start: title, the primary button, Browse templates. Drop the eyebrow and
     the last-workout line.
   - Next in your block: day title, week strip, Start button reading "Start"
     visually (full label stays the accessible name). Drop the exercise list.
   - This week: Workouts and PRs stacked, no day strip, no "Analytics" link
     text beyond the arrow.
   - Beat last time: the first two lifts; name over the target, only the
     "next" number shown.
   - Due: muscle and days, no bar.
   - Highlights: the PR row and "+n more" only.
   - Recent workouts: three rows, title and short date only.
   Titles stay on one line (ellipsis). Partners stretch to equal height.

4. Edit mode, on Home itself.
   - Enter: hold a card 450ms anywhere that is not a link, button or input
     (the hold also lifts that card), or tap a quiet "Edit Home" button after
     the last section, or arrive from Appearance (router state). The hold on
     the Start BUTTON already lifts the bar in the room: leave it alone.
   - Leave: Done, Escape, or changing page.
   - In edit mode section contents are inert (nothing inside can be tapped or
     focused); each cell is focusable and labelled; each has a minus button
     (44px target) except Start, which cannot be hidden.
   - A section with nothing to show right now appears as its name plus one
     line: Up next "Shows while a block runs", others "Nothing to show yet".
   - Dock, fixed just above the bottom nav (and above the home bar):
     Undo, Reset, a drop zone ("Drop here to hide"), Done. Undo covers every
     change since entering. Reset is itself undoable.
   - Hidden sections: "+ Name" buttons under the board; tapping puts the card
     at the end. Give the board enough bottom room that the dock never covers
     the last card or these buttons.
   - The masthead stays. The room stays as it is on entry; do not force a
     scroll. The in-progress bar, if up, must not collide with the dock.

5. Drag, per the prototype:
   - In edit mode: a mouse lifts after 4px; touch lifts after a 200ms hold, or
     at once on a clearly sideways move. A vertical swipe still scrolls.
   - Lifting: the card leaves the grid, takes its compact face at half width
     under the finger (same relative grab point), follows in x AND y on a
     spring, leans with sideways speed (max 7deg). `navigator.vibrate` if
     present.
   - Targets: resolve against the resting layout measured WITHOUT the carried
     card, once per lift (re-measure on resize), in page coordinates so scroll
     is accounted for. It must not flicker. Single line: top quarter = before,
     bottom quarter = after, middle = join on the finger's side. Full line:
     upper half before, lower half after.
   - Show the target: a dashed slot. Joining: the other card narrows to its
     side at once. Between lines: a 60px gap opens. Other cards spring to
     place. Over the drop zone: the zone lights up, "Let go to hide"; for
     Start it says "This one always stays" and does nothing.
   - Release: springs into its slot keeping its speed. pointercancel, Escape
     and window blur put it back.
   - Auto-scroll near the top (below the folded room / rail) and near the dock.
   - Per-frame work writes styles directly; React state changes only when the
     target changes. No rAF running at rest.
   - `prefers-reduced-motion`: no springs, lean or eased gaps; everything jumps
     to place, all functions still work.
   - Keyboard on a focused cell: Up/Down move by line, Left/Right join a
     neighbour line or swap sides, Delete hides. Focus stays on the card.
     Announce the result in a polite live region.

6. Gestures that must keep working. A sideways drag on Home changes tab
   (`useTabSwipe.js`) and a pull down at the top opens the room
   (`ArenaStage.jsx` bindSwipe). Both listen on touchstart and skip elements
   under `[data-no-tab-swipe]` / their own skip list, and both give up when a
   touchmove is `defaultPrevented`. In edit mode a drag that starts on the
   board or dock must never change tab or pull the room; outside edit mode
   both must work from a card exactly as now, including a swipe that starts
   before the 450ms hold completes. Touches on the room itself still work.

7. Look (tokens only; must hold in 5 palettes x light/dark, Arena + Classic)
   - Arena: square corners. Cards keep their outline. In edit mode a cell is
     filled with `--color-surface-1` so nothing shows through. Carried card:
     `--color-surface-2`, 1px `--color-interactive` outline, a hard offset
     shadow (no blur), to match the pixel room. Slot: 2px dashed
     `--color-interactive`, faint accent wash, square. Minus: a small square on
     the card's top-right corner. Dock: square, `--color-surface-2`, accent
     outline, display face on its buttons; Done is the filled primary.
     Lifting a card sends `sceneSignal("lift")`, letting go `"drop"`, so the
     bar in the room rises and falls with the card.
   - Classic: same structure with that look's rounded cards and soft shadow.
   - "Edit Home" is quiet: secondary text, centred, 44px tall.

8. Appearance > Customize: the Home side of the switch becomes a short line
   ("Home is arranged on Home itself.") and an "Edit Home" button that goes to
   `/` in edit mode. Analytics is unchanged. Update stale hint copy.

ACCEPTANCE CRITERIA
- `npm run test:unit` green from server/; new tests cover: an old save
  without `join` resolves as before; `join` round-trips; join on the first
  row / a third in a line / after a hidden row is dropped; each move,
  including pulling a card out of a pair (partner goes full); start cannot be
  hidden; unknown ids dropped with their joins.
- `npm run build` green from client/; `npx eslint` clean on touched files;
  `node scripts/check-hex.mjs` clean.
- In a Pixel 7 Playwright run against the local rig (below), with REAL touch
  events, each with a screenshot: Home at rest (default) matches today; edit
  mode; mid-carry over a card's right half; dropped pair; pair after reload;
  hide via zone; add back; undo; Classic; light mode; a live workout running.
  `document.documentElement.scrollWidth` equals the screen width in all of
  them, at 360px wide too. Zero page errors.
- Touch checks: sideways drag in edit mode leaves the path at `/`; the same
  drag out of edit mode goes to `/analytics`; vertical swipe on a card in edit
  mode scrolls and lifts nothing.
- No network request to next-targets or summary fires because of a move.

LOCAL RIG (already running; do not start, stop or reseed it)
- API `http://localhost:3000`, its Postgres on 5432, test account only.
  `. /c/dev/logchamp-rig/env.sh` in bash puts Node on PATH.
- Serve YOUR client copy: `npm ci` then `npx vite --port 5174 --strictPort`
  from your worktree's client/ (background; stop it by its own process id when
  done). 5173 is the main checkout: leave it alone.
- `C:/dev/logchamp-rig/shot.cjs` exports `open({theme,palette,arena,base,init})`
  -> `{page, errors, touch(type, [[x,y]]), base, b}`; pass
  `base: "http://localhost:5174"`. Put your scripts and screenshots in
  `C:/dev/logchamp-rig/fl1/`, never in the repo. If the API refuses port 5174
  for CORS, say so and use `vite --port 5174` with a Playwright route proxy;
  do not edit the server.
- Do not leave a workout in progress on the test account.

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
