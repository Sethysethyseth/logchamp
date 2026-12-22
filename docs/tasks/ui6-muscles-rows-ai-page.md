# TASK ui6: Muscles rows open week by week, AI access page leads with your own AI

STATUS: DISPATCHED
MODEL: sonnet

CONTEXT:
UI refresh wave. Two small page changes with no shared files. Design:
`docs/design/mocks/ui-refresh/` (open `index.html#muscles` and `#ai`; source
functions `volBars` and `VIEWS.ai`). Keep every number and state today's pages
show.

FILES TO TOUCH:
- `client/src/components/analytics/MuscleVolumeChart.jsx`
- `client/src/styles/analytics-muscles.css` (new, imported by that component)
- `client/src/pages/profile/AiConnectorPage.jsx`, `client/src/styles/ai-access.css`
- `client/src/lib/muscleWeeks.js` (new, imports nothing) and
  `server/test/lib/muscleWeeks.test.js` (new; load it the way
  `arenaPick.test.js` does)
Do NOT modify anything outside these files. `AnalyticsPage.jsx`, `index.css`,
`analytics-motion.css` and anything under `components/arena/` belong to other
units.

CHANGE - Muscles bars:
1. Each row becomes a real button (`aria-expanded`, 44px minimum touch height).
   Name and both values sit on one line, the bar takes the full width under
   them, as in the preview. Keep the shared axis, the legend, the hover / focus
   tip text, the locked state (`stimulatingSets === null`) and its note, and
   the entrance animation hooks (`mv-row`, `mv-bar`, `--row`).
2. Tapping a row picks its muscle through `lib/arenaPick.js`
   (`setArenaPick({ muscle })`); tapping it again clears it. Read the pick with
   `useSyncExternalStore(subscribeArenaPick, readArenaPick, readArenaPick)`: the
   arena sets it too, so a pick from there must open the row here. A picked
   muscle that has no row in this range opens nothing.
3. The picked row's name wears the accent and a panel opens under it: "Week by
   week" (or "Day by day" when the series is daily), "trained N days ago" from
   `daysSinceLast` ("today", "yesterday"), and one column per period with the
   effective bar behind the stimulating bar, the value on top and the period's
   date under it. With more than 6 columns, label every second one. Zero periods
   show an empty column, not nothing. The series logic goes in `muscleWeeks.js`
   (labels in UTC, see `periodLabel` in `MuscleVolumeHeatmap.jsx`).
   Granularity is not passed to this component today: derive it from the first
   period's length.
4. Opening animates under 200 ms, never shifts the tapped row itself, and is
   instant with `prefers-reduced-motion`.

CHANGE - AI access page (the in-app chat coach is gone; this page now exists for
the connector):
5. New order: the on / off switch, "Connect your AI" (today's outside
   assistant section, everything in it kept), a new "Things to say" list,
   "Sign out" as today, and last "AI in the app" (status line and own-key form,
   everything in it kept).
6. "Things to say": three rows, each a button that copies its text and shows
   "Copied" for 1.5 s (reuse the page's existing copy behaviour):
   - "Build me a 4 week upper / lower block from my last 8 weeks and send it to
     LogChamp."
   - "Here is my old spreadsheet. Turn it into a LogChamp block."
   - "What stalled this month, and what would you change?"
   Show the first two only when drafts are allowed (the drafts switch is on).
   Hide the whole list while AI access is off.
7. Page intro: "Talk to Claude, or any assistant that takes connectors. It reads
   your numbers and sends programs here as drafts." Say nothing else new.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run build` clean; `npm run test:unit` green with new tests for
  `muscleWeeks.js`: weekly and daily series, a null stimulating value, all-zero
  series, one period, twelve periods (labels thinned), a year boundary.
- `npx eslint` clean on touched files; `node scripts/check-hex.mjs` nothing new:
  colours come from tokens or `color-mix`, and read on 5 palettes x 2 modes.
- STATE MATRIX in the report, each with the code that covers it: no effort
  logged; one muscle; 12 muscles; muscle picked from the arena; picked muscle
  absent after a range change; 360 px and 1280 px wide; reduced motion; AI access
  off / on / on with drafts; status loading, unavailable, own key saved;
  clipboard refused.
- Every handler and piece of text in today's `AiConnectorPage.jsx` still exists
  or is listed as changed.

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
