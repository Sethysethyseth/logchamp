# Camera moves between the tabs (preview, Dec 23, 2026)

Seth's idea: every tab change moves the camera, as Home to Analytics does, and the
arena's look does not change. **A preview, not in the app.** Waiting for his say.

- First try (in git history): the camera flew through one building. Seth: "a little extra",
  and the rooms looked bad mid-move, because finished pictures were bent to the new angle.
- Now: one small push in for every tab. Every frame is drawn by the room code at its own
  zoom (`DOLLY`), never stretched. Two ways to compare: `lights` (dip, then come up on the
  next place) and `slide` (as today, then push in). Home to Analytics is as the app has it.
- Build: `node make.cjs` writes `index.html` here (do not commit it). It reads the app's
  room code and patches a few lines (`P` in `make.cjs`).
- `moves.js` the moves, `page.html` the phone around them, `facts.js` sample numbers.
- If it ships: `DOLLY` becomes a real option of `drawHall`, and the steps are drawn ahead
  while nothing moves (13 pictures a place). Needs a check on a real phone.
