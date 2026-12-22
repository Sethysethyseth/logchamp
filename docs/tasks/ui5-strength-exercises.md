# TASK ui5: Strength leads Analytics, one green number, wide graphs, Exercises kept whole

STATUS: DISPATCHED
MODEL: sonnet

CONTEXT:
UI refresh wave. Design of record: `docs/design/mocks/ui-refresh/` (README
"Round 10"; open `index.html#strength` and `#exercises`; source `liftRows`,
`wide`, `liftTable`, `exRow`, `liftPage`, `VIEWS.strength`). Change the look, not
the functions: nothing on today's pages gets dropped. The arena above the page
is ui4's; this unit is the page under it. They talk only through
`client/src/lib/arenaPick.js`.

FILES TO TOUCH:
- `client/src/pages/AnalyticsPage.jsx`, `client/src/lib/screenLayout.js`
- `client/src/components/analytics/StrengthTrendChart.jsx`,
  `client/src/styles/analytics-strength.css`
- `client/src/components/analytics/ExercisesView.jsx`
- `client/src/components/analytics/LineHistoryChart.jsx` (new) and
  `client/src/styles/analytics-lifts.css` (new: shared chart, gear picture,
  the Exercises changes)
- `client/src/components/analytics/GearIcon.jsx` (new)
- `client/src/lib/liftGain.js` (new, imports nothing) and
  `server/test/lib/liftGain.test.js` (new; load it as `arenaPick.test.js` does)
- `server/test/lib/screenLayout*.test.js` only if a test pins the view order
Do NOT modify anything outside these files (`index.css`,
`analytics-motion.css`, `MuscleVolumeChart.jsx` and `components/arena/` belong to
other units; override from the new css file where you must).

CHANGE - tab order:
1. Strength first, then Muscles, Exercises, Execution, in the tabs and in
   `ANALYTICS_VIEW_KEYS`. A missing or unknown `?view=` opens Strength;
   `?view=muscles` still opens Muscles. Saved layouts are keyed by view name and
   must keep working. Fix comments and links that relied on the old default.

CHANGE - shared pieces:
2. `lib/liftGain.js`: `liftGain(ex)` returns `{ delta, kind }`: the matched-effort
   delta (`kind: "effort"`) when there is a trend, else last minus first of
   `topSetSeries` when there are two or more (`kind: "top"`), else `null`.
   Everything that shows a lift's gain on these two tabs uses it.
3. `GearIcon.jsx`: `{ name, weight }` draws the lift's equipment with
   `gearFor(name)` (`lib/liftGear.js`) and `gearIcon(kind, weight, unit)`
   (`components/arena/room/gear.js`) on a 90 x 69 canvas, `image-rendering:
   pixelated`, decorative (`aria-hidden`). Colours are the nine palette steps
   from `--color-interactive` (`rampFor` in `room/pix.js`; read the accent the way
   `arenaEngine.js` `readRamp` does). It redraws when theme or palette changes
   (one shared MutationObserver on `<html>`, not one per icon). Draw only once
   it scrolls near the screen, at most two per frame, cached by kind + weight +
   ramp, so a 60 lift roster never blocks scrolling.
4. `LineHistoryChart.jsx`: one line over real dates: `{ points: [{ at, value }],
   format, label }`. Three or four horizontal gridlines with values, first /
   last dates, a dot per point, the last one ringed and labelled, nothing else
   labelled. Pointer or arrow keys move a crosshair with a tip (value, date).
   One point: the dot and its value. Up to 60 points: dots only when they do
   not touch. Text uses text tokens, never the line's colour.

CHANGE - Strength:
5. At the top of the "Strength trends" section, above its card: the picked lift
   (`pickedLift(perExercise, pick.lift)` from `lib/arenaPick.js`, read with
   `useSyncExternalStore`): name, top set large (weight x reps), its gain in green
   with "same effort, 2 reps left" (or "top set" for `kind: "top"`), best e1RM, and
   `LineHistoryChart` of its `topSetSeries`.
6. Rows replace both the featured cards and the compact list, all alike, same
   order as today (caller-ordered, singles still behind their collapse): gear
   picture, name with the top set under it, ONE gain number at the right, and the
   graph across the full width under them with the first and last weight at its
   ends. From 720 px everything sits on one line and the graph takes all the
   space between the name and the number. "Green is what you gained at the same
   effort." is said once above the rows; a `kind: "top"` number carries the
   small label "top set". Losses use `--chart-down` and a minus sign; no change
   reads "same". One session: no graph, "1 session".
7. A row is a button: it picks that lift (`setArenaPick({ lift: exerciseId })`),
   is `aria-pressed`, wears the accent edge, and does not scroll the page.
8. The table keeps its columns and data. Its two change columns are named
   "Top set change" and "Same effort", only the second is green or red.
   The "How calculated" notes and the empty state stay.

CHANGE - Exercises (built on today's page, not on Strength's):
9. Roster rows keep everything (search, Active / All, last trained, sessions,
   best e1RM, idle rows), gain the gear picture, and show the same single gain
   as Strength instead of the raw change, labelled "same effort" or "top set".
   The wide-screen sparkline column stays.
10. Opening a lift picks it (`setArenaPick`, with the range stats' `exerciseId`);
    arriving with `?exercise=` does the same. Closing leaves the pick alone.
11. In the opened lift, order: totals, e1RM history, Working weight targets,
    Personal records, Top sets, Weekly volume, Matched effort. e1RM history
    uses `LineHistoryChart` at full width. Every section, unlock line and "How
    calculated" note of today stays.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run build` clean; `npm run test:unit` green with `liftGain.test.js`:
  matched gain, loss, zero, fallback to top sets, one session, no data, and the
  matched number winning over a bigger raw one.
- `npx eslint` no new findings on touched files; `node scripts/check-hex.mjs`
  nothing new.
- No lift shows two green numbers anywhere on Strength or Exercises rows.
- STATE MATRIX in the report, each with the code that covers it: no data; one
  lift; one session; 40 lifts; a 40 character lift name; gain, loss, no change,
  no effort logged; bodyweight or timed lifts without weight; kg; picked lift
  gone after a range change; block scope (`?block=`); 360 px and 1280 px; reduced
  motion; keyboard only.
- FEATURE CHECK: list every piece of text and control in today's
  `StrengthTrendChart.jsx`, `PerExerciseSection` and `ExercisesView.jsx` with where
  it is now.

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
