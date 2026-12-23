# TASK ba1: Regular / everything scope on analytics, and a connector that knows blocks

STATUS: QUEUED
MODEL: sonnet

CONTEXT:
A lifter can log regular workouts and workouts from a block (a planned
program). Mixed together they mislead: a light block bench drags the regular
bench trend down. This unit gives the analytics API a `scope`, and teaches the
AI connector (MCP) to tell the two apart. Server only. Another builder (ba2)
is changing `server/src/analytics/blockSummary.js` at the same time, and Opus
is doing the client.

THE RULE (verified, do not substitute): a workout is a BLOCK workout when
`WorkoutSession.blockWeekOrder` is not null. Do NOT use `blockRunId`: deleting
a block sets `blockRunId` to null and the workout would leak into regular.

FILES TO TOUCH:
- server/src/ai/analyticsAccess.js
- server/src/controllers/analyticsController.js
- server/src/analytics/summary.js
- server/src/analytics/exerciseDetail.js
- server/src/ai/mcpServer.js
- server/test/analytics/summary.test.js, server/test/analytics/exerciseDetail.test.js   (add cases)
- server/test/lib/analyticsScope.test.js, server/test/lib/mcpBlockAwareTools.test.js   (new)
Do NOT modify anything outside these files. In particular not
`blockSummary.js`, its test, the Prisma schema, or `client/`.

CHANGE:
1. Scope in the loaders. `scope` is `"all"` (default everywhere) or
   `"regular"`. Export one pure helper `sessionScopeWhere(userId, scope)`
   from analyticsAccess.js: `{ userId }` for all, `{ userId, blockWeekOrder:
   null }` for regular. Every scoped session query builds its where from it, so
   user isolation stays in one place. `fetchAllTimeEnrichedSets(userId,
   { scope })`, `loadSummary(userId, { from, to, scope })`,
   `loadExerciseDetail(userId, { ..., scope })` and
   `loadExerciseRoster(userId, { activeOnly, scope })` take it. With no scope
   passed, results are the same as today apart from the added meta in 2.
2. `loadSummary` adds to `meta` in BOTH scopes: `scope`, and `blockWorkouts` =
   the number of the user's block sessions in the range that have at least one
   set.
3. Personal records are always judged against ALL training.
   - `buildSummary` keeps receiving the unfiltered `allTimeEnrichedSets`. Add
     an optional `prSessionTimes` (a Set of performedAt ms, or null). When
     given, only PRs whose `performedAt` is in it are listed. In regular scope
     the loader passes the performedAt of the regular sessions in range.
   - `buildExerciseDetail` takes an optional `recordSets`; when given,
     `personalRecords` is computed from those sets (same identity filter) and
     everything else from the scoped sets. In regular scope the loader passes
     the unfiltered sets.
4. HTTP: `GET` summary, exercise index and exercise detail accept `?scope=`.
   Missing or empty = all. Anything else than `all` / `regular` = 400
   `{ error: "scope must be all or regular" }`.
5. `loadBlockRuns` rows gain `workoutsDone` (completed sessions of that run)
   and `lastWorkoutAt` (ISO string of the newest completed session's
   performedAt, or null). Sessions counted are the user's own.
6. `loadBlockSummary`'s off-block count uses `blockWeekOrder: null` in place
   of `blockRunId: null`. Nothing else in that function changes.
7. Connector (`mcpServer.js`), following the existing `registerTool` pattern
   (closure user id only, `stamp`, `guardPayloadSize`, read-only annotations):
   - optional `scope` enum on `get_training_summary`, `get_exercise_detail`
     and `list_exercises`, default all. Descriptions say in one sentence that
     block workouts are planned work whose loads can look like a drop next to
     regular training, and that `scope: "regular"` leaves them out. The
     coverage `loadSummary` call inside `get_exercise_detail` uses the same
     scope.
   - `get_recent_sessions`: each row gains `block`: null for a regular
     workout, else `{ name, week, day }` (block template name, or null when
     the block was deleted; `blockWeekOrder`; `blockWorkoutOrder`). Update the
     description.
   - new `list_blocks`: returns `loadBlockRuns`. Description: every block the
     user has started, newest first, with the id for `get_block_progress`.
   - new `get_block_progress` with required integer `blockRunId`: returns
     `loadBlockSummary` as is. Null = toolError "Block not found". Description:
     planned against logged, week by week; it may carry a forecast, which is
     an estimate from the lifter's own pace, never a promise; do not recompute.
   - loaders are injectable through the existing `deps` argument, the way
     `createDraftForUser` is, so tests need no database.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run test:unit` green from server/ (no DB in this lane; mock prisma or
  inject deps, following how existing server/test/lib tests do it).
- `sessionScopeWhere("u", "regular")` equals `{ userId: "u", blockWeekOrder: null }`;
  `sessionScopeWhere("u")` equals `{ userId: "u" }`.
- buildSummary: sessions A 100x5, B 120x5, C 110x5 of one lift in time order,
  all in range, all three in `allTimeEnrichedSets`. With `prSessionTimes` of
  only A and C, `prs` is empty (C does not beat B). With all three, B's PRs are
  listed. Without the option, output is unchanged.
- buildExerciseDetail with scoped sets A and C and `recordSets` A, B, C:
  `personalRecords.weightPR.value` is 120 and `topSet.weight` is 110.
- Controller: `?scope=block` gives 400 with the exact error on all three routes.
- MCP tests through the in-memory client (pattern:
  test/lib/mcpBlockDraftTools.test.js): both new tools listed read-only; the
  user id given to a loader is the closure id even when the arguments carry a
  `userId`; `scope` reaches the loader; `get_block_progress` for a missing run
  is an error result reading "Block not found".
- A grep of your diff shows no new session query without `userId`.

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
