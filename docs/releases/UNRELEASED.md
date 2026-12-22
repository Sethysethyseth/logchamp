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
- [smoke fix] While logging, tapping a tab at the bottom no longer lands on Finish workout when that button scrolls behind the tabs. | Where: a live workout, scrolled near the end | Files: client/src/styles/arena-skin.css
- [smoke fix] Going back from a workout returns you to your place in History, and Home opens at the top after you finish. | Where: History, a workout, Back; Finish workout | Files: client/src/components/motion/RouteTransition.jsx
- [ui9] The bench press looks right on the platform, and incline and decline get their own bench. Muscles stand on a lit screen so they are easy to see. Pick a lift while scrolled down and it lands when you scroll back up. Analytics tabs now go Strength, Exercises, Muscles, Execution. | Where: Analytics | Files: client/src/components/arena/arenaEngine.js, client/src/lib/screenLayout.js
- [ui9] The platform on Home stays clear during a workout. | Where: Home, full view, while logging | Files: client/src/components/arena/arenaEngine.js
- [ui12] A new login screen: the arena at night with a city of gym gear around it. The loading crown lands on the scoreboard and turns the lights on, and logging in walks you down into the arena. | Where: Login, Register, opening the app | Files: client/src/components/arena/LoginCity.jsx, client/src/components/arena/cityEngine.js
- [ui11] Library looks like the rest of the app now, with your counts under the title. History shows a picture of each workout's top lift, and your own exercises get one in Library. | Where: Library; History | Files: client/src/pages/MyTemplatesPage.jsx, client/src/pages/SessionsPage.jsx
- [ui11] Sharing programs is put away until it is ready: no Community tab or "Make public" for now. Nothing of yours changed. | Where: Library | Files: client/src/lib/featureFlags.js
- [ui10] History, Library and Profile are 3D rooms now: the stands with a fan for every workout, a weight room, and your locker room with your streak and banners. The opening crown lands on their boards too. | Where: the top of History, Library and Profile; pull it down for the full view | Files: client/src/components/arena/room/halls.js, client/src/components/arena/arenaEngine.js
