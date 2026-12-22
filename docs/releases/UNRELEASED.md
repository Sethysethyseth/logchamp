# UNRELEASED - What's New ledger (single writer: Claude Code)

Shipped work waiting for release notes. The What's New lane
(`docs/tasks/_WHATS_NEW.md`) turns this into `RELEASES` entries at wave end.
Then Claude Code moves the consumed sections VERBATIM to
`docs/releases/RELEASED.md` (newest first) and resets this file to its
header. Process of record: `docs/specs/quality-of-life-wave.md` section 4.

Entry format, one per user-facing landing (`land-unit` section 5 appends
it):

`- [<unit>] <what changed, plain words> | Where: <tap path> | Files: <1-3 key UI files the writer should read>`

Write what a lifter would notice. Internal-only work gets no entry.

---
- [ui1] The coach chat is gone from the app: use your own AI through AI access instead. The palette maker and "Have AI fix this file" are still here. | Where: Profile > AI access | Files: client/src/pages/profile/AiConnectorPage.jsx
- [ui6] Tap a muscle on the Muscles tab to see its sets week by week and when you last trained it. A muscle trained this morning now says today, not yesterday. | Where: Analytics > Muscles | Files: client/src/components/analytics/MuscleVolumeChart.jsx
- [ui6] The AI access page now leads with connecting your own AI, with three ready messages to copy. | Where: Profile > AI access | Files: client/src/pages/profile/AiConnectorPage.jsx
- [ui4] The arena is a real 3D room now. Going from Home to Analytics moves the camera down to the platform, where your lift's own gear stands loaded to your top set. | Where: Home, then Analytics | Files: client/src/components/arena/ArenaStage.jsx, client/src/components/arena/arenaEngine.js
- [ui4] Drag sideways on the platform to turn the bar and see it from any side. | Where: Analytics > Strength (drag on the arena) | Files: client/src/components/arena/ArenaStage.jsx
- [ui4] Tap a muscle on the figure to put its weekly sets on the scoreboard and open its row below. | Where: Analytics > Muscles (tap the figure) | Files: client/src/lib/arenaPlatform.js
