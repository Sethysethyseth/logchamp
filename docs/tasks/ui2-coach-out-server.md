# TASK ui2: Take the in-app AI coach's chat out of the server

STATUS: DISPATCHED
MODEL: sonnet

CONTEXT:
UI refresh wave. The in-app chat coach goes; `ui1` removes it from the client
in parallel. The palette maker and "Have AI fix this file" STAY and share the
same provider code, key storage and weekly allowance. The connector
(`server/src/ai/`) is untouched.

FILES TO TOUCH (server only):
- `server/src/routes/coachRoutes.js`, `server/src/controllers/coachController.js`
- `server/src/coach/` (delete what only the chat and block draft used)
- `server/src/app.js` (only if a comment or a limit names a removed route)
- `server/test/lib/coach*.test.js`, `server/test/lib/cursorProvider.test.js`
- other `server/test/**` files only where they import something removed
Do NOT modify anything outside these files. No `client/`, no
`server/prisma/`, no `server/src/ai/`, no `server/src/analytics/`.

CHANGE:
1. Remove these routes and their handlers: `POST /coach/ask`,
   `POST /coach/stop`, `POST /coach/block-draft`, and all four
   `/coach/conversations` routes.
2. KEEP, behaving exactly as now: `GET /coach/status`, `PUT` and
   `DELETE /coach/key`, `POST /coach/palette`, `POST /coach/import-map`,
   `POST /coach/import-fix`, with their auth, rate limits, consent checks,
   weekly caps, usage ledger, key order, provider choice and error codes.
   Route paths, env var names and config stay (rename boundary, AGENTS.md).
3. Delete modules nothing uses any more (candidates: `askCoach.js`,
   `coachRequest.js`, `conversationStore.js`, `conversationTitle.js`,
   `streamRegistry.js`, `prompt.js`, `appGuide.js`, `blockDraft.js`, and the
   streaming halves of the providers). Prove each with grep first. If a kept
   route needs a helper from one of them, move that helper to the kept module
   that uses it, unchanged.
4. Do NOT touch the database: no schema edit, no migration, no code that
   deletes saved conversations. The tables stay. Account deletion and data
   export must keep covering them if they do today.
5. Delete tests that only cover removed code. A test file covering both keeps
   its tests for the kept part. Do not weaken a kept assertion.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run test:unit` green from `server/` (note the before and after counts).
- `node -e "require('./src/app.js')"`-style load check from `server/`, or the
  nearest equivalent that opens no database connection, succeeds: no missing
  module. State the exact command you used.
- `grep -rnE "coach/(ask|stop|conversations|block-draft)|askCoach|streamRegistry|conversationStore|draftBlock" server/src`
  returns nothing, or each hit is explained.
- Report the list of deleted modules, each with the grep showing no importer.
- Report every `COACH_*` env var still read, and by which file.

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
