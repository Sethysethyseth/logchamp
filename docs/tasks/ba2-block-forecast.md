# TASK ba2: Block forecast engine - plan against actual, and where it is heading

STATUS: QUEUED
MODEL: sonnet

CONTEXT:
A block is planned ahead: every week has planned sets, often with weights. So
LogChamp can compare what was planned with what was lifted, forecast the weeks
left, and check its own past calls. `buildBlockSummary` is the pure engine
behind `GET /analytics/block-run/:id`. This unit extends its output. Another
builder (ba1) is changing the loaders and the connector at the same time, and
Opus builds the screens on the contract below, so names and shapes are exact.

FILES TO TOUCH:
- server/src/analytics/blockForecast.js          (new, pure)
- server/src/analytics/blockSummary.js           (adds fields)
- server/test/analytics/blockForecast.test.js    (new)
- server/test/analytics/blockSummary.test.js     (add cases; existing stay green)
Do NOT modify anything outside these files. No Prisma, no clock: `now` is
passed in, as today. The loader already selects everything needed.

CHANGE:
Existing fields keep their names, values and meaning. Add:

A. `days` - one row per planned day, template order:
   `{ week, day, name, status, performedAt, plannedSets, loggedSets }`
   (`day` = workout order, `performedAt` ISO or null). status:
   - `done`: a completed session exists for it
   - `open`: a session exists, not completed
   - `skipped`: neither, and a later day (by week, then day) is done; or the
     run has ended
   - `next`: the first remaining day, run not ended
   - `upcoming`: the rest
   If a day has several sessions prefer the completed one, then the newest;
   `loggedSets` counts core-logged sets over all of its sessions.

B. Per lift, on each `weeks[]` cell:
   - `plannedTop`: heaviest planned set `{ weight, reps }` with weight > 0,
     tie to higher reps, or null. Ignore timed sets. `reps` is the low end of
     a range (`reps`, not `repsMax`) and may be null.
   - `actualValue`, `plannedValue`: numbers in the lift's metric (below),
     round2, or null.
   - `predicted`: `{ value, low, high }` or null - see D.

C. Per lift: `metric` = `"e1rm"` or `"weight"`. `e1rm` when every week that
   has a `top` gives an Epley estimate (`estimateOneRepMax`) from it, and every
   week that has a `plannedTop` gives one too; otherwise `"weight"` (the top
   set's weight). A lift with neither tops nor planned tops is `"weight"`.
   Zero or negative values count as null.

D. Forecast, in blockForecast.js. Export
   `buildLiftForecast({ weeks: [{ week, actual, planned }], currentWeek, ended })`
   returning `{ pace, status, forecast, reason, predicted, accuracy }`:
   - A pair = a week with both actual and planned. ratio = actual / planned.
   - `pace`: percent ahead of plan = (median of the last 3 ratios - 1) * 100,
     one decimal; null with no pairs. `status`: `ahead` when that unrounded
     percent is > 2, `behind` when < -2, else `on`; null with no pairs.
   - Weeks to forecast: after the last week with an actual, and
     >= currentWeek.
   - Method `plan` (at least 2 pairs, and at least one week to forecast has
     planned): for each such planned week, value = planned * r, where r = the
     median of the last 3 ratios. Spread = the largest |ratio - r| among those
     ratios, divided by r. Weeks with no planned value are left out.
   - Else method `trend` (at least 3 actuals): Theil-Sen line over all actuals
     by week number (slope = median of pairwise slopes, intercept = median of
     actual - slope * week). Clamp the slope to +/- 2.5% of the last actual per
     week, before computing the intercept. value = intercept + slope * week.
     Spread = the largest |actual - line| / line.
   - Range for both: b = min(0.15, max(0.02, spread) * sqrt(h)), h = weeks
     after the last actual; low = value * (1 - b), high = value * (1 + b).
     Values are round2 at output only.
   - `forecast`: null, or `{ method, weeks: [{ week, value, low, high,
     planned }], peak }`, `peak` = the entry with the highest value (earliest
     on a tie).
   - `reason` when forecast is null: `ended` (run ended), else `complete` (no
     weeks left), else `needs-data`. Null when there is a forecast. `ended`:
     no forecast, but pace, predicted and accuracy still computed.
   - `predicted`: for each week WITH an actual, the call the same rules would
     have made for that week using only EARLIER weeks (method chosen again
     from the earlier weeks; `plan` needs this week's planned). Map of week ->
     `{ value, low, high }`; no entry when it could not be called. h here =
     this week minus the last earlier week with an actual.
   - `accuracy`: null with no calls, else `{ calls, inRange, meanErrorPct }`,
     inRange = calls with low <= actual <= high, meanErrorPct = mean of
     |actual - value| / value * 100, one decimal.
   Each lift gains `pace`, `status`, `forecast`, `forecastReason`, `accuracy`.

E. Top level `outlook`:
   - `ahead`, `on`, `behind`: how many lifts have each status.
   - `accuracy`: calls and inRange summed, meanErrorPct weighted by calls (from
     unrounded lift errors), or null.
   - `finish`: null, or `{ date, plannedEnd }` as ISO strings. plannedEnd =
     startedAt + weeksTotal * 7 days. date: take the completed days'
     performedAt (one per done day), n >= 2, gap = (last - first) / (n - 1),
     remaining = days that are `open`, `next` or `upcoming`. date =
     max(last + gap, now) + gap * (remaining - 1). Null when the run ended,
     remaining is 0, n < 2, gap is 0, or last is more than 21 days before now.

ACCEPTANCE CRITERIA (machine-checkable, each one a test):
- `npm run test:unit` green from server/.
- Plan method: planned 100, 102, 104, 106; actual 101, 103.02, null, null;
  currentWeek 2 -> pace 1, status `on`, forecast method `plan`, week 3
  `{ value: 105.04, low: 102.94, high: 107.14 }`, week 4
  `{ value: 107.06, low: 104.03, high: 110.09 }`, peak week 4.
- Deload: planned 100, 105, 110, 80; actual 100, 105 -> week 4 value 80, peak
  is week 3 with 110.
- Trend: no planned, 5 weeks, actual 100, 102, 104, currentWeek 3 -> method
  `trend`, week 4 `{ 106, 103.88, 108.12 }`, week 5 `{ 108, 104.95, 111.05 }`.
- Clamp: actual 100, 150, 200 of 4 weeks -> weekly slope is 5, not 50.
- predicted: planned 100, 100, 100, 100; actual 100, 100, 103, 100 ->
  predicted for weeks 3 and 4 only; week 3 value 100, range 98 to 102, so the
  actual 103 is outside; accuracy.calls 2, inRange 1.
- One pair only -> forecast null, reason `needs-data`, status still set.
- Ended run -> forecast null, reason `ended`; its undone days are `skipped`.
- Metric: a lift logged at 15 reps falls to `weight`; one with 5s is `e1rm`.
- finish: 2 days per week, done days Nov 2 and Nov 5 2026, now Nov 6, 6 days
  remaining -> 2026-11-23 (gap 3 days: Nov 8 + 15). Now Nov 28 -> null.
- No output number is NaN or Infinity for: an empty template, a lift with
  weight 0, a run with no sessions.
- `git diff` shows no `Date.now()` or argument-less `new Date()` in
  `server/src/analytics/blockForecast.js` or `blockSummary.js`.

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
