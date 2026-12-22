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

- [ui14] Tap the lift on the platform and it does a rep; dumbbells, pull-ups, cables and stacks each land with their own motion | Where: Analytics, Strength or Exercises, Arena on | Files: client/src/components/arena/room/gear.js
- [ui14] History, Library and Profile redrawn to match Home; History's seats are a row per week and a section per day | Where: the top of each tab, Arena on | Files: client/src/components/arena/room/halls.js
- [ui14] Settings are grouped, and one Layout page covers Home and Analytics | Where: Profile, then Layout | Files: client/src/pages/ProfilePage.jsx, client/src/pages/profile/LayoutPage.jsx
- [ui15] Keep scrolling up past the top of a page and it opens into the full arena; scroll down and the page is back. Tapping the arena no longer opens it | Where: any tab, Arena on | Files: client/src/components/arena/ArenaStage.jsx
- [ui15] Tap a rep max and the bar is loaded with that weight, plate for plate, with the number on the scoreboard | Where: Analytics, Exercises, open a lift, Working weight targets | Files: client/src/components/analytics/ExercisesView.jsx, client/src/components/arena/gearShow.js
- [ui15] History is the stands, Library the weight room under them, Profile the locker room | Where: the top of each tab, Arena on | Files: client/src/components/arena/room/halls.js
