# TASK wn1-tour-ghost: a ghost haunts the corner until you take the What's New tour

STATUS: LANDED b2d3aaa
MODEL: sonnet            <!-- the builder -->

CONTEXT:
The What's New tour (`WhatsNewTour.jsx`) opens by itself once per release on
prod. Its first card now jokes that if you do not help, it "will haunt the
corner of your screen somewhere, probably, maybe". Seth wants that to be real:
bail out and a tiny ghost stays in a corner; tap it and the tour comes back.
Which corner is NOT decided yet, so placement must be a one-line change.

FILES TO TOUCH:
- `client/src/lib/tourGhost.js` (new: the rules and the stored state)
- `client/src/components/whatsnew/TourGhost.jsx` (new: the ghost button)
- `client/src/styles/tour-ghost.css` (new)
- `client/src/components/whatsnew/WhatsNewGate.jsx` (mount the ghost, reopen the tour)
- `client/src/components/whatsnew/WhatsNewTour.jsx` (ONLY report on close whether they helped)
- `client/src/pages/profile/WhatsNewPage.jsx` (ONLY pass that result on)
- `server/test/lib/tourGhost.test.js` (new)
Do NOT modify anything outside these files. Seth and Opus are editing the words
in `whatsNew.js` and `WhatsNewTour.jsx` at the same time: never touch
`whatsNew.js`, and keep the `WhatsNewTour.jsx` change to a few lines around
`close()` with no reformatting.

CHANGE:
1. "Helped" means: they gave at least one score or a note (the existing
   `something`), OR they got to the last card. Anything else is bailing.
   `WhatsNewTour` calls `onClose(helped)`. Every way out counts the same:
   the X, "Nah, I'm good", Escape. Existing sending behaviour is unchanged.
2. State, per account on this device, in the style of `lib/slopDraft.js`
   (localStorage, key prefix `workoutdb-`, every access wrapped so private mode
   never throws). For one release id an account is `haunted`, `rested` or has no
   state. Bailing -> haunted. Helping -> rested. On prod, rested is final for
   that release: bailing on a later replay from Profile does not bring the ghost
   back. Off prod (`isProdEnv()` false) bailing always haunts, so it can be
   looked at repeatedly. State for an older release id is ignored.
   Keep the decision itself in pure functions with no imports, so the test can
   run the file the way `server/test/lib/slopCheck.test.js` runs `slopCheck.js`
   (pass "is prod" in as an argument).
3. The ghost shows when all are true: logged in; the latest release has a
   `tour`; state is haunted for that release; no tour is open (from the gate or
   from the What's New page); no loader crown in play (`useCrownInPlay`); not on
   `/log-workout` or `/sessions/<id>`; focus is not in a text field (the phone
   keyboard is up). It must work off prod too: Seth previews it on staging by
   bailing out of "Tap through it" on `/profile/whats-new?preview=1`. The
   pop-up opening BY ITSELF stays prod-only.
4. It appears right after bailing, without a reload, including when the bail
   happened on the What's New page. Tapping it opens the same tour. Bailing
   again keeps it. Helping removes it at once and for good.
5. Placement: one exported constant in `TourGhost.jsx` picks the corner:
   `bottom-right` (the default), `bottom-left`, `top-right`, `top-left`, all four
   working. Bottom corners sit above the bottom nav on a phone
   (`--bottom-nav-height` plus the safe area). It peeks from the screen edge,
   half hidden, and never widens the page. It sits above the page and below
   every sheet, dialog, editor bar and the tour.
6. Look: a small chunky PIXEL ghost, inline SVG of squares on a grid like the
   app's other pixel art, two eyes, wavy hem. About 32px of ghost inside a tap
   target of at least 44x44px. Tokens only, no hex. It must read on all 5
   palettes in light and dark, with Arena on and on Classic. A slow idle bob and
   a blink; it leans out on hover and focus. Transform and opacity only. With
   `prefers-reduced-motion` it is still. Real `<button>`, visible focus ring,
   `aria-label="Back to What's New"`.

ACCEPTANCE CRITERIA (machine-checkable):
- `npm run test:unit` green from `server/`, with new tests covering: no state +
  bail -> haunted; haunted + bail -> haunted; haunted + help -> rested; rested +
  bail on prod -> rested; rested + bail off prod -> haunted; state for another
  release -> not haunted; garbage in storage -> not haunted; hidden on
  `/log-workout` and `/sessions/abc`, shown on `/`, `/sessions`, `/analytics`.
- `npm run build` clean from `client/` with `VITE_API_URL=http://localhost:3000` set.
- `node scripts/check-hex.mjs` reports nothing new.
- `git diff` on `WhatsNewTour.jsx` is under 15 changed lines.
- State matrix, by reading the code and saying where each is handled: idle page;
  live workout page; tour open; tour opened from Profile; keyboard up; Edit Home
  bar open; Arena full view; logged out.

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
