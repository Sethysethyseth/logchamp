# Fable notes - LogChamp

Review pass, 2026-11-16. Branch `fable-pass` (cut from `motion-wave`).
This file is the only change - no code was touched, because this
machine has no Node, so nothing could be built or tested here. Delete
the file once the items are done or rejected.

Not read: `docs/HANDOFF-ARCHIVE.md`, most of `docs/tasks/`, the specs.
The numbers below come from `git log`, `wc -l` and grep over the tree
at `d5a9b9d`.

## The short verdict

The code is in better shape than a 785-commit, mostly agent-written
repo usually is. Almost nothing is unreachable: three unused components
and roughly 150 dead CSS classes in the whole client. The server
analytics engine is the cleanest part - pure functions, fixture tests,
no DB.

The slop is not in the code. It is in **where the effort goes**, and in
two files that have grown past the point where the relay can work on
them safely.

## Direction: the product says one thing, the commits say another

AGENTS.md: "analytics-first ... differentiates on the insight layer, not
logging UX."

What the tree says:

| Area (client) | Lines |
| --- | --- |
| Blocks (builder, import, run, log) | ~17,600 |
| Arena / motion / crown / scenes | ~8,800 |
| Coach / AI connector | ~5,750 |
| Analytics | ~4,050 |

- `server/src/analytics/` was last touched **Oct 9**. Six commits to it
  since Sept 1, out of roughly 390.
- In the last 250 commits, `docs/tasks/` took more line changes
  (15,183) than `client/src/components` (14,652). `docs/design` took
  another 11,979. The process is out-writing the product.
- The last five weeks are the Arena: a canvas engine, a camera, a pixel
  body map, a crown that swings from where you grab it, tab swipes.

None of that is badly built. The question is whether it is the product.
A lifter picks an analytics-first tracker because it tells them
something their current app does not. The Arena makes the app nicer to
be in; it does not tell them anything. The body map on the Analytics
board is the one place the two meet - the motion work carrying an
actual insight (what is due, what is lit) - and it is the best thing in
the wave for that reason.

Suggestion, not a rule: for the next wave, have the block author answer
one line per unit - **"what does the lifter know after this that they
did not know before?"** If the answer is "nothing, it feels better",
that is allowed, but cap it (say one unit in four). The Oct 9 motion
stance said "analytics first"; the cap is how that survives contact
with how fun the Arena is to build.

Three features are each big enough to be the product on their own:
blocks, the coach, the AI connector (MCP + WorkOS). Each has its own
server surface, tests and failure modes. Worth deciding which one you
would keep if you could only keep one, and letting the other two stop
growing. My guess from the code: the connector is the most distinctive
(your data, in whatever AI you already use), the coach is the most
expensive to keep honest, and blocks are the largest by far for a
feature the anti-goals say is not the differentiator.

## What is slop / not needed

Ordered by how sure I am.

1. **Three dead components** - nothing imports them:
   - `client/src/components/programs/CommunityProgramsSection.jsx` (188)
   - `client/src/components/workout/QuickPickTemplates.jsx` (50)
   - `client/src/components/workout/SecondaryActions.jsx` (28)
2. **Dead CSS in `client/src/index.css`** - about 150 class names that no
   `.js`/`.jsx` file mentions. They cluster, which is how you can tell
   they are whole deleted screens rather than noise: `home-*` (46, the
   old dashboard), `programs-*` (~20), `session-log-*` /
   `session-page-*` (~20), `recent-*`, `workout-tab-*`, `block-week-*`.
   Full list at the bottom. Not dead despite matching the grep:
   `hm-cell--0..4` (built as a template string), `sr-only`.
3. **Root clutter:** `claudefiledrop/` (three screenshots),
   `server/.curl_lo.txt`, `server/test.http`,
   `cursor-task-block-template.md` (says "you paste into Cursor" - the
   pre-v5 flow; `docs/tasks/_TEMPLATE.md` is the live one, but AGENTS.md
   still points at the root file for the DELIVERY format).
4. **`client/package.json`:** `dev:mobile` and `dev:host` are the same
   command.
5. **Two JWT libraries:** `jsonwebtoken` (`server/src/lib/jwt.js`) and
   `jose` (`server/src/ai/tokenVerifier.js`). `jose` does both jobs.
   Low value; do it only if touching auth anyway.
6. **Lint errors carried as "already there"** (HANDOFF, Nov 16):
   `arenaEngine.js` `paintFace` has an unused `bh` param, plus
   `Cascade.jsx` and `RouteTransition.jsx` ref-in-render. A known-red
   lint lane stops being a lane - new errors hide behind the old ones.
   Fix the three, or disable the rule on those lines with a reason, so
   lint can go back to zero and join CI.
7. **`docs/tasks/` is 243 files, 3 MB, 41 of them findings/reports.**
   Landed blocks are history. Move everything `LANDED` from a merged
   wave into `docs/tasks/archive/<wave>/` so the live queue is what an
   agent sees when it lists the directory.

## Needed, and at risk

1. **`client/src/pages/SessionDetailPage.jsx` - 5,090 lines, 181 hook
   calls, 80 commits.** This is the logger: the one screen that must
   never break. The main component alone is ~2,400 lines;
   `SessionExerciseBlock` is ~900 and `SessionExerciseFields` ~1,200.
   At this size a cheap builder cannot hold the file in its head, and
   "FILES TO TOUCH: SessionDetailPage.jsx" tells a reviewer nothing
   about blast radius. It also means no two units can run in parallel
   if both touch the logger.
   The first 580 lines are ~30 pure helpers (`groupSetsIntoRenderUnits`,
   `sessionSetDraftDirty`, `visibleSetCountForExercise`, ...). They
   have no tests, and they are exactly the kind of code your analytics
   lane tests well.
2. **`client/src/index.css` - 10,644 lines.** Newer work already goes
   to `client/src/styles/*.css`; the old file never got split. Every UI
   unit collides on it.
3. **`server/src/controllers/sessionController.js` - 2,117 lines.** Same
   shape as 1, lower urgency.
4. **No client tests at all.** Server has 70 test files; the client has
   a build and a rig. The rig is good, but it is a smoke.

## Left for a smaller model

Each is one unit. Every one needs `npm run build` (client) and
`npm run test:unit` (server) green after.

- **A. Delete the three dead components** (list above). Done when:
  `grep -rn "CommunityProgramsSection\|QuickPickTemplates\|SecondaryActions" client/src`
  is empty and the build is green.
- **B. Delete dead CSS from `index.css`,** one cluster per commit
  (`home-*` first). For each class: grep `client/src` for the name AND
  for its prefix inside a template string before deleting. Done when:
  build green, check-hex clean, rig at 412 Classic + Arena shows no
  visual change on Home, Programs, the logger.
- **C. Move the pure helpers out of `SessionDetailPage.jsx`** (lines
  ~90-580, everything above `SessionExerciseFields` that is not a
  component) into `client/src/lib/sessionLogic.js`. Move only - no
  edits to bodies. Done when: the page imports them, the diff is a pure
  move, build green.
- **D. After C: a client unit lane.** Vitest is a new dev dependency
  (gate item 5 - ask Seth). Tests for `groupSetsIntoRenderUnits`,
  `sessionSetDraftDirty`, `visibleSetCountForExercise`,
  `promotionPayloadFromDraft`. Add to CI.
- **E. After C: split the components.** `SessionSetRow`,
  `SessionExerciseFields`, `SessionExerciseBlock` each to their own
  file under `client/src/components/session/`. One per unit, move only.
  This one wants the frontier seat to author the block, and a full
  logger smoke on a phone after each.
- **F. Root cleanup:** delete `claudefiledrop/`, `server/.curl_lo.txt`,
  `server/test.http`, the duplicate `dev:host` script; fold the
  DELIVERY format from `cursor-task-block-template.md` into
  `docs/tasks/_TEMPLATE.md`, repoint AGENTS.md, delete the root file.
- **G. Lint to zero,** then add `npm run lint` to
  `.github/workflows/ci.yml`.
- **H. Archive landed task files** (item 7 above). Check first that
  `scripts/wave-status.mjs` and the skills do not glob the directory
  in a way the move breaks.

## Agent docs that have drifted

These are read by every agent every session, so a wrong line costs more
here than anywhere.

- AGENTS.md says "the local folder name stays `workout-db`" and "the
  repo lives under OneDrive". On this machine it is
  `C:\Users\Sethj\logchamp`, outside OneDrive. If the laptop differs,
  say "on the laptop"; if not, both lines are stale.
- CLAUDE.md's division-of-labor section is a changelog (v3, v4, v5,
  v5.2, v5.3, each with its date) wrapped around the current rules. An
  agent needs the rules; the history is in git and HANDOFF-ARCHIVE.
  Rewritten as current state only it would drop from ~110 lines to ~40.
- `WORKOUTDB_MASTER_PROMPT_17.md`: a version number in a filename means
  it is replaced by hand. If it is still current, drop the number; if
  not, say so in its first line.

## Appendix - CSS classes in index.css with no reference in client/src

Heuristic: the class name does not appear as a substring in any `.js`
or `.jsx` file. Verify each before deleting (item B).

ai-connector-address ai-consent-state ai-key-row__mask 
analytics-ghost-exec-meters analytics-ghost-exec-row barbell__plate--l3 
barbell__plate--r3 block-table-workout block-week-body block-week-chevron 
block-week-header-row block-week-header-title block-week-header-toggle 
block-week-nav-btn block-week-panel--open block-weeks-builder 
btn--quiet-history exercise-roster-stat exercise-roster-stat--delta 
exercise-roster-stat__label exercise-roster-stat__value history-row__done 
hm-x-caption hm-x-labels home-action-block home-action-hint home-build-card 
home-build-card--featured home-build-card--secondary home-build-card__hint 
home-build-card__label home-build-later__grid home-build-later__lead 
home-build-later__title home-current-block-card__link 
home-current-program-pill home-dashboard home-from-saved-extras 
home-planning-actions home-planning-actions__btn 
home-planning-actions__buttons home-planning-actions__label 
home-planning-card home-primary-actions home-primary-actions__lead 
home-primary-actions__start home-primary-actions__title 
home-quick-workout-btn home-resume-card home-resume-card__cta 
home-resume-card__eyebrow home-resume-card__meta home-resume-card__name 
home-resume-card__title home-saved-workout-list home-saved-workout-row 
home-saved-workout-row__main home-saved-workout-row__name 
home-saved-workout-row__start home-secondary-links home-start-workout 
home-start-workout__actions home-start-workout__from-saved 
home-start-workout__from-saved-all home-start-workout__from-saved-head 
home-start-workout__from-saved-title home-start-workout__lead 
home-start-workout__quick home-start-workout__title home-welcome-card 
legend-dot legend-dot--accent legend-dot--context library-empty__title 
loading-page__barbell loading-page__crown nav-tab--disabled password-toggle 
profile-hub-stat-tile profile-hub-stat-tile__label 
profile-hub-stat-tile__value programs-create-card 
programs-create-card__title programs-create-primary programs-current-pill 
programs-filter-chip programs-filter-chip--active programs-filter-chips 
programs-filter-row programs-filter-row__label programs-intro programs-page 
programs-scope-switch programs-scope-tab programs-scope-tab--active 
programs-tab programs-tab--active programs-tablist programs-type-tab 
programs-type-tab--active programs-type-tab__title programs-type-tablist 
quick-log-display-prefs__footnote recent-activity-list recent-activity-row 
recent-activity-row__main recent-activity-row__title 
recent-activity-row__when recent-workout-card recent-workouts-grid 
session-add-exercise-form session-completed-blocks session-finish-cta 
session-finish-cta--bottom session-live-options session-live-options-body 
session-live-options-details session-live-options-summary session-log-back 
session-log-menu session-log-menu-wrap session-log-more session-log-topbar 
session-log-topbar__center session-log-topbar__meta session-log-topbar__row 
session-log-topbar__title session-page-header session-page-header--summary 
session-page-meta session-page-meta__sep session-page-title 
session-page-toolbar session-section-heading session-status-pill--done 
session-summary-header-row session-summary__exercise-tracked 
session-toolbar-btn settings-palette-swatch--champ 
settings-palette-swatch--chill settings-palette-swatch--crimson 
settings-palette-swatch--forest settings-palette-swatch--iron 
settings-row--identity settings-theme-list settings-theme-row 
settings-theme-row__label skeleton__tabs--library st-delta st-delta--up 
st-delta__label st-matched st-matched--up stat-tile-value--up sub-card 
sub-card-list week-strip__day--future week-strip__dot 
whats-new-archive-entry workout-builder-insert workout-hero__session-title 
workout-tab-history workout-tab-history__list workout-tab-history__title 
workout-tab-recent__row-title workout-tab-recent__row-when 
workout-tab__community workout-tab__community-link 
