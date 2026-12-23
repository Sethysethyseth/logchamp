# Camera moves between the tabs (preview, Dec 23, 2026)

Seth's idea: every tab change moves the camera, as Home to Analytics does, and the
arena's look does not change. **A preview, not in the app.** Waiting for his say.

- Build: `node make.cjs` writes `index.html` here (do not commit it). It reads the app's
  room code and patches a few lines (`P` in `make.cjs`); it stops if one no longer matches.
- `moves.js`: today's pictures laid over each place's real shape and seen from the moving
  camera, so the first and last frame are today's. Home, Analytics and History are one bowl
  (the camera circles); Library and Profile are under its stands (through the gate, down
  through the floor, sideways past the wall). The scoreboard stays square and turns over.
- `page.html`: the phone around it. `facts.js`: sample numbers.
- If it ships: it replaces `walk` in `arenaEngine.js`, follows the finger through `scrub`,
  and needs a check on a real phone (Home and Analytics to History is the heaviest move).
