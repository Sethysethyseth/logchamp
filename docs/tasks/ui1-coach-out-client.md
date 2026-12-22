# TASK ui1: Take the in-app AI coach out of the client

STATUS: DISPATCHED
MODEL: sonnet

CONTEXT:
First unit of the UI refresh wave (`docs/design/mocks/ui-refresh/README.md`).
Seth: the in-app chat coach goes. People use their own AI through the
LogChamp connector instead (`/profile/ai`, `AiConnectorPage`). Two other AI
features STAY and share code with the coach: the palette maker
(Appearance) and "Have AI fix this file" (block import).

FILES TO TOUCH (client only):
- `client/src/App.jsx`, `client/src/components/Layout.jsx`
- DELETE: `pages/CoachPage.jsx`, `context/CoachSessionContext.jsx`,
  `components/library/CoachConversationList.jsx`,
  `components/blocks/builder/CoachDraftCard.jsx`, `lib/coachSuggestions.js`,
  `styles/coach-page.css`, `styles/coach-history.css`,
  `styles/coach-working-bar.css`, and everything in `components/coach/`
  except `AiWait.jsx`, which MOVES to `components/ai/AiWait.jsx`
- `pages/DashboardPage.jsx`, `pages/AnalyticsPage.jsx`,
  `pages/SessionDetailPage.jsx`, `pages/SessionsPage.jsx`,
  `pages/ProfilePage.jsx`, `pages/ImportBlockPage.jsx`,
  `pages/profile/AiConnectorPage.jsx`, `pages/profile/AppearancePage.jsx`
- `components/blocks/builder/BlockBuilder.jsx`, `BlockSettingsSheet.jsx`,
  `components/blocks/import/AiLayoutOffer.jsx`, `ImportPreviewStep.jsx`
- `components/ai/AiConsentFacts.jsx`, `components/workout/PersistentWorkoutBar.jsx`,
  `components/LoadingState.jsx`, `components/motion/*` (only coach mentions)
- `components/arena/ArenaStage.jsx`, `components/arena/arena.css`,
  `lib/arenaBoards.js`, `lib/arenaSheet.js` (only the coach parts; leave
  `arenaEngine.js` alone, another unit rewrites it)
- `lib/screenLayout.js`, `lib/coachKeyboardFit.js` + `lib/visibleBand.js`
  (delete only if nothing else uses them), `api/coachApi.js`
- CSS: `index.css`, `styles/arena-skin.css`, `styles/ai-access.css`,
  `styles/blocks/bk-builder.css` (coach rules only)
- `server/test/lib/*.test.js` ONLY where a test loads a client file you
  changed (e.g. `homeBoard.test.js`)
Do NOT modify anything outside these files. No file under `server/src`.

CHANGE:
1. Remove the coach surfaces: the `/coach` page, the masthead bubble on Home,
   the "Ask the coach" row and question chips on Analytics, the panel on a
   finished workout, the working bar, saved conversations in History, "Ask
   the coach about this block", "Draft with the coach" on a new block.
2. `/coach` (with any query) redirects to `/profile/ai` with `replace`, the way
   other retired routes in `App.jsx` redirect. Old bookmarks must not hit a
   blank page.
3. Where "Draft with the coach" sat on a NEW empty block, put one quiet text
   link: "Build it with your own AI" -> `/profile/ai`. Nothing else is added
   anywhere.
4. If History's conversations were a tab or a segment, remove that control
   too and leave the workouts list as the page.
5. `coachApi.js`: remove what nothing calls now (ask stream, stop,
   conversations, block draft). Keep status, key save / delete, palette,
   import map, import fix. Keep the file name and the `/coach/...` request
   paths: the server routes are not renamed.
6. The `coach` id in `ANALYTICS_TOP_SECTIONS` is a stored contract. Retire it:
   no longer offered or drawn, and a saved layout that contains it still
   loads with every other saved choice intact.
7. Wording: anything a user can still read says "AI", not "the coach" (e.g.
   "Uses 1-4 AI uses" reads badly: write "Costs 1-4 AI uses"). In
   `AiConsentFacts`, describe only what still exists. Do not reword text that
   has nothing to do with the coach feature.
8. NOT the AI coach, leave as is: "Coach note" on block days
   (`splitPlanNotes.js`, `BlockExerciseCard.jsx`, `PlanLine.jsx`,
   `RunDayCard.jsx`). That is a note written by the program's human author.
9. Leave `data/whatsNew.js` alone (release notes are a later unit).
10. Arena: `ArenaStage` stops reading the coach session and stops sending
    `chalk`; the `coach` facet and its peek line go. The room otherwise looks
    and behaves exactly as today. `arenaEngine.js` tolerates `chalk: null`.
11. Delete the CSS rules that only the removed pieces used. Grep each class
    before deleting: `AiWait`, the import page and Appearance share some.
    Never delete stored user data keys at runtime.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run build` clean from `client/`; `npm run test:unit` green from
  `server/`; `npx eslint` on touched files adds no new errors.
- `grep -rniE "askCoach|CoachPanel|CoachPage|CoachSession|CoachWorkingBar|CoachDraft|CoachConversation|coachSuggestions" client/src`
  returns nothing outside `data/whatsNew.js`.
- `grep -rni "coach" client/src` : list every remaining hit in the report
  with a reason (human coach notes, `/coach/...` API paths, key names).
- No import of a deleted file, no undefined CSS class left on an element you
  touched, no unused import.
- A saved layout `[{id:"tiles",on:false},{id:"coach",on:true}]` resolves
  without a coach row and with tiles still off (test it in the unit lane).
- `node scripts/check-hex.mjs` reports nothing new.
- STATE MATRIX, by reading the code paths (no rig needed): Home idle, Home
  with a live workout, Analytics all four views, finished workout, History,
  new block, import a block, Appearance palette maker, AI access page: every
  remaining control still has its handler.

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
