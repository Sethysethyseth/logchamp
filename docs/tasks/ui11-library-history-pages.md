# TASK ui11: Library and History pages match Home and Analytics

STATUS: QUEUED
MODEL: sonnet

CONTEXT:
In the Arena look, Home and Analytics use sentence case, the display font
(`--font-display`), square cards and quiet chips. Library still wears the block
builder's look: squeezed all-caps titles, rounded white buttons, a round Filter
pill. History's rows have no picture, while Analytics' lift rows do. This unit
only restyles; no feature, control, link or word of data is lost. The rooms above
the pages are another unit (ui10): do not touch anything under `components/arena/`.

FILES TO TOUCH:
- client/src/pages/MyTemplatesPage.jsx, client/src/components/library/*
- client/src/pages/SessionsPage.jsx
- client/src/lib/sessionFacts.js       (only if the top set needs its lift's name)
- client/src/styles/arena-pages.css    (new; imported by the two pages)
- server/test/lib/                     (tests, only if sessionFacts.js changes)
Do NOT modify anything outside these files. Not `index.css`, not
`blocks/ui/*` (shared with the block builder), not `arena-skin.css`.

CHANGE (all CSS under `html[data-arena]`; the Classic look must not change except
for the History picture, which shows in both):
1. Library header: title and one line under it, laid out exactly like History's
   header (`Library`, sentence case, same font, size and spacing; the line reads
   "N blocks · N workouts · N exercises", singular when 1, "Your workouts and
   blocks" until all three have loaded). New block and Import sit at the right on
   wide screens and on their own row on a phone.
2. Buttons on Library (New block, Import, Start, Refresh, the empty states'): square
   corners, sentence case. The primary one uses the same fill as Home's main start
   button in the Arena look; find that rule in `arena-skin.css` and match it.
3. Yours / Community: same look as the Analytics view tabs (`.analytics-view-tab`).
   Blocks / Workouts / Exercises: same look as Analytics' range chips, count beside
   the name. Filter: a chip of the same family, not a pill of its own. Keep every
   role, aria attribute and handler.
4. Library cards (blocks, workouts, exercises, community, empty states, the Beta
   note): names in the display font, sentence case AS TYPED BY THE USER (today CSS
   upper-cases them), square corners, the same border and padding as Home's cards.
   A workout card's quiet actions (Set as current, Edit, Make public, Delete) fit on
   one line at 412 px and wrap cleanly at 360 px; today Delete drops to a second row
   with a hole above it.
5. Library exercise cards and every finished History row get the lift's picture:
   `GearIcon` from `components/analytics/GearIcon.jsx` (name + weight). In History it
   is the top set's lift, sits left of the "170 lbs × 8" facts, and is absent when
   there is no top set or the workout is live. The opening animation of a History row
   (`captureFlip`, `mxRow`) must still work.
6. Touch targets stay 44 px. Long names wrap or truncate, never widen the page.

STATE MATRIX (cover each in the report): each Library tab empty, loading, 1 item,
many; Filter open and set; Community empty and with cards; running block strip and
its pending state; public / private; a 60-character name; History empty, loading,
live row, row with no sets; 360, 412 and 1280 px; reduced motion; keyboard focus
visible on every control.

ACCEPTANCE CRITERIA (machine-checkable):
- client `npm run build` clean; `npx eslint` no new problems on touched files;
  `node scripts/check-hex.mjs` nothing new (tokens or `color-mix` only).
- `npm run test:unit` green from server/.
- Contact sheet, saved outside the repo, paths in the report: Library's three tabs +
  Community + History at 412 x 839, dark champ and light forest in the Arena look,
  plus Library once in the Classic look before and after (must be the same). Use a
  local run with a stubbed API; Playwright is preinstalled (`require('playwright')`).
- `grep` proof that every handler, aria attribute and link in the old
  `MyTemplatesPage.jsx`, `components/library/*` and `SessionsPage.jsx` still exists.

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
