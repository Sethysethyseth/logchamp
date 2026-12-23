# Idea: audio logging

Seth, Dec 23, 2026. Nothing designed or built. Comes AFTER the HUD
(`docs/specs/lock-screen-card.md`, "Tiny HUD").

Log a set by voice. Seth's words were "audio logging and repping sets"; the
example "185 for 8" is Claude's, not his. Ask him what he pictures before designing.

## Known so far
- `client/vercel.json` blocks the microphone (`microphone=()` in the
  permissions header). That has to change before the web app can listen.
- Open: does "repping sets" mean logging sets, or the phone counting reps?
