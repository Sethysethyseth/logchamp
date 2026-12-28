# QUEUE - task-queue index (single writer: Claude Code)

Format: `<status> | <file> | <one-line scope> | <notes>`
Statuses: DRAFT / QUEUED / DISPATCHED / AWAITING-REVIEW / LANDED <sha> / BOUNCED
(protocol in README.md)

## Waves (newest first)

**Five tabs (FT), December 27-28, 2026 (Opus seat, cloud).** Built in-seat after five preview rounds, no block files.
Design and what Seth said each round: `docs/design/mocks/five-tabs/README.md`.

LANDED dca2360 | the five tabs | Home, Analytics, Blocks, Workouts, Profile (PR 34) | opus, in-seat
LANDED 4d77b4c | 38 gear models | new machines and bars, each with a landing and a rep (PR 35) | drawn by a helper agent, reviewed and landed by opus
LANDED 5ed9744 | high cable | Seth's pick B, cable straight down (PR 36) | opus, in-seat
LANDED Dec 28 in-seat | fp8-pwa-icons.md | home screen + tab icons, "Light inside" | drawn by `docs/design/mocks/app-icon/gen.py`, not Seth's PNGs
NEXT, needs Seth's computer | phone app, then the one-row lock screen card | `docs/specs/phone-app.md`; then audio logging | ask his OK on Capacitor first

**What's New walkthrough (WN), opened December 25, 2026 (Opus seat, desktop).** Seth
goes through the tour card by card; words are changed in-seat, builds go to the builder.

LANDED b2d3aaa | wn1-tour-ghost.md | bail out of the tour and a small ghost keeps it one tap away | builder, sonnet. Corner: Seth picks later
LANDED b2d3aaa | wn2-tour-walks-the-app.md | the tour opens the real screens instead of pictures | opus, in-seat. Copy trimmed after the block was written: whatsNew.js wins

**Block analytics (BA), opened December 22, 2026 (Opus seat, desktop).** Blocks
stop cluttering regular analytics, get their own look, and forecast against
the plan. N = 3; What's New folds into the unreleased `2026-12-arena-floor`.
ORDER: ba1 + ba2 in parallel (disjoint), ba3 in-seat meanwhile.

LANDED b88a776 | ba1-training-scope.md | `scope=regular`, connector knows blocks | builder, sonnet. Parallel with ba2
LANDED 1f4b55a | ba2-block-forecast.md | plan vs actual, forecast, day grid, finish date | builder, sonnet. Parallel with ba1
LANDED ff6f8b7 | ba3 block views | Regular / Blocks / Everything switch, block look, forecast charts | opus, in-seat
LANDED 980d63e | ba4 two pages | Lifts against the plan first, Days second | opus, in-seat

**Assistant set fixes, December 22, 2026.** One unit, no block file.

LANDED ff23210 | see and fix sets | five connector tools, own switch, undo, one migration | opus, in-seat

**Exercises (SE), opened December 22, 2026 (Opus seat, cloud session).** Search,
missing lifts, gear models, custom exercises.

LANDED (see git log "se1") | se1 exercise search | common lifts first, learns yours, typos and spacing | opus, in-seat
LANDED (see git log "se2") | se2 left/right sets | pairs by side, X removes one side, no "Set null" rows | opus, in-seat
LANDED (see git log "se3") | se3 search names | other names for a lift find it, search only | opus, in-seat
LANDED 4d32186 | se4 missing lifts | catalog + migration | opus, in-seat. PR 17; staging migrated Dec 22, prod waits for "migrate prod"
LANDED 344f71b | se6 gear models | ten machines, 95 lifts off the plain peg | opus, in-seat
LANDED c89416c | se7 gear for custom exercises | drawn like the closest known lift | opus, in-seat
LANDED 86d0043 | se8 gear pick | optional line on the exercise sheet + migration | opus, in-seat. Staging migrated Dec 22
LANDED 887cde1 | se9 forgiving search | set-up words dropped, muscle names, short typos + missing-lifts list | opus, in-seat
LANDED 36eafdf | se10 everyday lifts | 48 lifts, 5 search names + migration | opus, in-seat. Staging migrated Dec 22
LANDED (see git log "se5") | se5 custom exercise sheet | one screen, muscles filled in from the name | opus, in-seat

**UI refresh 2 (UI2), opened December 22, 2026 (Opus seat, cloud session).**
Seth's staging feedback. Base is the cloud branch
`claude/fervent-edison-4ikq8z` (PR 5 into `dev`), not `dev`. Designs of record:
`docs/design/mocks/tabs-3d/`, `docs/design/mocks/login-city/`. N = 5.
ORDER: ui9, ui12 in-seat; ui10 + ui11 in parallel (disjoint); ui13 last.

LANDED 9dc4aec | ui9 arena polish | bench, muscle board, bare Home, gear waits to be seen, Analytics tab order | opus, in-seat. 1/5
LANDED (see git log "ui10") | ui10-halls-3d.md | History, Library, Profile rooms in 3D | builder, sonnet. Parallel with ui11
LANDED (see git log "ui11") | ui11-library-history-pages.md | Library and History pages match Home and Analytics | builder, sonnet; Opus added the lift name to GET /sessions/mine and Home's button corners. 3/5
LANDED (see git log "ui12") | ui12 login city | open arena (Seth's pick): login scene, crown lands on the arena, walk into Home | opus, in-seat. 2/5
LANDED (see git log "ui13") | ui13 What's New | folded into the unreleased `2026-12-arena-floor` | in-seat. 5/5
LANDED PR 6-9 | ui14 Seth's first nitpicks | login crown + moonshot, gear reps, one Layout page | opus, in-seat
LANDED cf01003 | ui15 Seth's second nitpicks | scroll into the full view, plates match the board, tappable rep targets, three rooms with depth | opus, in-seat. WAVE CLOSED Dec 22 (Seth: "this all looks good for now")

**UI refresh (UI), opened December 21, 2026 (Opus seat, desktop).** Design of
record: `docs/design/mocks/ui-refresh/`. The arena room is built in-seat by
Opus (judgment-heavy); builders take the rest. N grows as units are authored.
ORDER: ui1 + ui2 in parallel (client / server, disjoint). Page units after ui1.

LANDED | ui1-coach-out-client.md | in-app coach out of the client, palette maker and AI file fix stay | builder, sonnet. Parallel with ui2
LANDED | ui2-coach-out-server.md | coach chat routes and modules out of the server, no DB change | builder, sonnet. Parallel with ui1
LANDED | ui3-arena-parts.md | 3D room, gear, sprite as modules, pixel parity with the preview | builder, sonnet. New files only, parallel with ui1 + ui2
LANDED | ui4 arena wiring | one 3D room, camera move, platform per tab, all of today's arena behaviour kept | opus. After ui3
LANDED | ui5-strength-exercises.md | Strength first, one green number, wide graphs, e1RM chart first | builder, sonnet. After ui3
LANDED | ui6-muscles-rows-ai-page.md | tap a muscle for its weeks; AI access page leads with the connector | builder, sonnet. Parallel with ui3
LANDED | ui7 New best Home section | off by default, in the existing editor | opus, in-seat (smaller than its brief)
LANDED | ui8 What's New | release `2026-12-arena-floor` | opus, in-seat

**Free layout (FL), opened December 21, 2026 (Opus seat, desktop).** First
unit through the Sonnet builder. Prototype: `docs/design/mocks/customize-free/`.
N = 1; its What's New entry folds into the unreleased Block Lens release.

LANDED 55013d9 | fl1-home-free-layout.md | arrange Home on Home: free drag, two cards per line, hide / undo, Arena look | builder, sonnet. WAVE CLOSED Dec 21 (Seth). In-seat follow-ups, no block: 26a02e1 (Analytics editing, tab push, Arena signs out), 6ea72d7 (tabs permanent, hold no longer redraws the arena every frame)

**Block Lens wave (BL), opened November 20, 2026 (Opus seat, cloud session).**
Branch `claude/wonderful-gauss-xxyvet` (inside `dev` since Dec 5). Design of record:
`docs/design/mocks/block-lens/` (README; `customize.html` is the running
prototype for bl5, `arena-in-tab-order.prototype.diff` the running
prototype for bl1). Authored in-seat: no Cursor recon lanes (cloud
session, recon done directly). N = 6.
ORDER: bl1 + bl2 + bl3 in parallel (FILES TO TOUCH disjoint - bl2 owns
`index.css` and `sessionRoutes`, bl3 owns the analytics routes / access /
`analyticsApi.js`, bl1 only the arena; neither touches
`server/src/analytics/index.js`). bl1 and bl2 both need the smoke rig
(ports 3000/5173): run their RIG steps one at a time. Then bl4 (after bl2 +
bl3). Then bl5 (after bl2 + bl4). Then bl-wn LAST. Wave end = HARD STOP for
Seth's smoke, then the gate (bl3 cross-user isolation is the security read).
LANDED c0ef684 | bl1-arena-room-in-tab-order.md | the room in tab order (Home, Analytics, History, Library, Profile), coach corner out, Analytics' own standing board, /coach stands at Home | MODEL opus. Start from the prototype diff; clean up its +104 literals. Parallel with bl2, bl3. 1/6. Dispatched Nov 20 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 60-minute hard kill; parallel with the other two, rig ports serialized by dispatch note. Run clean first try (CLI idled after DELIVERY.md, killed by PID). Audited Nov 20: lanes fresh-green, scope 3/3 files, order check ok; deviations accepted (focusIn wrapper over clampFocus - gate follow-up; /coach rail reads THE PLATFORM; patch not git apply).
LANDED 28823c7 | bl2-home-this-week-sections.md | Home as sections (start locked, upnext, week, beat ON, due OFF, highlights, recent) + `screenLayout.js` registry/resolver + `GET /sessions/next-targets` for Beat last time; Top set / Top gain leave Home | MODEL opus. Parallel with bl1, bl3. 2/6. Dispatched Nov 20 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane-2`, 60-minute hard kill; parallel with the other two, rig ports serialized by dispatch note. Run clean first try (Opus 5.5 medium). Audited Nov 20: lanes fresh-green (594 unit, 7 new), scope ok, API seam {source, rows[name,last,next]} matches the client, route user-scoped and before /:id, tokens resolve. Deviations accepted: separate cards per section (prototype over mock), PRs stat = raw PR-row count (22 on the smoke account; mock literal was 2 - smoke item), CountUp on counts, WeeklyReport react-refresh lint 1->8 (gate note).
LANDED 2df313d | bl3-block-summary-engine-routes.md | pure `buildBlockSummary` (block weeks, sets of planned, per-side tops, planned load, e1rm since W1, on-plan, off-block count) + `GET /analytics/block-runs`, `GET /analytics/block-run/:id` (404 for other users) | MODEL opus. Parallel with bl1, bl2. Gate reads the isolation. 3/6. Dispatched Nov 20 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane-3`, 60-minute hard kill; parallel with the other two, rig ports serialized by dispatch note. LADDER DESCENT Nov 20: the Opus run hit the Cursor Opus usage limit at ~140 tool calls (partial tree, no DELIVERY.md); a resume on claude-sonnet-5-5-medium was refused at once (Sonnet limit too; both reset Dec 18); resumed the SAME session (839c271d) on the auto rung. The audit must know: engine/routes started on Opus, finished on auto. Auto rung finished in ~2 min and wrote DELIVERY.md (resume note included). Audited Nov 20: lanes fresh-green (604 unit with bl1+bl2, 10 new), scope 6/6 files, engine pure (no Prisma, now injected). ISOLATION re-run by the reviewer in the smoke rig: second account sees runs [], gets the same 404 body for the owner runs 3/4 and for 999999 and 99999999999; abc -> 400; no auth -> 401. Deviation accepted: extra `asOf` field.
LANDED b055ba1 | bl4-analytics-block-scope.md | Analytics scope chips (All training / block), block cards per mock: ring, since-W1 tiles, sets of planned, per-lift L/R + planned charts, execution; `?block=` link from the block page | MODEL opus. AFTER bl2 + bl3. 4/6. MODEL OVERRIDE (Seth, Nov 20): dispatch on `claude-sonnet-5-5-medium`, not opus - Opus lanes were eating the Cursor budget; bl1-bl3 were already mid-run on opus and finish there. Dispatched Nov 20 on the AUTO rung (Seth chose auto: Opus + Sonnet Cursor quota spent until Dec 18), lane `/home/user/worktrees/cursor-lane`, 60-minute hard kill. Auto rung delivered in 20 min. Audited Nov 20: lanes green (build, 604 unit, hex), scope ok (arena board face skipped - optional). Reviewer fixes in the commit: tooltip three lines per block-2.jpg (Cursor read the contract slashes literally), block-name tag from warn colour to neutral (it copied the mock annotation), long scope-chip names truncate (title holds the full name), dropped a setState-in-effect, undefined --font-body -> --font-sans. Re-checked in the rig: tip text, header, chips, 0 console errors, 412 == 412. Deviations accepted: scope chips stay visible under All training when runs exist; ExecutionSection reused in place; react-refresh lint x2 (gate note).
LANDED a901740 | bl5-appearance-customize.md | Appearance = Look + Customize: hide / show / hold-to-drag reorder / preview Home and Analytics sections, device-local `workoutdb-layout`, motion per the prototype | MODEL opus. AFTER bl2 + bl4. 5/6. MODEL OVERRIDE (Seth, Nov 20): dispatch on `claude-sonnet-5-5-medium`, not opus - Opus lanes were eating the Cursor budget; bl1-bl3 were already mid-run on opus and finish there. Dispatched Nov 20 on the AUTO rung (Seth chose auto), lane `/home/user/worktrees/cursor-lane`, 60-minute hard kill. Auto rung delivered in 16 min. Audited Nov 20: lanes green (build, 604 unit, hex), scope 15/15 files, tokens resolve (--ap-custom-swatch set inline). Cursor drag frames good (press, lift, glide, settle; Home follows). Its Look sheet caught the crown loader, so the reviewer re-drove Look / Customize dock / Preview / Esc in Arena dark champ + Classic light forest: all render, dock above the live-workout bar and clickable, 0 console errors, 412 == 412. Deviations accepted: Preview overlay covers the Arena room (contract said Arena header - gate + smoke item); local LayoutViewTabs (AnalyticsViewTabs outside scope); AnalyticsPage exports its section components; latest-value refs in SortableList trip react-hooks/refs lint x2 (gate note).
LANDED 0d11d2a | bl-wn-whats-new-release.md | What's New for the wave + app guide | MODEL auto. LAST. 6/6. Dispatched Nov 20 on the auto rung (per its header), lane `/home/user/worktrees/cursor-lane`, 40-minute hard kill. Auto rung, 2.5 min. Audited Nov 20: lanes green, release copy within limits (5 bullets, max 22 words, banned-word grep 0), older entries byte-identical, guide 8.3k chars. Reviewer fix: restored the Strong / Hevy export steps the trim had cut (the coach answers how-to only from this guide). Ledger section moved verbatim to RELEASED.md.

**Every wave below this point is merged to `main`.**
(two DRAFT units were never built: `bk0-privacy-terms-pages.md` and
`fp8-pwa-icons.md`, both waiting on Seth - see HANDOFF);
the MX + ARENA waves merged Nov 16 (`b82ad8c..3a03bc5`, fast-forward,
code-only). New waves go at the top.

**Motion wave (MX), opened October 9, 2026 (Opus seat; Fable 5.1 via Cursor is the designer).** **MERGED to `main` Nov 16, 2026 (`3a03bc5`) with the ARENA wave. Units still TODO in ROADMAP.md are candidates, not open work.**
Branch `motion-wave` (cut from `quality-of-life-updates` at `a681217`).
Design of record: `docs/design/mocks/motion/MOTION-DIRECTION.md` (Seth's
rulings at the top override the rest) + `ROADMAP.md` beside it (written by
MX1-4). Seth's division of labor: the Claude Code seat writes broad briefs,
Fable 5.1 (`claude-fable-5-1-thinking-high`, Cursor Pro) does the design
thinking and its suggestions win. Cursor usage is capped this month: every
Fable run leaves ROADMAP.md current so a later run (or a cheaper model) can
pick up. N is open until ROADMAP.md lands (Fable's breakdown is MX1-MX12).

**ARENA wave (AR), opened November 11, 2026** - **MERGED to `main` Nov 16, 2026 (`3a03bc5`) after the pre-main gate PASS WITH FIXES; prod verified.** Plan in ROADMAP.md
"ARENA wave (AR)". Authored from a cloud session (no lane worktrees
reachable, so recon was done in-seat and nothing is dispatched yet).
Dispatch AR1 first; AR2 only after AR1 lands. MODEL is `opus` on both
(feel-critical); drop to a cheaper named model only if Seth says so.
LANDED eb2b5eb | ar1-arena-stage-one-motion.md | stage v2: one motion (room rides the sheet edge, camera never pans vertically), tour/open/strip sizes, scroll-linked fold, scoreboard strip, full view sticks across tabs | reference: arena-draft-2.html Dispatched Nov 11 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 60-minute hard kill. First try died in 20s: proxy 403 on agentn.global.api5.cursor.sh (CLI moved hosts); added that host + agent.global.api5.cursor.sh to the logchamp environment, retried once, clean. Audited Nov 11 (Opus seat): scope = the six listed files; fresh lanes unit 587/587, build clean, check-hex clean, arenaSheet contract ok. Accepted deviation: position sticky instead of a per-frame transform for the ride (no JS per scroll frame, 0px drift measured on every frame). 1/2.
LANDED 3efc76d | ar2-arena-closer-look-and-eggs.md | hold/pinch zoom 3x, the Log + up-close details, crown rain / hold-Start bar lift / tower sequence in the room | AFTER ar1 (same files) Dispatched Nov 11 (cloud session, after ar1 landed): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 60-minute hard kill. Run clean first try. Audited Nov 11 (Opus seat): scope = the seven listed files; fresh lanes unit 587/587, build clean, check-hex clean, ar1 + ar2 contract checks ok, no arenaEngine import in CrownEgg/StartWorkoutHero; screenshots spot-checked (Log zoomed, LOG CHAMP board). Accepted judgment calls (all reported): blink off under reduced motion, held-Start cuts the bar up under reduced motion, floor flash on release, tower stagger keyed off live going set (also plays when a live workout first arrives), touch-action none in full view only, rain starts at the visible top, no wheel zoom. 2/2 authored.
LANDED af50434 | ar2f-arena-open-size-and-strip-polish.md | open size back to the prototype's (room 54-62svh - ar1 wrote the sheet's share down as the room's), live workout folds Home, whole subject in view, Home faces, names cut at a word, LOG CHAMP on the full-view line, Analytics follows the page range, strip centred | from Seth's Nov 12 phone smoke + the headless smoke notes. Same files as ar1/ar2 - serial. Dispatched Nov 12 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 60-minute hard kill. Clean first run. Audited Nov 12 in the cloud smoke rig: scope = three of the four listed files; fresh lanes unit 587/587, build clean, check-hex clean, contract check ok, no ledText; whole subject in view on all five open routes at 412x839 and 360x740, gap 0, scrollWidth = innerWidth, 0 frames at rest. Accepted judgment calls (all reported): the room board widens for a 10-11 character count face, strip line 2 floor of 9 characters, fewer weeks = wider centred bars, range read through useSyncExternalStore, face turn by timer for the room board too.
LANDED (report) | ar-fid-prototype-fidelity-audit.md | REPORT lane: prototype vs app difference list, five groups, ranked top ten | MODEL auto; runs beside ar2f (touches no files); feeds AR3 Dispatched Nov 12: Channel B auto rung, lane `cursor-lane-2`, 30-minute hard kill. Delivered clean (lane tree empty); preserved as `ar-fid-FINDINGS.md`. Top ten feeds AR3-AR5.
LANDED cfc6da7 | ar3-arena-sheet-skin.md | the page's skin under Arena view: squared outlined panels, accent rules, square dark inputs, display face on titles and numbers - ONE stylesheet scoped to html[data-arena] + one import line; Home and the logger first | MODEL opus. Seth Nov 12: no nitpick notes, build from the prototype. Run SERIAL with ar4 (not beside it): both need the cloud smoke rig, which binds ports 3000/5173. Wave count from here: AR3 4/6, AR4 5/6, AR5 6/6 (the ar-fid report lane is not counted; AR-WN bookmarked, see below). Dispatched Nov 12 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 75-minute hard kill. Run 29 min, exit 0. Audited Nov 12 (Opus seat): scope exact (main.jsx one import line + new styles/arena-skin.css); fresh lanes unit 587/587, build clean, check-hex clean (new file intent-added), scope check ok 126 selectors; contact sheets checked beside the prototype (champ 412/360, crimson, light). Accepted judgment calls (all reported): #root in every page selector to outrank later component sheets without !important; PR chip + lit lamps use accent-fill/on-interactive (btn-primary-fg is white on the dark accent); logger's outer form frame transparent (no doubled boxes); Home star-glints off under Arena; active exercise takes the 45% rule, not the fill; live logger 2 rAF per 2 s = the existing live clock (same with the skin off). Unverified: block run page (seed has no block) - smoke item. 4/6.
LANDED 38362ef | ar4-arena-boards-from-real-data.md | boards from real data: four Analytics faces on the board + strip, Home week faces (top set / top gain / records), BLOCK Wn program board, chalkboard thinking dots + answer lines - pages publish what they already fetched into one in-memory store, no new requests | MODEL opus. AFTER ar3 (smoke rig ports), BEFORE ar5 (same arena files). Dispatched Nov 12 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 90-minute hard kill. Run ~30 min (CLI hung after writing DELIVERY.md; killed that pid). Audited Nov 12 (Opus seat): scope = the seven listed files (arena.css not needed), each page diff = import + one publish; fresh lanes unit 587/587, build clean, check-hex clean, ar4 contract ok; request lists identical Arena ON/OFF; contact sheets checked against the prototype (four Analytics faces, TOP SET / RECORDS, BLOCK W1 cells, dots then chalk). Accepted judgment calls (all reported): `+ . -` glyphs added to the LED font and board lines skip the ledFit re-clean; weights never converted, unit label from the pref; empty view face reads `<VIEW> / --`; store reset on stage mount (no previous account's numbers); markdown marks dropped from the coach line; dots timer only while streaming and in view; block grid sized to the block. Note for smoke: RECORDS counts PR rows (22 on the seed), not distinct lifts - as the contract says. 5/6.
LANDED a152bf9 | ar5-arena-places.md | places: near stands as the prototype draws them (hashed crowd, front row = last 7 days, steady seat marker on the selected workout), past-workout strip (date + name), earned banners as crowns, Library + Profile strip headlines and full-view lines | MODEL opus. AFTER ar4 lands (same arena files; builds on arenaBoards.js / arenaFacts.js). Dispatched Nov 12 (cloud session): Channel B named rung, `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane`, 90-minute hard kill. Run ~30 min, exit 0. Audited Nov 12 (Opus seat): scope = four of the five listed files (arena.css not needed); fresh lanes unit 587/587, build clean, check-hex clean, ar4 + ar5 contracts ok; request lists identical ON/OFF; contact sheets vs the prototype (crowd + front row + marker 23 -> 20 on an older workout, NOV 4 / UPPER B strip, BLOCK W1 and LIBRARY strips, banners as crowns, STREAK 9 WEEKS). Accepted judgment calls (all reported): saved-workout count published from its own effect (ar4's publish site never has it); every catch-all route reads the Library strip; unearned first banner blank (prototype); no marker with no workouts; unnamed block reads `Your block`. 6/6 - WAVE COMPLETE, stopped for Seth's smoke.
LANDED cd5bc64 (in-seat) | ar-r1a-fable-design-pass.md | ARENA round 1 step 1: Fable rules on every DESIGN item in `ar-critique-ledger.md`, draws them in a new `arena-draft-3.html` (all states shown), writes `ARENA-ROUND-1.md` (rulings + state matrix + build file list) | Seth Nov 13: one Fable round fixes everything, based off the artifact and Fable's instructions. Step 2 (build, also Fable) authored from ARENA-ROUND-1.md after Seth looks at draft 3 once. Dispatched Nov 13 (cloud session): Channel B named rung `--model claude-fable-5-2-high`, lane `/home/user/worktrees/cursor-lane`, 120-minute hard kill. Run Nov 13 00:16-00:37 on claude-fable-5-2-high: STOPPED on Cursor usage limit ("You've hit your usage limit... reset 11/18/2026"), no DELIVERY.md, no ARENA-ROUND-1.md. Partial `arena-draft-3.html` (~100 KB, untracked, lane only) left in cursor-lane - NOT audited, NOT committed. Descent per ladder needs Seth's call (see HANDOFF Nov 13 note). RESOLVED Nov 14: the design seat finished the pass in the cloud session itself (no Cursor run): `arena-draft-3.html` + `ARENA-ROUND-1.md` at `cd5bc64`, then Seth's Nov 14 notes (ledger 8-10: rail, one-row logger) at `3c25636`. Seth looked and said go. Step 2 build block not authored yet.
LANDED 58d2615 | ar-r1b-arena-round-1-build.md | ARENA round 1 step 2: build the design of record (arena-draft-3.html + ARENA-ROUND-1.md) - strip cut from the room with one face function, the rail on every other folded page, Home owns the live workout, one clock, the roof, skinned slide-up sheets, one-row logger with Setup sheet, plus FIX Coach ask box and FIX Finish page error; full state matrix side by side with the artifact, Nothing-is-lost route check, Arena OFF pixel-identical | Authored Nov 14 (Opus seat) from ARENA-ROUND-1.md after Seth's go. One unit, 13 files (the .md's list), MODEL opus - named rung, long run (suggest 120-minute hard kill). Needs the cloud smoke rig (real account + live workout) for the matrix. Dispatched Nov 14 (cloud session, Opus seat): Channel B named rung `--model claude-opus-5-5-medium`, lane `/home/user/worktrees/cursor-lane` on `cursor/ar-r1b` @ c0308d3, 120-minute hard kill. REFUSED in 8s: "You've hit your usage limit for Opus ... reset when your monthly cycle ends on 11/18/2026" (same cap that stopped ar-r1a). No work done, lane clean. Descent (another named model, auto, or wait for 11/18) is Seth's call - a judgment-heavy design build. DESCENT (Seth, Nov 14): named rung `--model gpt-5.6-sol-high` (GPT-5.6 Sol 1M High), same lane and branch, 120-minute hard kill. The audit must know: delivered by GPT-5.6 Sol, not Opus. REFUSED in 5s too: "You've hit your usage limit ... reset ... 11/18/2026" - the whole named-model plan credit is capped, not just Opus. No work done, lane clean. Next rung is auto (free) or wait - Seth's call. DESCENT (Seth, Nov 14): Channel B AUTO rung `--model auto`, same lane, 120-minute hard kill. The audit must know: delivered on auto (model unknown), a judgment-heavy unit on the free rung. Run 13:44-14:06, DELIVERY.md written, 14 files. AUDIT (Opus seat, rig): lanes fresh green (unit 587/587, build, check-hex); rail, Coach box, roof, Home-lit, Setup sheet order OK. BOUNCE 1: strip miscut (board blown up and cut off - ledger 2 not met), block-day progress lost + no `n OF total`, LoggerLiveStrip reopened/source info unaccounted, sheets only partly skinned, flushSync console error, rail apostrophe reads 5, Arena OFF Home/Coach not proven, matrix incomplete. Bounce written into the block; resumed in the same Cursor session on auto. Bounce run 14:10-14:31 (auto, resumed session): B1 strip fixed (bitmap rows tracked CSS height), B2 block n OF total via publishArenaFacts, B3 reopened 'Editing' reported stranded (correct STOP), B4 sheets skinned, B5 flushSync in its own fade path fixed, B6 apostrophe glyph, B7 Arena OFF re-proven by code gate + git-archive base (pixel diffs = clock/scene only), B8 matrix supplied. AUDIT 2 (Opus seat, rig, both sizes): strip, REST + drain bar, rail, Coach box typed, Setup sheet, Finish zero errors. REVIEWER FIXES: (1) sticky exercise header pinned at viewport top over the strip (pre-existing since AR, never set under Arena) -> --session-sticky-top under the folded stage + z-index 2; (2) RouteTransition read data-arena-mode AFTER ArenaStage had already set the new route's mode, so the item 7 fade path never ran on Finish and Home inherited the logger's scroll (arrived folded, no SAVED room) -> previous route's mode recorded in a ref, and leaving the strip scrolls to top; (3) B3: reopened workout keeps its 'Editing' line (no clock) in the one-row head. Accepted: TrainingPrefsForm.jsx outside FILES TO TOUCH (Layout line). Per Seth Nov 14: had it failed again the Opus seat would have taken the edits directly. 1/1 - wave round complete.
LANDED 2ef8fec (in-seat, no block) | ar-critique-ledger.md rows 14-24 | Seth's Nov 14-15 phone-smoke rounds on round 1, ruled and built directly by the frontier seat at his say-so: quick chip row + Timer chip, fold carries across tabs, THE HOME CROWD / THE PLAYBOOK, throwable loader crown, Raw log + start line, rest timer on the strip only / rail when off, Finish bar + nav-measured dock | Commits 302a308, 11feb85, cac8006, a825af2, 2ef8fec (code), 32617ba (docs). No Cursor run, no DELIVERY.md, no second-seat audit - rig-proved per commit (412 + 360, zero console errors, unit 587/587, build, check-hex). The pre-main gate is the first independent review of these; HANDOFF Nov 15 note lists what to look at.
LANDED ed36b7b | ar7-wn-arena-default-whats-new.md | AR7 Arena is the default look (Classic one tap away in Appearance) + the What's New release `2026-11-arena` covering BOTH ledger sections, with an optional in-modal link to Appearance, + app guide | Seth Nov 15: "have arena as default", What's New curated by the seat: "the feel should be the same, just looks better" + tell them they can switch back in Appearance. Replaces the bookmarked ar-wn draft. First three bullets are fixed copy in the block. Dispatched Nov 15 (cloud session, frontier seat): Channel B auto rung, lane `/home/user/worktrees/cursor-lane` on `cursor/ar7-wn`, 45-minute hard kill, in parallel with the pre-main gate read (the gate re-reads this unit's diff after it lands). Run: ~4 min, exit 0, no deviations. Audited Nov 15 (frontier seat): scope exact (8 files); every hunk read; fresh unit 587, build, hex clean; fixed copy bullets 1-3 verbatim; existing releases untouched. REVIEWER FIX: app guide still named Start empty workout / Empty workout (now Start workout / Raw log). RIG CHECK (412 + 360, dark + light, Arena + Classic, modal forced on locally then restored): the link dismisses, marks the release seen and lands on Appearance; Classic writes "0" and drops data-arena, Arena writes "1"; scrollWidth == innerWidth; zero console errors. GATE FINDING from this check, fixed in-seat `ead7e54`: under Arena the What's New pop-up (and the username prompt, Add to your library) was see-through - arena-skin's unfilled .card rule hit floating cards inside #root. Ledger: both UNRELEASED sections moved verbatim to RELEASED.md.
LANDED (report) | ar-gate-r1-arena-default-readiness.md + ar-gate-r2-nov10-direct-builds-review.md | GATE FUEL report lanes for the Nov 15 pre-main gate | Channel B auto rung, lanes `cursor-lane-2` / `-3`, 30-minute kill, ~6-7 min each, clean. Preserved as `ar-gate-r1-FINDINGS.md` / `ar-gate-r2-FINDINGS.md`. Rulings in HANDOFF's top note: fixed in-seat = first-paint data-arena, reduced-motion saved card; accepted = the rest.

LANDED f651c21 | mx0-motion-previews.md | direction doc + 4 zero-dep clickable previews (analytics, PR moment, navigation, session flow) | Report lane + preview files, no app change. Dispatched Oct 9: Channel B, `claude-fable-5-1-thinking-high`, lane `cursor-lane` on `cursor/mx0` @ a681217, 75-min kill. Run: 53 min, exit 0, session `eb56cfff-dfbb-4abc-99f2-6d794c36b307`. Audited Oct 9 (Opus seat): scope exact (5 files under docs/design/mocks/motion/); fresh check of every preview: title first, 0 forbidden tags, 0 external scripts, Google Fonts only, reduced-motion present, all under 84 KB; all four read in full before publishing as Artifacts (analytics X52VRgnoGLer3gGgphQnBU, PR 2kWaZboR6dtMGXgwJqhPSN, navigation T5WpDyvFkAX5rdex1Y5k67, session flow 7dk9zTUhc2nxAbjDLS9i2S). Known gap (fixed by MX1-4): previews draw one code skyline for every palette.
LANDED 2cdeee0 | mx1-4-analytics-motion.md | ROADMAP + IDEAS first, then MX1 motion tokens/primitives and Analytics MX2-MX4 (Cascade A), critic input, per-palette scene previews | Dispatched Oct 9 21:35: Channel B, `claude-fable-5-1-thinking-high`, RESUME of the MX0 chat (`--resume eb56cfff...`, new `-Resume` flag in run-lane.ps1), lane `cursor-lane` on `cursor/mx1-4` @ c0f4e86, 120-min kill. Critic screenshots copied into the lane's gitignored `.playwright-mcp/qol-critic/round-2/`. Run: 40 min, exit 0; ROADMAP checkpoints landed in order (Step 0 -> MX1 -> MX2-4 -> MX-S), nothing PARTIAL. Audited Oct 9 (Opus seat): scope exact (every path inside FILES TO TOUCH); fresh build green, check-hex clean, unit 578/578; every new var() resolves (--row/--bal-origin set inline); no dangling refs (removed `rise-in` keyframes had no other users); `LoadingState delayed` prop exists; package files untouched. Accepted deviations: sparkline wipe via clip-path (non-scaling-stroke breaks dasharray); --chart-up/down on .analytics-page not :root; old Analytics rise-in block removed (it overrode the cascade); view switch is incoming-only (exit+enter is MX5); fixture-based verification (no server/.env in the lane). Scene previews: embedded images verified byte-identical to client/src/assets/scenes/*.jpg; all five previews read (images stripped) and published - scenes PTk4q9Gww5xhBy5cHkgQBx, the other four republished v2. REVIEWER FIXES: CountUp flashed the final value then snapped to 0 before rolling (now always shows the hook value); useCountUp rolled from NaN after a non-number; ROADMAP MX8 now carries Seth's rare-PR ruling + 100/1,000/10,000 milestones (Fable wrote MX8 before the ruling). Lint (not in CI) shows 3 new style findings matching pre-existing patterns - logged in HANDOFF.
LANDED d309919 | mx5-6-shell-transitions.md | ROADMAP MX5 (nav indicator, route transitions along nav order, one skeleton language) + MX6 (History row -> session detail container transform; live logger untouched) | Dispatched Oct 9 (late): Channel B named rung, `claude-fable-5-1-thinking-high`, RESUME of chat eb56cfff, lane `cursor-lane` on `cursor/mx5-6` @ e161703, 240-min kill (Seth: never stop a run mid-flight). Seth: dispatch only after MX1-4 fully delivered (it did, nothing PARTIAL). LADDER DESCENT Oct 9 22:38: the Fable run died on the Cursor usage limit ("You've hit your usage limit ... reset ... 10/18/2026") after 15 min, mid-MX5, before any ROADMAP checkpoint; partial work (6 modified + 4 new files: App.jsx, LoadingState, BottomNav, Navbar, index.css, DashboardPage, RouteTransition, navOrder, useFlip, shell-motion.css) BUILDS and was left in place. Seth chose (Oct 9): finish on `claude-opus-5-5-high`, RESUMING the same chat so it keeps Fable's context and continues from the partial tree; Fable returns Oct 18 for design-heavy units (MX8 criteria, MX10 scenes). Opus 5.5 then refused at init in 4 s ("usage limit for Opus", reset 10/18) - tree untouched. Seth chose (Oct 9): Cursor AUTO finishes it (resume of the same chat), and the Claude Code Opus seat audits it to standard at landing (harder audit: read every hunk, real-app check). Run (auto): ~13 min, exit 0, MX5 and MX6 DONE in ROADMAP (+ MX5b TODO: one desktop content width). Audited Oct 9 (Opus seat, HARDER audit per Seth): scope exact (pages limited to loading branches + the two MX6 pages; MyTemplatesPage adds a runsReady flag + Home run hint for the skeleton, accepted); fresh build green, check-hex clean, unit 578/578; every hunk read; SessionDetailPage hunks verified by hand - hooks gated on isCompleted, ref only on completed header, cascade only around the completed summary, live logger untouched. REAL-APP CHECK (local API on staging + lane client, demo account, Chromium with View Transitions): MX6 header FLIP measured (translate 0.8,94 scale 0.995x0.505 in, inverse on Back); route VT group mx-page slides in-right/out-left; desktop nav = Home/Analytics/History/Library/Profile with the indicator on the active tab. REVIEWER FIXES: (1) SlidingIndicator (MX1, landed 2cdeee0) never mounted its pill - child layout effect ran before the parent ref attached; now uses its own element parent as host - Analytics range chips/tabs/toggle + bottom nav verified showing their pill on cold load; (2) the route VT painted the sliding page over the masthead/bottom nav/workout bar - fixed chrome now has its own static groups (verified: only mx-page animates). Accepted deviations: FLIP via WAAPI not view-transition-name; WAAPI fallback is incoming-only; desktop dropped the separate Profile link (now a tab); tone=skeleton is immediate for every caller. Known: wordmark still ~16px left of the content column at 1280 (MX5b); revisits still show a skeleton (IDEAS 15).
LANDED 97d028d | mxf1-critic-round-1-fixes.md | critic round 1 (wave 7/10, app-wide 6/10) top 10 + 2 bugs, minus #6 route speed (Seth decides after smoke); Analytics full show once per session (Seth) | Dispatched Oct 9 (late): Channel B AUTO rung (Fable + Opus capped until Oct 18; Seth: auto + harder Opus-seat audit), RESUME of chat eb56cfff, lane `cursor-lane` on `cursor/mxf1`, 240-min kill. Findings: docs/tasks/mx-critic-round-1-FINDINGS.md. Run (auto): ~25 min, exit 0, ROADMAP MXF1 DONE. Audited Oct 10 (Opus seat, harder audit): scope exact; fresh build/hex/unit 578 green; every risky hunk read (SessionDetailPage: preview header + skeleton in the loading branch, hold/reveal only on the completed path, live logger untouched). REAL-APP CHECK on dev AND a production build (vite preview, local API on staging): forward grow measured row 120/66 -> header 12/88 in ~350ms, header shown at ~600ms, surface removed; Analytics quiet return, range change dims then full entrance, cached range swaps at once; crimson Muscles bars no longer the red accent. REVIEWER FIXES (direct-fix exception - diagnosis was the work): Back now fades + shrinks as ONE motion (session page registers as a shrink source; route layer decided before unmount); no stale fade after Back (next tab slides, verified); StrictMode remount no longer self-captures (stale-source guard); expired capture always releases the hold; range change keeps old numbers dimmed (critic KEEP) instead of blanking to a skeleton. Known: Back starts ~300ms late in headless software rendering (first History paint) - judge on a phone at smoke.
LANDED 20daef5 | mxf2-smoke-round-1-fixes.md | Seth's Oct 10 smoke fixes: Finish dock under the bottom nav (both loggers), rest starts when you LEAVE the set (Seth's ruling), crimson chart marks green -> on-palette, Strength draw not playing + colour | Authored Oct 10 (Opus seat) from Seth's phone smoke of MX1-6 + MXF1 (everything unnamed passed; 420ms tab slide kept). Screenshot evidence: Finish dock's top edge peeks above the bottom nav (crimson dark, live quick workout); leading hypothesis `.mx-route` `view-transition-name` stacking context vs `.bottom-nav` z-index 5. MODEL auto (Fable + Opus capped until Oct 18). Disjoint from MXC1 (FILES TO TOUCH checked) - may run in parallel. Dispatched Oct 10: Channel B AUTO rung, RESUME of chat eb56cfff (keeps the MX design context), lane `cursor-lane` on `cursor/mxf2` @ bc61592, 240-min kill. Run (auto, resume): ~17 min, exit 0, ROADMAP MXF2 DONE. Audited Oct 10 (Opus seat, harder audit): scope exact; fresh build/hex/unit 578 green; every hunk read. Root causes confirmed: `.mx-route` view-transition-name stacking context vs nav z-index 5 (now only under html[data-mx-dir]); crimson chart-accent from the success token; MXF1 quiet flag held draws on a view switch + rise keyframes still targeted removed .st-delta/.st-matched. REAL-APP CHECK (local API on staging + lane client, demo account, 390x844): Finish button 736-780 above nav top 788, elementFromPoint = the button, rest bar docked above it; rest: weight -> reps -> help button -> RIR = no rest, leave = rest once, focus not stolen; Strength wipe/dot/rise on range change, switch-to and quiet-return-then-switch, quiet return holds; crimson dark/light bars blush, lines rose. REVIEWER FIXES (direct-fix exception): (1) a set that turns core-logged AFTER focus left it (draft rows promote on blur; 900ms debounce) never started rest - both loggers now start at once when armed with focus outside the row (verified: type reps, jump to another set -> rest once); (2) block log-as-planned tap counts as a leave (`isRestLogTap`, `.bk-set-num`) so Android (button keeps focus) and iOS behave the same. Accepted: block focus mode now shows the bottom nav (Finish sits above it). Known, pre-existing, NOT this unit: the first set of a brand-new exercise drops focus when its draft first saves (row remount) - MX7 logger floor. Gains stay success green on crimson (flagged for Seth's smoke).
LANDED 266554f | mxc1-coach-keeps-working.md | coach conversation survives leaving /coach (app-level provider + 'Coach is working' bar flipping to 'answered' + once-per-device note), coach history Library -> History (Workouts / Coach switch, Seth's ruling), masthead glyph loses the '...' | Authored Oct 10 (Opus seat) from Seth's smoke. Root cause of the reset: CoachPanel aborts its stream on unmount and the server aborts + saves nothing on client close. Client only + one app-guide sentence (guide 11,923/12,000 chars). Swipe-to-dismiss for the bars HELD by Seth (IDEAS 16). MODEL auto. Disjoint from MXF2 - may run in parallel. Dispatched Oct 10 (parallel with MXF2, staggered): Channel B AUTO rung, fresh chat, lane `cursor-lane-2` on `cursor/mxc1` @ bc61592, 240-min kill. AMENDED after dispatch (Seth: "not every time you log in"): the first-open note is once per device for real - whatsNewStorage.js pattern, survives logout/login, marked seen when shown. The running lane has the pre-amendment copy (it already says localStorage); the audit enforces the amendment. Run (auto, fresh): ~25 min, exit 0. Audited Oct 10 (Opus seat, harder audit): scope exact; fresh build/unit 578 green, check-hex clean vs origin/motion-wave; provider, panel, bar, History, Library hunks read; every new var() resolves; guide 11,935 chars. Rebased onto MXF2 before the check so the bar met the new dock. REAL-APP CHECK (local API on staging, mock coach, lane client, demo account, 390x844): first-open note shows, key written on show, gone after leaving without tapping, after reload, and after logout -> login; ask -> History mid-answer -> bar working -> answered -> tap -> full exchange, bar gone; leave and return mid-stream -> still streaming, finishes in place; reload /coach reopens ?c=; New conversation clears; live workout -> top chip 8-52 vs dock 670-788 vs nav 788-844; History Coach side: month groups, open, Back to ?view=coach, delete one, delete all, empty state; Library tabs Blocks/Workouts/Exercises. REVIEWER FIXES (direct-fix exception): (1) once-means-once amendment (mark seen on show, not only on dismiss); (2) bar placement went stale after a route change (decided before the view transition committed the new page - a live workout's top chip stuck on Home) - re-fits on page-tree mutations, once per frame; (3) CoachPage and SessionsPage wrote ?c= / ?view= onto the NEXT page's URL during the transition window (/sessions/503?c=7, /coach?c=7&view=coach) - guarded to their own path; (4) finished copy 'Coach answered' + 'Read' (the old copy truncated at 390); (5) masthead crown filled (the open zigzag read as an M at 22px). Accepted deviations: opening a different ?c= aborts an in-flight page stream; History remembers its last side per session. Known, pre-existing: flushSync-in-lifecycle console warning from the route layer (seen in the Oct 9 audit logs too). Test data removed (3 mock conversations, 2 discarded workouts).
LANDED ff2c4e0 | mxf3-smoke-round-2-fixes.md | Seth's 2nd Oct 10 smoke: coach composer under the phone keyboard (fit holds whatever the keyboard source is; virtualKeyboard first, visualViewport vs a baseline, self-check, ?kbdebug=1 readout), coach icon becomes a plain centred chat bubble (Seth: crown goes), test keyboard shim for the critic | Authored Oct 10 (Opus seat) from 2 screenshots (Android Chrome, Gboard, gesture nav, crimson dark): field cut ~20-25 CSS px under the keyboard top with the header unpanned; glyph bubble centred near (14.7,13.3). Seth's answers: gains stay green on crimson; History keeps remembering Coach. After landing: THREE critic rounds split by failure type (Seth, Oct 10): R1 every typing surface + fixed bars with the shim, R2 icons/glyphs/alignment across 10 combos, R3 coach flow + whole-app sweep - smoke list to Seth only after R3. MODEL auto (Fable + Opus capped until Oct 18). Dispatched Oct 10: Channel B AUTO rung, fresh chat, lane `cursor-lane` on `cursor/mxf3` @ c031c7c, 240-min kill. Run (auto, fresh): ~20 min, exit 0, ROADMAP MXF3 DONE. Audited Oct 10 (Opus seat, harder audit): scope exact; fresh build/hex/unit 578 green; every hunk read. Root cause ranked by Cursor: (a) edge-to-edge vv.height over-report by the bottom inset (matches the 20-25 px), (b) pan zeroes the old overlap formula, (c) no re-fit without a vv event - the fix holds whichever is true. REVIEWER FIXES (direct-fix exception): (1) PAN FRAME BUG in the delivered fit - the baseline path put the keyboard top at vv.height while getBoundingClientRect is LAYOUT-viewport relative, so any pan (iOS, Chrome without overlaysContent) left the composer 230 px above the keyboard with the header off-screen; now vvOffsetTop + vvHeight (pan rows tabulated: composer 2 px above the keyboard on screen in every model); (2) the shim had the SAME frame bug (keyboard top fixed at innerHeight - K while panning), which is why the delivery passed - now client-coordinate keyboardTop, a hatched off-screen band, visibleTop/hiddenAbove in report(), document-scroll-first pan; (3) shim edge model opted in AFTER panning - auto(edge) now installs the fake API up front and keeps it between keyboards, overlay flip clears the pan; (4) baseline resets on a width change (rotation); (5) icon read small (13 px ink in a 44 px button vs 16 px nav icons) - scaled 1.2x about the centre, ink 15.4 x 13.4, centred dx 0 dy 0.55. REAL-APP CHECK (local API on staging, mock coach, lane client, 390x844): chrome/ios panned 230 -> composer 772 vs keyboard 774 client (2 px), edge -> header 12, composer 542 vs 544, source virtualKeyboard on two focus cycles, overlaysContent false + no coach-kbd after leaving to Home; content 542 vs 544; close restores nav + no inline height. Accepted: when a browser pans (iOS), the field wins and the header scrolls away; the kbdebug readout overlaps the page title (debug only). Known, pre-existing: flushSync-in-lifecycle warning.
LANDED d6ae69b | mxf4-critic-r1-typing-fixes.md | critic round 1 (typing surfaces, 3/10) fixes: resume opens every suggestion list + a tap renames the exercise, set field unmounts on draft save (data loss; moved from MX7), quick-logger search under the keyboard, builder picker ignores the keyboard, coach chip over the sticky heading, note needs 2 taps, kbdebug placement + coach cards under the scrollbar | Authored Oct 10 (Opus seat) from `mxf3-critic-round-1-FINDINGS.md`; root causes for items 1-2 verified in code (search effect on [disabled, name] opens on mount; ghost/draft rows keyed and branched apart from sortedSets). The R1 "Home does nothing on a live workout" note is a test artifact: native window.confirm auto-dismissed by Playwright (flagged to R3). Shim float-noise pan fixed in-seat. MODEL auto. Runs in parallel with critic round 2 (browser only, report lane). Dispatched Oct 10: Channel B AUTO rung, fresh chat, lane `cursor-lane` on `cursor/mxf4` @ d2f06db, 240-min kill. Run (auto, fresh): ~25 min, exit 0, ROADMAP MXF4 DONE; no browser in the lane (no server/.env), code-path evidence only. Audited Oct 10 (Opus seat, harder audit): scope exact (bk-builder.css / logger.css untouched, nothing under blocks/log); fresh build/hex green; every hunk read - the quick-logger live set rendering is now one slot list (quickSetSlots.js) compared prop by prop with the old ghost/draft/saved branches (delete shape, partner autofill, per-side labels, isNext all carried); a saved-to-draft slot flip clears via the [isDraft, resumeVersion] reset so no stale values or duplicate promotion. REVIEWER FIXES: (1) the search auto-scroll ran on every scroll event and would fight a lifter scrolling with the list open - now only on open, a new row count or a keyboard change; (2) coach cards: one-sided 16 px padding made the gutters lopsided - the scroller now runs into the page gutter (margin-inline -16 / padding-inline 16) so the overlay bar sits at the screen edge and cards stay on 16 px gutters. REAL-APP CHECK (second local API on 3001 + lane client on 5174, headless Chromium mobile context 412x800 DPR 2.625, demo account, shim): resume -> 0 lists open after reload, 0 on focus alone, 1 after typing; no-history first set and the LAST of 3 ghost rows: weight node isConnected at +0/+1500/+3000, focus held in reps, row top unchanged, 135 + 5 (reps typed 300 ms after weight) both saved; search 412/390 x chrome/ios/edge -> 3 rows inside [sticky bottom, keyboard top], 3 elementFromPoint hits, field visible; builder picker chrome/ios/edge -> list bottom 516/516/540 vs keyboard 544, Add squat row reachable + hit; chip 66 = stuck heading top 66; note -> TEXTAREA focused; coach cards 16..396 on a 412 screen, scroller 0..412. Visible-band helper keeps a 28 px slack below an unconfirmed vv over-report when no virtualKeyboard rect exists (accepted; Seth's kbdebug screenshot settles it). Test workouts 510-515 discarded.
LANDED 3378250 | mxf5-critic-r2-visual-fixes.md | critic round 2 (icons/alignment/contrast, 5/10) fixes: white on the dark-mode accent (forest 1.74:1), Analytics chart cards with no side padding, text-glyph icons 2-3 px low -> SVG, Stop label off-centre, iron light amber text ~2:1, one coach mark at nav weight, L/R toggle, summary edges, axis duplicate ticks, NEXT tag + invisible ring, color-scheme follows data-theme, RUNNING pill, leave-note button, 429 shows a connection error | Authored Oct 10 (Opus seat) from `mxf3-critic-round-2-FINDINGS.md`. Held: focus rings clipped by overflow (keyboard only), soft pixel-art scenes (MX10). For Seth: the crown on coach answers and the Analytics coach card (left as is); /coach/status counting against the chat limiter (server, not changed). MODEL auto. Dispatched Oct 10: Channel B AUTO rung, fresh chat, lane `cursor-lane` on `cursor/mxf5` @ ce7d4b9, 240-min kill. Run (auto, fresh): ~20 min, exit 0, ROADMAP MXF5 DONE; no browser in the lane, contrast from a node WCAG helper. Audited Oct 10 (Opus seat, harder audit): one reported deviation accepted (WorkoutSetRowShell.jsx holds the set-remove x); the iron-light ink sweep touched the block style files only to swap color: tokens (other palettes resolve ink = interactive). REVIEWER FIXES: (1) custom (AI) dark palettes would have put the fixed dark foreground on an arbitrary generated accent - they now use their own server-validated primary pair for accent-filled controls; (2) the Home live card and workout bar discard x were still text glyphs - now the same SVG; (3) RUNNING pill was fixed for champ light only, but forest light 1.96, iron light 2.56, chill light 3.04, crimson light 3.97 - all light palettes now darken their own success hue with the text ink (6.04-8.51). REAL-APP CHECK (lane client 5174 + API 3001, headless mobile 412x800, 10 combos by attribute): login / send / NEXT / GO 4.50-10.48 in all 10; send glyph centred, Stop label offset -0.01 px (send and stop share a 72 px box); suggestion marks = CoachMarkIcon, stroke paints 1.8 px; leave-note button centre = text centre; Analytics head padding 14 = first row inset; axis 0 / 0.04 / 0.07 / 0.11 / 0.15; Profile chevrons <= 0.5 px, rest stepper (0,0); color-scheme dark follows data-theme; logger, Home card and toast x centred (0,0); L/R centre = Sets centre, 44 px tall; iron light ink 6.98 on note, nav label and icon. Test workout discarded.
LANDED f14762d | mxf6-coach-reliability.md | critic round 3 coach findings: an in-flight answer is lost on + / open other / reload / drop (server now finishes + saves on disconnect; explicit Stop via user-scoped POST /coach/stop saves nothing; in-app confirm when switching mid-answer; pending line after reload), /coach stuck when /coach/status fails (retry + auto-retry), failed ask keeps the question + Try again + 1000-char cap, wait-pill text centring, bar x SVG, Read lands on the answer start, bar enter/exit + one height, History > Coach refresh on save, AI access copy + 66 px jump, + focus | Authored Oct 11 (Opus seat) from `mxf3-critic-round-3-FINDINGS.md` (round 3: 5/10, 2 P1 / 7 P2 / 11 P3). SERVER-touching (coach controller + route + a registry module with unit tests under test/lib); no schema, limiter or cap change; cross-user: stop is user-scoped and silent. Released What's New entries left as history. Parallel with MXF7 (FILES disjoint; ROADMAP reviewer-owned). MODEL auto. Dispatched Oct 11: Channel B AUTO rung, fresh chat, lane `cursor-lane` on `cursor/mxf6` @ cf3046b, 240-min kill. Run (auto, fresh): ~25 min, exit 0; no browser in the lane, mock-provider unit tests for disconnect vs stop. Audited Oct 11 (Opus seat, harder audit): scope exact; fresh build/hex/unit (584) green; every hunk read; cross-user: registry keyed user id + streamId, stop always a silent 204. REVIEWER FIXES: (1) Open anyway left the reload marker set, so its poll found the saved answer ~2.5 s later and pulled the lifter BACK to the chat they chose to leave - Open anyway now clears it; (2) a Stop that reaches the server before the ask registers (still loading data; Stop at 0.4 s on the mock) was a map miss and the answer saved anyway - the registry now remembers an early stop for that user + streamId (2 min, 1000 cap) and aborts on register (+3 unit tests, 587); (3) after Stop, + opened 'The coach is still answering' (stopped controller never cleared) - stop() clears it; (4) stopCoachStream sat between askCoachStream and its doc comment. REAL-APP CHECK (lane API on 3001 with staging DB + mock coach, lane client 5174, Playwright 390x844, demo account): + mid-answer -> confirm, Keep waiting focused, Open anyway -> stays on the new chat, answer saved; switch via History -> conversations land where they should; Stop at 0.25 s -> nothing saved; + after Stop -> no confirm, textarea focused; 429 on status -> breather copy + Retry, Retry after reset -> composer back; failed ask -> question back + Try again; 1200 chars -> 1000 + counter; pill text mid 165.0 vs dots 165.1; reload mid-answer -> calm line, then opens the saved answer; bar 62 px working and answered, x centred (0,0); History > Coach refreshed on save; AI access copy History + details top 630 before and after status. Accepted: dismissing the confirm (backdrop/Escape) = Open anyway, which still saves (ConfirmPanel routes dismiss to cancel); 'Try again.' copy plus a Try again button reads twice; /coach/stop counts against the coach limiter (app-level, guardrail: no limiter change); disconnect no longer aborts a hung provider stream (provider timeouts govern). Test conversations and workout deleted. Known pre-existing: flushSync-in-lifecycle warning.
LANDED fec6d06 | mxf7-critic-r3-app-fixes.md | critic round 3 non-coach findings: native confirm on every nav tab from a live workout (Opus decision: nav works like Back, drafts saved first), History-to-workout header swap + 46 px jump + missing name, builder ... icons (GlyphIcon more), summary index fixed width, Library skeleton height, copy (em dashes, set(s), has/have, 2 what, PARKED), 44 px tap targets, builder name padding + no autofocus on touch | Authored Oct 11 (Opus seat) from the same findings. Parallel with MXF6. MODEL auto. Dispatched Oct 11: Channel B AUTO rung, fresh chat, lane `cursor-lane-2` on `cursor/mxf7` @ cf3046b, 240-min kill (staggered after MXF6). Run (auto, fresh): ~25 min, exit 0; no browser in the lane. Audited Oct 11 (Opus seat, harder audit): scope exact; fresh build/hex/unit (578) green; every hunk read; rg window.confirm -> none. Deviations accepted: engine 'set(s)' rewritten at display (server out of scope); stored 'Workout - date' auto-names rewritten at display only (server writes them on finish); block log rows flushed via blur. REVIEWER FIX: AnalyticsPage lost its loadAnalyticsWeeks / saveAnalyticsWeeks import (build green, runtime ReferenceError -> Analytics would crash on open) - restored. Rebased onto MXF6 (disjoint), combined build + unit (587) green. REAL-APP CHECK (lane client 5175 on the same API, 390x844): Analytics renders, range pills 36 px with 44 px hit, '2 sets in this range'; Home nudge '...you logged 2 workouts.', See analytics / View all 44 px hits; quick workout: weight typed in a draft row then Home tab -> no dialog, set saved 135; persisted edit to 140 then Analytics tab -> saved 140; bar 'Workout, Oct 11'; History -> W1 Lower - Knee Dominant: h1 at 58 px placeholder and loaded, name shown, sub 'Finished Sep 29, 8:44 PM - Block: Phase 1'; summary titles all at x 65.75; Library strip pending 70 -> live 70, tabs 186 throughout, cards held until run order, Parked gone; builder (pointer coarse emulated) -> nothing focused, dots centred (0,0) at 40/32/32 px, name field 10px 12px, 44 px. Accepted: the completed block header drops its eyebrow (block name is in the sub line). Test workout 524 discarded.
LANDED 9a500e8 | (direct fix, no block) mxf8 | Seth's Oct 11 smoke of items 12-39: all passed except (1) the coach box is still cut off under the keyboard (his Oct 10 screenshot still shows it) and (2) Analytics bars slide only on the first visit. Seth's ruling: slow the first time, faster after (recorded in MOTION-DIRECTION rulings; replaces MXF1's return-visit fade). Direct fix (Opus seat, diagnosis was the work): .mx-quiet now scales the timing tokens (draw 550, reveal 230, stagger 30, count 600) instead of fading and switching draws off (mx-hold-draw + drawEpoch removed); CountUp rolls at 0.55x on a return instead of not rolling. Build, hex, lint clean. REAL-APP CHECK (main-tree client 5176 + API 3001, staging DB, demo account): fresh load .mv-bar 1000ms, Home -> Analytics and History -> Analytics .mv-bar 550ms / meter 550ms / card rise 230ms. The coach kbdebug readout also prints dpr + innerWidth. Keyboard: NOT fixed - MXF3's fit trusts virtualKeyboard.boundingRect (overlaysContent on) else visualViewport vs a baseline; the 20-25 px miss matches an edge-to-edge bottom-inset error (index.html has viewport-fit=cover) but which reading is wrong is unproven - waiting on Seth's /coach?kbdebug=1 screenshot before a third fix.
LANDED 78a4cd6 | mxf9-exercise-detail-inline.md | Seth smoke Nov 9: Analytics > Exercises detail opens inline under the tapped row (accordion; another row swaps it, same row / Close closes), tapped row kept in view, roomy phone sizing, short --mx reveal | Authored Nov 9 (Opus seat) from Seth's phone screenshot (panel rendered after the whole list). Client only; ?exercise= contract unchanged, AnalyticsPage untouched. MODEL auto. Coach keyboard (smoke Nov 9: box still half under Gboard) stays diagnosis-first - Nov 9 screenshot had no kbdebug readout; asked again. Dispatched Nov 9: Channel B AUTO rung, fresh chat, lane `cursor-lane` on `cursor/mxf9` @ 9757e26, 60-min kill. Run 1 killed by Claude Code's low-memory reaper mid-edit; resumed the same chat (b570fd93) with a salvage note - ~2.5 min, exit 0. Audited Nov 9 (Opus seat): scope exact (3 files); fresh build/hex/unit 587 green; tokens resolve; every hunk read; no deviations reported or found. REVIEWER FIXES: (1) reveal used fill-mode both, holding clip-path inset(0) after the animation - clipped the selected ring and any popover inside the panel - now backwards; (2) a row switch painted the previous exercise's detail under the new row for a frame - detail now tagged with the param it belongs to (detailFor); (3) a row tapped low on screen opened its panel off-screen (Seth's original complaint) - scroll now also fires when the row top is below 45% of the viewport. REAL-APP CHECK (main-tree API 3001 on staging + mock coach, lane client 5174, Playwright 390x844, demo account, All lens 20 rows): panel top = row bottom (446/446, 336/336), one panel, aria-expanded + aria-controls match, clipPath none after reveal; Deadlift tapped low -> row top 8; then Bent Over Row below it -> panel above closes, row at 277, no scroll, its detail (not Deadlift's) shown; same row again -> param cleared, 0 panels. Screenshot: 22px title, 2x2 totals at 390.
LANDED f5826af | (direct fix, no block) mxf10 | coach box under the keyboard, fourth look - first one with data | Seth's Nov 9 `/coach?kbdebug=1` shot (Android Chrome, Gboard, dpr 2.625, innerWidth 411): innerHeight 801, vv.height 801.5, virtualKeyboard 0,461 411x340, composerBottom 459, keyboardTop 461, source virtualKeyboard, safe-bottom 0. The fit did exactly what the API said; the API is wrong: real keyboard top ~425 CSS px (screenshot 0.961 px/CSS px, content top ~118), i.e. rect.top = innerHeight - height while the edge-to-edge page extends behind the nav strip (~36 px with the IME chevron row) - the same over-report vv.height showed on Oct 10. Root cause: viewport-fit=cover (index.html) puts Chrome in edge-to-edge, whose keyboard geometry ignores the nav bar. Direct fix (diagnosis was the work): `useCoachViewportFit` drops viewport-fit=cover on /coach when navigator.virtualKeyboard exists (Chromium only - iOS keeps cover + notch insets), restores on leave; fail-safe if Chrome ignores a dynamic change. kbdebug line 1 prints `fit cover|auto`. Build, lint, hex clean. REAL-APP CHECK (main-tree client 5176 + API 3001, Playwright Chromium): Home meta has cover -> /coach meta without it -> Back to Home restored. Not provable off-device: Seth's phone is the test (expect `fit auto`, keyboardTop ~425, composer fully visible). If it still misses, the fallback is dropping cover app-wide (also fixes the bottom nav sitting on the gesture pill in his Nov 9 Analytics shot) - Seth's call. Seth re-smoked Nov 9: coach box above the keyboard PASSES, MXF9 passes - all checks passed.
LANDED 1bf3ee7 | mxf11-swipe-away-bars.md | IDEAS 16 promoted: swipe the resume-workout bar and the coach bar away, sideways only; workout bar hidden until next app open (X stays discard); coach bar hideable while working, returns once as answered | Authored Nov 9 (Opus seat) from Seth's rulings (asked in-session with recommendations; he took all four, including "this wave"). Pure helpers in lib/swipeDismiss.js with node-eval criteria; shared useSwipeDismiss hook. MODEL claude-fable-5-1-thinking-high (gesture feel is design work; MOTION-DIRECTION: Fable designs). Next after it: the wave's What's New unit, then Seth smoke, then the gate. Dispatched Nov 9: Channel B NAMED rung `claude-fable-5-1-thinking-high` (Fable 5.2 appeared mid-run; noted for the next design block), fresh chat, lane `cursor-lane` on `cursor/mxf11` @ cbace35, 120-min kill. Run: exit 0, no quota refusal. Audited Nov 9 (Opus seat): scope exact (7 files, index.css untouched - the reserved padding collapses on its own via :has, verified); fresh build, hex (new files included via intent-to-add), unit 587 green; helper one-liner prints `x y null dismiss return dismiss return return`; --mx-reveal / --mx-ease-out-expo / --mx-ease-spring resolve on :root; every hunk read. Deviations accepted: 3 exported threshold constants, width<=0 guard, {ref, handlers} return shape. No reviewer fixes needed. REAL-APP CHECK (main-tree API 3001 on staging + mock coach, lane client 5174, Playwright 390x844, demo account, synthetic touch PointerEvents): vertical 120 px drag -> transform none, bar stays; slow 60 px drag -> springs back, no data-swipe left; swipe starting on the X -> bar gone, NO discard confirm, sessionStorage = 526, .main padding-bottom 136 -> 72; reload -> still hidden; key cleared -> bar back, plain tap on X -> 'Discard this workout?'; coach: ask (mock) -> Analytics -> bar 'working' -> 176 px swipe -> gone -> answer -> bar back 'Coach answered', transform none / opacity 1; 48 px fast fling -> gone, stays gone. Test workout 526 and conversation 33 deleted. Not provable off-device: the FEEL (follow, fade, spring) - Seth's phone. Known pre-existing: flushSync warning.

**Quality-of-life wave (QOL), opened October 8, 2026 (Opus frontier seat).** **MERGED to `main` Oct 9, 2026 (`b5c6777..b82ad8c`) after smoke sign-off and a gate PASS WITH FIXES; prod migrated first under "migrate prod".**
Branch `quality-of-life-updates` (cut from `main` at `b5c6777`). Design of
record: `docs/specs/quality-of-life-wave.md`:
- section 1: Seth's Oct 8 rulings
- section 2: the design language every UI unit follows
- section 3: order and collisions
- section 4: the What's New pipeline

Recon lanes qol-r1/r2/r3 are preserved as `qol-r*-FINDINGS.md`.

Wave N = 24 (qol1-qol15 + critic round-1 fixes qolf1-qolf4 + Seth's smoke finding qolf5 + critic round-2 fixes qolf6-qolf7 + Seth's strip move qolf8, Oct 9 + Seth's smoke finding qolf9 hotbar, Oct 9). Critic round 3 CANCELLED by Seth ("no need for critique agent") - he smokes instead. All units are MODEL auto, MODE 1-relay, DB-free lanes. Every
server route needs a LIVE staging proof at landing.

ONE migration (qol1). Its landing push MIGRATES STAGING once Render tracks
this branch, so that push waits for Seth's "migrate staging". Prod gets it
by hand before the merge.

qol11 needs `COACH_KEY_SECRET` on staging Render (Seth) before its live
check.

Order: ONE critic round after qol14, then qol15 (What's New) LAST, then
N/N -> Seth smokes -> gate. Serial chains (spec section 3):
- logger: qol2 -> qol4 -> qol7 -> qol12
- Home/Profile/App: qol2 -> qol4 -> qol6 -> qol13/qol14
- builder: qol3 -> qol9 -> qol11
- coach: qol6 -> qol10 -> qol11
- Library: qol8 -> qol10

LANDED 14d3d6c | qol1-schema-coach-key-history.md | the wave's one migration: `UserCoachKey`, `CoachConversation`, `CoachMessage` | n=1. Parallel-safe with qol3, qol5. MIGRATION-CARRYING: landing push waits for "migrate staging". Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane` on `cursor/qol1` @ `8024c10`, 40-minute hard kill. Run: 5.1 min, exit 0. Audited Oct 8 (Opus seat): SQL = 3 CREATE TABLE + 2 indexes + 3 cascade FKs on new tables, 0 DROP, LF; prisma validate ok; unit 542/542. Accepted deviation: `prisma format --check` fails on the PRE-EXISTING schema too (CRLF + alignment), so it was left unformatted. COMMITTED `8ccbbab` on `cursor/qol1` (rebased on be7334a), NOT merged - HELD for "migrate staging" (Render tracks this branch, so the push migrates). Staging migrated Oct 8 under "migrate staging": status (1 pending + the known stray 20260527 catalog row) -> deploy (applied) -> status ("up to date") on ep-bitter-breeze. Landed as a cherry-pick of 8ccbbab.
LANDED 0437015 | qol2-training-preferences.md | one prefs form (Profile > Training + Home strip): lbs/kg, RIR/RPE, notes, repeat-last, rest timer; toggles out of the logger | n=2. Parallel-safe with qol1, qol3, qol5. Seth picked mock option A Oct 8 (block amended). Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane` on `cursor/qol2`, 40-minute hard kill. Run: ~25 min, exit 0. Audited Oct 8 (Opus seat): scope exact; grep criteria hold (no RirRpeToggleRow or savers in SDP, keys unchanged, route inside ProtectedRoute); unit 545/545 fresh; build and check-hex clean; new files raw-color free; tokens resolve. Accepted deviations: block-day note fields stay on BlockExerciseCard/BlockSetRow (out of scope; the checkboxes never rendered there); the table view shows note columns when any note has text; 1024px grid placement; "Add a workout note" on all non-block logs. REVIEWER FIX: the Segmented controls rendered as bare text off a .bk surface (--bk-* aliases undefined) -> scoped styles in training-prefs.css, primary fill (mock). Real-app (probe account, 390x844): strip under the hero; sheet kg -> strip "kg" live; Profile > Training renders in champ-dark and crimson-light; RPE pref -> quick log shows RPE, no Units row or toggles (probe session discarded).
LANDED 63b545c | qol3-builder-exercise-hold-to-move.md | hold an exercise to drag it; the list collapses while held (`useHoldToReorder` axis y) | n=3. Builder files only. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2` on `cursor/qol3` @ `8024c10`, 40-minute hard kill. Run: 17.2 min, exit 0. Audited Oct 8 (Opus seat): scope exact (WeekStrip/DayPicker untouched, default axis "x"), unit 542/542 fresh, build clean, check-hex clean, new var() tokens resolve. Accepted deviations: `dayRef = {weekIdx, dayIdx}`; edge scroll is a rAF step, not CSS smooth; on y the browser menu stays on inputs. Real-app check (demo.critic, Phase 1, 390x844, NOT saved): hold -> all 7 rows collapse to one line; dragging the last row to the top reordered it and marked the block "Unsaved".
LANDED 6bb3301 | qol4-confirm-panel-finish-discard.md | `ConfirmPanel`; Finish no longer gated on effort (warn + allow); discard from the Home hero and the floating bar; the logger's 3 `window.confirm` out | n=4. After qol2 (SessionDetailPage, DashboardPage). Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane` on `cursor/qol4` @ 0437015, 40-minute hard kill. Run: ~24 min, exit 0. Audited Oct 8 (Opus seat): scope exact; 0 window.confirm in SDP; canFinishWorkout = totalSetsLogged >= 1; no server change; unit 549/549 fresh; build/hex/tokens clean. Accepted deviations: reuses the start-workout-picker sheet chrome at z 80; logger deletes use the danger tone; block-day rows scroll but do not paint the effort highlight (BlockSetRow out of scope). Left in place (out of scope, follow-up): one bare `confirm("Delete this set?")` in onDeleteSet. REVIEWER FIX: Home WeeklyReport kept counting a workout discarded in place until reload -> keyed remount + session refresh. Real-app (probe account): 3 sets, 1 with RIR -> Finish enabled -> "2 sets have no RIR" with Finish anyway / Add RIR; Home hero x -> "Discard this workout?" with focus on Keep workout -> discard -> Start + flash + Last 7 days updated.
LANDED be7334a | qol5-server-fixes-413-history-cap.md | `/coach` 2mb parser + friendly 413; history import keeps the top 7 titles with a warning | n=5. Disjoint from everything but qol6 (no shared file; keep it apart anyway). Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3` on `cursor/qol5` @ `8024c10`, 40-minute hard kill. Run: 4.5 min, exit 0. Audited Oct 8 (Opus seat): unit 545/545 fresh, build clean, scope exact. Accepted deviation: the cap warning is `{ message }` like every other entry in that array (ImportPreviewStep renders `w.message`). Live proof: a 300 kB POST to /coach/import-map returns 401 (reaches auth), while /templates still returns 413 (100 kB unchanged).
LANDED 3ad3420+43772c1 | qol6-coach-app-help-everywhere.md | app guide + help focus with no consent and NO data; `/coach` page; Home crown + Profile row; coach wait copy | n=6. After qol4. Privacy-adjacent: audit the no-consent path hard. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2` @ 6bb3301, 45-minute hard kill. Run: ~20 min, exit 0. Audited Oct 8 (Opus seat, privacy-adjacent): without consent ONLY focus help passes, built from a data-free stub - loadData/loadSummary unreachable on that path, and loadCoachData short-circuits help even with consent; other AI routes unchanged. Accepted deviation: coachBlockDraft.test.js index shift (out of FILES, reported). REVIEWER FIX: that file's isolation assertion was left checking system[1] (now the guide) -> re-pointed to the data block plus an all-blocks "Secret foreign" check. Landing note: a concurrent index.lock dropped coachRequest.js from the unit commit -> follow-up commit 43772c1 (local, before push). Unit 553/553, build/hex/tokens clean; guide 9524 chars, no internal names. LIVE (probe account, no consent, mock coach): status help.available true; help ask streams; general ask -> 403 no_consent. UI: chat-bubble on the Home masthead -> /coach empty state matches the mock; a help chip asks and the thread renders. Guide nit for qol15: the "Pause" paragraph conflates End block with pausing.
LANDED 1812ecd | qol7-repeat-last-time.md | `GET /sessions/:id/last-performance` (pure `lastPerformance.js`) + last time's numbers as ghosts | n=7. After qol4. Cross-user surface. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3` @ 6bb3301, 45-minute hard kill. Run: ~35 min, exit 0. Audited Oct 8 (Opus seat, cross-user surface): both queries carry userId in WHERE; the target session is fetched owner-scoped (404 otherwise); lastPerformance.js is pure (no prisma); the route is registered before /:id. Unit 559/559 fresh; build and hex clean. Accepted deviations: refetch also on exercise name/identity change; inline styles keep the field layout. LIVE (demo.critic, session 481, discarded after): squat 4x5@130 and RDL 100x8,8,7 from Sep 8; the probe account -> 404. UI with the pref on: one /last-performance request; "Last time: Sep 8"; ghost placeholders 130/5 on 4 rows; "Log set 1 as last time" saved 130x5 with rir null. Smoke note: the Sets count picker reads 1 while 4 ghost rows show.
LANDED 27a25b4 | qol8-edit-custom-exercises.md | `PATCH /exercises/custom/:id` with a rename that rewrites and adopts name-only rows; edit mode in the add sheet; Library loads per tab | n=8. Parallel-safe with qol6, qol7, qol9. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3` on `cursor/qol8` @ `be7334a`, 40-minute hard kill. Run: ~16 min, exit 0. Audited Oct 8 (Opus seat): scope exact; unit 549/549 fresh; build and check-hex clean; every propagation query owner-scoped through relations (session.userId, template.userId, block week->template.userId). Response `{ userExercise, renamedRows }` matches what the client reads. Accepted deviations: a muscle-only PATCH is still one transaction; a failed tab load shows the page error. LIVE (throwaway staging account `qol8.probe.1791508060@example.com`, data cleaned up): rename -> renamedRows 2 and both session rows renamed; "Bench Press" -> 400 catalog message; muscles edit 200; demo.critic PATCHing that id -> 404. UI: the Library card opens "Edit exercise" pre-filled.
LANDED 2e978bf | qol9-builder-polish.md | sr3 P3-1/2/5/8, per-side chip only where it fits, accent week pill | n=9. After qol3. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2` on `cursor/qol9` @ 63b545c, 40-minute hard kill. Run: ~22 min, exit 0. Audited Oct 8 (Opus seat): scope within FILES (StickyHeader/BuilderSheet untouched - the children slot was enough); `bk-actions-list` 0 hits; the week pill no longer uses --bk-ink; unit 545/545 fresh; build, hex and tokens clean. Accepted deviations: the per-side toggle lives on the Reps/Time sheet (no separate settings sheet exists); 4 new stroke icons for Export/Coach/Clear/Move. Real-app (demo.critic Phase 1, 390x844, NOT saved, my stale local draft discarded): name row, one header zone, accent W1, day sheet icon list with Delete last, "Not in library" on the summary line, empty search shows 8 Recent.
LANDED d36b5bc | qol10-coach-history.md | conversations persisted (SSE `meta`), 4 owner-scoped routes, Library Coach tab, continue and delete | n=10. After qol1 (migrated), qol6, qol8. CROSS-USER ISOLATION: frontier audit. Block amended Oct 8 (a second meta event carries conversationId; the client merges meta). Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane`, 45-minute hard kill. Run: ~30 min, exit 0. Audited Oct 8 (Opus seat, CROSS-USER): every conversationStore query carries userId; deletes are deleteMany with the owner filter (count 0 -> 404); a foreign conversationId is checked BEFORE access/reserve/provider; the save happens only after a successful, non-aborted stream; the second meta event comes after the save. Accepted deviations: conversationId is added only when present; a failed save logs and still sends done; no count on the Coach tab. Unit 556/556; build, hex and tokens clean. LIVE (probe + demo): 2 help asks -> one conversation with 4 messages and meta conversationId 1 both times; demo GET / DELETE / ask with id 1 -> 404/404/404, owner still 200; delete-all -> empty. UI: Library Coach tab row "How do I start a block?" (Help, today) -> /coach?c=1 thread reloads. Probe data cleaned.
LANDED db81a73 | qol11-byo-key-vault.md | AES-256-GCM key vault (AAD = userId), PUT/DELETE `/coach/key`, `x-coach-key` removed, AI access key UI | n=11. After qol9, qol10. SECURITY: frontier audit. Needs `COACH_KEY_SECRET`. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane`, 45-minute hard kill. COACH_KEY_SECRET is set on staging Render (Seth, Oct 8). Run: ~25 min, exit 0. Audited Oct 8 (Opus seat, SECURITY): vault AES-256-GCM, random 12-byte IV, AAD = userId, canonical base64 secret check, uniform error text, no logging; routes rate-limited 10/15 min per user; key never echoed; a decrypt failure logs only the userId; all six handlers load the stored key; x-coach-key/readByoKey/BYO_KEY_HEADER 0 hits; /auth/me selects no relation. Unit 575/575; build and hex clean. Accepted deviations: purge called from CoachPanel + AiConnectorPage; aliased import keeps the grep clean; scripts/smoke-coach.mjs --key is now inert (follow-up); a saved key still shows Remove while storage is unavailable. REVIEWER FIX: CoachPanel unavailable copy no longer says the key stays in the tab. LIVE (probe, a local throwaway secret, never printed): bad shape 400; PUT -> saved/last4 abcd; DB ciphertext "v1:" and contains no key text; /auth/me keys unchanged; status saved; DELETE -> unsaved; with no secret: PUT 503 byo_unavailable, storageAvailable false. PROD: needs its own COACH_KEY_SECRET before merge.
LANDED e7afea7 | qol12-rest-timer.md | rest timer bar above the Finish dock; block `restSec` wins, else the pref | n=12. After qol7. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3`, 40-minute hard kill. Run: ~15 min, exit 0. Audited Oct 8 (Opus seat): scope exact; restTimer.js examples verified by hand (0:00/1:01/2:00; 90/120/120; clamp 0), no React import; unit 563/563; build, hex and tokens clean. Accepted deviations: the keypad class now toggles on every live session (so quick-log keypad hides the dock too); the bar is the first child of the Finish dock; Skip clears at once; +/-15 rewrites durationMs. Real-app (probe, sessions 483/484 discarded): logging 200x5 started 2:00; +15s -> 2:13; leaving and returning resumed (1:21 -> 1:14); Skip hides. Note: the bottom nav sits under the Finish dock on the live session (pre-existing).
LANDED e4c117b | qol13-small-visual-fixes-connector-forward.md | crimson good -> green, desktop bar width, whole Execution numbers, no login flash, root forwards `external_auth_id` | n=13. After qol4, qol6. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2`, 40-minute hard kill. Run: ~25 min, exit 0. Audited Oct 8 (Opus seat): scope 4 files; crimson success #15803d/#14532d (light) and #22c55e/#86efac (dark), hue ~142, 104 degrees from warn, contrast 4.92/8.93/7.91/12.83 vs surface-1; whole-number formatter; HomeRoute forward. Unit 553/553, build and hex clean. Accepted deviation: the bar is a fixed 720px centred (block/library column) - narrower than 980px Analytics/History cards. GATE NOTE: the login-flash fix trades the old stored-token shortcut for a loader until /auth/me resolves, so a logged-out visitor on a cold server waits on "Loading session" instead of seeing Login at once. Real-app: forward OK; crimson-dark success-text #86efac; 1280px bar aligned to the Library column (test session 482 discarded).
LANDED 3e89f40 | qol14-whats-new-system.md | concise + "See the details" layer, Latest update card on Profile, `?preview=1` off-prod (the modal stays prod-only) | n=14. After qol6. Dispatched Oct 8 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2` @ 86b002c, 40-minute hard kill. Run: ~18 min, exit 0. Audited Oct 8 (Opus seat): whatsNew.js diff is header comment only (+13); WhatsNewGate untouched (modal prod-only); preview never saves the seen id. Accepted deviations: native details/summary instead of the bk Disclosure (builder-styled); the modal keeps "See all updates"; preview-preserving links; a :has() grid area at 900px+. Unit 563/563; build and hex clean. Real-app (off-prod): /profile/whats-new -> /profile; ?preview=1 renders with the staging note; /profile?preview=1 shows the Latest update card, plain /profile does not; no modal. Critic nit: older release rows place the date inconsistently (beside vs under the title).
LANDED dd2052f | qolf1-workout-bar-home-confirm-analytics.md | critic #1 #6 #7 #8 #20 #21: In-progress bar fits 390 and aligns at 1280, a real discarded notice, Home live card heading, confirm focus ring, no sideways scroll on Analytics Strength | n=16. Fix round 1 (critic 5/10, `qol-critic-round-1-FINDINGS.md`). Disjoint from qolf2/3/4; no index.css (rule 2). Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane` on `cursor/qolf1` @ 702652f, 40-minute hard kill. Run: ~14 min, exit 0. Audited Oct 9 (Opus seat): scope 8 files (AnalyticsPage untouched); unit 575/575 fresh; build, hex and tokens clean. Accepted deviations: "Resume" chosen by matchMedia in JS (not a hidden span); the old session-title line under the heading was removed (it repeated the title); the bar picks its column by pathname (/templates = Library 720px, /profile/training = 42rem, else the container) - works, but a new narrow-column page needs a line there; ConfirmPanel focuses with focusVisible:true, so the ring also shows on a tap open. REVIEWER FIX: the Home card's 64px x reserve squeezed Resume to 263px -> the reserve moved to the eyebrow + headline, Resume now 32-343 like Start. Real-app (demo.critic, sessions 487/488 discarded): 390 bar one-line eyebrow, "Resume", no overlap; 1280 bar edges = column edges exactly on Analytics, History, Library, Training, Profile; notice + Dismiss; keyboard open -> focus on Keep workout with ring; /analytics?view=strength scrollWidth 375 = viewport in champ dark and crimson light.
LANDED 2c59605 | qolf2-coach-page-history-key-form.md | critic #2 #3 #9 #12 #13 #24 #25 #27 #33: /coach thread fills and follows, composer backing, Stop contrast, history row direct delete + danger confirms, key form stacks, AI access copy | n=17. Fix round 1. Disjoint; the embedded CoachPanel (Analytics, finished workout) must not change. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2` on `cursor/qolf2` @ 702652f, 40-minute hard kill. Run: ~12 min, exit 0. Audited Oct 9 (Opus seat): scope exact (6 files; CoachPage.jsx untouched - not needed); embedded panels keep the old scroll-to-bottom (!pageLayout branch); unit 575/575 fresh; build, hex and tokens clean; aria-haspopup and the stale Analytics copy grep empty. Choice: full-bleed nav backing for the composer; embedded Stop already used secondary tokens, so the fix is /coach only. REVIEWER FIXES: the remove-key body claimed a shared-limit fallback that only entitled accounts get -> "The coach stops using it right away. You can add it again any time."; the coach-location copy names Analytics again. Real-app (demo.critic, mock coach): 3 asks -> one scroller (coach-page__scroll), 12px gap to the composer, each sent message in view; /coach?c=3 reloads filling the page at the bottom; Stop light-on-dark; Library > Coach row with a 44px Delete conversation, both confirms with the item 6 copy; key form label/input/button stacked at 284px; save -> Key ending in wxyz -> Remove confirm -> removed. Cleanup: conversations deleted (0 left), key removed.
LANDED e9a893a | qolf3-logger-room-and-cues.md | critic #4 #19 #22 #23: sticky header <= 64px, one-line Finish dock <= 80px, sentence-case labels, Add RIR lands mid-screen with a tint, ghost rows' set button cue | n=18. Fix round 1. SDP + new logger.css; RestTimerBar/bk-log/ConfirmPanel untouched. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3` on `cursor/qolf3` @ 702652f, 40-minute hard kill. Run: 9.1 min, exit 0. Audited Oct 9 (Opus seat): scope exact (5 files, RestTimerBar/bk-log/ConfirmPanel untouched); unit 575/575 fresh; build and hex clean; tokens resolve. Accepted deviations: Remove sits behind the name-line "..." and opens ConfirmPanel (no 5s auto-dismiss now); the bare confirm("Delete this set?") became a danger ConfirmPanel; the RPE expansion was sentence-cased too. REVIEWER FIXES: the sticky row wrapped the "..." onto line 2 (flex-wrap nowrap); bare Keep -> Keep set / Keep pair / Keep sets. Real-app (demo.critic, session 486 discarded): sticky 44px; dock 61px logged, 123px with the rest bar; Add RIR -> 2 tinted fields, the first at mid-screen; ghost Set 3 shows outline + check; Remove asks, focus on Cancel.
LANDED 6483ec4 | qolf4-prefs-polish-builder-selection.md | critic #10 #15 #16 #17 #18 #29: Logging setup sheet fits, visible off switches, honest Notes pill, Training at 1280, builder day pill + segment accent, visible card lift | n=19. Fix round 1. Builder look scoped in bk-builder.css only. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3` on `cursor/qolf4` @ d74c874, 40-minute hard kill. Run: ~32 min, exit 0. Audited Oct 9 (Opus seat): scope 5 files (TrainingPrefsForm untouched - not needed); unit 575/575 fresh; build, hex and tokens clean; "this phone" grep empty. No deviations claimed. Accepted: the sheet sets a fixed height (86% of visualViewport) as well as max-height; the form is dense but fits without scrolling. Real-app (demo.critic, NOTHING saved, no draft left): strip pill "Exercise notes" with set notes off; sheet 726/844 (86%), scrollHeight = clientHeight; the Set notes off switch is visible; Training at 1280 segmented 360px and "on this device"; builder Day 1 and Edit segment accent-tinted (BuilderSheet renders inside .bk-builder, so the Reps/Time sheet is covered); a held card shows the accent edge and glow.
LANDED f857166 | qolf5-repeat-last-effort-hint.md | Seth's smoke finding: Repeat last time shows last time's RPE/RIR as a grey placeholder, kept on logged sets until typed, never filled; block days plan-first | n=20. Released by Seth Oct 9 ("make that change"). Server select + lastPerformance + SDP + ghostPlaceholders + app guide. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane`, 40-minute hard kill. Run: STOPPED by Claude Code's low-memory reaper ~5 min in (2.1 GB free of 12 GB), no DELIVERY.md; not re-run (reaper rule). The seat audited the partial tree instead: all 7 files edited, nothing outside FILES; unit 578/578 (3 new cases; existing expectations gained rir/rpe null - shape change, accepted); build and hex clean; controller diff = the 2 select lines. Item 3 needed no new code: logged rows already receive lastTimeFieldsForRow (qol7), so the ghost plan's rir/rpe reaches their placeholder. Real-app (demo.critic, lane 1 API + client, session 492 discarded): last-performance returns rir 3/2/2/1; ghost RIR placeholders 3/2/2/1; after Log set 1 the RIR box is empty with a grey 3; typing 2 saves; Finish -> "1 set has no RIR" (the hint counts as missing). RPE scale with RIR history -> "—" (code-verified). Release copy: the What's New Repeat last detail now mentions the hint; ledger line recorded in RELEASED.md.
LANDED 9d6b646 | qolf6-logger-round-2-fixes.md | critic r2 #2 #4 #5 #11: Add RIR tint beats the ghost inline style, trash-icon remove with logged-set count, suggestion list clears the dock, Sets count = rows and Add set stays put | n=21. SDP + logger.css only. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2`, 40-minute hard kill. Run: ~9 min, exit 0. Audited Oct 9 (Opus seat): scope exact; unit 578/578; build and hex clean; both greps empty. Accepted deviations: the suggestion cap is an inline max-height (measured), the per-side empty hint says "below", and the remove count uses sessionSetHasCoreLogged. REVIEWER FIX: the select showed rows on screen, but onAdjustSetCountForExercise counted server rows, so a lower pick with ghosts showing added blank sets and snapped back. The pick now also caps the last-time ghost rows (capLastSets + ghostCap). Real-app (session 495 discarded): select 4 with 4 ghosts, 4 after logging set 1, picking 2 -> 2 rows; Add set below the last row; Add RIR tints both missing fields with Repeat last on; trash -> "Your 2 logged sets will be deleted." Remove exercise / Keep exercise; suggestions end 1px above the dock and scroll.
LANDED 47328fe | qolf7-round-2-fixes-coach-prefs-run-home.md | critic r2 #1 #3 #6 #7 #8 #9 #12: bar hidden on /coach (P1), Logging setup breathes, coach cold-load to the end, composer seam, AI access switch + dup copy, run-page day tint, Last 7 days finished-only | n=22. Disjoint from qolf6. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-3`, 40-minute hard kill. Run: ~17 min, exit 0. Audited Oct 9 (Opus seat): 8 files after the revert; unit 578/578; build and hex clean. REVERTED item 7 (#12, Last 7 days): the summary API has no completedAt, so Cursor rebuilt the stats client-side by approximation (subtracting sets, patching top set) and movers/execution stayed wrong. That is analytics math in the UI. STOWED: the summary endpoint should exclude unfinished sessions. Accepted deviations: the composer bleed is 16px (measured), the sheet cap is 90%, and the grep hit left in whatsNew.js is release copy. Real-app (session 496 discarded, conversations deleted): live workout on /coach -> no bar and the textarea hit-tests itself, bar still on /analytics; sheet 90% with 16px gaps and 0 overflow; cold load of /coach?c=5 is 0px from the end; backing bottom 788 = nav top 788; AI access off switch is a light knob; run page Day 3 tinted with NEXT inside.
LANDED 9c27ff3 | qolf8-logging-setup-strip-into-the-workout.md | Seth Oct 9: the Logging setup strip leaves Home and sits at the top of every live workout; pills show the scale THIS workout uses; the sheet explains a locked scale | n=23. Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane-2`, 40-minute hard kill. Run: STOPPED by the low-memory reaper before DELIVERY.md; per Seth's standing ask the seat continued without asking and finished from the partial tree (all 7 files done). Unit 578/578; build and hex clean; both greps empty. REVIEWER FIXES: the strip wrapped to 2 lines at 390 (266px of pills in 255px) -> tighter gaps and pill padding, one 44px line, surface fill; the redundant block "Effort: RPE" chip was removed; qolf6's trash svg drew at 44px -> 20px. Real-app (demo.critic; sessions 497 and 498 discarded): Home has no strip, with 12px gaps throughout; quick log strip between the header (134) and Name, pills lbs/RIR/Exercise notes/Repeat last; kg pill live; RIR logged -> picking RPE shows the "already has RIR logged" note, fields stay RIR, focus returns to the strip; the block day shows RPE and "This workout's plan uses RPE."; completed session 453 has no strip. Release copy updated (3 lines). 23/23.
LANDED 2d4cb0e | qolf9-setup-strip-hotbar.md | Seth smoke Oct 9: the setup strip becomes a hotbar - RIR|RPE pair (one glows), Exercise notes and Repeat last glow when on, Edit still opens the sheet; locked scale taps open the sheet | n=24. Strip + CSS + 2 copy files; SDP untouched. Authored Oct 9 (Opus seat), no critic round (Seth). Dispatched Oct 9 (Opus seat): Channel B, `--model auto`, lane `cursor-lane` on `cursor/qolf9` @ edc10b3, 40-minute hard kill. Run: ~6 min, exit 0, DELIVERY.md written. Cursor STOPPED correctly on one red test: the block's app-guide copy took the guide to 12009 chars against coachHelpMode.test.js's 12,000 cap (the seat's copy, not Cursor's miss). Audited Oct 9 (Opus seat): scope exact (4 files, SDP untouched); greps hold. REVIEWER FIXES: the Training-paragraph sentence went back to "The setup bar sits at the top of a live workout." (guide 11923 chars); dead `.training-prefs-pill` rules and the stale strip focus selector removed; chip gap 2px -> 6px (31px spare at 390). Fresh: unit 578/578, build and hex clean. Real-app (demo.critic, 390x844; sessions 499 and 500 discarded): one line, 54px tall, every target 44x44; RPE tap lights RPE and the logger shows RPE live; Exercise notes off removes the notes field; typed 135 survives Repeat last off/on and the grey 90x5 shows; RPE 8 logged then RIR tap opens the sheet with the "already has RPE logged" note, pref unchanged, Done returns focus to Edit; forest light block day lights the plan's RPE with pref RIR, and the RIR tap shows the plan note. 24/24.
LANDED 9a57cef | qol15-whats-new-release.md | first `_WHATS_NEW.md` run: the Aug-Oct catch-up release + this wave's release + app-guide update | n=15. LAST, after the critic round. Set the wave release's date at landing. Block amended Oct 8 (guide pause/end correction). Dispatched Oct 8 (Opus seat), in parallel with the ONE critic round (critic is read-only; the WN lane edits only whatsNew.js + app-guide.md): Channel B, `--model auto`, lane `cursor-lane-2`, 40-minute hard kill. Run: ~9 min, exit 0. Audited Oct 8 (Opus seat): COMMITTED `f5f2c3e` on `cursor/qol15` (whatsNew.js + app-guide.md only; reviewer copy fixes: the rest-timer bullet no longer promises a buzz on every phone, the key paragraph says encrypted). Fresh lanes Oct 9: unit 575/575, build clean. HELD until qolf1-qolf4 land (LAST rule); at landing, fold any fix-round ledger entries into the wave release, set its date, move the consumed ledger sections to RELEASED.md. LANDED Oct 9 (Opus seat) as a cherry-pick of f5f2c3e after the fix round. Landing fold (reviewer): the fix round is in the wave release's details ("More room while you log", "Smoother on a phone", the discard notice); release date set to 2026-10-09 - bump it if the merge to main slips. Ledger: both UNRELEASED sections (29 entries) moved verbatim to RELEASED.md; UNRELEASED reset to its header. App guide re-checked against the fix round: still accurate. 19/19.

**Blocks-v2 wave (BK), opened September 28, 2026 (Opus frontier seat).**
Design of record: `docs/specs/blocks-v2.md` (read section 12 for order and
collisions). Seth's rulings, asked + answered in session: build + run +
Execution; connector DRAFT blocks AND an any-AI paste format; recovery-site
look on block surfaces + primitives only; new fields timed sets / rest /
effort cap / week labels. Lands on `ai-connector-wave` (staging Render still
tracks it - M2's repoint to `main` is ON HOLD for this wave). ONE migration
(BK1): the BK1 landing push MIGRATES STAGING (Render build runs `migrate
deploy`), so that push waits for Seth's "migrate staging"; prod gets it by
hand before the merge. Wave N = 30 (BK1-BK12 + BK5b + critic fixes bkf1a/b/c + bkf2 + smoke CRs bks1-4 + bksf1a-d + bksf2a-c + bksf3a-b; BK0
privacy/ToS is DRAFT on Seth's facts and joins N when queued). Then the coach-persona
critic loop (spec section 11, FRONTIER SEAT, max 3 rounds, pass 8+; each
failing round adds a `bkf<N>` fix block), THEN N/N -> Seth smokes -> gate.
All units MODEL auto (plan is auto-rung only), MODE 1-relay, DB-free lanes;
every server unit's routes need a LIVE staging proof at landing.

Landing order + lanes (tranches may run in parallel per spec section 12):

LANDED 21c0df6 | bk1-schema-block-persistence.md | the wave's one migration (spec 6),
new block fields end to end, `createBlockTemplateForUser` as the one create
path, draft accept, clone re-stamps identity for the cloner (cross-user fix) |
n=1. Tranche 1 (beside BK2, BK4). MIGRATION-CARRYING: landing push waits for
"migrate staging". Isolation fix = frontier review item at the gate.
Dispatched Sept 28 (Opus seat): Channel B, `--model auto`, lane
`cursor-lane-2` on `cursor/bk1` @ `b9a0fac`, 40-minute hard kill.
Run: 6.1 minutes, exit 0; DELIVERY.md 19:48. Cursor claims unit 363/363,
migration via offline `prisma migrate diff`, 0 DROPs. Audited Sept 29 (Opus
seat, resident relay): unit 363/363 fresh; SQL matches spec 6 exactly, 0
DROP, no existing-column type change; no `source`/`isDraft` from req.body;
clone re-stamp verified by hand on a legacy donor tree (nulls pass the
normalizer, no donor ids leak); BK2 `formatToCreatePayload` -> BK1
normalizer seam verified (label/restSec/effortCap/repsMax/durationSec
survive). App-load check needs a placeholder DATABASE_URL in lanes (no
.env) - environmental. Not in the store yet: a `sourceUnit` option (BK11
adds it). Staging migrated Sept 29 under "migrate staging" (status -> migrate
deploy -> status "up to date" on ep-bitter-breeze, then the push, each
approved by Seth); pushed with BK3 at aadb365.

LANDED 3220d3d | bk2-block-format-parsers.md | LogChamp Block Format v1 validator,
CSV/TSV + Strong/Hevy history parsers, format<->payload mapping, the any-AI
instructions - all pure, new files only | n=2. Tranche 1. Tests in
`server/test/lib/blocks/` (NOT `test/blocks/` - unit-lane glob).
Dispatched Sept 28 (Opus seat): Channel B, `--model auto`, lane
`cursor-lane` on `cursor/bk2` @ `b9a0fac`, 40-minute hard kill.
Run: 7.3 minutes, exit 0; DELIVERY.md 19:49. Cursor claims unit 371/371
(23 new, one test file + 8 fixtures), instructions 1,187 chars. Audited Sept
29: unit 371/371 fresh, purity grep clean, grammar edge cases probed by hand
(ranges, AMRAP, timed/per-side, caps, rest forms, week-gap renumber, error
cap 50, kg->lb). Pushed.

LANDED ec4c5a3 | bk4-block-ui-primitives.md | `.bk` token aliases + recovery-language
primitives (week strip, day picker, chips, stepper, segmented, set-grid
field, sticky header, rx formatter), Barlow Condensed | n=3. Tranche 1.
Only `index.css` touch of the wave (one token line).
Dispatched Sept 28 (Opus seat): Channel B, `--model auto`, lane
`cursor-lane-3` on `cursor/bk4` @ `b9a0fac`, 40-minute hard kill.
Run: 3.5 minutes, exit 0; DELIVERY.md 19:46. 16 components + barrel +
`rxFormat.js` + `bk-ui.css`. Audited Sept 29: build + eslint + check-hex
clean, raw-color grep over the new files (check-hex skips untracked) clean,
every var() resolves, index.css/index.html diffs one line each. Gate note:
WeekStrip's scrollIntoView uses behavior smooth regardless of
prefers-reduced-motion. Pushed.

LANDED aadb365 | bk3-import-export-api.md | format / import-preview / import /
export endpoints, AI-answer JSON extraction, scoped 2 MB body limit | n=4.
Needs BK1 + BK2. Beside BK5, BK7. Owns the `app.js` touch.
Dispatched Sept 29 (tranche 2, resident relay): Channel B, `--model auto`,
lane `cursor-lane` on `cursor/bk3` @ `21c0df6`, 40-minute hard kill.
Run 3.7 min, exit 0. Audited: unit 394 fresh, route order, scoped 2 MB
parser path matches the "/" mount, export visibility = GET /:id. Reviewer
fix: JSON extraction took the FIRST `{` in the text, so stray prose braces
or a table notes cell like "Tempo {3-1-1}" derailed auto-detect into an
invalid-JSON 422 - now the first brace slice that parses as an object
(capped at 50 candidates; a 1 MB brace flood runs < 1 s), truncated fenced
JSON still reports invalid JSON; 3 tests added (397).

LANDED f6d6f4e | bk5-block-builder-core.md | the reworked builder: sticky header +
week strip + day tiles + exercise cards + set grid + catalog picker +
settings + save-in-place + draft banner | n=5. Needs BK1 + BK4. Beside BK3,
BK7. Judgment-heavy visual unit - the critic scores it.
Dispatched Sept 29 (tranche 2, resident relay): Channel B, `--model auto`,
lane `cursor-lane-3` on `cursor/bk5` @ `21c0df6`, 40-minute hard kill.
Run 8.5 min, exit 0. Audited: build + eslint + check-hex + raw-color grep
clean, every var() resolves, workout path of CreateTemplatePage untouched,
old builder files deleted with no importers; payload passes the BK1
normalizer. Reviewer fixes (blockBuilderState.js): set-level notes on
existing blocks were dropped on save (the old builder had set notes) -
now carried through; an exercise with only targetSets/targetReps and no
set rows hydrated as 3 x 8 - now rebuilt from its targets (N, N-M, Ns;
other text -> a "Reps:" note). Accepted: saving from the new builder sets
useDuration false / durationWeeks null (the builder has no duration
setting; the week count is the duration).

LANDED a004ced | bk7-run-a-block-server.md | BlockRun endpoints, start-from-block
with plan snapshot + resume, `blockContext`, `durationSec` on sets | n=6.
Needs BK1. Beside BK3, BK5. Owns `routes/index.js`.
Dispatched Sept 29 (tranche 2, resident relay): Channel B, `--model auto`,
lane `cursor-lane-2` on `cursor/bk7` @ `21c0df6`, 40-minute hard kill.
Run exit 0. Audited: unit 405 after rebase onto BK3; every Prisma call in
blockRunController filtered by the session user; plan snapshot shape =
spec 7.3 (probed by hand); resume + 409 on ended runs. Reviewer fix: two
route registrations joined on one line in sessionRoutes.js. Gate note:
concurrent start-from-block calls for the same day can race into two
sessions (no unique guard) - accepted for v1.

LANDED 506b916 | bk5b-copy-forward-progression-view.md | copy a week forward with a
load step; the per-day progression table | n=7. Needs BK5 (same builder
files - serial after it).
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane-3` on
`cursor/bk5b` @ `f6d6f4e`, 40-minute hard kill.
Audited: build + eslint + check-hex + raw-color + token checks clean;
copyForward probed by hand (fresh ids in every copy, labels kept, bad
fromWeek rejected). Notes for the gate: hidden legacy set notes are not
carried into copied weeks; throughWeek past 52 returns state unchanged
(the sheet's stepper bounds it).

LANDED 4bfd5cd | bk10-execution-block-branch.md | Execution judges block sessions
against the snapshot (ranges, timed, caps); timed sets proven out of
strength math | n=8. Needs BK7. Beside client units.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane` on
`cursor/bk10` @ `a004ced`, 40-minute hard kill. Delivered, exit 0.
Audited: unit 423 fresh, template output pinned to a pre-change snapshot,
no existing test edited, no Prisma in analytics. FRONTIER RULING at
landing: `judgePlanHit` was never called - the engine has no per-set hit
metric (adherence ratios + effort drift only), a spec 7.5 assumption. Now:
capped plans count only overshoot in effort drift (+1 test, 424); ranges /
timed targets have no metric yet; hit rate deferred (spec 7.5 + 13
amended in the unit commit). Gate note: the harvest reuses the enriched
`templateExerciseId` field for `block:<id>` keys (only planVsActual reads
it).

LANDED ab4a692 | bk6-import-export-ui.md | import page (paste / file / Strong+Hevy /
any AI) with a trustworthy preview + exercise matching; export | n=9. Needs
BK3 + BK5b. Touches `App.jsx` + `MyTemplatesPage.jsx` before BK8.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane-3` on
`cursor/bk6` @ `506b916`, 40-minute hard kill.
Audited: build + eslint + check-hex + raw-color + token checks clean;
App.jsx one route, MyTemplatesPage one link; 422 bodies reach the error
card via ApiError.body. Export -> re-import proven clean for a modern
tree; an OLDER exercise with targets but no set rows exported `sets: []`
and failed re-import - fixed in BK2's mapping as its own commit (sets
rebuilt from targets, +2 tests, 426).

LANDED 8a8e5f3 | bk8-run-a-block-client.md | `/blocks/current` (week strip + day
picker + day card + Start/Resume), Start block in the library, Up next on
Home, localStorage block "current" retired | n=10. Needs BK6 + BK7.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane-2` on
`cursor/bk8` @ `ab4a692`, 40-minute hard kill.
Audited: build + eslint + check-hex + raw-color + token checks clean;
workout templates keep "Set as current"; Home swallows block-run errors
(card hidden); SecondaryActions.jsx's leftover `kind === "block"` is a
dead file (no importers). Gate/critic note: Start block over another run
uses window.confirm, not the app's in-page confirm pattern.

LANDED 06c0761 | bk9-logger-plan-timed-sets.md | logger shows plan targets, caps,
rest; "as planned" fill (never effort); timed sets | n=11. Needs BK7.
Beside BK8 (disjoint files). Non-block sessions must be byte-identical.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane-2` on
`cursor/bk9` @ `a004ced`, 40-minute hard kill. Delivered, exit 0.
Audited: build + check-hex + raw-color + token checks clean; eslint 2
errors = the same 2 as HEAD (baseline linted from `git show HEAD`); every
modified SessionDetailPage line read - each new branch guarded by plan /
blockContext / timedMode and each touched expression reduces to the old
one on non-block paths; parseSeconds probed by hand (edge inputs null).
LIVE check (block day: as planned, timed, over-cap, finish, reopen)
carried to the wave smoke list.

LANDED 8d3f3eb | bk11-connector-block-drafts.md | MCP `get_block_format` +
`create_block_draft` (create-only, opt-in, capped, app-guarded), AI-access
toggle, consent facts | n=12. Needs BK3. CROSS-USER ISOLATION SURFACE -
frontier review at the gate. Live check needs Seth's Claude on staging.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane` on
`cursor/bk11` @ `4bfd5cd`, 40-minute hard kill.
Audited: unit 437 fresh; blockDraftAccess has no Prisma update/delete;
userId only from the MCP closure; opt-in + consent checked first; limits
count only the closure user's rows. Accepted deviations: blockTemplateStore
gains the `sourceUnit` option (the gap noted at BK1); the connector
section renders while consent is off so the switch can show disabled with
its reason; `reviewUrl` omitted (no canonical client origin - CLIENT_ORIGIN
is a CORS allowlist). Reviewer fix: a new no-extra-boolean-cast lint error.
LIVE (local API on the staging DB, demo.critic): consent payload carries
blockDraftsAllowed; PUT 400/200/200; write path refuses while off, creates
isDraft/connector/sourceUnit kg for the owner, reports unmatched names,
unit required; the draft cannot go public (409) or be started (409);
accept flips it. Opt-in restored, draft deleted. The Claude-side check is
on Seth's smoke list. CROSS-USER SURFACE - frontier review at the gate.

LANDED f901f84 | bk12-coach-block-assist.md | coach convert/generate a draft
(palette pattern, counts 1 question) into the import preview; ask about a
block | n=13. Needs BK6 + BK8 (builder/import files).
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane` on
`cursor/bk12` @ `8a8e5f3`, 40-minute hard kill.
Audited: unit 456 fresh; block focus loaded owner-only (findFirst id +
userId) BEFORE any usage row; draft usage row removed unless a block is
delivered; unparseable model output -> 502 mirrors the palette path
(client maps by error code); CoachPanel's one lint error predates BK12.
Accepted placement (frontier ruling): the owner-checked block load sits in
askCoach.js, outside FILES TO TOUCH but disclosed in DELIVERY - it is where
focus data is already loaded. LIVE (local API on staging DB, mock coach):
status available, convert 200 and the draft passes the import preview, bad
mode / missing unit 400, ask with own block streams, a block that is not
yours 404 with no block text.

LANDED f69f278 | bkf1a-builder-run-library-fixes.md | critic round 1 fixes: empty days
named before Save + remove-empty, copy forward skips deload, set-grid header,
readable day tiles, sticky header below the desktop nav, in-page confirms,
Start near the top of the run card, rx polish | n=14. Round 1 scored 6/10
(`bk-critic-round-1-FINDINGS.md`). Beside bkf1b, bkf1c (disjoint).
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane`. Run 7.1
min. Audited: build + eslint (0 errors) + check-hex + raw-color + token
checks clean; state snippets verified (empty-day paths, remove-empties keeps
the last week, deload skipped by default / overwritten on opt-in, timed 30 s).
Remaining window.confirm calls are pre-existing delete/leave prompts
outside finding 15 (accepted).

LANDED 61dbae2 | bkf1b-import-page-fixes.md | critic round 1 fixes: preview opens at the
top, program before a compact matching list, sticky Create with a busy
state, pluralized counts | n=15. Beside bkf1a, bkf1c.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane-2`. Run 5.0
min. Audited clean. Accepted deviation: the Create bar is position: fixed
above the bottom nav (sticky could not stay in view from the top).

LANDED 0ddc413 | bkf1c-summary-timed-analytics-dates.md | critic round 1 fixes: finished
summary counts and shows timed sets; analytics ranges use local-day
datetimes (evening sessions no longer vanish); logger placeholders (no fake
load, caps as <= / >=) | n=16. Beside bkf1a, bkf1b.
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane-3`.
Audited: date helper verified (NY evening -> to 03:59:59.999Z next day);
the range prop's only other consumer (ExercisesView fetch) accepts
datetimes; coach range stays date-only. Lane hygiene: the run left three
untracked copies of docs/design/mocks/*.png in client/src/assets/scenes/
(unreferenced) - never staged, left in the lane.

LANDED 9082443 | bkf2-critic-round-2-fixes.md | critic round 2 fixes: block header
below the real (two-row) desktop nav, full names in import match rows, say
unmatched names drop out of Analytics, rest stepper on one line | n=17.
Round 2 scored 7.5/10 (`bk-critic-round-2-FINDINGS.md`); set-grid header,
day-picker scrollbars and Execution copy were fixed directly (`207c0f2`).
Dispatched Sept 29: Channel B, `--model auto`, lane `cursor-lane`. Run 2.8
min. Audited clean; accepted "None" (aria "No rest") for rest 0 via a
Stepper format object. Critic round 3 (final) PASSED at 8/10
(`bk-critic-round-3-FINDINGS.md`). WAVE N/N = 17/17 - next: Seth smokes.

**Smoke reopened BK (Sept 30, Opus seat).** The wave reopens: Seth's first smoke item
produced four change requests: CR1-CR4 in `bk-smoke-FINDINGS.md`. His ruling:
"this is all in this wave, when this hits prod I want it to be usable". N grows
17 -> 21 (bks4 = .xlsx upload, Seth approved the dependency), plus any critic fix blocks. CR3 (notes) is folded into bks2 using the
recovery artifact's pattern (no switches). Then a NEW critic loop runs as a
SEPARATE Claude agent, which is Seth's explicit ask this time. It is capped at
8/10 or 3 rounds, and its focus is the block builder ("squished"), exercise
search scrolling, the phone keypad covering things, the flow through the app,
and the new logger and library. After that the smoke restarts from item 1.
The three bks units have fully disjoint FILES TO TOUCH (import / session page
+ log / library), so they run in parallel, width 3.

LANDED 1fc5bf8 | bks1-ai-layout-import.md | any-layout import: the AI returns a layout
recipe from a 40-row sample, the parser applies it to every row, costs 3 of 7 |
n=18 candidate. Server + import page + coach/blockTemplate api +
bk-import.css. Needs a LIVE staging proof of `/coach/import-map` at landing. LANDED Sept 30 as n=19.
Audit: lanes fresh green (481 unit tests); the cap refuses before the model and charges 3 only on success; the 429 code matches the client.
LIVE proof on staging (test123, hosted coach, cursor/auto): the sample sheet had a title row, foreign headers and combined cells.
The recipe came back correct (headerRow 1, kg, prescriptionColumn) and the preview read 2 wk / 4 days / 8 ex / 27 sets / 3 timed with 0 warnings.
Usage went 0 -> 3 of 7. AI consent is now ON for test123. Latency 53 s - the critic must judge the wait state.

LANDED 5853dd4 | bks2-block-logger-planned-rows.md | block-day logger: a row per planned set,
every field ghosted, add/remove sets, recovery look, notes without switches,
keypad-safe | n=19 candidate. SessionDetailPage (block branch) +
blocks/log/* + bk-log.css.
BOUNCED 1 (Sept 30): build, lanes and the hex check were green, but two deviations failed the audit. (A) It dropped the L/R per-side logging that unilateral work needs. (B) The lifter's "+ Note" could overwrite the author's cue, because the notes live only in sessionExercise.notes. The fix adds plan.notes to the start-of-session snapshot in blockRunLogic.js (JSON, no migration). Bounce notes are in the block. Re-dispatched in place in cursor-lane on top of the first delivery. LANDED Sept 30 as n=21 after bounce 1. Audit: lanes fresh green (458); per-side grids reuse derivePerSideMode, now moved to log/perSideMode.js and imported back (no duplicates, no dangling refs); plan.notes is snapshotted (JSON, no migration); lead side orders the grids.
Known limit: sessions started before this commit fall back to sessionExercise.notes for the cue. Runtime look and feel go to the critic loop.
Post-landing P0 hotfix 924bc66: hook order on the block-day page (a useMemo after the loading return), caught by the seat's runtime check.

**Critic round 1 (separate agent, Sept 30): FAIL 5/10** (`bks-critic-round-1-FINDINGS.md`). Its six P1s were: search capped at 12 A-Z, fixed bars covering typed fields, Finish in one tap where the nav sits, half-filled sets showing a check mark, builder edits lost on navigation, and kg read as lb. The P2s include the builder chrome taking 33% of the screen. That gives four fix blocks with disjoint FILES, so a, b and c run in parallel and d follows. N 21 -> 25.

LANDED 28af540 | bksf1a-logger-critic-fixes.md | logger: keypad hides the dock, finish confirm + nav hidden, draft-until-reps, remove confirm, progress fix, Per side label, compact header, 16px inputs, iron warn/contrast | n=22 candidate. LANDED as n=22: lanes fresh (482), runtime-loaded at 390 with no console errors. Seat fix 8badd2f: the ghost alias had gone to ~9:1 (planned values looked logged), so it was retuned to 3.7-4.3:1 across all 10 combos (ink ~15:1). Deferred: the constant-50% ring is on /blocks/current (RunDayCard/dayStatusTiles), which was outside the files; it is a P2 for the next round.

LANDED 095e517 | bksf1b-builder-search-critic-fixes.md | builder + search: relevance ranking, limit 50 + hasMore, pinned picker search, keypad mode, one-row header, ... menu, unsaved-edits guard | n=23 candidate. Touches the server search (searchCatalog + exercise route). LANDED as n=23: lanes fresh (486); searchCatalog's one caller is updated (additive total/hasMore); ranking was spot-checked on the real catalog; the builder runtime-loaded clean. Unsaved edits use a localStorage draft (BrowserRouter cannot block).

LANDED fcba6f1 | bksf1c-import-critic-fixes.md | import: the weight unit comes from the source header in the recipe path, AI-read diff + "Use the original read", pluralised counts, wait copy | n=24 candidate. BOUNCED 1 (Sept 30): the block's premise was wrong, because the deterministic path never converted a kg COLUMN for an lb import (it stored 100 under an lb block). The rule now: cell suffix > header unit > options.unit, converted to options.unit, with one sheet-level message. Re-dispatched in place. LANDED as n=24 after bounce 1: lanes fresh (488). Conversions checked by hand: det/recipe kg column -> lb gives 220.5 with one message; kg->kg gives 100; lbs->kg gives 102. Seth's Phase-1 TSV still reads 6/30/216/602/84.

LANDED d540d77 | bksf1d-library-home-critic-fixes.md | Library first card at y<=330, "Open" not "Running", no truncation; block-day titles "W3 · Upper A"; Home names the next day | n=25 candidate. Dispatches when a lane frees. Item 4 added at dispatch: the honest in-progress ring on /blocks/current (the P2-4 bksf1a deferral). Dispatched Sept 30 in cursor-lane (Channel B, auto). LANDED as n=25: lanes fresh (492); sessionDisplayTitle callers re-checked; Home, Library and /blocks/current loaded with 0 console errors. Accepted deviation: the Yours "Refresh" control was removed as duplicate chrome (the data reloads on mount). Next: critic round 2.

**Critic round 2 (same separate agent): FAIL 7/10** (`bks-critic-round-2-FINDINGS.md`). All six round-1 P1s are CLOSED. The measured gains: builder chrome 278->112px, search 12->40+N more, keypad cover ->0px, Library first card 523->347px.
Two NEW P1s: the builder RPE fell onto an unlabeled second row (N1), and the Home hero names the block day but its button starts an empty workout (N2). Builder, Import and Flow are still at 6.
The final round gets three fix blocks with disjoint files; the seat handles the over-cap light contrast and the discard spacing directly. N 25 -> 28.

LANDED d1c1940 | bksf2a-builder-search-round2.md | builder: RPE inline (N1), your exercises rank first (usageByKey wired in the route), honest name/save header, summary line on collapsed cards | n=26 candidate. cursor-lane-2. Run 1 DIED mid-flight Sept 30 (Cursor connection lost, no DELIVERY.md); partial work salvaged in place (server usageByKey + usage tier + test, header save state looked right). RE-DISPATCHED Oct 1 as a resume run in cursor-lane-2 (Channel B, auto), log _logs/bksf2a-r2.log. LANDED as n=28 (resume run, auto): lanes fresh (493), check-hex clean, all new var() resolve. Raw usage SQL verified live on staging via the local API: "press" -> Leg Press, Seated Dumbbell Press, Barbell Bench Press - Medium Grip (#3, was outside the top 40), Incline; "row" -> Bent Over Barbell Row #1 (was #16). Seat fix bd0e4b3: the summary line moved from collapsed cards (it repeated the rx line) to the expanded card; 4-set card 380px live. Accepted deviation: RIR caps read "RIR >= N" (matches rxFormat).

LANDED 10cfb3a | bksf2b-import-round2.md | import: the recipe is scoped to its exact text (never sticks), the comparison shows on the error-origin path too, sets x reps parsed without AI, one AI action name, match grammar | n=27 candidate. cursor-lane-3. LANDED as n=26: lanes fresh (495), check-hex clean; no server-side layout memory exists, so the stickiness was client recipe state and the text-scoped recipe closes it. Reviewer fix: the delivery wrote "1 match your library"; now "1 matches / 6 match".

LANDED 848ff3b | bksf2c-home-run-round2.md | Home: the hero starts the block day (N2), no duplicate Next card or Resume, no relayout; run page header <=80px, IN PROGRESS once | n=28 candidate. cursor-lane. LANDED as n=27: lanes fresh (492), check-hex clean, every new var() resolves; the hero CTA goes through blockRunApi.startFromBlock (same endpoint as the run page). Copy note: smoke item 9 "Let the coach convert it" is now "Let AI read this layout" (bksf2b).

**Critic round 3 (final, same separate agent): FAIL 7/10** (`bks-critic-round-3-FINDINGS.md`). Both round-2 P1s CLOSED; three new P1s. The seat fixed P1-1 (keypad mode dropped after autosave) and P2-2 (the AI-read comparison never rendered: it was gated on a missing `ok` field) directly in `9f6b2a0`, live-checked. Seth ruled Oct 1: fix the two remaining P1s BEFORE his smoke, seat-verified live, no critic round 4. N 28 -> 30.

LANDED 2fd8773 | bksf3a-builder-range-header.md | builder: rep-range set-grid headers line up with their fields at 360-399px (R3 P1-2) | n=29 candidate. Files disjoint from bksf3b. Dispatched Oct 1 in cursor-lane-2 (Channel B, auto). LANDED as n=29: lanes fresh (496), CSS only. Live on the real builder at 375: REPS/TO/LOAD/RPE headers sit at 111/159/207/255 = field centres exactly, fields 44px, 3-set range card 332px (R3: 518).

LANDED b5e42f2 | bksf3b-logger-row-binding.md | logger: only the next planned row logs, drafts belong to their row, typed values never lost (R3 P1-3); Home "Up next after this" skips the live day (R3 P2-1) | n=30 candidate. Positional model kept (blockWorkoutSetId stays unused - frontier ruling in the block). Dispatched Oct 1 in cursor-lane (Channel B, auto). LANDED as n=30: lanes fresh (496). Live replay on a real W3 Lower B: tapping set 3 first logs nothing; a typed RPE survives a tap on a later row. SEAT FIX 9633c20: the delivery PATCHed blanks over a just-created set (row kept its stale blank localDraft while focus was inside it) - fixed in BlockSetRow, re-checked live (RPE 9 + tap -> 5 x 285 @ 9). Home during the live day reads "Up next after this: W4 - Upper A". Test sessions 466/467 discarded. WAVE 30/30.

LANDED fb2bda1 | bks3-library-redesign.md | Library redesign: blocks-first, a running-block
strip, BK card language, "Create workout" greyed as parked | n=20 candidate.
MyTemplatesPage + new components/library + new bk-library.css. LANDED Sept 30 as n=18: audit clean, lanes
fresh green (457 unit tests), every var() resolves, and the active-run seam was checked live on staging
(test123 reads "Week 3 of 4"). Accepted deviation: Community was restyled through a NEW
LibraryCommunitySection, which leaves `components/programs/CommunityProgramsSection.jsx` unreferenced (dead
code for the gate or a later cleanup).
Dispatched Sept 30 (Opus seat), all three in parallel at `6ff78e0` via Channel B with `--model auto` and a 40-min hard kill each: bks1 in
`cursor-lane-3`, bks2 in `cursor-lane`, bks3 in `cursor-lane-2`. Lane leftovers (old
GATE-R*.md, mock PNGs) moved to `C:/dev/worktrees/_lane-leftovers/`.

LANDED a4eeff0 | bks4-xlsx-upload.md | Excel (.xlsx) upload on the import File tab: sheet picker, browser-side
xlsx -> TSV -> the existing preview path (read-excel-file, Seth-approved dep, installed
by the seat) | n=21 candidate. SERIALIZE AFTER bks1 (same import folder + bk-import.css).
The lane needs `npm ci` in client/ before dispatch (new dependency). LANDED Sept 30 as n=20. Audit: lanes were re-run fresh and green; the pure TSV check matches byte for byte; the code uses the v9 read-excel-file API (all sheets, {sheet,data}).
The lazy chunk is browser-*.js at 67 kB, and the main chunk grew 2.92 kB. The real workbook reads 6/30/216/602/84. Accepted: changing the sheet refreshes the text, but Preview stays a tap, the same as for text files.

**BK smoke round 2 -> fix wave (bkr), opened Oct 5, 2026 (Opus frontier seat).**
Source: `bk-smoke-FINDINGS.md` "Smoke round 2". Seth's rulings Oct 5: Home
gets an Artifact mock first; the AI file fix and the layout read merge into ONE
button; palette costs 1 use; finish the smoke before dispatch (done - seat ran
the untouched items). Sign-off resets; re-smoke at wave end. Same branch
`ai-connector-wave`, all MODEL auto, MODE 1-relay, DB-free lanes. Order:
diagnoses d1-d3 (report lanes, parallel) + bkr2 (server) first; bkr1 (client
loader) after d2 is verified (it absorbs the d2 fix); bkr3 after bkr1 AND bkr2
(collides with both); bkr4 builder sheet + bkr5 Home stay DRAFT until Seth
picks from the mock.

LANDED (report) | bkr-d1-finish-bar-diagnosis.md | DIAGNOSIS: "Finish workout" bar vanishes in a block workout until touched (P1) | report lane. Dispatched Oct 5 (Opus seat): Channel B, `--model auto`, `cursor-lane` on `cursor/bkr-d1` @ `8162388`, 40-min hard kill. Run 2.5 min. Seat-verified (SessionDetailPage.jsx liveBlockDay effect + bk-log.css hide rule read): `bk-log-kbd` is focus-keyed, iOS closes the keypad without blur. Report kept as `bkr-d1-finish-bar-FINDINGS.md`; fix = bkr-f1.
LANDED (report) | bkr-d2-coach-draft-hang-diagnosis.md | DIAGNOSIS: Draft with the coach stuck on "Drafting..." and a use charged (P1) | report lane; feeds bkr1. Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane-2` on `cursor/bkr-d2` @ `8162388`, 40-min hard kill. Seat-verified: no timeout on any hop; draftBlock passes no abort signal (askCoach does), so a draft finishing after the phone gave up stays charged. Report kept as `bkr-d2-coach-draft-hang-FINDINGS.md`. Fix split: client timeouts + loader = bkr1; server abort-on-close for block-draft (and import-map) = seat direct fix at bkr2 landing (trivial, mirrors askCoach).
LANDED (report) | bkr-d3-deeplink-login-flash-diagnosis.md | DIAGNOSIS: Login form flashes on a hard load of a deep link (P3) | report lane. Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane-3` on `cursor/bkr-d3` @ ed92b31. Verdict: BY DESIGN - ProtectedRoute redirects to /login while /auth/me is pending only when NO authToken is stored (3a530a7, the cold-start skip for fresh visitors); a normal login always stores the token. Real exposure = iOS evicting localStorage after 7+ idle days while the HttpOnly cookie survives -> ~1 s Login flash, then self-heal. No unit this wave; candidate below. Report kept as `bkr-d3-deeplink-login-flash-FINDINGS.md`.
LANDED ed92b31 | bkr2-coach-guardrails.md | reserve/settle/refund usage ledger (no overshoot), palette costs 1, coach on-topic only with refunded declines | server only; live staging proof at landing. Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane-3` on `cursor/bkr2` @ `8162388`, 40-min hard kill. Run 5.8 min. Audit: scope exact, lanes fresh (514 -> 516 with seat tests), ledger SQL proven on staging (9 parallel single reserves on demo.critic -> 7 ok / 2 refused, peak 7, cleaned to 0). SEAT FIXES: draftBlock + importMap abort the provider call on client close (bkr-d2 server half) and swallow the abort; off-topic refund only for a decline <= 400 chars (closes "prefix the marker for a free answer"). Live staging decline check pending Render deploy. Note: generate off-topic 400 body is `{ error: <message> }` - bkr1/bkr3 client must surface it as text.

LANDED eebadf4 | bkr-f1-finish-bar-keyboard.md | Finish bar returns when the iOS keypad closes (bk-log-kbd keyed on visualViewport geometry + focus) | fix for d1. Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane` on `cursor/bkr-f1`, 40-min hard kill. Landing proof needs Seth's iPhone. Run 4.1 min. Audit: one file, lanes fresh (496), hex clean; Cursor proved the geometry path with a shadowed visualViewport harness (Chromium cannot reproduce iOS sticky focus). Real proof = Seth's iPhone in the re-smoke.
LANDED 3373a9b | bkr1-ai-wait-loader.md | shared crown AiWait (breathe, verb line, 15 s / 45 s slow copy) on every AI wait + 120 s client timeouts with abort on unmount | client only; absorbs d2's client half. Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane-2` on `cursor/bkr1`, 40-min hard kill. bkr3 serializes after it. Run 3.4 min. Audit: scope exact, lanes fresh, hex clean, every coachBlockDraft/coachImportMap/generatePalette call passes a signal. Accepted deviations: AiLayoutOffer button kept plain text (outside FILES; bkr3 replaces it), palette keeps its studio spinner. SEAT FIXES: both button faces always laid out (no width jump); the status line under a busy button skips the verb it would repeat. Seen live at 390 with a 60 s delayed draft: crown + "Drafting your block..." on the button, "Still working..." at 15 s. Polish carried into bkr3: busy buttons render at disabled opacity.

LANDED fb896ec | bkr3-ai-file-fix.md | ONE "Have AI fix this file" button (only when the import has problems) via POST /coach/import-fix: table -> recipe path, prose -> convert; reserve 4, settle 1-4 by tokens (<=4k/8k/14k); busy buttons keep full opacity; File-tab block name = file name | after bkr1 + bkr2 (both landed). Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane` on `cursor/bkr3`, 40-min hard kill. Run 5.3 min. Audit: scope exact, lanes fresh (526 -> 529 with seat tests), hex clean; button shows only on preview errors/warnings. Accepted deviation: the Any AI tab's extra convert button also removed (one AI button everywhere). SEAT FIXES: table test needs rows aligned with a short-label header (prose with commas -> convert); convert path keeps the 20k input cap (it sent up to 1 MB before); off-topic declines trimmed of the leading space. Live staging cost check rides the re-smoke.
LANDED 1f6d42a | bkr4-builder-exercise-menu.md | builder exercise card: settings as chips (each opens its own small sheet), round "..." opens an actions-only sheet, in-page confirms replace window.confirm | Seth picked option 2 (Oct 5). Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane-2` on `cursor/bkr4`. Critic loop after landing. Run 8.7 min. Audit: scope exact (+ new ExerciseSettingSheet.jsx), lanes fresh (529), hex clean, every new var() resolves (--bk-* aliases live in bk-ui.css), BlockBuilder keeps exactly one window.confirm (leave guard). Accepted deviation: week delete also moved to an in-page confirm. Seen live at 390 on block 126 (view only): round ..., chips Rest 3:00 / Reps / RPE cap / 1 note (wraps to 2 rows on a long name), actions sheet with Move up disabled at the top and red Remove after a divider. WAVE 9/9 LANDED - critic loop next, then Seth re-smokes.
LANDED 52ee633 | bkr5-home-log-first.md | Home: hero always "Start a workout"; bold "Next in your block" card under it (week strip, exercise line, Start); one Resume while live (bottom bar hidden on Home); This week skeleton so Recent never jumps | Seth picked A with the full This week card + a no-block view (Oct 5). Files disjoint from bkr4. Dispatched Oct 5: Channel B, `--model auto`, `cursor-lane-3` on `cursor/bkr5`. Critic loop after landing. SETH, Oct 5 (after dispatch): only ONE week strip on Home - with a block card showing, the This week card drops its M-S day strip (the block card's week strip stays); with no block, the day strip stays. Apply at landing (DashboardPage passes `weekStrip` only when no block card renders) if the delivery does not. Run 3.6 min. Audit: scope exact, lanes fresh (529), hex clean, every new var() resolves. Accepted deviations: live sets count from the sessions-list payload (timed sets may under-count on Home); Browse templates opens the full picker (picker outside FILES); hero no longer waits on the run fetch (the block card can appear a beat later - critic to judge the shift). SEAT FIX: Seth's one-week-strip rule (showBlockCard mirrors UpNextCard's render guard). Seen live at 390 on test123: hero, block card (one week strip), This week without the day strip, Recent. Rough edge for the critic: the exercise line uses full names and wraps to 2 lines.

**bkr critic round 1 (separate agent, Oct 5): FAIL 6/10** (`bkr-critic-round-1-FINDINGS.md`). No P0/P1; 8 P2 (native dialogs left in Library/builder Close/logger Back; light scrim in dark mode from `--bk-ink` - seat-verified in bk-builder.css; block card pops in late, CLS ~0.3; block card outweighs the hero; stale `:new` draft after a coach create; In-progress bar over the import sticky Create; chips read disabled + half-built sheets; AI fix unexplained) + 12 P3. Fix round = 3 parallel lanes, files disjoint; N 9 -> 12. Round 2 after they land.

LANDED 07bd1ea | bkrf1a-builder-sheets-tokens.md | builder: --color-scrim per mode, value chips in one scroll row, full-width sheets + Rest presets, header ... as the same sheet, no builder window.confirm, :new draft cleared, confirm focus, font-family inherit, collapsed card one row | R1 P2-2/5/7, P2-1 (builder), P3-1/2/3/8/9. Owns index.css this round. Dispatched Oct 5: `cursor-lane`, Channel B auto. Audit: scope ok (ExerciseSettingSheet untouched - presets live in ExerciseCard), lanes fresh (529), hex clean; seat-measured dark backdrop rgba(2,6,23,0.6), presets render.
LANDED b1ed933 | bkrf1b-home-stability.md | Home: sessionStorage-predicted block placeholder (CLS < 0.05), calmer 190px block card, bar hidden on /blocks/import, Last 7 days strip = stats window, desktop side-by-side, Resume casing | R1 P2-3/4/6, P3-4/5/9/12. Dispatched Oct 5: `cursor-lane-2`, Channel B auto. Audit: scope ok (StartWorkoutHero untouched), lanes fresh, hex clean, vars resolve; workout/WeekStrip is Home-only (builder/run use blocks/ui/WeekStrip).
LANDED 4352e91 | bkrf1c-import-library-logger.md | import: problems expanded with the AI button at their foot, "you have N left", AI-changed list, busy status in the cost slot, livelier crown; Library deletes + logger Back in-page/no dialog; Finish dock eases | R1 P2-1 (Library, Back), P2-5 (import), P2-8, P3-6/7/11. Dispatched Oct 5: `cursor-lane-3`, Channel B auto. Audit: scope exact, lanes fresh, hex clean, vars resolve; dock had no prior transform to clobber. WAVE 12/12. Critic round 2 was launched, then STOPPED and SKIPPED by Seth (Oct 6: "the critic isnt working, lets skip it for now") - his re-smoke is the check. HARD STOP for smoke.

**Smoke round 3 wave (sr3), opened Oct 6 (Opus frontier seat).** Seth's
round-3 intake in `bk-smoke-FINDINGS.md` -> "Smoke round 3", rulings in
"Round 3 rulings" (item 1 seat-diagnosed from code = missing resume, ruling
pause + resume; item 5 Settings + header chip; item 3 7-day cap
everywhere; item 10 PARKED). Lands on `ai-connector-wave`. Authoring recon
in flight (session-scoped report lanes sr3-r1 / sr3-r2, logged in HANDOFF,
not counted). Wave N = 7 (sr3-d1 + sr3-1..6). Seth, Oct 6 (2nd batch):
approved the builder-header mock (https://claude.ai/artifact/TD1ddiGCaHqrWLScS8w5qY)
and added long-press drag to reorder days/weeks (= sr3-6); item 7 = a
Per-side switch backed by ONE new column (= sr3-5, the wave's only
MIGRATION - its landing push migrates staging, so it waits for Seth's
"migrate staging"; prod hand-apply by Seth before the merge, next to BK1's).
sr3-r2's full run hung twice and its C/D half hung once; the seat did C/D
itself (logged in HANDOFF). Order: sr3-3 || sr3-5 (disjoint by contract:
sr3-3 owns BlockBuilder.jsx + CSS, sr3-5 owns ExerciseCard.jsx +
blockBuilderState.js + server), then sr3-4 (touches both sides), then sr3-6
(BlockBuilder.jsx + ui strips). DB-free lanes; every server route change
gets a LIVE staging proof at landing.

LANDED (report) | sr3-d1-add-exercise-first-open-diagnosis.md | DIAGNOSIS: builder "+ Add exercise" first open shows the sheet header + keyboard, no search/list (P2, Android Chrome) | report lane. Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane` on `cursor/sr3-d1` @ `599c9d9`, 40-min hard kill; beside recon lanes sr3-r1 (`cursor-lane-2`) and sr3-r2 (`cursor-lane-3`). Run 2.4 min. Seat-verified (bk-builder.css picker rule + ExercisePicker empty state read): the picker panel had only a max-height, the empty query renders no rows, so the sheet collapsed to header + search and Android's overlay keyboard covered the autofocused search. Report kept as `sr3-d1-add-exercise-first-open-FINDINGS.md`. SEAT DIRECT FIX (trivial, diagnosis was the work): definite picker height (88dvh/720 phone, 80vh/640 desktop); focus code untouched (React autoFocus inside the tap is what opens the iOS keypad). Proof = Seth's Android in the smoke.
LANDED 077f4b2 | sr3-1-block-pause-resume.md | switching blocks PAUSES the old run; Library + Current-block Start offer "Resume at Wn · Day" / "Start over" (reopen the ended run, no schema); GET /block-runs/left-off | n=2. Disjoint from everything. Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane`, 40-min hard kill. Run 2.8 min. Audit: scope exact (11 files), lanes fresh (533), hex clean, no new window.confirm, `.bk-lib-confirm` tokens resolve under `.bk` on the run page, API shape matches the client reads. SEAT FIX: left-off did a full block-tree include per HISTORICAL run - now a light pass picks each template's latest run, then trees + sessions load once per candidate. LIVE PROOF (local API on the staging DB, demo.critic, 10/10): left-off [] -> fresh 123 (201) pauses run 3 -> left-off lists run 3 (W1 D3 "Lower - Hip Dominant", 2/30) -> resume 3 (200), active nextDay unchanged -> re-resume open run 200 no-op -> older 123 run 409 newer -> foreign run 404 -> template mismatch 404 -> left-off [] (empty new run omitted). demo.critic left on run 3 as before (+ ended empty run 9). Confirm sits above the list (pre-existing Library placement) - critic to judge.
LANDED 9c7f1f1 | sr3-2-seven-day-week-cap.md | a week holds at most 7 days: one server constant, Format v1 + AI schema + save-path refusal, builder "+ Day" disabled with "7 days max" | n=3. Before sr3-3 (BlockBuilder.jsx) and sr3-4 (import preview). Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane-2`, 40-min hard kill. Run 6.5 min. Audit: scope exact (8 files; historyToBlock untouched with reason), rebased onto sr3-1, lanes fresh on the combined tree (536), hex clean, no import cycle (blockFormat.js requires nothing). `MAX_DAYS_PER_WEEK` lives in `server/src/blocks/blockFormat.js`. LIVE PROOF (local API, staging DB, demo.critic, non-mutating): 8-day Format v1 preview -> 422 `weeks[0].days` "Week 1 has 8 days - a week holds at most 7."; 7-day -> 200; PATCH block 124 with 8 workouts -> 400 same sentence before any write. Known edge (follow-up candidate, not a bounce): Strong/Hevy history import makes one day per distinct workout title in 56 days, so 8+ titles now hard-fail the preview (8-14 used to work) - option later: keep the 7 most-used titles with a "skipped" warning.
LANDED ba415bf (+ seat fix 230d4c0) | sr3-3-builder-header-actions-effort-public.md | builder: round "..." beside "Week n" and at the end of the day line (opens the existing actions sheets), RPE/RIR/"Effort: off" chip under the block name (same 3-way choice as Settings), Public ON shows Seth's verbatim line and changes nothing | n=4. Visual spec = the approved mock. Owns BlockBuilder.jsx + bk-builder.css this round. Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane`, 40-min hard kill. Runs 1 and 2 (cursor-lane) STALLED before the first model event (auto-rung hang, 2 stream events each) - killed; run 3 in `cursor-lane-3` on `cursor/sr3-3b` delivered (~25 min incl. a 7-min silent stretch while screenshotting). Audit: scope inside FILES (LibraryBlockCard/bk-library.css untouched - the Library message lives in MyTemplatesPage.onTogglePublicBlock), lanes fresh after rebase (542), hex clean, new vars resolve (bk-ui.css), toast shape matches `setToast({ message })`. Screenshots read by the seat (390 dark): chip + both round "..." in place, Effort sheet, Seth's line verbatim as a toast with Public still unchecked. Accepted: the name now truncates to ONE line (was a 2-line clamp) so the chip fits - as the block allowed; no read-only builder mode exists, so the new controls always show. Pre-existing, not this unit: builder sheets let the scene show through; Segmented not full width in sheets. SEAT FIX 230d4c0 (found by the seat's real-app run during sr3-4's audit): the header name wrapper was a div inside StickyHeader's eyebrow <p> - React warned "<p> cannot contain a nested <div>" on every builder load; now a span.
LANDED c6ae089 | sr3-5-block-exercise-per-side.md | `BlockWorkoutExercise.perSide Boolean?` (null = name rule, true/false explicit) through normalizer, store, plan snapshot, Format v1 + AI schema; builder "Per side" chip + "· each side"; block logger defaults to the plan value | n=5. MIGRATION-CARRYING: Cursor writes the SQL offline only; landing push waits for "migrate staging". No CSS, no BlockBuilder.jsx. Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane-2`, 40-min hard kill. Run ~7 min (stream-json). SEAT ERROR: the seat's kill of the stalled sr3-3 agent also killed this agent during its final `git status` check, AFTER DELIVERY.md was written - delivery complete, audited harder. Audit: scope exact (+ seat fix file), migration = the one ALTER TABLE (hand-written offline; `migrate diff` failed on a path mismatch, no DB touched), schema diff = one field, server mirrors effortCap end to end, lanes fresh (542), hex clean, no CSS. Builder evidence was a STUB mirroring the card rule, not the real card - real-card check after staging is migrated. SEAT FIX: the per-side summary replaced the styled ExerciseRx with a hand-joined text line; now ExerciseRx takes an optional `suffix` ("each side"). Cursor ran `npm install playwright --no-save` for screenshots (no package/lock change). Line endings: no .gitattributes, autocrlf=true - applied from Windows like BK1 (CRLF); known checksum-drift class, gate note. STAGING MIGRATED Oct 6 under Seth's "migrate staging": status (pending 20261006200000_block_exercise_per_side; the known stray 20260527120000 row) -> deploy (applied) -> status (up to date) on ep-bitter-breeze, each step approved; then pushed c6ae089..dc017de. LIVE PROOF (local API on the migrated staging DB, demo.critic, throwaway block 131 deleted after): create keeps null/true/false, PATCH perSide "yes" -> 400 with the sentence, GET returns them, export omits the null key. Gotcha: the main tree needed `npx prisma generate` (from server/) after the schema change before a local API run - Render's staging build runs generate itself. PROD: Seth hand-applies this migration before the merge, next to BK1's.
LANDED f1fbf55 | sr3-4-add-to-library-builder-import.md | picker "Add 'X' to your library" + card action "Add to library" reuse AddExerciseToLibrarySheet (new no-session mode, logger untouched); import "Not in your library" rows get the same and re-resolve | n=6. After sr3-3 AND sr3-5 (rebase onto both). No server change - saving stamps by name. Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane` on `cursor/sr3-4` @ local `ba415bf` (sr3-3 + sr3-5 in, unpushed), 40-min hard kill, stream-json. Run ~30 min (one 10-min silent stretch, then resumed). Audit: scope inside FILES (blockBuilderState + format helpers untouched - existing APIs sufficed), SessionDetailPage untouched and the sheet's live/completed paths unchanged (library mode gated on context "library"), lanes fresh after rebase onto 230d4c0 (542), hex clean, no new color vars. Cursor's UI evidence was labeled PLACEHOLDERS (no server/.env in the lane) - the seat ran the REAL app (local API on staging DB + the lane's client + Playwright from lane 3, demo.critic, 390 dark): the picker shows Use + "Add ... to your library" in the tall sheet (sr3-d1 fix visible), and Add opens the library sheet over the builder. Accepted: the Use row hides when an exact library match exists; import marks the row matched locally (+ a rename when the library name differs) instead of re-running preview.
LANDED 468bab9 | sr3-6-long-press-reorder-days-weeks.md | hold a day/week pill ~400 ms to lift, drag to reorder (remove-and-insert), auto-scroll at edges, selection follows; opt-in onReorder prop so run page/Home/import strips are unchanged; Move in the menus stays | n=7. After sr3-4. No new deps (pointer events). Dispatched Oct 6 (Opus seat): Channel B, `--model auto`, `cursor-lane-2` on `cursor/sr3-6` @ the sr3-4 landing push, 40-min hard kill, stream-json. Delivered Oct 6 22:29 (DELIVERY.md by timestamp); landed Oct 7 by the Opus seat. Audit: scope exact (6 files incl. the new `useHoldToReorder.js`), lanes fresh (542, build, hex clean), `--bk-shadow` resolves, no listeners/classes without onReorder, selection-follow math checked by hand, BlockRunPage/DashboardPage/ImportPreviewStep untouched. Cursor's screenshots were single frozen frames from a stub harness (deleted after) - they could not show motion. SEAT FIX (folded into the unit commit; diagnosis was the work): the drop target came from LIVE rects that include the slide-aside transforms and the dragged pill itself, so the target flipped back as soon as the gap opened - proven with a seat harness on the lane client (Playwright, 390 px, 3 px steps at 16 ms): a centre-grab drag of Day 1 to Day 3 reordered NOTHING; a 6 px off-centre grab only worked when released exactly on Day 3's centre. Now slot centres are measured ONCE at lift in strip content coordinates; the offset is scroll-aware and clamped to first..last slot (the unclamped version let edge auto-scroll run away to scrollLeft 2017 on a 104 px strip). After: 0->2 centre and off-centre, 3->0, 0->5 and 5->0 via edge auto-scroll all land right, the gap opens one slot at a time with no flicker, hold-and-release fires nothing, a plain tap still selects. NOT proven here: real TOUCH drag on a phone (pan-x strip + non-passive touchmove) - Seth's smoke item I.

**sr3 critic fix round (Oct 7, Opus seat).** Seth asked for the one-round
feel critic after sr3-6 landed: 6/10 FAIL, one P1
(`sr3-critic-round-1-FINDINGS.md`). Seth's rulings (Oct 7): fix P1 + all P2s +
the cheap P3s (P3-3/4/6/7/9) before his smoke; a paused block gets a Paused
chip + Resume button + "n of N days done" + sorts under the running one;
renumber DEFAULT day names; P2-7 (multi-word search) HELD for his next change
(see HANDOFF Next work - and the critic's diagnosis was wrong: the search
already AND-matches words; "single leg calf" misses because the catalog says
"One-Leg"). Deferred P3s: P3-1 header re-layout, P3-2 coach box placement,
P3-5 one sheet style, P3-8 recent exercises on an empty search, P3-10 Library
load time. The critic report served as recon (file:line per finding); the
seat did name-level greps only. Wave N = 10 (7 + 3). Order: sr3f1 || sr3f2
(disjoint: Library files vs builder files), then sr3f3 (BlockBuilder.jsx after
sr3f2). DB-free lanes; client-only.

LANDED cf4fdee | sr3f1-library-resume-in-place-paused-look.md | the Start/Resume choice + switch confirm open on the tapped card (P1-1); Paused chip, "Resume" button, "n of N days done", paused sorted under running (P2-5); Exercises empty state names both ways in (P3-9) | n=8. MyTemplatesPage.jsx + LibraryBlockCard.jsx + bk-library.css only. Parallel with sr3f2. Dispatched Oct 7 (Opus seat): Channel B, `--model auto`, `cursor-lane` on `cursor/sr3f1` @ `82625c0`, 40-min hard kill, stream-json. First launch lost to a SEAT runner bug (PowerShell output callbacks on pool threads crashed the runner; both orphaned agents killed by PID within ~1 min, lanes verified untouched, relaunched with file redirection). Run 8.4 min. Audit: scope exact (3 files), lanes fresh (542, build, hex clean), `--bottom-nav-height` resolves, `activeRun`/`leftOffByBlockId` declared before the sort memo, choice gated per card id. Accepted deviations: Paused chip uses the `warn` tone (Draft's); scroll-into-view treats the bottom tab bar as the visible bottom. REAL-APP CHECK (local API on staging + lane client, test123 READ-ONLY, 390): order Imported block (Running) -> Upper/Lower (Paused, "Resume", "Left off at W1 · Lower A · 1 of 16 days done") -> Yurrrp; scrolled to the bottom, Resume -> one confirm INSIDE that card at top 285 / bottom 495 of 844, focus on "Resume at W1 · Lower A"; Cancel closed it, nothing written.
LANDED b64de00 | sr3f2-builder-critic-fixes.md | default "Day n" names renumber (P2-2); free-text stays "Not in library" after save (P2-3); pressed chips visibly ON + Per side before the effort chip (P2-1); full-width effort segmented + one explaining line (P2-6); lift keeps ring + accent shadow (P3-3); first tap after a week switch only selects (P3-6); 7-day cap in view + "Duplicate - 7 days max" (P3-4); Public line inline in Settings (P3-7) | n=9. Builder files + opt-in Segmented/DayPicker. Parallel with sr3f1; before sr3f3. Dispatched Oct 7 (Opus seat): Channel B, `--model auto`, `cursor-lane-2` on `cursor/sr3f2` @ `82625c0`, 40-min hard kill, stream-json. Same seat runner-bug relaunch as sr3f1. Run ~13 min to DELIVERY.md (19:42), then the CLI never exited (known print-mode hang; last event "thinking completed") - the stall watch flagged it at 12.7 min silent, tree killed by its own PID. Audit: scope exact (8 files, Segmented `fill` + DayPicker `scrollEndToken` opt-in, other users untouched), lanes fresh (542, build, hex clean), new vars resolve, lifted+selected ring = `.bk-day--selected`'s exact inset, BlockSettingsSheet's only caller updated (onToast removed). One-liner output matches the block examples exactly. Accepted deviations: `removeEmptyDays` also renumbers (only the empty-day banner's button calls it, not save); BlockBuilder's library-commit rows stay `notInLibrary: false` (they are library picks, not server rows). REAL-APP CHECK (local API on staging + lane client, test123 builder READ-ONLY, block 127 "Imported block"): 6 of 7 W1 D1 cards show NOT IN LIBRARY after load (the 5 free-text rows the DB has with no links + one more), catalog-linked Box Squat does not; no console errors; nothing edited or saved.
LANDED ccf468b | sr3f3-add-to-library-shorter-path.md | library context only: skip an empty "similar" step, no "Added" sheet (builder toast instead), one header style - 5 taps -> 3 (P2-4) | n=10. After sr3f2 (BlockBuilder.jsx). Live/completed logger contexts unchanged. Dispatched Oct 7 (Opus seat): Channel B, `--model auto`, `cursor-lane` on `cursor/sr3f3` @ the sr3f2 landing docs commit, 40-min hard kill, stream-json. Run 8.9 min, clean exit. Audit: scope exact (3 files; index.css lines all inside `.add-exercise-library-sheet` rules), lanes fresh (542, build, hex clean), `--font-block`/`--color-text` are :root tokens (the sheet portals outside `.bk`), every behaviour change gated on `isLibraryContext`, open-effect resets `submitting` and `curateOrigin`, SessionDetailPage untouched. REAL-APP CHECK (local API on staging + lane client, demo.critic, 390 dark): new block -> + Add exercise -> "Zercher Carry Hold" -> "Add ... to your library" opens STRAIGHT on the muscle form (uppercase left-aligned Barlow header, back arrow) -> traps -> Add exercise: sheet closed, no "Added" sheet, toast "Added 'Zercher Carry Hold' to your library.", the card landed with no "Not in library" chip = 3 taps (was 5). Cleanup: custom exercise 50 deleted (204, list empty), unsaved block never saved + builder draft keys cleared, demo.critic still run 3 "Phase 1" W1 · Day 3. **Fix round complete: wave 10/10.**

DRAFT | bk0-privacy-terms-pages.md | plain-language /privacy + /terms,
covering the AI layer and the draft-block write | Seth's Sept 26 "first
unit of the next wave" - blocked on his OPEN FACTS (operator name, contact
email, jurisdiction, effective date, deletion promise). Touches `App.jsx`:
serialize against BK6/BK8.

**Post-merge patch wave, opened September 27, 2026 (Opus frontier seat).**
Two prod issues found right after the AI-wave merge (`bdad1c1`). P-A (the
connector will not connect on prod) is a WorkOS dashboard fix for Seth, no
block unless it still fails after that. P-B (slow hosted coach) is CP2. The
patch lands on `ai-connector-wave` (= `main` + docs only, still what staging
Render tracks), so the merge stays a fast-forward and staging needs no
repoint. Wave N = 3 (CP2, CQ1, WD1 - see below).

LANDED b9dd0ae | cp2-coach-latency.md | hosted coach: remember the account's
systemPrompt gate per process (one agent run per question after the first),
feed the SDK the `rg` binary its platform package already ships (kills the
six "Ripgrep path not configured" traces), one `[coach] cursor` timing log
line per request, smoke script measures BEFORE/AFTER | MODEL auto, MODE
1-relay. Authored from the Sept 27 read-only research (HANDOFF P-B), no recon
lane - the file:line evidence is in the block. Lane `cursor-lane-2` (its
`server` install carries `@cursor/sdk`). Mandatory LIVE smoke, run by Cursor
before AND after the change. Isolation invariant baked in: one fresh agent +
scratch dir per request, never pooled.
Dispatched Sept 27 (Opus seat): Channel B, `--model auto`, lane
`cursor-lane-2` on `cursor/cp2` @ `2359c82`, 45-minute hard kill. The lane
also holds the stale untracked Sept 26 `GATE-R1.md` - not part of CP2.
Run: 8.7 minutes, exit 0. LANDED b9dd0ae Sept 27 (Opus seat), NO bounce, NO
reviewer fix. Lanes fresh in the lane: unit 334/334 in 30 suites (324 + 10),
client build clean. Scope exact (3 files); no pre-existing test assertion
removed (the only `-` line is the fake SDK's return gaining `agents`). Memo is
a module boolean + `resetCursorProviderMemos()` seam; scratch dir and agent
are still per request (isolation invariant holds - read in the diff). LIVE
smoke by Cursor on the relay key, BEFORE -> AFTER: RUN 1 26.2s/2 runs ->
23.6s/2 (the probe, by design); RUN 2 19.1s/2 -> 3.2s/1; palette 30.4s/2 ->
10.9s/1; `PALETTE validatePalette=pass`. Ripgrep: the SDK's locator walks up
from argv[1]/execPath and never `require.resolve`s the platform package, so
on Render it misses; the hook sets an absolute `CURSOR_RIPGREP_PATH` from
`@cursor/sdk-<platform>-<arch>/bin/rg`. Windows count was 0 before and after,
so the Linux proof is the STAGING RENDER LOG (no "Ripgrep path not configured"
after this deploy). **Follow-up, not a blocker:** the memo resets whenever the
process restarts, so the FIRST question after every deploy - and after every
idle spin-down if prod's Render tier spins down - still pays the ~20s probe.
If Seth's instance-type check shows a spin-down tier, the fix is a small
config switch to skip the probe (inline-first) - a CP3.

**Wave grew to N = 3 (Seth, Sept 27, same session):** a weekly coach cap and
a way to stop a started workout. Both units are MIGRATION-CARRYING and both
touch `schema.prisma` + `client/src/index.css` -> SERIALIZED (CQ1 then WD1).
CQ1 is disjoint from CP2 and runs beside it. Pushing either landed commit
to `ai-connector-wave` MIGRATES STAGING (staging's Render build runs
`migrate deploy`), so each landing push waits for Seth's "migrate staging"
phrase. Prod: Seth hand-applies both migrations BEFORE the merge (ordering
invariant), and sets `COACH_UNCAPPED_EMAILS` on prod + staging Render.

LANDED b07fea2 | cq1-coach-weekly-cap.md | hosted coach capped at 7 questions per
ROLLING 7 days per user; BYO and mock never count; palette studio and the
Claude connector untouched; owner exempt via `COACH_UNCAPPED_EMAILS`; a
question counts only if an answer was delivered; `/coach/status` reports
`weeklyCap`; CoachPanel shows remaining + a calm capped state | MODEL auto.
Seth's rulings Sept 27 (asked + answered in session): coach questions only,
rolling 7 days, hosted key only. New `CoachUsage` table (who + when, NO
content). Lane `cursor-lane`.
Dispatched Sept 27 (Opus seat): Channel B, `--model auto`, lane `cursor-lane`
on `cursor/cq1` @ `2bef295`, 45-minute hard kill.
Run: 6.4 minutes, exit 0. LANDED b07fea2 Sept 27 (Opus seat), NO bounce, ONE
reviewer fix: `nextAvailableAt` took the OLDEST in-window row, wrong when
concurrent asks overshoot to 8+ (the next slot frees when row `used - 7`
ages out) - fixed + pinned by a test. Lanes fresh: unit 334/334 in 31 suites
in the lane, build, check-hex clean. Scope exact (10 files). `generatePalette`
untouched; status JSON does not echo the email; a bad BYO key is still
`bad_key_format` (no cap bypass). Refund: row deleted in `askCoach`'s
`finally` unless a non-empty text delta was sent.

LANDED 712b696 | wd1-discard-workout.md | a small X on a live workout to discard it:
immediate when nothing is logged, inline confirm when sets exist, never
offered on a reopened finished workout (new `WorkoutSession.reopenedAt`,
server-side `POST /sessions/:id/discard` rule returns 409 for it), 14
named scenarios (nav guards, in-flight saves, 404/409/network, Back,
stale URL, theming) | MODEL auto. The reopen hazard found Sept 27:
`reopenSession` only nulls `completedAt`, so without the marker an X could
erase a finished workout's history. Waits for CQ1 to land (schema +
index.css collision).
Dispatched Sept 27 (Opus seat) after CQ1 committed: Channel B, `--model auto`,
lane `cursor-lane` on `cursor/wd1` @ `b07fea2`. Run: 5.6 minutes, exit 0.
LANDED 712b696 Sept 27, NO bounce, NO reviewer fix. Lanes fresh: unit 348/348
in 32 suites, build, check-hex clean; every new `var(--...)` resolves. Scope
exact (10 files); `deleteSession` byte-identical; discard's `deleteMany`
WHERE carries userId + completedAt null + reopenedAt null (race-safe, cross-
user safe). Known nit: the confirm's "N logged sets" counts saved rows,
including blank rows made by "+ Add set" (same count Finish already uses).
Known residual: a workout reopened BEFORE this migration and still open has
`reopenedAt` null, so it is discardable - no data can tell it apart.
**Staging migrated Sept 27 on Seth's "migrate staging"** (one command at a
time, each approved): `migrate deploy` applied `20260927120000_add_coach_usage`
+ `20260927130000_add_session_reopened_at` to `ep-bitter-breeze-am81izlh`;
`migrate status` -> "Database schema is up to date!". Wave 3/3 complete.

**Lane-B audit wave, opened September 12, 2026 (Opus frontier seat).** The
September 9 session landed FIVE commits on `ai-connector-wave` (`8455059`,
`4f364ee`, `d28989b`, `2080128`, `932fa25`) WITHOUT passing through
`land-unit` - no per-unit audit, no QUEUE entry, no HANDOFF record. A
September 12 frontier audit swept them. Clean: ZERO Lane A regression (
`ai/mcpServer.js`, `connectorAuth.js`, `connectorAuthorize.js`,
`connectorAuthController.js` are byte-identical to `43a4ceb`; `aiApi.js`
untouched; AI9's per-client accordions survive the AI-access rebuild intact),
`test:unit` 295/295 in 27 suites, client build clean, `check-hex` clean across
the whole range despite +3485 lines of `index.css`, and no schema change so no
migration is owed. Not clean: **every Lane B path has only ever run against
`COACH_PROVIDER=mock`** - `server/.env` carries no `COACH_*` keys and the unit
lane injects `fetchImpl` - and the critic loop that shaped the UI stopped one
pass short of its own 8+ exit bar. Two units follow. **(Sept 26: superseded -
the mock-only finding is CLOSED; CP1 proved the hosted path live and staging
runs on a real Cursor key. The wave grew to AI10 + ID1 + CP1 + SF1, all
LANDED; pre-main gate PASS WITH FIXES the same day.)**

LANDED ce51242 | ai10-ai-layer-live-proof.md | raise the two `max_tokens` ceilings that
adaptive thinking silently shares on Sonnet 5, branch on `stop_reason:
"max_tokens"` so a truncated answer never reads as a complete one, give the
thinking pause a face in CoachPanel, and leave `scripts/smoke-coach.mjs` +
`scripts/smoke-connector.mjs` behind so "does the AI layer work" becomes one
command per lane | MODEL auto, MODE 1-relay. Authored from the September 12
audit, so no recon lane was dispatched - the file:line evidence is in the block.
The scripts are WRITTEN but NOT RUN by Cursor (no key, no `server/.env` in the
lane); running them against staging is the reviewer's or Seth's step, and
`smoke-connector.mjs` makes the August 14 in-seat connector probe repeatable
for the first time. Fix ruling baked into the block: thinking STAYS ON, the
caps go up - do not let a later unit "optimize" 8000/3000 back down.
Dispatched Sept 25 (Opus seat, on Seth's "hosted key ships" ruling): Channel B,
`--model auto`, lane `cursor-lane`. LANDED ce51242 - audit clean (302/302,
build, hex); reviewer fix: AppearancePage maps `palette_truncated`. Smoke
scripts written, still unrun live.

LANDED 8ab7dcf | cp1-coach-on-cursor-key.md | run the HOSTED coach + palette studio
on a Cursor API key via `@cursor/sdk` (local agent, `tools: []`, scratch cwd,
lazy-loaded); BYO keys stay Anthropic | MODEL auto. Seth's ruling Sept 25: the
hosted coach ships on a Cursor key. Seth approved the `@cursor/sdk` dependency
(gate item 5) in the same message; the block also adds `engines` `>=22.13 <23`
(the SDK's floor). Recon: `cp1-recon-FINDINGS.md`. Disjoint from ID1 - runs in
parallel (lane `cursor-lane-2`).
**The Sept 25 run DIED MID-FLIGHT (found Sept 26, Opus seat).** Its output log
ends in three "Connection lost, reconnecting" retries, then `ActionRequiredError:
Authentication error`, exit 1 at 11:59 the next morning - it hung ~13 hours
because no hard timeout wrapped it. Lane files last written 22:26; NO
`DELIVERY.md`. The lane holds all nine FILES TO TOUCH (seven modified incl. the
`@cursor/sdk` install, three new) - code present, evidence absent, the AI7
shape. `cursor-agent status` the next day: logged in, so the auth error was
fallout of the dropped connection, not a dead key. **Salvage: RE-DISPATCH INTO
THE SAME DIRTY LANE** (the AI7 precedent). The diff was backed up to the session
scratchpad FIRST (`cp1-salvage/tracked.patch` sha256 `ceba200d...`, plus the
three untracked files) so the inherited-vs-changed claim is checkable. Channel
B, `--model auto`, now under a 45-minute hard kill.
**Salvage run: 6.5 minutes, exit 0.** It verified CHANGE A-G against the
installed SDK's `.d.ts`, left the package files alone, and ran the live smoke
FIRST - which FAILED: `[invalid_argument] unknown option '--system-prompt'`
arrived as `wait()` -> `{ status: "error" }`, not as the `send()` throw the
recon predicted, so the inherited retry never fired. It fixed only that (a
wait()-shaped gate error now triggers the same single inline retry, +1 fake-SDK
test) and, per the block, stopped without re-running live.
LANDED 8ab7dcf Sept 26 (Opus seat), NO bounce, ONE reviewer fix. **Salvage
claim verified mechanically:** the seven tracked files' diff is byte-identical
to the pre-dispatch backup (`ceba200d...`); the only delta is the 10-line
retry in `cursorProvider.js` plus its test. **The reviewer ran the live smoke**
(relay key, `node v22.19.0`): `STREAM pong`, `VERDICT systemPrompt=inline-
fallback model=auto chars=4 stopReason=end_turn`, `PALETTE validatePalette=pass`.
**Reviewer fix:** BYO keys inherited `COACH_MODEL` whenever it was set, so a
cursor `COACH_MODEL=auto` (which `.env.example` now suggests) would have been
sent to Anthropic and broken every BYO request - BYO now honors `COACH_MODEL`
only when the hosted provider is anthropic; pinned by a test. Lanes fresh in
the lane: unit 319/319 in 29 suites (318 + the fix's test), client build,
check-hex clean; `require('./src/app')` leaves `@cursor/sdk` out of
`require.cache`; the SDK `require` sits only inside `loadCursorSdk`; the
lockfile diff is additions only (`@cursor/sdk` + its tree, incl.
`sdk-linux-x64` for Render). Combined with ID1: 324/324 in 30 suites. Scope
exact (10 files). **Follow-ups for a CP2, not blockers:** the account is gated,
so every hosted request pays one failing attempt before the inline fallback
(memoize per process); the SDK prints six "Ripgrep path not configured" stack
traces per request (Render log noise); the persona now rides inside the user
message rather than a true system prompt.

LANDED ebf7b80 | id1-connector-identity-bind.md | close the connector's
wrong-identity bind: explicit "Continue as <email>" on `/connector/login`, a
"Sign out of connected assistants" route that revokes the user's WorkOS
sessions + authorized apps, the same cleanup best-effort on consent revoke, and
`boundAccount` stamped on every tool result | MODEL auto. CROSS-USER ISOLATION
SURFACE - lands under a frontier-seat audit, never a Sonnet one. Recon:
`id1-recon-FINDINGS.md`. Residual it cannot close from code: a stale session
belonging to an account the user cannot sign in as - covered only by the WorkOS
dashboard session lifetime (Seth). Lane `cursor-lane-3`.
LANDED ebf7b80 Sept 26 under a FRONTIER audit (Opus), NO bounce, NO reviewer
fix. Delivered clean on the Sept 25 run (the lane had no `node_modules`; the
agent junctioned `cursor-lane`'s installs - no source effect). Scope exact (8
files, all in FILES TO TOUCH). Lanes re-run fresh in the lane: unit 307/307 in
29 suites, client build, check-hex clean. Read line by line: identity for the
signout comes ONLY from `req.authUserId` behind `authRequired`, never the body;
the stamp is display-only and closed over `connectorUserId` as before; every
tool payload is an object (roster/sessions return `{ exercises }` / `{...}`),
so the spread cannot mangle an array; `authorizeConnector` is click-only and
`useEffect` is gone from the page; "Use a different account" rides
`AuthContext.logout` (clears `currentUser` synchronously) into the existing
`!currentUser` -> `/login?next=` branch; the Profile section sits outside every
conditional. Gate notes, not bounces: (1) the "500 on any step" test covers
only the lookup step - later steps share `workosJson` and were read, not
tested; (2) the ~250-char stamp is added AFTER `guardPayloadSize`, outside the
budget; (3) `revokeConsent` now makes a LIVE WorkOS call wherever
`WORKOS_API_KEY` is set - including the integration lane if `server/.env`
carries it. **Unproven until smoke:** that WorkOS files our `User.id` as the
WorkOS user's `external_id` (the recon's reading of `oauth2/complete`). After a
real connect, "Sign out of connected assistants" must say "Signed out", NOT
"Nothing to sign out" - the latter means the lookup key is wrong and Door A is
still open.

LANDED ab35aca | sf1-smoke-fixes-connector-register.md | Seth's Sept 26 staging smoke
fixes: an account created through the connector link still connects (`next`
survives the Login <-> Register crosslinks; a 403 `consent_required` on
`/connector/login` becomes an inline "Turn on AI access and connect" step
instead of a redirect that drops the `external_auth_id`), and Profile -> AI
access folds the three consent facts behind a pale "More info" | MODEL auto,
client only. Authored Sept 26 (Opus) from the smoke - no recon lane; grounding
read directly (`LoginPage.jsx:73` bare `/register`, `RegisterPage.jsx:34`
`navigate("/")`, the consent 403 precedes any WorkOS call in
`connectorAuthController.js`). CONSENT SURFACE - frontier audit at landing.
Smoke otherwise PASSED (connector live in Claude from Seth's account; AI access
OFF redirects correctly). Deferred by Seth to a later wave: the in-app coach is
not discoverable - he saw the key field but no way to chat. Seth ruled Sept 26:
INLINE consent on the connect page, and the facts OPEN when AI access is OFF
(both as the block says). Dispatched Sept 26: Channel B, `--model auto`, lane
`cursor-lane-2` on `cursor/sf1`, 45-minute hard kill.
LANDED ab35aca Sept 26 (Opus, frontier audit - consent surface), NO bounce, ONE
reviewer fix. Run: 2.5 minutes, exit 0. Scope exact (7 files = FILES TO TOUCH).
Lanes fresh in the lane: client build, check-hex clean, unit 324/324 in 30
suites (no server file touched). Read line by line: LoginPage's guard moved
verbatim into `safeNextPath`; both crosslinks carry `next` only when it is not
`/`; Register navigates to the guarded path. On the connect page the 403 no
longer navigates - the consent step renders after the `error` / `connecting`
checks, and `onTurnOnAndConnect` runs only if the first attempt already
latched this id, sets a distinct `::consent` sentinel (a double click cannot
POST twice), grants, and authorizes once more; a grant failure never reaches
authorize. The `<details open>` prop is `true` only while AI access is off, so
toggling the switch re-folds or re-opens it through React's reconcile. New CSS
uses `--color-text-secondary`, `--motion-fast`, `--ease-standard` - all
defined. **Reviewer fix:** the guard (inherited from LoginPage) let `/\evil.com`
through; URL parsing treats `\` as `/`, making it protocol-relative - pushState
would throw rather than redirect, but `safeNextPath` now rejects a `/\` prefix
too (proven by the node one-liner: `/\evil.com` -> `/`).

FINDINGS | cr2-critic-round-2-FINDINGS.md | the September 9 critic loop's round-2
report (7.5/10), preserved verbatim on September 12 from gitignored
`.playwright-mcp/critic/round-2.md` | NOT a dispatchable block. Its ten ranked
fixes and twelve bugs are UNWORKED - the loop wrote this report 11 minutes
after the last commit and stopped. A UI block should be authored FROM it rather
than from memory. The reusable loop recipe is now at `docs/design/critic-brief.md`
(also rescued from gitignore). One listed bug is already ruled out: the
identical `1h 2m` durations are uniform seed data, not a defect.

FINDINGS | cr0-critic-round-0-FINDINGS.md | the critic loop's round-0 BASELINE
(5/10), preserved verbatim on September 17 from gitignored
`.playwright-mcp/critic/round-0.md` | NOT a dispatchable block, and NOT a work
order - **WORKED and superseded** by commit `2080128`, which was authored
directly against its ranked ten. CR1's "Round-0 fixes status" audits the result
item by item: 5 RESOLVED, 5 PARTIALLY RESOLVED. Keep it as the baseline the
whole September 9 UI wave is measured against - it is the only record of what
the product looked like before the loop ran.

FINDINGS | cr1-critic-round-1-FINDINGS.md | the critic loop's round-1 report
(7/10), preserved verbatim on September 17 from gitignored
`.playwright-mcp/critic/round-1.md` | NOT a dispatchable block, and NOT a work
order - **WORKED and superseded** by commit `932fa25`; round 2 recorded that
eight of its ten landed properly. Its load-bearing section is "Round-0 fixes
status", the ONLY item-by-item audit of what `2080128` actually delivered -
which is why the middle rung is worth keeping and not just the last one.


AI-wave (the connector: LogChamp inside the user's own AI assistant), opened
August 4, 2026 (Opus frontier seat). **NINE units** on branch
`ai-connector-wave`, off `main` 59e27dc - N went 5 -> 6 on August 5, 6 -> 7 on
August 6, and **7 -> 9 on August 8** when Seth's Part B smoke finally ran and
failed (AI8 the auth fix, AI9 the per-client instructions - both authored from
that failure; see the end of this wave's section). The August 5 bump was when
Seth asked for the rate-limiter finding to be authored as its own unit (AI6)
rather than carried into the gate as a known defect. That finding was predicted
at AI4's dispatch to need its own unit; AI4 landing is what activated it. Implements `docs/specs/ai-layer.md` Lane A end to end, per
Seth's August 4 scope ruling ("full connector, end to end"), his WorkOS vendor
commitment, and his agreement to run one migration this wave.

**Authoring recon: THREE parallel Cursor report lanes, August 4** (AIR1 server
now-state, AIR2 client/consent surface now-state, AIR3 MCP + WorkOS integration
research). All three returned clean with the no-edits contract held. They moved
six decision inputs the seat had wrong, and every one is baked into the blocks:

1. **There is no `/api` prefix.** Routers mount at the host root
   (`app.js:126`); live paths are `/analytics/summary`, `/sessions`.
   `ai-layer.md` section 4.1 says `/api/analytics/summary` and is WRONG.
2. **The MCP spec moved to `2026-07-28`,** which changes the transport
   incompatibly (POST-only, no protocol sessions, new required headers) - but
   Anthropic's connector docs still list support only through `2025-11-25`.
   Building against the newest spec yields a server today's Claude cannot talk
   to. **Deliberate decision: target `2025-11-25`.**
3. **Use `@modelcontextprotocol/sdk` v1, not the v2 packages.** v2 is ESM-only
   and needs Node >= 20; this server is CommonJS with no `engines` field.
4. **Do NOT install `@workos-inc/node`** - 10.9.0 lacks the completion method
   and requires Node >= 22.11. The completion call is a plain HTTPS POST.
5. **No server-persisted user preference exists today** - every pref is
   localStorage, and `User` holds identity fields only. The consent record is
   the first of its kind.
6. **`npm run test:unit` matches ONLY `test/analytics/**` and `test/lib/**`**
   (`jest.config.js:11-14`), and never loads a route or middleware. Every block
   therefore mandates its pure tests into `server/test/lib/` and declares its
   lane gap explicitly - this wave is far less lane-covered than the E and F
   waves were, and green lanes must not be read as coverage.

**DEPENDENCIES approved by Seth, August 4** (gate item 5): three total, split
across units - `express-rate-limit` + `jose` (AI2), `@modelcontextprotocol/sdk`
(AI3). No others; AI4 and AI5 carry no install approval.

**Serialization: STRICTLY SERIAL, all five.** AI2 consumes AI1's
`connectorAccess()`; AI3 mounts behind AI2's guard; AI4 replaces AI2's verifier
seam; AI5 extends AI1's page. `server/src/app.js` is touched by AI2 and AI3, and
`server/src/routes/aiRoutes.js` by AI1 and AI4. In doubt = collide = serialize.

**AI1 is MIGRATION-CARRYING and therefore NOT autonomously dispatchable** -
`dispatch-unit` section 4 refuses those, and running the migration is Seth's
manual track (gate item 3). Hand-relay it, or dispatch only after he clears it.
The block instructs Cursor to WRITE the migration file and explicitly NOT to
apply it. **AI4 is BLOCKED ON A HUMAN STEP** - the WorkOS account, dashboard
config, and secrets are Seth's; its code is authorable and lane-checkable now,
but unsmokeable until that exists. Its block carries his dashboard checklist.

**Two units are cross-user isolation surfaces** (AI2's guard, AI4's token
verification) and are standing frontier-seat escalations under CLAUDE.md
regardless of who writes them. The `sub`-to-user mapping in AI4 is the single
highest-severity line in the wave.

LANDED 83d82c8 | ai1-consent-entitlement-foundation.md | server-side AI consent record +
entitlement flag + opt-in settings page; the privacy groundwork the spec
requires to ship with the first AI feature | MODEL auto. MIGRATION-CARRYING (new
`AiConsent` model + `User.aiConnectorEnabled`). Consent is deliberately ONE ROW
PER USER, not an audit trail. Policy lives in a pure `server/src/ai/consent.js`
so the DB-free lane can gate it; `connectorAccess()` is the single gate AI2 and
AI4 both call rather than re-deriving. Copy specified verbatim in the block.
**CLEARED FOR AUTONOMOUS DISPATCH by Seth, August 4** (the forty-second
session's opening call). The `dispatch-unit` section-4 refusal is aimed at
RUNNING a migration; this block forbids Cursor from running any migration
command - it hand-writes the `.sql` and stops - so applying it stays Seth's
manual track (gate item 3), unchanged. DISPATCHED August 4, Channel B AUTO
rung (`--model auto`), lane `C:\dev\worktrees\cursor-lane` branch `cursor/ai1`
off `origin/ai-connector-wave` ea51ea6. Stale AIR1 recon DELIVERY.md deleted
from the lane first so the incoming report cannot read as landed work.

LANDED August 4 same session, NO BOUNCE and NO REVIEWER FIX. Audited per
land-unit: scope exact (11 delivered files = FILES TO TOUCH exactly;
`client/src/index.css` correctly absent), full diff read, lanes re-run FRESH in
the lane (unit 213/213 in 16 suites - up from 204/204 in 15, i.e. the new
`aiConsent` suite's 9 tests DID enter the gating lane, which was the block's
sharpest lane requirement; client build green; check-hex exit 0). `npm test` was
NOT run - `pretest` runs `prisma migrate deploy` and this block is
migration-carrying.

**Migration WRITTEN, NOT APPLIED, as contracted.** Additive only:
`ALTER TABLE "User" ADD COLUMN "aiConnectorEnabled" BOOLEAN NOT NULL DEFAULT true`,
`CREATE TABLE "AiConsent"` + unique index + `@@index` + `ON DELETE CASCADE` FK.
Zero `DROP` statements. Matches the `20260707130000` idiom. Only `prisma generate`
was run.

**Five things verified by DIRECT READ, because this wave's lanes cover none of
them** (the block's own LANE GAP note - no runnable lane loads an Express route):

1. **Every import seam resolves against the tree, not just against `node --check`.**
   `authRequired` is a bare `module.exports = function` and `aiRoutes.js` imports
   it bare - matches `analyticsRoutes.js:2`. `aiController.js` uses
   `require("../lib/prisma")`, the exact idiom of `analyticsController.js:1` and
   `sessionController.js:1`, and `server/src/lib/prisma.js` exists. `aiApi.js`
   uses `import { http } from "./http.js"` - `http` IS a named export
   (`http.js:47`). `AiConnectorPage` is a NAMED export and `App.jsx` imports it
   named. None of these would fail a build; all would fail at runtime.
2. **The API-shape/client-read contract seam holds.** The server returns
   `{ granted, grantedAt, scope, connectorEnabled }`; the page reads
   `consent?.granted` and `consent?.grantedAt`. `connectorEnabled` is returned
   but unread - correct for AI1, since the entitlement flag defaults true and
   surfacing it is not this unit's job.
3. **Every CSS class the new page leans on already EXISTS in `index.css`** -
   `settings-page-header`, `settings-page-title`, `settings-section-heading`,
   `settings-security-actions`, `settings-feedback--success`, `settings-page-back`
   all resolve. A missing class is silently unstyled with a green build. The page
   copies `SecurityPage.jsx` structurally as the block required, and
   `LoadingState`'s `slowLabel` prop is real (`LoadingState.jsx:26`).
4. **Settings row placement is exactly as contracted** - Appearance, Security,
   **AI access**, Send feedback, What's new, Dev feedback. NOT gated behind
   `isProdEnv()`, so it is reachable on staging and therefore smokeable.
5. **Copy matches the block VERBATIM**, ASCII hyphen included in "leaves
   LogChamp - totals, trends"; and the unit correctly names neither Claude nor
   ChatGPT anywhere (that is AI5's surface).

The `// AI4: revoking consent must also revoke issued connector tokens.` seam
comment is present in `revokeConsent`, and `connectorAccess()` is the single
exported gate AI2/AI4 must call rather than re-derive.

**SMOKE IS BLOCKED ON THE MIGRATION, and this is the one thing that must not be
forgotten.** `getConsent` selects `aiConnectorEnabled` and the `aiConsent`
relation - neither exists in any database yet. The server still BOOTS fine
(Prisma does not validate schema against the DB at connect time) and every
pre-existing route is untouched, so nothing regresses; but `/profile/ai` will
error until Seth applies the migration to staging. Code-ahead-of-DB, exactly as
AGENTS.md describes it, and deliberate here.

LANDED 5c051bc | ai2-connector-perimeter.md | RFC 9728 discovery document, Bearer guard
with a swappable verifier, scope + consent enforcement, connector-scoped rate
limiting | MODEL auto. CROSS-USER ISOLATION SURFACE. The verifier seam's v1
implementation accepts an ordinary LogChamp Bearer token deliberately, so
`/mcp` is drivable with `curl` before the vendor account exists. Two traps
designed against by name: a 401 that omits `resource_metadata` (the top
real-world connector failure - the client shows only "couldn't connect"), and
CORS/OPTIONS preflight on the discovery routes. The guard must set
`req.connectorUserId`, NEVER `req.authUserId` - overloading that property would
let a connector token satisfy every `authRequired` route in the app.
DISPATCHED August 4, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` branch `cursor/ai2` off `origin/ai-connector-wave`
83d82c8 (AI1 landed - AI2 consumes its `connectorAccess()`). AI1's DELIVERY.md
deleted from the lane first. **Dispatch line carries an explicit override note**:
the block's DEPENDENCIES section approves `express-rate-limit` + `jose`, which
contradicts the standing STOP-CONDITION footer's blanket "Do NOT add
dependencies" - the body wins, and the dispatch says so, so the run does not
stall on the conflict.

LANDED August 4 same session, NO BOUNCE. Audited per land-unit with the guard
read LINE BY LINE (cross-user isolation surface - sampling is not allowed here).
Scope exact (10 files = FILES TO TOUCH; `server/src/ai/consent.js` correctly
untouched - AI2 consumes AI1, never reopens it). Lanes re-run FRESH in the lane:
unit 221/221 in 18 suites (up from 213/213 in 16 - both new suites entered the
gating lane), client build green, check-hex 0. Exactly two dependencies added.

**The guard satisfies every step of the contract, verified by direct read, not
by the report:** Bearer parsing is BYTE-IDENTICAL to `attachAuthUser.js`'s (the
block said follow it BY NAME); no token and failed verification both return 401
WITH the `WWW-Authenticate` header and `return` rather than `next()`; a missing
scope returns **403, not 401**, so a correctly-authenticated caller is never sent
into a re-auth loop; `connectorAccess()` is CALLED, never re-derived, and its
`reason` is passed through verbatim for AI5's UI. **`req.authUserId` appears ZERO
times in `connectorAuth.js`** - the single highest-severity trap in the unit,
avoided; success sets `req.connectorUserId` / `req.connectorScopes` only.
Fail-closed on a missing user row (`aiConnectorEnabled: false` + `consentRow:
null`). The verifier seam's contract seam also holds: `verifyAuthToken` really
does return `{ userId }` (`lib/jwt.js:27`), which is what `tokenVerifier`
destructures - a mismatch there would have made every connector token silently
invalid with both lanes still green.

**DEVIATION 1 ACCEPTED, and the block was wrong, not the delivery.** The block
demanded the existing CORS block stay byte-identical AND that connector paths
accept any origin. Those two requirements are incompatible: `app.use(cors(...))`
mounted globally still runs on `/.well-known/*` after the connector CORS handler,
and its `origin` callback returns `callback(new Error("Not allowed by CORS"))`
for an arbitrary origin - so discovery from `https://claude.ai` would have
500'd. Cursor kept the options object character-for-character identical
(`origin` callback body + `credentials: true`) and changed only the MOUNT form,
skipping connector paths. That is the correct resolution and it was declared.
Deviations 2-5 (the `ipKeyGenerator` helper required by express-rate-limit v8,
`classifyConnectorToken` exported for the isolated scope test, `jose` installed
but unimported, npm alphabetizing devDependencies) are all real and all benign.

**TWO FINDINGS FOR AI4 - neither is an AI2 defect, both are live traps AI4 will
spring. Do not author AI4 without addressing them.**

1. **`jose` v6.2.8 is ESM-ONLY (`"type": "module"`, no `exports.require`) and
   this server is CommonJS.** `require("jose")` succeeds locally ONLY because
   local Node is v22.19.0 and Node's `require(esm)` support landed in 22.12.
   `server/package.json` has **NO `engines` field**, and there is no `.nvmrc`,
   `.node-version`, or `render.yaml` anywhere in the repo - so Render chooses
   its own Node version and can drift on any rebuild. If Render's Node is below
   22.12, `require("jose")` throws `ERR_REQUIRE_ESM` at module load, `app.js`
   fails to load, and **the whole API fails to boot** - a total outage, not a
   degraded feature. This does NOT bite today: AI2 installed `jose` but never
   imports it (its own declared Deviation 4). It bites the moment AI4 adds the
   import. Fix before AI4 lands: either pin Node explicitly (`engines` +
   `.node-version`) or have AI4 use `await import("jose")` instead of `require`.
   **Note the irony worth remembering: recon rejected `@workos-inc/node` for
   needing Node >= 22.11 and rejected the MCP v2 packages for being ESM-only,
   then approved `jose`, which is both.** Same trap, different door.

2. **The rate limiter cannot key on the connector identity, by construction.**
   `app.js` mounts it at `:169-170`, but `connectorAuth` does not run until
   `app.use("/", routes)` at `:176` - so `req.connectorUserId` is ALWAYS
   undefined when `keyGenerator` runs, and `req.connectorUserId ?? req.authUserId`
   always resolves to the second operand or to IP. Harmless in v1, because the
   verifier accepts an ordinary LogChamp token and `attachAuthUser` (`:155`)
   sets `req.authUserId` from that same token. **After AI4 it silently
   degrades:** a WorkOS-issued token is not signed with our `JWT_SECRET`, so
   `attachAuthUser` leaves `authUserId` unset and every connector request falls
   back to `ip:`. All Claude connector traffic egresses from a small set of
   Anthropic IPs, so all users would share ONE 300-per-15-minutes bucket - which
   is precisely the "one user's assistant cannot exhaust another's budget"
   requirement the block wrote the keying to satisfy. AI2 implemented exactly
   what the block specified; the block specified an ordering that cannot work.
   Same "defect only where two units meet" shape as the F-wave gate finding.
   NOT fixed in-seat: it is a design change on a security surface and touches
   `app.js`, which AI3 also edits - a standing frontier-seat escalation.

LANDED eecd2e9 | ai3-mcp-server-readonly-tools.md | the MCP server on `/mcp` plus four
read-only summary-shaped tools over the existing analytics | MODEL auto.
Enforces the spec's hard boundary by construction - no tool returns raw sets,
no tool accepts a user id as input (identity comes from the token). Carries a
payload-size guard: Claude caps tool results near 150k chars and a wide summary
can exceed it, so trimming is explicit and never silent. AUTHORIZES a
behaviour-preserving extraction in `analyticsController.js` so the connector and
the app run one data path and cannot drift.

LANDED August 4 same session, NO BOUNCE, and **VERIFIED LIVE ON STAGING** - the
first unit of this wave with real deployed evidence rather than lane evidence.
Scope exact (8 files), lanes re-run FRESH (unit 226/226 in 19 suites, client
build green, check-hex 0), plus `require('./src/app.js')` executed directly to
prove the whole module graph loads - the unit lane never loads `app.js`.

**Data-egress surface read in full, not sampled.** Identity is closed over from
`req.connectorUserId` and never reachable from tool arguments: no `inputSchema`
on any of the four tools accepts a user id, account id, or email, and
`handleMcpRequest` 401s defensively if `connectorUserId` is absent even though
`connectorAuth` already guards the mount. A FRESH `McpServer` + transport is
built per request in stateless mode (`sessionIdGenerator: undefined`), so there
is no session map that could carry one identity into another request. Every
`analyticsAccess` export takes `userId` and scopes its Prisma `where` by it.
`loadRecentSessions` returns headers only - it maps to exactly four fields
(date, name, exerciseCount, setCount) off `_count`, so raw sets cannot escape
through it. Tool descriptions carry the spec's hard boundary explicitly ("every
number is precomputed - do not recalculate").

**Controller extraction verified behaviour-preserving by reading both sides**:
the moved `loadSummary` query is identical to the original including the nested
`templateSets` selects and the `planLookup` harvesting, so plan-vs-actual
fidelity is unchanged. Prisma relation names used by `_count`
(`sets`, `sessionExercises`) and `session.name` all exist on `WorkoutSession` -
checked against `schema.prisma`, because a wrong relation name there throws only
at runtime and both lanes stay green.

**LIVE STAGING EVIDENCE (staging Render was repointed to this branch by Seth
mid-session):** `/health` 200; `/.well-known/oauth-protected-resource` 200 with
AI2's document; `GET /mcp` -> **401 carrying
`WWW-Authenticate: Bearer error="unauthorized", ...,
resource_metadata="...", scope="training:read"`**. That header is the single
most common real-world connector failure when omitted, and it is now confirmed
present on a real deployment rather than asserted in a test.

**THE `jose` BOOT RISK RECORDED UNDER AI2 IS NOW EMPIRICALLY RESOLVED - and the
correction matters.** AI3 introduced `require("zod")`, and `zod` 4.4.3 is
ESM-only (`"type": "module"`) AND completely undeclared in `package.json` (a
phantom transitive of the MCP SDK - Cursor declared this as its Deviation 4 and
correctly did NOT install an unapproved package). That require is loaded by
`app.js` at boot, so if Render's Node were below 22.12 the API would not have
started at all. **It started.** Therefore Render's Node is >= 22.12, and
`require("jose")` in AI4 will work the same way. The finding downgrades from
"will break AI4" to **"works today on an UNPINNED Node"**: there is still no
`engines` field, `.nvmrc`, or `.node-version` anywhere, so a future Render
default change silently reintroduces a total-outage boot failure. Two cheap
fixes remain worth taking, and both are Seth's call (gate item 5 touches
`package.json`): pin the Node version, and DECLARE `zod` as a real dependency
instead of relying on a phantom transitive.

**`MCP_RESOURCE_URL` is NOT set on Render, and it is now demonstrably
load-bearing.** The live discovery document returns
`"resource":"http://localhost:3000/mcp"` and the 401 header points
`resource_metadata` at `http://localhost:3000/...` - the code's dev fallback. No
external client can authenticate against that. This is checklist step 9 and it
blocks any real connector smoke.

Deviations 1-3 (stateless Streamable HTTP, the 8-week `activeOnly` window
matching the client's Active lens, and attaching effort coverage to
`get_exercise_detail` with an explicit "unknown" note when no window is given)
are all reasonable, declared, and consistent with the honesty requirement.
DISPATCHED August 4, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` branch `cursor/ai3` off `origin/ai-connector-wave`
5c051bc (AI2 landed - AI3 mounts behind its guard). AI2's DELIVERY.md deleted
from the lane first. Same dependency-conflict override note as AI2 in the
dispatch line (`@modelcontextprotocol/sdk` is approved by the block body and
forbidden by the standing footer; the body wins). **This is the last unit
dispatchable before the WorkOS account exists** - AI4 is blocked on it, and AI5
is serial behind AI4.

LANDED c89570e (COMMITTED, PUSH HELD - see the sequencing note at the end of this
entry) | ai4-workos-connector-auth.md | WorkOS Standalone Connect - Login URI
handler, completion call, real JWKS verification with audience binding | MODEL
auto. CROSS-USER ISOLATION SURFACE, and BLOCKED on Seth's WorkOS account. Four
sourced traps written into the contract: no `@workos-inc/node`, 302 not 303 (a
303 has been reported to break the Claude connector flow), audience mismatch
between the Resource Indicator and our metadata, and `aud` arriving as either a
string or an array (UNCONFIRMED which - handle both). Touches the verifier body
only, never AI2's guard - that is what the seam was for.

DISPATCHED August 5, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` branch `cursor/ai4` off `origin/ai-connector-wave`
14be859. AI3's LANDED DELIVERY.md deleted from the lane first so the incoming
report cannot read as landed work. **The dashboard half of the human blocker is
DONE** (WorkOS staging configured August 4, `docs/specs/workos-staging-handoff.md`);
only checklist step 9 - the four Render env vars - remains, and that gates SMOKE,
not the code. The block anticipates exactly this state and instructs the run to
implement fully, verify what the lanes reach, and declare the live flow
unverified rather than stub it; the dispatch line repeats that instruction and
forbids mocking anything into passing. No dependency-conflict override note was
needed this time - unlike AI2/AI3, the block body and the standing footer AGREE
(`NO NEW DEPENDENCIES`; `jose` was already installed by AI2).

**Two of HANDOFF's "three findings AI4 must address" CANNOT be addressed by this
unit, and that is a contract fact, not a delivery risk to score against the run.**
Finding 1 (the connector rate limiter keying by IP once a WorkOS-signed token
stops setting `req.authUserId`) lives in `server/src/app.js`, and finding 2 (`zod`
undeclared + no Node pin) lives in `server/package.json` - NEITHER is in AI4's
FILES TO TOUCH, and the block explicitly requires `package.json` to come back
unchanged. Only finding 3, the `sub`-to-user mapping, is in scope, and the block
already carries it as its highest-severity line. So finding 1 needs its own unit
and a frontier-seat design call BEFORE the gate - AI4 landing is what ACTIVATES
it. Flagged to Seth at dispatch; wave N may go 5 -> 6.

LANDED August 5 same session, NO BOUNCE and NO REVIEWER FIX. Audited per
land-unit with the whole diff read line by line (cross-user isolation surface -
sampling is not allowed here). Scope is a SUBSET of FILES TO TOUCH: 6 of the 7
named files, with `server/src/ai/protectedResource.js` deliberately untouched and
declared. Lanes re-run FRESH in the lane: unit 232/232 in 20 suites (up from
226/226 in 19, so the new `workosToken` suite's 6 tests DID enter the gating
lane), client build green, check-hex exit 0, `package.json` unchanged.

**The single highest-risk seam in this unit is the one the block did not name,
and it HOLDS.** AI4 makes `verify()` async (dynamic `import("jose")`). If AI2's
guard called it synchronously, a Promise would be truthy, `classifyConnectorToken`
would read `verified.scopes` as `undefined`, and EVERY connector request would
403 - with both lanes green. `connectorAuth.js:67` already reads
`const verified = await verifier.verify(token)`, so the seam is clean. AI2's
swappable-verifier seam did exactly the job it was built for.

**Verified by direct read / execution, because no runnable lane loads any of it:**

1. **DEVIATION 2 IS TRUE, and the block was wrong about the file.** The block
   said to supply the real issuer in `protectedResource.js`. That module is PURE
   (no `process.env` at all); the wiring lives in `routes/index.js:21-32`, whose
   `getAuthorizationServers()` already reads `MCP_AUTHORIZATION_SERVER`, drops
   blanks, and passes `[issuer]` into `buildProtectedResourceMetadata`. Editing
   the named file would have been a no-op at best. Cursor found the real wiring
   and correctly declined to touch anything - the F0 "block named the wrong
   object" trap, caught by the delivery instead of by the reviewer this time.
2. **`req.authUserId` is actually populated for the new route.**
   `attachAuthUser` mounts at `app.js:157`, routes at `:182`, so the Login URI
   handler sees it. A public route reading an identity set by later middleware
   would have silently redirected every logged-in user back to login.
3. **Schema and contract seams resolve.** `User.aiConsent` (`AiConsent?`) and
   `User.aiConnectorEnabled` both exist, so the controller's `select` is valid;
   `connectorAccess({ consentRow, aiConnectorEnabled })` is CALLED, not
   re-derived, and the destructure matches AI1's exported signature exactly.
4. **The never-throw verifier contract holds, executed not asserted:** a garbage
   token, an empty token, and an unconfigured environment all return `null`
   rather than throwing. A throw here would surface as a 500 from the guard
   instead of a 401.
5. **Module graph loads.** `require('./src/app.js')` executed clean (with a
   localhost `DATABASE_URL`, which `dbHostGuard` permits) - the unit lane never
   loads `app.js`, and the import strategy changed in this unit.
6. **No `@workos-inc` anywhere** (finding 1), **no explicit 303** - all three
   redirects use Express's default 302 (finding 2), and `WORKOS_API_KEY` is read
   in exactly one module and appears in no log line or response body.

**The `sub`-to-user assumption FAILS CLOSED, which materially lowers its
severity.** `verify()` returns `userId: payload.sub` directly, assuming WorkOS
echoes the LogChamp id we supply at completion - the block permitted this and
required it be checked against a real token, and the delivery declares it
unverified rather than mocking it green. What the audit adds: LogChamp user ids
are **`cuid()`** and WorkOS identifiers are `user_...`-prefixed, so the two
namespaces cannot collide. If the assumption is wrong, `prisma.user.findUnique`
finds nothing, `connectorAuth:88-89` substitutes `consentRow: null` +
`aiConnectorEnabled: false`, and the request 403s. So the failure mode is a dead
connector, NOT one user's data reaching another user's assistant. It still must
be confirmed against a real token before the gate.

**Deviation 1 (dynamic `import("jose")` instead of `require`) is an improvement
on the block, not a compromise.** `jose` is ESM and a top-level `require` broke
the Jest lane. Dynamic import resolves from the module cache after first load, so
the "one JWK set per process" requirement still holds (`jwksPromise` is
module-scoped). It also retires the AI2/AI3 boot risk for `jose` specifically:
`import()` works on every modern Node, so the unpinned-Node `require(esm)`
threshold no longer applies to this import. `zod`'s phantom-dependency problem is
untouched and still open.

**Two residuals accepted, neither worth a bounce, both gate notes.** (a) A
rejected `jwksPromise` would be cached permanently - but `createRemoteJWKSet`
does not fetch eagerly, so the only rejection paths are permanent config errors
anyway. (b) `connectorAuthController.js:18` builds the `next` return URL from
`req.get("host")`, which is request-controlled, and passes it to the client login
page's `?next=`. Not meaningfully exploitable (a Host header cannot be set via a
link, so an attacker only redirects themselves), and the block did not specify
how to build the return URL - flagged rather than fixed, because hardening a
cross-user surface without a contract is not this seat's call.

**SEQUENCING - WHY THE PUSH IS HELD.** Pushing this auto-deploys staging, and
AI4 REPLACES the v1 verifier that accepted an ordinary LogChamp Bearer token.
With `MCP_AUTHORIZATION_SERVER` / `MCP_RESOURCE_URL` still unset on Render,
`verify()` returns `null` for everything, so `/mcp` will 401 EVERY request the
moment this deploys. That closes the curl path HANDOFF calls "the next agent's
highest-value move" - the only way to exercise AI1+AI2+AI3 together without a
vendor token. That path is currently blocked on the migration, not on this
commit, so the window is: apply the `AiConsent` migration -> curl-smoke AI1-AI3
with an ordinary token -> then push AI4. Held for Seth's call rather than spent
silently.

LANDED 9a2f63a | ai5-connector-onboarding-ux.md | the in-app connect surface: copyable
connector address, four-step instructions, honest tier note, What's New entry |
MODEL auto. Client-only, no new endpoint - the URL derives from
`VITE_API_URL`. Copy specified VERBATIM including the tier asymmetry recon
found: custom connectors work on every Claude plan including free (one only),
but in ChatGPT are limited to Business/Enterprise/Edu. Carries the E3 lesson
explicitly - acceptance criteria cannot express "discoverable", so smoke is the
real test.

LANDED August 5 same session, NO BOUNCE and NO REVIEWER FIX. Audited per
land-unit: scope exact (2 delivered files = FILES TO TOUCH; `index.css`
correctly untouched), full diff read, lanes re-run FRESH in the lane (client
build green, check-hex exit 0). No server lane applies - client-only unit.

**Verified by direct read, because a green build proves none of it:**

1. **Every one of the TEN CSS classes the new section uses already exists in
   `index.css`** - `settings-section` (:1239), `settings-section-heading`
   (:1250), `settings-group` (:1217), `settings-security-form` (:1438),
   `settings-row__label` (:1290), `settings-row__value` (:1225),
   `settings-feedback` (:1453), `settings-feedback--success` (:1462),
   `field-hint-warn` (:2563), `btn` (:1474). A missing class here is silently
   unstyled with a green build, which is exactly why Deviation 1 (not touching
   `index.css`) had to be checked rather than accepted.
2. **The new copy is pure ASCII.** The only non-ASCII lines in the file are
   three PRE-EXISTING AI1 ellipses ("Waking up the server...", "Turning
   off/on..."). So the block's character-for-character requirement holds for
   apostrophes too, not just the em-dash check the report ran.
3. **Consent gating is real.** `const granted = Boolean(consent?.granted)`
   (`:98`) guards `{granted ? (...) : null}`, so with consent absent the entire
   connection section - including step 1 - does not render.
4. **DEVIATION 3 IS SAFE, and the reasoning is the part worth keeping.**
   `buildConnectorUrl()` falls back to `window.location.hostname:3000` only when
   `import.meta.env.DEV`; in a production build with `VITE_API_URL` unset it
   would yield a bare `/mcp`. That path is UNREACHABLE in any working deploy,
   because `http.js:5-9` THROWS on a missing `VITE_API_URL` in a production
   build - the whole app fails to boot before this page can render. `client/.env`
   is not committed (only `.env.example`), so Vercel supplies the value.

Deviations 1-3 all real and accepted. Deviation 2 (a `"AI access"` section
heading in the What's New entry) is a structural necessity - `RELEASES` entries
require `sections[].heading`, and the block specified only Title and Body; using
the established page label is the right resolution.

**Two cosmetic residuals accepted, neither worth a bounce, both smoke items.**
(a) The word "Copied" appears TWICE on success - the button label flips to
`Copied` AND a `settings-feedback--success` div renders `Copied`. Both are
specified by the block, so the delivery is contract-correct and the redundancy
is an authoring artefact; Seth may want one of them dropped. (b) `copyStatus`
never resets, so the button reads `Copied` until the section re-renders, and the
copy-FAILURE line is a bare `<p>` with no class (the block named no class for
it).

DISPATCHED August 5, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` branch `cursor/ai5` off `origin/ai-connector-wave`
083c2f3 - i.e. WITH AI4's `c89570e` in the base, since AI5 is serial behind it.
The lane was already clean on `cursor/ai5` at that SHA with no DELIVERY.md
present, so no stale report could read as landed work. Block body and the
standing footer AGREE this time (`Do NOT add dependencies` both ways), so no
override note was needed in the dispatch line - unlike AI2/AI3.

**The AI4 push was RELEASED immediately before this dispatch**, and the hold was
discharged on its own stated terms rather than abandoned. That sequence was:
apply the `AiConsent` migration -> curl-smoke AI1-AI3 with an ordinary LogChamp
token -> then push AI4. Step 1 was ALREADY DONE (see the migration correction
below); step 2 ran live against staging and passed 26/26; step 3 followed.
`origin/ai-connector-wave` is now `083c2f3`.

### CORRECTION, August 5: the `AiConsent` migration was applied on August 4, by Render

HANDOFF and this file both said the migration was "applied NOWHERE" and that
applying it was a blocked human step. **That was wrong against the database.**
Seth gave the "migrate staging" trigger phrase this session; the first command
run under it - `npx prisma migrate status` - reported `Database schema is up to
date!`, and a direct read of `_prisma_migrations` confirmed
`20260804180000_add_ai_consent` finished at **2026-08-04T22:51:48.737Z**, not
rolled back. `AiConsent` exists with all three indexes
(`AiConsent_pkey`, `AiConsent_userId_key`, `AiConsent_userId_idx`) and
`User.aiConnectorEnabled` is `boolean NOT NULL DEFAULT true`. **No migration
command was needed and none was run.**

**Mechanism, and it is the durable lesson:** `server/package.json`'s
`render-build` script is `prisma generate && prisma migrate deploy`. When Seth
repointed staging Render at this branch on August 4 and AI3 deployed, the BUILD
applied the migration. So "migrations are a separate manual track from deploys"
is true for prod and for local, but **NOT for a Render service whose build
command runs `migrate deploy`** - a staging deploy IS a staging migration. Worth
knowing before the next migration-carrying wave, and worth checking against prod
Render's build command before anyone assumes prod behaves differently.

### LIVE END-TO-END EVIDENCE, August 5 - AI1+AI2+AI3 driven with real HTTP

The curl path HANDOFF called "the next agent's highest-value move" was executed
before the AI4 push closed it (AI4 replaces the v1 verifier that accepts an
ordinary LogChamp Bearer token). Two throwaway staging accounts registered via
`POST /auth/register` (FP5 precedent). **26 checks, 26 passed, 0 failed.** This
is the first evidence in the wave that is neither a lane result nor a single
unauthenticated probe.

- **AI1:** `GET /ai/consent` -> 200 `{granted:false, connectorEnabled:true}` for
  a fresh user; `POST` sets `grantedAt`; `DELETE` clears it. The consent record
  and the entitlement column are functionally live, not merely present.
- **AI2:** authenticated-but-unconsented -> **403 `{"error":"forbidden",
  "reason":"no_consent"}`**, NOT a 401 - so a correctly-authenticated caller is
  never sent into a re-auth loop, which is the criterion the block wrote the
  403/401 split to satisfy. Garbage token -> 401 carrying
  `WWW-Authenticate: Bearer error="unauthorized", ...,
  resource_metadata="...", scope="training:read"`. **Revoking consent closes
  `/mcp` on the very next request (403)** - the AI1/AI2 seam, confirmed live.
- **AI3:** `initialize` negotiates **`2025-11-25`**, the deliberately targeted
  revision; `tools/list` returns exactly the four read-only tools and none
  accepts a user id, account, or email input; `get_training_summary` returns the
  real analytics shape (`range, workoutCount, perMuscle, perExercise, prs,
  balance, execution, meta`) with `meta.honestyNotes` intact and no raw set array;
  `get_recent_sessions` returns `{"sessions":[]}`. A second account sees only its
  own empty world.
- **Statelessness holds ACROSS separate HTTP requests** - `tools/list` and
  `tools/call` succeeded without any persisted session, which is how a real
  connector talks to a `sessionIdGenerator: undefined` server. That property was
  designed in AI3 and had never been exercised over the wire until now.

**Re-confirmed with fresh evidence, still open:** the 401's `resource_metadata`
points at `http://localhost:3000/...`, so `MCP_RESOURCE_URL` remains unset on
Render. That is Seth's checklist step 9 and it blocks any REAL connector smoke -
the curl path above deliberately does not need it.

LANDED c1398a8 | ai6-connector-rate-limit-identity.md | rate-limit the connector by
connector identity instead of by IP: pre-auth failure ceiling + post-auth
per-user budget on `/mcp` | MODEL auto. AUTHORED August 5 at Seth's request,
after AI4 landed and activated the defect. CROSS-USER-IMPACT SURFACE (a shared
bucket is one user throttling every other user), so it is a standing
frontier-seat concern even though it moves no data.

**The defect is where AI2 and AI4 MEET - neither unit is wrong alone.** The
limiter's `keyGenerator` reads `req.connectorUserId ?? req.authUserId`
(`app.js:165`) but is mounted at `:171`, while `connectorAuth` does not run until
`:176` - so the first operand is dead code on `/mcp`. It worked until AI4 only
because the v1 verifier accepted an ordinary LogChamp token that `attachAuthUser`
could read. A WorkOS token is not our JWT, so every `/mcp` request now keys by
`ip:`, and all Claude traffic egresses from a few Anthropic IPs - one shared
300/15min bucket for every user. AI2 implemented its block exactly; the block
specified an ordering that cannot work. Same shape as the F-wave gate finding.

**Reading the code closed one question the finding left open: `/ai` is NOT
affected.** `attachAuthUser` (`:157`) runs BEFORE the `/ai` limiter mount
(`:172`), so `req.authUserId` is populated there and `/ai` keys correctly today.
The block says so explicitly, so nobody "fixes" a working surface.

**Design decisions made in-seat, so they are not re-litigated at review:**
(1) TWO limiters on `/mcp`, not one moved - moving the existing limiter behind
`connectorAuth` would leave the unauthenticated surface with no ceiling, so a
client looping on a rejected token would hit signature verification unthrottled.
(2) The pre-auth ceiling uses `skipSuccessfulRequests: true` (verified present in
the INSTALLED v8.6.2 `.d.ts`, not assumed), so successful connector traffic from
Anthropic's shared IPs consumes nothing from it - without that flag the fix would
reintroduce the shared-bucket bug one layer earlier. (3) `/ai` gets its own
limiter instance, splitting a bucket the two surfaces currently share. (4) The
connector key function must NEVER fall back to `req.authUserId` - different
issuers are different identities, and substituting one for the other on a
security surface is the actual bug, not the symptom.

Serialization: FILES TO TOUCH are `server/`-only and **fully disjoint from AI5**
(client-only), so the two do not collide. Sequenced after AI5 by Seth's
instruction, not by a file conflict.

**Finding 2 from the AI2/AI3 audits is deliberately NOT in this block** and
remains open: `zod` undeclared in `package.json` plus no Node pin
(`engines`/`.nvmrc`/`.node-version`). Both fixes touch `package.json`, which is
gate item 5 - Seth's call, and he has not given it. AI6 requires
`package.json` to come back byte-unchanged.

LANDED August 5 same session, NO BOUNCE and NO REVIEWER FIX. Audited per
land-unit with the whole diff read line by line (security surface - sampling is
not allowed here). Scope exact (3 files = FILES TO TOUCH), `server/package.json`
byte-unchanged, lane re-run FRESH in the lane: **unit 243/243 in 21 suites, up
from 232/232 in 20** - so the new `rateLimitKeys` suite's 11 tests DID enter the
gating lane, which was this block's sharpest lane requirement.

**The one line that mattered holds, verified by direct read of the module:**
`connectorRateLimitKey` (`rateLimitKeys.js:29-33`) reads `req.connectorUserId`
and falls back to `ipRateLimitKey` - `req.authUserId` appears nowhere in its
body, and the only `authUserId` reference in the file is inside
`aiRateLimitKey`, a different surface. The `??` operand is gone from `app.js`
entirely and was not recreated anywhere.

**Mount order verified by reading the diff, not by trusting the report's
quotation:** `app.use("/mcp", connectorAuthFailureRateLimit)` precedes
`app.all("/mcp", connectorAuth, connectorRateLimit, handleMcpRequest)`, so the
ceiling runs pre-auth and the identity budget runs between `connectorAuth` and
the handler - which is the entire fix. `attachAuthUser` still precedes the `/ai`
mount, so `/ai` keeps keying correctly.

**Verified by execution, because no lane loads `app.js`:**
`node -e "require('./src/app.js')"` exits 0 with a localhost `DATABASE_URL`,
proving all three limiters CONSTRUCT. That is worth more than a module-graph
check here: v8.6.2 runs `validations.keyGeneratorIpFallback` at construction
time and throws `ERR_ERL_KEY_GEN_IPV6` if a custom `keyGenerator` reads `req.ip`
without going through `ipKeyGenerator`. Also confirmed the `ipKeyGenerator`
import was removed from `app.js` along with its only use - no dangling
reference.

**The critical test is a real tripwire, not a tautology.** `rateLimitKeys.test.js:18-24`
asserts the no-connector-identity case yields `ip:1.2.3.4` AND
`not.toContain("cku_999")`; the old `??` logic returns `id:cku_999` and fails it.
The suite also pins IPv6 subnet normalization (two addresses in one /56 collapse
to one key), so removing the `ipKeyGenerator` helper now breaks a test rather
than silently letting an IPv6 client rotate addresses to evade the ceiling.

Both declared open choices accepted: three exports rather than one per surface
(the third is the shared IP fallback, so the `ipKeyGenerator` call exists in
exactly one place), and `ipRateLimitKey` not guarding a missing `req.ip` - it
yields `ip:undefined` exactly as the pre-existing code did, and preserving
behaviour was the right call in a security-adjacent unit.

**Two behaviour changes for the gate to note, both correct and both declared:**
(a) on a 401/403 the `RateLimit-*` headers now describe the flood ceiling rather
than the user's remaining budget; (b) a consent-denied 403 counts against the
IP-keyed ceiling, so an unconsented user's assistant retrying in a loop burns
shared IP allowance - tolerable at 600/15min, worth revisiting at scale.

**The LANE GAP is real and the delivery states it honestly rather than dressing
a reading as an execution.** The tests prove the key FUNCTIONS are correct; that
`app.js` wires them to the right surfaces in the right order is READ, not
executed. Swapping the two key functions at their mount sites, or moving the
identity limiter back in front of `connectorAuth`, would pass every lane in this
unit. Cursor explicitly declined to write a fake-middleware-chain test on the
grounds that a mock it controls proves only that the mock agrees with it - the
right call. **Closing this properly needs a live two-identity request check
against `RateLimit-*` headers, which is only possible once the WorkOS env vars
are set.**

LANDED d925bd2 | ai7-drop-unissuable-connector-scope.md | stop advertising and
requiring `training:read`, a scope WorkOS AuthKit cannot issue | MODEL auto.
DISPATCHED August 6, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` on `cursor/ai7` off `ai-connector-wave` e7b52f0. **N goes
6 -> 7 on August 6.** Authored from a LIVE smoke failure, not a lane: with the
four Render env vars finally set, adding the custom connector in Claude died at
`https://claude.ai/api/mcp/auth_callback?error=invalid_scope`, surfaced to the
user as the misleading `state: Field required` (Claude's callback validating
`state` on an ERROR redirect, which by definition carries none). AuthKit's
metadata advertises a FIXED vocabulary - `["email","offline_access","openid",
"profile"]` - and the dashboard has no affordance to add a custom scope
(Connect -> Configuration, MCP Auth, and MCP resource indicators all checked
live in-browser, August 6; nothing was changed, every dialog cancelled).

**Provenance of the defect, so the class of mistake is visible.**
`ai-layer.md:285` asserts "the tokens are opaque to third-party clients, **the
scopes are ours**, and the user mapping stays in our database". That is TRUE
under Path 2 (the in-house authorization server) and FALSE under Path 1 (the
vendor), and the sentence sits inside the paragraph arguing Path 1's lock-in
risk is bounded - so a Path-2 property was carried across the pivot as though
it survived it. AI1 then hardcoded it as contract ("`CONNECTOR_SCOPE` - the
single v1 scope string ... never a literal at a call site"), AI2 built 403
`insufficient_scope` enforcement on it, and nothing downstream re-derived the
premise against what WorkOS can actually issue.

**Why NO evidence in this wave could have caught it.** AIR3 recon enumerated
audience mismatch, 302-vs-303, and `aud` string-vs-array, but never asked
whether the AS could ISSUE our scope. The lanes never load a route. And the
wave's strongest evidence - the live 26/26 run of August 5 - went through AI2's
swappable verifier seam with ordinary LogChamp tokens, which never consults
AuthKit's scope vocabulary at all. **The seam that made early verification
possible is the same seam that made this class of defect invisible.** That is
the durable lesson: a verification seam that stands in for the vendor cannot
test the vendor's constraints.

Removing the scope is NOT a security relaxation of anything load-bearing:
audience validation (`tokenVerifier.js:49-52`), the `sub`-to-user mapping, the
consent kill switch, the entitlement flag, and four read-only tools that accept
no user identifier are all untouched. The scope was a fourth belt the
authorization server has no buckle for. Seth cleared authoring on August 6.

**THE AUGUST 6 RUN DIED MID-FLIGHT, AND THE DELIVERY IS A SALVAGE OF IT. Two
runs produced this unit - the audit must know that, because a single
`DELIVERY.md` will otherwise read as a single run's work.** State found on
August 8: no `cursor-agent` process alive, lane files last written August 6 at
1:56 PM, and NO `DELIVERY.md` at all. The lane held five modified files matching
FILES TO TOUCH exactly, with all five CHANGE items implemented - so the run
completed the CODE and died before running a single lane or writing the report.
Nothing was lost; what was missing was the evidence, which is precisely the part
the reviewer cannot take on faith.

**Salvage decision, August 8 (frontier seat, in-session):** RE-DISPATCH INTO THE
SAME DIRTY LANE rather than re-run from scratch. `dispatch-unit` section 2 marks
a dirty lane UNAVAILABLE because it normally means another unit's delivery is
unlanded; the exception it names - "stop if the dirty delivery is the very unit
in question" - is exactly this case, so the dirtiness is the asset, not the
hazard. The working diff was backed up to the session scratchpad
(`ai7-lane-salvage-backup.patch`, 7613 bytes) BEFORE any agent was pointed at
the tree, so a run that ignores its instructions and rewrites the work cannot
destroy it. The dispatch line orders the run to VERIFY the existing
implementation against the block and NOT redo it, then run every allowed lane
and write the report. Same Channel B AUTO rung as the dead run.

**What the salvage re-dispatch does NOT relieve the reviewer of.** The code in
that lane was written by a run that never proved anything about it, and a second
run that inherits the diff has every incentive to bless what it finds. So the
`land-unit` audit reads this diff line by line against the block on its own
authority - the report is evidence of the LANES, not of the correctness. Two
things in it are worth reading first because a lane cannot reach either: that
the consent-based 403 (`access.allowed`, the kill switch) survived the removal
of the scope-based 403 next to it, and that `sendUnauthorized` still emits
`resource_metadata` after losing its `scope` argument.

LANDED August 8 same session, NO BOUNCE and NO REVIEWER FIX. Scope exact (5
files = FILES TO TOUCH). Lanes re-run FRESH by the reviewer in the lane, never
read from the report: **unit 242/242 in 21 suites** (DOWN one test from AI6's
243/243, and that decrement is correct rather than a silently dropped suite -
the two rewritten files net out exactly one deleted assertion, the standalone
"omits scope= when no scope is passed" case, folded into the `sendUnauthorized`
contract test); client build green; `node -e "require('./src/app.js')"` exit 0
with a localhost `DATABASE_URL`.

**The salvage claim was verified mechanically, not accepted.** The delivery says
it inherited every line from the dead run and wrote no code. The reviewer had
backed the dead run's diff up to the session scratchpad BEFORE dispatching, so
the claim was checkable: `Get-FileHash` on the pre-dispatch backup and the
post-run diff MATCH BYTE FOR BYTE. So the "INHERITED" label on all ten
acceptance criteria is true, and the report is evidence of the LANES only - the
correctness read below is the reviewer's own, on its own authority.

**The two seams no lane can reach, both read directly and both clean:**

1. **The consent kill switch SURVIVED the removal of the scope 403 sitting
   directly above it.** `connectorAuth.js:74-83` still calls `connectorAccess()`
   and still returns 403 `{error:"forbidden", reason}` when `!access.allowed`,
   with the fail-closed posture intact (`user ? user.aiConsent : null` /
   `aiConnectorEnabled: false` on a missing row). This was the single highest
   risk in the unit: two adjacent 403 branches, one to delete and one to keep,
   and a green lane either way.
2. **`sendUnauthorized` still emits `resource_metadata` after losing its `scope`
   argument.** It calls `buildWwwAuthenticateHeader({ resourceMetadataUrl })`
   and `protectedResource.js` is untouched, so the helper's existing
   omit-when-empty behaviour was used rather than edited - exactly as CHANGE
   items 2 and 3 required. A 401 that drops `resource_metadata` is the top
   real-world connector failure mode, and AI2 was authored specifically against
   it; removing the scope must not have taken it out too.

**Dangling-ref sweep, which the acceptance criteria did NOT cover.** Criterion 9
greps only `server/src`, but AI7 deletes `module.exports.CONNECTOR_SCOPE` from
`connectorAuth.js`, and a test importing it from there would have been a
build-green runtime break. Swept the whole worktree: every live consumer
(`aiController.js:3`, `test/lib/aiConsent.test.js:5`) imports from
`../../src/ai/consent`, which still exports it. No dangling reference anywhere.
`test/lib/workosToken.test.js` still uses the literal `"training:read"` as a
sample string for `normalizeScopes` - correct and deliberately untouched, since
the verifier must still PARSE whatever scopes arrive even though nothing is now
REQUIRED of them.

`protectedResource.js:14` still builds a `scopes_supported` key from its
`scopes` argument. That is correct and contracted: the helper keeps the
capability, `routes/index.js` simply stops passing anything, and the helper's
undefined-key deletion does the rest - asserted by `"scopes_supported" in doc
=== false`, not merely `undefined`.

**WHAT THIS UNIT DOES NOT PROVE, and it is the whole point of the unit.** Every
lane here is pure-function and the module-graph check only proves boot. Nothing
in this delivery demonstrates that the Claude connector handshake now COMPLETES
- that requires a live add-custom-connector attempt against staging, which only
Seth can run. AI7 removes the one cause identified from the August 6 live
failure; it cannot show there is no second cause behind it. Treat a successful
Part B smoke as the first real evidence, not a confirmation.

**That Part B smoke RAN on August 8 and FAILED - N goes 7 -> 9.** The prediction
directly above was correct: there was a second cause behind the scope defect,
and in fact three stacked ones. Adding the connector in Claude died on a Vercel
`404 DEPLOYMENT_NOT_FOUND`. Diagnosis was done in-seat (Opus) rather than via a
diagnosis lane, because the surface is connector auth - a standing frontier
escalation trigger. The three defects, all verified rather than reasoned:

1. `connectorAuthController.js:7-15` used the FIRST entry of `CLIENT_ORIGIN` - a
   CORS ALLOWLIST - as the canonical app origin. On staging that entry is a dead
   per-deployment Vercel URL. The app itself was unaffected because
   `isAllowedVercelPreviewOrigin` (`app.js:68-79`) pattern-matches
   `workout-*.vercel.app` for CORS, so the stale entry never mattered until
   something derived a REDIRECT from it.
2. `LoginPage.jsx:30/39` cannot follow an absolute cross-origin `next`. Proven by
   executing react-router's own resolver:
   `resolvePath("https://workout-db-staging.onrender.com/ai/connector/login?...", "/login")`
   -> `/login/https:/workout-db-staging.onrender.com/ai/connector/login`, which
   matches `App.jsx`'s `<Route path="*">` and silently bounces to `/`. AI4's block
   said to follow ProtectedRoute's `?next=` convention, but ProtectedRoute only
   ever passes RELATIVE paths - the convention did not cover this case.
3. **The structural one.** The session cookie carries `Partitioned`
   (`app.js:161-168`) - proven by serializing the real config through
   express-session's own `Cookie` class, yielding
   `HttpOnly; Secure; Partitioned; SameSite=None`. CHIPS keys the cookie to the
   TOP-LEVEL site, so an API-origin Login URI reached by top-level navigation
   from WorkOS is in a different partition and can NEVER see the session.
   Fixing 1 and 2 alone yields an infinite login loop. There is no config-only
   workaround.

Root cause of all three: AI4 placed the Login URI on the API origin. AI8 moves it
to the client origin, which removes all three at once.

**Authoring recon: TWO parallel Cursor report lanes, August 8** (R1 WorkOS
Standalone Connect doc facts, R2 per-client MCP connector setup steps). Both
session-scoped, both report-only, logged here rather than as QUEUE units. What
they moved:

1. **The fix is permitted.** WorkOS documents no same-origin or allowlist
   constraint tying the Login URI to the MCP resource - separate dashboard
   settings, and WorkOS's own example Login URI is an app hostname. AI8 rests
   on this.
2. **The completion call must stay server-side** - docs authenticate it with the
   secret `WORKOS_API_KEY`. AI8's XHR-to-our-API shape already respects this;
   now sourced rather than assumed.
3. **A documented behaviour we violate:** WorkOS recommends handling an invalid
   `external_auth_id` gracefully; `connectorAuthController.js:76-82` returns a
   plain 500. AI8 changes this to a 409 with a human-readable client message -
   it matters more after AI8, because the flow now includes a login detour.
4. **Four things are UNDOCUMENTED and stay unknown:** `external_auth_id` TTL,
   single-use semantics, repeat-`complete` behaviour, and `redirect_uri` expiry.
   R1 searched properly and returned COULD NOT SOURCE rather than inventing a
   number. AI8 therefore cannot assume a window - it degrades gracefully and the
   real answer comes from smoke.
5. **Grok DOES support custom remote MCP connectors** (`docs.x.ai/grok/connectors`),
   so Seth's four-client scope is viable.
6. **The shipped ChatGPT copy is wrong.** OpenAI's own docs put custom MCP behind
   Settings -> Security and login -> Developer mode, then Plugins - NOT
   "Settings -> Connectors", which appears only in third-party blogs.
7. **Protocol targeting holds.** Claude's connector docs explicitly list
   `2025-11-25` among supported auth specs, and no vendor doc says any of the
   three requires `2026-07-28` or dropped `2025-11-25`. Ecosystem note for a
   FUTURE unit, deliberately not scoped here: MCP's current revision is now
   `2026-07-28`, which drops `initialize` and `Mcp-Session-Id` entirely.

**A dispatch-ritual gap this recon exposed, worth fixing in the skill.**
`dispatch-unit` section 2 gates a lane on `git status` being clean, but
`DELIVERY.md` is gitignored (`.gitignore:48`), so a worktree holding an unlanded
delivery reads as CLEAN. Both recon lanes still had August 4 AIR2/AIR3
`DELIVERY.md` files sitting in them, and a naive readiness check matched those
stale reports as if they were fresh. Caught by timestamp, not by the
precondition. Mitigations used here: report written to a distinct filename
(`RECON-R1.md` / `RECON-R2.md`), and freshness confirmed by mtime before being
read as fuel.

**Serialization: AI8 and AI9 may run in PARALLEL.** FILES TO TOUCH are fully
disjoint - AI8 is `App.jsx` / `LoginPage.jsx` / `aiApi.js` / `ConnectorLoginPage.jsx`
plus the server side; AI9 is `AiConnectorPage.jsx` / a new component / `index.css`.
No file, test, CSS, or barrel overlap. They still land SERIALLY through one
reviewer.

LANDED bca098b | ai8-connector-login-uri-to-client.md | move the WorkOS Login URI to the
client origin as a React route that XHRs the API, killing the dead-origin
redirect, the absolute-`next` dead end, and the partitioned-cookie loop |
MODEL auto. Deletes the server-side browser flow (`GET /ai/connector/login`,
`getClientOrigin`, `currentRequestUrl`) rather than patching it, so nothing
derives a redirect base from a CORS allowlist any more. Adds
`POST /ai/connector/authorize` behind `authRequired` plus a pure
`connectorAuthorizeDecision` helper in `server/test/lib/` reach. **Inert until
Seth repoints the Login URI in the WorkOS dashboard** - human checklist in the
block.

DISPATCHED August 8, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` on `cursor/ai8` off `ai-connector-wave` 4349cc1,
in PARALLEL with AI9. LANDED August 8 same session, NO BOUNCE, ONE REVIEWER FIX.
Scope exact (8 files = FILES TO TOUCH). Lanes re-run FRESH by the reviewer in
the lane, never read from the report: **unit 247/247 in 22 suites** (up from
242/21 - the +5/+1 is `connectorAuthorize.test.js`, matching the block's five
mandated input->output pairs), client build green, `require('./src/app.js')`
exit 0, all four acceptance greps empty, check-hex clean.

**REVIEWER FIX: the completion call was not latched.** The delivery guarded
late `setState` with a `cancelled` flag, which does NOT prevent a second POST.
`main.jsx:12` has StrictMode on (double-invokes effects in dev), and the
effect's dep array carries `currentUser` - an OBJECT whose identity changes on
any auth refresh - so a second `authorizeConnector` call was reachable. Since
R1 could not source whether `external_auth_id` is single-use, a duplicate
completion could burn a handshake that actually succeeded and 409 the user out
of it. Fixed with a `useRef` latch keyed on the id, comment explaining why.

**Seams no lane can reach, read directly and clean:** the contract seam holds
(server returns `{ redirectUri }`, `ConnectorLoginPage:31` reads
`data.redirectUri`; 403 -> consent, 409 -> expired both mapped off
`ApiError.status`); the new route is ungated inside `AuthLayout` alongside
`/login`, so a signed-out hit renders rather than losing the id to
`ProtectedRoute`; `grep -rn "connectorLogin"` across `server/src`, `server/test`,
and `client/src` is EMPTY, so the deleted export left no dangling reference.

LANDED 43a4ceb | ai9-per-client-connector-instructions.md | replace the single hardcoded
"In Claude" step list with a four-client accordion (Claude open by default,
ChatGPT, Grok, generic) | MODEL auto. All copy is VERBATIM SPEC sourced from
RECON-R2 with primary-vendor citations; the block forbids Cursor rewriting any
menu path from its own knowledge and names both stale paths that must not
reappear. Introduces the codebase's FIRST accordion pattern - there is none to
copy, so the block carries the a11y contract (real button, `aria-expanded`,
`aria-controls`, `useId`, independent open/close).

DISPATCHED August 8, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane-2` on `cursor/ai9` off `ai-connector-wave` 4349cc1,
in PARALLEL with AI8 - the wave's FIRST parallel content lanes, permitted
because FILES TO TOUCH were fully disjoint. Both landed serially through one
reviewer, as the fan-out rule requires. LANDED August 8 same session, NO BOUNCE,
ONE REVIEWER FIX. Scope exact (3 files = FILES TO TOUCH).

**The copy was audited line-by-line against the block, because fabricated menu
paths were this unit's entire risk surface.** All four sections match the
verbatim spec; both forbidden paths are absent (`grep` for
`Settings > Integrations\|Settings -> Connectors` empty). REVIEWER FIX: one copy
inconsistency, and it was the BLOCK's error faithfully reproduced, not Cursor's -
"organisation Owner" sitting beside the literal menu name "Organization
settings" in the same sentence. Corrected to American spelling.

**Accepted deviation, verified real:** Vite/rolldown rejects a bare `>` in JSX
text, so `Customize > Connectors` ships as a string expression
(`{"Go to Customize > Connectors."}`). Rendered copy is unchanged and the
acceptance grep still matches. A parser constraint, not a copy rewrite.

**The `var()` check `check-hex` cannot do:** all five custom properties the new
accordion CSS references (`--color-border`, `--color-interactive`,
`--color-surface-2`, `--color-text`, `--color-text-secondary`) were grepped
against `index.css` and all resolve. An undefined token is silently transparent
and green in every lane.

**LANE ENVIRONMENT NOTE, not a regression - worth knowing before the gate.**
Two suites failed to RUN in `cursor-lane-2` (`Cannot find module
'express-rate-limit'`), and the MAIN TREE fails the same way: `server/node_modules`
in `C:\Users\Sethy\OneDrive\Desktop\Cursor\workout-db` has never been installed
since AI2 declared `express-rate-limit` on August 4, because every unit of this
wave was built and verified in lane worktrees. Zero assertion failures in either
case - purely a missing package. Authoritative verification was therefore run in
`cursor-lane` (which has correct `node_modules`) checked out at the FINAL merged
HEAD 43a4ceb: **22 suites / 247 tests green**, plus client build and check-hex
green in the main tree. Seth may want to `npm install` in `server/` at some
point; it is not blocking and was deliberately NOT run unasked (gate item 5).

---

F-wave (effort MANDATORY), opened August 2, 2026 (Opus frontier seat). FOUR
units on branch `effort-mandatory-wave`, off `main` 8541bca. Implements Seth's
August 1 rulings: RIR/RPE either-or (never both), mandatory in the SAME wave as
either-or (he was offered a 3-state interim and declined it), and the choice
remembered device-local via the localStorage pattern - NOT an account column, so
NO schema change and NO migration anywhere in this wave.

**F0 exists because authoring recon found a live bug**, not because the roadmap
called for it. Two parallel Cursor recon lanes (report-only, August 2)
independently found that a template's stored `useRIR`/`useRPE` NEVER reaches the
live session - the init effect's template branch at `SessionDetailPage.jsx:2190-2196`
returns without setting them, and `FULL_SESSION_RELATIONS` (`sessionController.js:9-16`)
does not even select the columns. Verified in-seat before acting on it. Effect:
E1's "RIR defaults ON" is inert at logging time, and F3 would otherwise be
enforcing a field the session never shows. HANDOFF had asserted the opposite;
that claim was wrong against the tree and has been corrected.

**Serialization: all four units are STRICTLY SERIAL.** F0 and F1 look disjoint
at first glance, but F1 changes `RirRpeToggleRow`'s prop contract and therefore
must update its `SessionDetailPage.jsx:2810` call site - the same file F0 and F3
edit. In doubt = collide = serialize. No parallel content lanes this wave; the
only parallelism was the two recon lanes.

LANDED 00e06d9 | f0-template-effort-signal-reaches-session.md | make a template's stored
effort signal reach the live session (server select + one-time client seed) |
MODEL auto. 2 files: `sessionController.js` (additive select) +
`SessionDetailPage.jsx` (template branch of the init effect). Carries the
both-true -> RIR-wins and both-false -> stays-off resolution table. NOT
migration-carrying - the columns already exist. LANE GAP flagged in the block:
neither runnable lane covers a server response shape (unit lane is
analytics-only, integration lane needs `server/.env`), so green lanes do not
prove this one - it is a smoke item. DISPATCHED August 2, Channel B AUTO rung
(`--model auto`), lane `C:\dev\worktrees\cursor-lane` branch `cursor/f0` off
`origin/effort-mandatory-wave` 5871daa. Stale E4 DELIVERY.md removed from the
lane first so the incoming report cannot read as landed work. LANDED August 2,
no bounce, but with a REVIEWER FIX that matters more than the unit did.

**The block named the wrong object, and the delivery was correct against it.**
F0 said to patch `FULL_SESSION_RELATIONS`. That object is referenced at exactly
ONE call site (`sessionController.js:293`) - creating an ad-hoc session, which
by definition has no template - so the fix as contracted landed somewhere it can
never fire, with a green build and a truthful delivery report. Cursor reported
no deviations because there were none; the authoring was at fault. Caught by the
land-unit contract-seam check (API shape vs client read), which is exactly the
class of bug a green lane cannot catch. Corrected in-seat to cover all SIX
template selects that serve real template data: `FULL_SESSION_RELATIONS`,
`startSession`, `getSessionById` (the page's actual load path - the one that
mattered), `updateSession`, `completeSession`, `reopenSession`. `getMySessions`
(`:666`) deliberately EXCLUDED - it selects only id/name/description for the
session list and has no consumer for these flags; adding them there would be
scope creep. Lanes re-run FRESH after the fix: 204/204 in 15 suites, client
build green, plus `node --check` on the edited controller since the unit lane
never loads server controllers. Diff kept free of EOF/whitespace noise by
rebuilding from the git blob with an anchored regex rather than a line-based
rewrite.

**Authoring lesson for the rest of this wave:** recon named BOTH locations
(`sessionController.js:8-16` AND `:710-717`); the block carried only the first.
When recon lists two sites, the contract must name both or say why not.

LANDED 3da8bf5 | f1-either-or-effort-signal.md | either-or effort signal control + new
device-local signal pref, wired to all five call sites | MODEL auto, DESCENDED
from opus. The named rung REFUSED outright on August 2: `ActionRequiredError:
Named models unavailable Free plans can only use Auto. Switch to Auto or upgrade
plans to continue.` Descended per the dispatch-unit fallback ladder (B named ->
B auto); the lane was verified clean first - the CLI refused before touching the
tree, so there was no partial run to salvage. **Standing consequence: the named
rung does not exist on this plan, so the MODEL header's cost/routing lever is
effectively auto-only until Seth upgrades.** F3's header was corrected the same
way pre-emptively rather than letting it fail the same way. This does not lower
the bar for the unit - it was tiered opus because a shared-control contract
across 5 call sites is where a wrong idiom is most expensive, so the acceptance
criteria and the review lane are now carrying that precision alone.

**Then the auto rung died too, mid-run: `ActionRequiredError: You've hit your
usage limit`.** LANDED August 2 as a SALVAGED KILLED RUN. The agent had written
all six files but not `DELIVERY.md`, so the delivery carries NO per-criterion
evidence and no deviation disclosure - and with every rung exhausted it could
not be re-dispatched to produce one. Landing unreported work is normally a
bounce; bouncing was impossible and discarding would have thrown away complete,
green work, so the reviewer audited every acceptance criterion DIRECTLY instead:
all five call sites converted (zero `onUseRIRChange`/`onUseRPEChange` left
anywhere in `client/src`), `storedBooleansToSignal` implements RIR-wins ->
RPE -> null, save mapping derives the two booleans so the wire format is
unchanged, create flows seed AND write the pref while edit pages seed only,
F0's template seeding at `SessionDetailPage.jsx:2200-2201` is untouched,
`quickWorkoutLogPrefs.js` and `index.css` are absent from the diff, and scope is
exactly the six files named. Lanes re-run fresh in the lane: 204/204 in 15
suites, client build green, `check-hex` 0. **Flag for the pre-main gate: this
unit landed WITHOUT a delivery report - read it as first-pass material, not as
something already reviewed twice.**

WAVE PARKED at 2/4. F2 and F3 are QUEUED and cannot be dispatched - every rung
on the fallback ladder is exhausted (Channel A off by billing precondition,
B named refuses on plan, B auto out of quota). Per `dispatch-unit` section 3
this is the ladder's terminal STOP: page Seth, do not stall and do not
improvise a substitute executor. **RULED by Seth August 2: WAIT for the auto
quota to reset.** He declined both the Cursor Pro upgrade and the
waive-the-no-inline-code-rule option. Resume trigger is "resume the F-wave" -
dispatch F2 on the auto rung, then F3, then hand over the consolidated smoke
checklist. F1's block header still reads `MODEL: auto` (descended from opus);
if the plan is ever upgraded, F3's tier is the one worth restoring first. Value domain `"rir" | "rpe" | null`, where `null` is NOT a
user-selectable Off but the legacy not-yet-chosen state F2 resolves. New pref
module modeled on `weightUnitPref.js` BY NAME, `workoutdb`-prefixed key per the
AGENTS.md rename boundary. Wire format unchanged - still writes the two boolean
columns.

LANDED bfa010a | f2-legacy-effort-required-choice.md | required effort-signal choice on
legacy both-false templates, nothing written until the user picks | MODEL auto.
DISPATCHED August 3, Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` branch `cursor/f2` off `origin/effort-mandatory-wave`
5d2aa2f. Lane verified clean first (no DELIVERY.md present at all, so no stale
report could read as landed work). **This dispatch doubles as the quota probe** -
the wave parked August 2 on an exhausted auto rung, and the ladder's named rung
does not exist on this plan, so a refusal here means the park stands and the only
change is the date. **The quota HAD reset** - the run completed clean, exit 0,
with a full DELIVERY.md. The August 2 park is therefore closed on its own terms:
Seth's "wait for the reset" ruling was the correct call and cost the wave one day.

LANDED August 3 same session, no bounce. Audited per land-unit: scope exact (2
delivered files = FILES TO TOUCH; `index.css` correctly untouched since
`field-hint-warn` already existed at `index.css:2563`), full diff read, lanes
re-run FRESH in the lane (204/204 in 15 suites, client build clean, check-hex
exit 0). Criteria verified by direct read rather than trusted: the load path in
both pages calls React setters only and neither page imports `effortSignalPref.js`
(grep clean), so opening a legacy template writes nothing; `storedBooleansToSignal`
-> `effortSignal == null` is the single condition distinguishing legacy from
normal templates, so a template WITH a signal is untouched; and
`RirRpeToggleRow`'s `select()` (`:34-37`) can never emit null, so once picked the
required state cannot be re-entered. Load-order seam checked and CLEAN: both
pages guard `if (loading) return <LoadingState/>` before the form, so the initial
`useState(null)` never renders the prompt during the fetch. On a FAILED load the
form renders with Save disabled - a pre-existing empty-form hazard that this unit
incidentally makes safer, not a regression.

**ONE REVIEWER FIX on top of the delivery, undeclared by it - and it is an
AUTHORING miss, not a Cursor miss.** `RirRpeToggleRow` already renders its OWN
nudge at `value === null` (`:20-32`, E2's copy kept by F1). The block forbade
touching that component ("consume it, don't reopen it") and never accounted for
what it renders in the exact state F2 targets, so the delivery stacked TWO
near-identical "Two sets of 10 can be worlds apart" sentences back to back on one
screen, in two different wordings ("RIR is how" vs "Effort is how"). Worse, the
component's first line - "Effort logging off - volume still tracks" - is
factually WRONG on a surface where the choice is now mandatory: the signal is
unanswered, not off. Both lanes pass straight through it; only reading the
component catches it. Fixed directly (diagnosis was the whole job): added a
`showNudge` prop defaulting TRUE - so all three other call sites, including
`SessionDetailPage.jsx:2817` which F3 will own, are byte-unchanged - and passed
`showNudge={false}` from the two edit pages. Lanes re-run green after.
`RirRpeToggleRow.jsx` is outside FILES TO TOUCH and was touched by REVIEWER
DIRECTION (FP3 precedent).

**Authoring lesson, and it is F0's lesson again in a smaller costume:** F0's
block named one of two locations recon had found; F2's block named one of two
things that render the null state. Both produced a faithful delivery, a green
build, a truthful no-deviations report, and a wrong screen. **When a unit
introduces copy for a state, the contract must name everything already rendering
in that state - or say why not.** The F3 author should assume the same trap:
`SessionDetailPage.jsx:2817` passes no `showNudge`, so it still shows the
component nudge, which is correct for now but is F3's call to confirm.

Placement note carried forward (declared by Cursor, accepted, NOT a deviation):
the shared copy constant `EFFORT_SIGNAL_REQUIRED_CHOICE_HINT` is exported from
`EditTemplatePage.jsx` and imported by `EditBlockTemplatePage.jsx`, because
FILES TO TOUCH allowed no third module. Page-importing-page is a mild wart with
ZERO bundle cost here - `App.jsx:11-12` imports both statically, so they already
share a chunk. It should be absorbed by the known effort-copy consolidation
follow-up (the August 2 gate note), which now has a FOURTH variant to fold in.
Edit pages only. Follows the `field-hint-warn` + disabled-Save idiom those pages
already use for block duration - no modal, no toast (this client has no toast
system). Repurposes E2's smoke-approved education copy into the prompt, which is
also the "mandate ships WITH education" requirement. Static analysis confirms
both-false is the historical NORM, not an edge case: migration
`20260325120000_template_display_options` adds the columns
`NOT NULL DEFAULT false` and never backfills.

LANDED 0ee258b | f3-live-session-effort-enforcement.md | live session either-or control,
signal locks after first effort value, Finish blocked when effort missing |
MODEL opus (a wrongly-blocking Finish button is the worst bug available here).
CLIENT-ONLY by deliberate ruling - the live signal is session-local state the
server cannot see, so proper server enforcement needs a session-level column =
migration = out of scope. Limitation stated in the block and to be repeated in
the delivery. Legacy `null`-signal sessions are explicitly NOT enforced so no
user is stranded mid-workout. **MODEL header corrected to auto** pre-emptively on
August 2 (the named rung does not exist on this plan); the opus tiering was
deserved - a wrongly-blocking Finish button is the worst bug available here - so
the acceptance criteria and the review lane carry that precision alone.
**Block AMENDED August 3 pre-dispatch, twice**, both from F2's landing lesson:
(1) a LINE NUMBERS ARE APPROXIMATE banner, because every `:NNNN` anchor in it was
captured pre-F0 and F0/F1/F2 have since shifted `SessionDetailPage.jsx` (the F1
call site cited as `:2810` now sits at `:2817`) - anchors are to be found by
SYMBOL; (2) an explicit ruling on `RirRpeToggleRow`'s new `showNudge` prop -
F3 should NOT pass it, because a `null`-signal live session is precisely the
unenforced legacy case where "volume still tracks, but effort-based analytics
stay locked" is true and useful. Naming it makes it a decision rather than the
accident it was in F2. DISPATCHED August 3, Channel B AUTO rung (`--model auto`),
lane `C:\dev\worktrees\cursor-lane` branch `cursor/f3` off
`origin/effort-mandatory-wave` a277bb9. F2's DELIVERY.md deleted from the lane
first so the incoming report cannot read as landed work.

LANDED August 3 same session, NO BOUNCE and NO REVIEWER FIX - the only unit of
this wave that needed neither. Audited per land-unit: scope exact (1 file =
FILES TO TOUCH; `index.css` untouched because the block's named cue
`session-set-field--needs-value` already existed at `index.css:3249` and was
REUSED, not redefined), full 200-line diff read, lanes re-run FRESH in the lane
(204/204 in 15 suites, client build clean, check-hex exit 0).

**Four things verified by direct read because this unit's worst bug is a
wrongly-blocking Finish button, and no lane can see any of them:**

1. **The `rir = 0` trap is handled.** Effort presence is decided by
   `String(v).trim() !== ""`, not truthiness, so a legitimate RIR of 0 (taken to
   failure - the single most important value in the vocabulary) counts as
   PRESENT. A truthiness check here would have blocked Finish on exactly the
   sets that matter most, and both lanes pass either way.
2. **No pre-filled scaffold sets exist to block on.** `startSession`
   (`sessionController.js:148`) creates the session and its `sessionExercise`
   rows and **zero `WorkoutSet` rows** - verified by reading the transaction.
   So a fresh template session has nothing to enforce against, and the
   feared "template pre-fills planned weight/reps, Finish is dead on arrival"
   failure mode does not exist. Client draft rows are not in `session.sets`
   either, so they cannot count.
3. **No TDZ / cross-component scope bug (the FP5 `setHasPR` class).**
   `isCompleted` is declared at `:1855`, inside `SessionDetailPage` (which
   opens at `:1824`), and the new render-time consts sit at `:2704-2718` - same
   scope, declared above use. `SessionExerciseBlock` spans `:1355-1823` and is
   NOT where it comes from.
4. **The lock survives a keyboard user.** The wrapper uses
   `pointerEvents: "none"` + opacity, which does not stop Tab+Enter, but
   `onLiveEffortSignalChange` early-returns on `effortSignalLocked`, so the
   guard is real and the styling is only cosmetic.

Behavior preserved rather than silently changed: `saveEffortSignal` is now
called only when `!isFromTemplate`, which EXACTLY matches the pre-F3 split (the
quick-log branch always wrote the device pref; the template branch had
checkboxes and never did). A live template session overriding its signal does
not rewrite the global default - correct, and consistent with F1's
create-writes / edit-seeds-only rule.

Two cosmetic residuals accepted, neither worth a bounce: the finish-dock hint
has an unreachable third branch (`totalSetsLogged >= 1 && setsMissingEffort === 0`
implies `canFinishWorkout`, so the hint does not render at all), and the new
wrapper class `session-effort-signal` has no rule in `index.css` - inert, since
layout comes from the inline `stack` gap.

---

E-wave (effort logging), opened July 29, 2026 (Opus frontier seat). Two units
only - deliberately small, because recon found the effort stack ALREADY BUILT
end to end: `rir`/`rpe` on `WorkoutSet`, `deriveEffortRir()` in
`server/src/analytics/effort.js`, `meta.effortCoverage` in `summary.js:143`,
the coverage meter at `AnalyticsPage.jsx:600-607`, the sub-60% note at
`WeeklyReport.jsx:164`, and the adaptive volume headline via
`EFFORT_COVERAGE_HEADLINE_THRESHOLD` (`StatTiles.jsx:16`). The only real gap was
that capture DEFAULTS OFF. A planned third unit (effort-coverage honesty
surface) and most of a fourth (education copy) were DROPPED as already
implemented - do not re-author them.

LANDED 876bd58 | e1-effort-capture-default-on.md | RIR defaults ON for new templates,
new block templates, and quick logs; RPE stays off; stored values always win |
MODEL auto. NO schema change, NO migration, NO backfill of existing templates -
Prisma `@default(false)` stays. Touches SessionDetailPage.jsx +
CreateTemplatePage.jsx. Dispatched July 29 (resident session), Channel B AUTO
rung (`--model auto`), lane `C:\dev\worktrees\cursor-lane` branch `cursor/e1`
off `origin/effort-wave` 01f103a. Dispatched in PARALLEL with E2 per the
disjoint-files clause below. Lane repoint note: all three lanes were stale on
FP-wave branches and lane 1 carried a 5-hour-old zero-byte `index.lock` (no git
process running) that had to be cleared before checkout; stale FP DELIVERY.md
removed from both lanes first so the new reports cannot read as landed work.
LANDED July 29 same session, no bounce. Audited per land-unit: scope exact (2
files = FILES TO TOUCH, `server/prisma/schema.prisma` absent from the diff as
the block requires), full diff read (3 one-line changes), lanes re-run FRESH in
the lane post-fix (unit 204/204 in 15 suites, client build green 130 modules),
check-hex clean. Contract verified by direct read rather than trusting the
report: `loadQuickWorkoutLogPrefs()` returns `{}` on an absent key
(quickWorkoutLogPrefs.js:10-11) so the new `true` fallback is what fires, while
a stored `false` IS a boolean and therefore wins the ternary - the
stored-value-wins criterion holds by construction. Repo-wide grep of
`useRIR|blockUseRIR` confirms the only initializers changed are the two the
block names; `EditTemplatePage.jsx:29/:55` and `EditBlockTemplatePage.jsx:47/:78`
keep their `useState(false)` + `setUseRIR(Boolean(t.useRIR))` load pattern, so
no default can leak into an existing saved template.
ONE REVIEWER FIX on top of the delivery (trivia tier, direct-fix exception -
Cursor DECLARED it as a residual but left it unfixed): `resetFlow()` still set
`setUseRIR(false)` (:78) and `setBlockUseRIR(false)` (:88). `resetFlow` is the
**Back** button on BOTH create forms (:299, :420) - it clears the form and
returns to the chooser, so the next first render a user sees would have shown
RIR OFF, directly contradicting this unit's contract. The block named only the
`useState` initializers, but the reset path re-initializes the same state for
the same "new template" surface, so leaving it was a real gap, not a scope
boundary. Both flipped to `true`; lanes re-run green after.

LANDED 3eadc64 | e2-effort-legacy-nudge.md | Point-of-edit nudge + why-RIR education
when both RIR and RPE are off; absorbs the wave's education requirement |
MODEL auto, copy authored verbatim in the block. Touches
RirRpeToggleRow.jsx + index.css. Must not duplicate the analytics-side coverage
notes. Dispatched July 29 (resident session), Channel B AUTO rung
(`--model auto`), lane `C:\dev\worktrees\cursor-lane-2` branch `cursor/e2` off
`origin/effort-wave` 01f103a. Ran CONCURRENTLY with E1 (FILES TO TOUCH fully
disjoint and verified: E1 owns SessionDetailPage/CreateTemplatePage, E2 owns
RirRpeToggleRow/index.css); the frontier seat's "preferred E1 then E2" is a
readability preference, not a dependency - E2's acceptance criteria are all
prop-driven on RirRpeToggleRow and do not read E1's defaults. Landing stays
SERIAL, E1 first.
LANDED July 29 same session, no bounce, NO deviations declared and none found.
Audited per land-unit: scope exact (2 files = FILES TO TOUCH), full diff read,
copy compared CHARACTER BY CHARACTER against the block's verbatim spec (both
lines match, ASCII hyphen in line 1 as authored - the pre-existing "RIR - Reps
in Reserve" definition lines keep their em-dashes and are untouched in both
variants, as the block requires). Gate condition is `!useRIR && !useRPE`, so
RPE-only correctly suppresses the nudge. Lanes re-run FRESH in the lane AFTER
rebasing onto E1, i.e. on the COMBINED wave state, not the delivered state:
unit 204/204 in 15 suites, client build green, check-hex clean.
Two build-invisible risks checked by direct read, both clear: (1) the new
`var(--color-muted)` RESOLVES - defined at `index.css:63` as an alias of
`--color-text-secondary`, so it inherits all 4 palettes x 2 modes for free
rather than being silently transparent; (2) the nudge keys on absence, so an
OMITTED prop at any call site would render it spuriously - all five call sites
(CreateTemplatePage :365 and :492, EditTemplatePage :198, EditBlockTemplatePage
:313, SessionDetailPage :2810) pass `useRIR` AND `useRPE` explicitly, so no
call site can trip it. Note the intended E1/E2 interaction: with E1 landed, new
templates and quick logs start RIR ON, so the nudge is correctly INVISIBLE
there and shows up on legacy / deliberately-off surfaces only - which is the
point of the pair.

E-wave sequencing: FILES TO TOUCH are fully disjoint, so E1 and E2 MAY run
concurrently in separate lane worktrees. Preferred order is still E1 then E2,
because E2's acceptance criteria read more cleanly once the new default exists.
Wave end (N/N = 2/2) follows the July 20 rule: the relay STOPS, hands Seth one
consolidated smoke checklist against the staging Vercel deploy, and waits for
sign-off BEFORE the pre-main gate.

**WAVE CODE-COMPLETE July 29 (resident session): 2/2 LANDED** (E1 876bd58,
E2 3eadc64) on `effort-wave`, pushed, `origin/effort-wave` HEAD confirmed at
3eadc64. Both ran CONCURRENTLY in lanes 1 and 2 and landed serially through one
reviewer - the fan-out worked as designed and cost one extra rebase. Remaining:
Seth smokes the consolidated checklist on the staging Vercel deploy, THEN the
pre-main gate (Opus, `pre-main-review`). This seat does not run the gate.

**WAVE REOPENED August 2, 2026 (Opus frontier seat) for ONE unit, E3.** The
wave was smoke-signed-off (Aug 1) and gate-PASSED (Aug 1), merge pending. Seth
then ruled that the "why we ask for effort" rationale belongs in Analytics, and
chose to add it before the merge rather than after. That makes the Aug 1 gate
PASS STALE FOR THE DELTA: the pre-main gate must be re-run SCOPED TO THE NEW
COMMITS ONLY before `effort-wave` merges. E1/E2 do not need re-gating - nothing
re-touches their files.

LANDED 19c2c20 | e3-analytics-effort-rationale.md | one HowCalculatedButton + one copy
constant on the Data Quality coverage row, explaining WHY LogChamp asks for an
effort signal | MODEL auto. Client-only, ONE file
(`client/src/pages/AnalyticsPage.jsx`), no CSS, no schema, no server. Copy is
specified VERBATIM in the block - it is product voice, not Cursor's call.
Explicitly NOT the "education copy" unit this wave dropped as already
implemented: that was the RirRpeToggleRow nudge shipped as E2. The coverage row
at `AnalyticsPage.jsx:596-619` has a meter and a sentence but no explainer
button - verified by direct read Aug 2. Placement is the non-null coverage
branch only; a user at 0% coverage renders the row and IS the intended reader,
while `null` means no attributed sets at all and stays untouched. Files are
disjoint from every other open unit, so it may run alongside the AI0 recon lane.
Dispatched Aug 2 (Opus session), Channel B AUTO rung (`--model auto`), lane
`C:\dev\worktrees\cursor-lane` branch `cursor/e3` off `origin/effort-wave`
ad0f313. Both lanes carried stale July 29 E1/E2 DELIVERY.md reports; deleted
before the run so the incoming report cannot read as landed work. LANDED Aug 2
same session, no bounce. Audited per land-unit: scope exact (1 file = FILES TO
TOUCH), full diff read, lanes re-run FRESH in the lane (unit 204/204 in 15
suites, client build green 130 modules), check-hex exit 0. Criteria verified by
direct read rather than trusting the report: `HOW_EFFORT_MATTERS` occurs exactly
twice, copy matches the block VERBATIM, the button sits inside the
`effortCoverage !== null` branch and the null branch is byte-identical, zero hex
literals added. Lane rebased onto b043d68 before the ff-merge (the wave had
moved under it while E3 ran).

LANDED 965b2c8 | e4-effort-rationale-visible.md | always-visible one-line effort
rationale under the coverage row; the `(?)` keeps the longer copy | MODEL auto.
Client-only, ONE file, no CSS. Opened because Seth smoked E3 on Aug 2 and
reported it INVISIBLE - fair, since the page already carries six `(?)` buttons
and Data quality sits at the page bottom. E3 is not reverted; E4 adds a short
line that gets read and leaves the fuller copy behind the tap. Placement trap
recorded in the block: `.coverage-row` is a 2-col grid (index.css:6535), so the
new line must be a SIBLING of that div, not a child, or it renders in the narrow
first column. Wave N goes 3 -> 4. LANDED Aug 2 same session, no bounce. Audited
per land-unit: scope exact (1 file), full diff read, lanes re-run FRESH in the
lane (unit 204/204 in 15 suites, client build green 130 modules), check-hex exit
0. Verified directly rather than trusting the report: the new `<p>` sits OUTSIDE
the `.coverage-row` div inside the fragment (the placement trap held),
`EFFORT_RATIONALE_SHORT` and `HOW_EFFORT_MATTERS` each occur exactly twice, the
`(?)` still receives the long copy unchanged, the null branch is untouched at
line 605, zero hex added.

**Process note worth keeping:** E3 met every acceptance criterion in its block
and still failed its actual purpose. The criteria tested that the button
rendered, not that a human would notice it. Machine-checkable criteria cannot
express "discoverable" - that gap is exactly what Seth's smoke exists to catch,
and it worked as designed.

**AI0 RESOLVED August 2, 2026 by Seth** - the section-4.2 binary was false and
is superseded. LogChamp's own login is NOT migrating to a third-party identity
provider: an IdP in the app-login path is a new single point of failure for the
whole app, whereas scoped to the connector an outage costs only the connector.
The ruling is OAuth layered OVER the existing cookie/JWT authentication,
connector-only, read-only scopes, zero user migration. Recorded in
`docs/specs/ai-layer.md` section 4.2.

LANDED (findings doc) | ai0-recon-oauth-delegation.md | REPORT ONLY - which vendors sell
OAuth-over-existing-auth with dynamic client registration, at what price, plus
fallback sizing for a minimal in-house authorization server | MODEL auto. Report
lane, zero repo edits, parallelizes freely. Answers the one open input the AI0
ruling still needs: whether the layer-over-existing-auth shape is purchasable on
a free tier. Preserve as `ai0-recon-oauth-delegation-FINDINGS.md` at landing
(FP0 precedent) - it outlives the session and feeds the AI1+ blocks. Dispatched
Aug 2 (Opus session), Channel B AUTO rung, lane `C:\dev\worktrees\cursor-lane-2`
branch `recon/ai0-oauth` off `origin/effort-wave` ad0f313. Report lane, so it
runs concurrently with E3 without a collision check. LANDED Aug 2 as
`ai0-recon-oauth-delegation-FINDINGS.md`. No-edits contract HELD (lane tree
porcelain-empty). ANSWER: the layer-over-existing-auth shape IS purchasable and
free at our scale - WorkOS Standalone Connect ranked 1, Scalekit 2, Stytch 3;
Clerk/Auth0/Logto/Keycloak disqualified with reasons. Two claims spot-checked
in-seat rather than trusted, both held: the MCP-spec registration correction and
the WorkOS standalone flow. The report CORRECTED the frontier seat's own premise
- DCR is no longer a hard MCP requirement (CIMD is SHOULD, DCR is MAY and
explicitly back-compat as of the 2025-11-25 spec); `ai-layer.md` 4.2 amended
accordingly, along with an honest re-sizing of the in-house fallback from "a few
hundred lines" to multi-day/multi-week. Report lane earned its cost here: it
moved a decision input the seat had wrong.

**Still sequenced AFTER this wave: the AI layer** - `docs/specs/ai-layer.md`
(AI0-AI6) and `docs/specs/ai-theming.md`. AI0's DIRECTION is now settled, but no
AI unit is authored, and AI1+ waits on the recon report above landing.

---

FP-wave (frontier parity), opened July 18 (Fable), branch
`frontier-parity-wave` (off maintenance-wave HEAD `0206d30` = main
`3b325db` + two post-merge docs commits). Source: the July 17 product
review (hands-on staging drive + Cursor competitor research). Direction
calls made by Fable July 18 and baked into FP0 - the report grounds
them. Seth APPROVED the critiques July 18 and added two insights, both
designed same session: the active-exercise lens (FP3, from his
strength-view screenshot - single-session rows bury the real trends)
and gym-context analytics (spec'd, next wave - see below).

**FABLE HANDOVER (Fable unavailable after July 18 - Opus runs
everything from here; no unit below needs another Fable pass):**
- Wave order (Seth's rider: icons LAST, his intervention needed):
  FP1+FP2 back-to-back (file-disjoint), then FP3 -> FP4 (share
  AnalyticsPage/ExercisesView/index.css - serialize; FP2/FP3 share
  index.css - serialize too), then FP5, then FP6 (needs FP2 AND FP5
  landed), then FP8 (DRAFT until Seth's PNGs land in claudefiledrop/;
  an authoring session may first emit docs/design/logchamp-icon.svg
  for him to export from).
- R6 tagline: Seth has NOT picked - one-line AuthLayout.jsx swap
  whenever he does; keep out of every block until then.
- R9/per-side + Strength Score: design DONE in
  docs/specs/strength-score-per-side.md - Opus authors SS1/SS2/SS3
  from it after the FP core lands.
- Gym context (Seth's location insight): design DONE in
  docs/specs/gym-context.md - Opus authors G1/G2/G3 from it; G1 is
  MIGRATION-CARRYING (Seth's manual track, non-autonomous gate).
- Wave end for this wave (July 20 rule): at N/N the relay STOPS and
  hands Seth the consolidated smoke checklist. FP9-FP11 landed the
  wave to 3/3 July 21; **Seth SIGNED OFF on smoke same session**
  ("smoke test is passed, this looks much better") - no open findings.
- Pre-main gate for this wave: Opus runs it now that sign-off has
  landed, ritual = the `pre-main-review` skill; grep HANDOFF-ARCHIVE per
  that ritual (thirtieth/thirty-first session entry has the FP9-FP11
  arc in full), and fan gate fuel out to Cursor report lanes, not
  subagents. THIS IS THE IMMEDIATE NEXT STEP - nothing is blocking it.

LANDED 8dc799f | fp1-rebrand-copy-polish.md | title -> LogChamp, two
  HelloPage WorkoutDB strings, never-gate-history guarantee line
  ("Your history stays yours - every set, no time limit.") | MODEL
  auto -> Channel B auto rung, dispatched + landed July 18 (Fable).
  Audited per land-unit: scope exact (2 files), full diff read (three
  string swaps + one muted line in the existing HelloPage inline-style
  idiom), lanes fresh in lane (build green 129 modules, unit 170/170),
  check-hex clean, WorkoutDB grep clean in client (README-only hits,
  not rendered). No deviations. Lane rebased onto a115f35 then
  ff-merged. SMOKE: tab title reads LogChamp; HelloPage welcome +
  save-to-home-screen lines say LogChamp; guarantee line renders
LANDED 056be0c | fp2-home-strip-coherence.md | buildSummary.workoutCount
  (one ledger for the This-week strip, kills the completedAt/
  performedAt dual-clock incoherence) + vertical 3-row recent workouts
  | MODEL auto -> Channel B auto rung, dispatched July 18 (Fable),
  landed July 19 (resident session). Audited per land-unit: scope
  exact (5 files, index.js untouched - buildSummary already
  re-exported), lanes fresh in lane (unit 171/171 incl. the new
  workoutCount fixture, build green 129 modules, check-hex clean),
  acceptance greps verified directly (countWorkoutsInWindow zero refs;
  no overflow-x/scroll-snap/line-clamp on recent classes; sub-card
  idiom matches SessionsPage; View all kept). ONE declared deviation,
  ACCEPTED: enriched sets carry no sessionId, so workoutCount keys on
  distinct in-range performedAt.getTime() - same session key the
  engine's per-session aggregates already use; commented in code.
  Lane rebased onto 05f893a then ff-merged. SMOKE: This-week Workouts
  tile now agrees with Sets/Top-set windows (a session with zero
  countable sets shows 0 workouts - intended); recent workouts render
  as 3 vertical full-width rows, titles wrap, View all works.
LANDED 3de1749 | fp3-active-exercise-lens.md | strength list sorts noteworthy
  first + collapses single-session rows; roster gains Active|All
  segmented lens (ACTIVE_WINDOW_WEEKS=8), history never hidden for good
  | MODEL auto -> Channel B auto rung. Dispatched + landed July 19
  (resident session). BOUNCE 1 (July 19): first delivery partitioned
  only the TABLE view; the default CHART view (StrengthTrendChart
  sparkline rows - the surface in Seth's screenshot, where a
  single-session row got delta=0 and sorted ABOVE negative trends) was
  left unpartitioned and undeclared - automatic bounce per land-unit.
  Bounce fix audited clean: shared partition + one showSingles state
  drives both views, StrengthTrendChart's internal raw-topSet-delta
  sort REMOVED (caller order wins; DeltaChip display-only), row JSX
  extraction verified verbatim, StrengthTrendChart.jsx touched OUTSIDE
  original FILES TO TOUCH by reviewer direction (bounce findings named
  it - declared this time). Lanes fresh in lane post-fix: unit 171/171,
  build green, check-hex clean; ACTIVE_WINDOW_WEEKS single definition
  verified; detail deep-link independence verified by direct read.
  Lane rebased onto 3eae347 then ff-merged. SMOKE: Strength chart
  (default) and table both show noteworthy-first order with a muted
  "N exercises with a single session" Show/Hide line; Exercises roster
  defaults Active with All one tap away; a deep link to a dormant
  exercise still opens its detail under the Active lens.
LANDED d6180cf | fp4-empty-state-ghosts.md | static tokens-only ghost previews +
  honesty-voice unlock lines on all four empty analytics surfaces |
  MODEL auto (design fully specified) -> Channel B auto rung.
  Dispatched July 19 by one resident session that stepped out with the
  run in flight; a SECOND July 19 resident session picked the delivery
  up out of the lane worktree and landed it (relay handover worked as
  written). Audited per land-unit: scope exact (5 files, all inside
  FILES TO TOUCH - the two existing components touched,
  StrengthTrendChart + ExercisesView, own the in-section empty states
  the block names as surfaces 2 and 3, and both were declared), lanes
  fresh in lane (unit 171/171 in 14 suites, build green 130 modules,
  check-hex clean). Verified by direct read: every ghost root carries
  aria-hidden + pointer-events:none and the new component file has zero
  onClick/button/Link/<a>; CSS diff has no animation/transition/
  @keyframes and no raw color (all color-mix over --color-interactive /
  --color-border / --color-surface-2 / --chart-track); every class and
  token the ghosts lean on pre-exists and behaves (.analytics-unlock
  :5654, --chart-track :5682, .mv-track IS position:relative :5970 so
  the absolute ghost bar anchors, .balance-scale--ghost :6397,
  .st-row/.exec-row are plain grids so the reuse cannot conflict);
  AnalyticsViewTabs prop contract matches its definition (value/
  onChange). TWO DECLARED DEVIATIONS, both ACCEPTED: (1) view tabs now
  render on the page-empty branch (N6 hid them) - not cosmetic but
  REQUIRED by the contract, since four per-view teases are unreachable
  without a URL edit otherwise; the exercises tab still routes to
  ExercisesView's own empty branch via the existing
  `isEmpty && view !== "exercises"` condition, so nothing dead-ends.
  (2) exercises empty copy split into title + unlock line so the ghost
  sits between them - exactly the block's "keep/tighten ... above the
  ghosts" ask. Lane rebased onto 9fcd547 then ff-merged. SMOKE: with a
  range that has no sets, Muscles shows 4 stepped ghost bars + the
  ghost balance track + "Log 3 workouts and this becomes your volume
  trend."; the tabs above it switch to Strength (sparkline silhouette +
  2 row skeletons) and Execution (one plan-vs-actual ghost row) without
  a URL edit; a brand-new account's Exercises tab shows 3 ghost roster
  rows between "No exercises logged yet." and the unlock line with the
  Log CTA intact; ghosts read as muted furniture in all 4 palettes x
  light/dark, never as real data, and nothing in them is tappable
LANDED 9eb7e8d | fp5-pr-detection.md | pure prs.js detector (weight/
  reps-at-weight/e1RM, first-session suppression) + summary.prs stub
  filled + exerciseDetail standing records + PR card + quiet completed-
  view chip | MODEL opus -> Channel B NAMED rung (judgment tier, no
  descent - first named-rung dispatch of the wave). Dispatched July 19
  (second resident session), lane branch cursor/fp5-pr-detection off
  04ce6bf in C:\dev\worktrees\cursor-lane; serialization gate satisfied
  (FP2 summary.js landed 056be0c, FP4 ExercisesView landed d6180cf).
  **BOUNCE 1 FIX re-dispatched and LANDED July 19 (third resident
  session), same lane, same branch, engine half untouched.** Cursor's
  bounce-fix delivery threaded `setHasPR` through as a real prop (F1)
  and re-keyed the chip match to include `exerciseName` (F2 partial) -
  lanes fresh in lane (195/195 in 15 suites, build green, check-hex
  clean) - but its OWN evidence for F1 was inadequate exactly as
  warned against ("Vite/esbuild catch undefined variable references at
  bundle time" is false for plain JS; no render test, no browser
  drive, verification punted to Seth as manual steps), so the reviewer
  did not trust it and drove the completed view live instead: spun up
  the server against the staging DB + client in the lane worktree
  (`server/.env` copied in for the run, deleted after), registered a
  throwaway test account, built a two-session fixture via direct API
  calls (session A baseline Bench 135x5 + Curl 200x5 completed; session
  B Bench 145x5 = real weight+e1rm PR, Curl 145x5 sharing the exact
  weight/reps but NOT a PR for curl) and loaded the completed session B
  in a real browser. Found TWO more defects live: (1) F2 as literally
  built matched by `exerciseName` alone, not identity - the block's
  explicit instruction - which the reviewer fixed directly (trivia
  tier): added `prMatchKey(exerciseId, userExerciseId, exerciseName)`
  keying on `se.exerciseId`/`se.userExerciseId` (confirmed present on
  the full session-exercise row) with a name fallback, matching
  `pr.identity` from `summary.js`'s `identityFromKey`; (2) NEW,
  undeclared, found only by driving the browser - the chip could NEVER
  render at all: `setHasPR`'s date-scoping compared
  `session.performedAt` to each PR's `performedAt` for EXACT
  millisecond equality, but `session.performedAt` reflects the most
  recently written set's timestamp, not any specific PR set's - so the
  check was always false. Fixed by dropping it entirely (trivia tier):
  the summary fetch's own from/to window already scopes PRs to the
  session's calendar day, so no extra date check was needed. Re-verified
  live after both reviewer fixes: exactly one PR chip rendered, correctly
  attributed to Bench Press, NOT Bicep Curl, zero console errors. Lanes
  re-run fresh once more post-fix (195/195, build green, check-hex
  clean). Verification servers torn down, copied `.env` deleted, no
  writes to prod (staging Neon `ep-bitter-breeze-am81izlh` only, via the
  main tree's existing `.env`). Lane rebased onto d1cd3fb then ff-merged
  `9eb7e8d`, pushed, origin HEAD confirmed. Engine half unchanged from
  BOUNCE 1's audit (still accepted: prs.js 24 fixtures, index.js
  re-export, summary.js stub fill, exerciseDetail.js personalRecords,
  analyticsController.js all-time fetch, ExercisesView Personal records
  card). SMOKE: complete a session with a genuine PR - the set gets a
  small muted "PR" chip; a different exercise sharing that weight/reps
  in the same session does NOT get chipped; completed session pages
  load without console errors
  **BOUNCE 1 (July 19), delivery NOT landed, work left uncommitted in
  the lane for the fix run.** Lanes verified fresh in lane and GREEN
  (unit 195/195 in 15 suites incl. 24 new prs fixtures, build green,
  check-hex clean, purity grep clean) - the bounce is not a lane
  failure, it is a defect the lanes cannot see. Engine half AUDITED
  CLEAN and accepted as delivered: identity keying verified correct by
  direct read (enrichSet.js:25 synthesizes a `user:<id>` catalogEntry
  for custom exercises, so summary.js's identityKeyOf/identityFromKey -
  copied verbatim from exerciseDetail.js's landed N5 pattern - covers
  catalog AND custom); isolation verified (the new all-time fetch
  reuses the pre-existing userId-scoped `fetchAllTimeEnrichedSets`,
  `where: { userId }` on both queries, no new query written); the
  removed HONESTY_PR_DETECTION note is now correct to drop. TWO
  FINDINGS, both in SessionDetailPage.jsx, written into the block:
  **F1 BLOCKER, UNDECLARED** - `setHasPR` is a const in
  `SessionDetailPage` (:2036) but called inside the top-level
  `SessionExerciseBlock` (:1709, :1738) with no prop threading it
  (:2914/:2979 pass nothing), so every COMPLETED session detail page
  throws `ReferenceError: setHasPR is not defined`; live sessions
  survive only via the `isCompleted &&` short-circuit. Invisible to
  both lanes (Vite does not resolve undefined identifiers, no client
  render tests) and the report claimed the chip worked - automatic
  bounce per land-unit. **F2** - the chip matches PRs to rows by
  `weight:reps` alone, so any set sharing a weight/reps pair with a PR
  in the same session gets chipped (bench 135x5 and curl 135x5 both
  light up); declared as deviation 1 but not acceptable as built - the
  payload already carries `identity` + `exerciseName`, so the match
  must key on exercise identity too. A false PR badge is a
  honesty-layer violation. Re-dispatch SAME lane with the findings
  (bounce channel, engine half untouched). Two bounces on one unit =
  hard stop, page Seth.
LANDED 0805064 | fp6-weekly-digest.md | digest layer under the Home band:
  muscle movers, PR line, execution line, one deterministic nudge |
  MODEL opus -> Channel B NAMED rung. Gate (FP2 + FP5 both LANDED)
  satisfied; dispatched and landed July 19 (third resident session), lane
  branch cursor/fp6-weekly-digest in C:\dev\worktrees\cursor-lane,
  file-disjoint from all prior FP units. Audited per land-unit: scope
  exact (2 files = FILES TO TOUCH), lanes fresh in lane (unit 195/195 in
  15 suites, build green 130 modules, check-hex clean), no deviations
  (matches DELIVERY.md's "None" claim). Verified by direct read against
  server shapes, not just trusted: `execution` array shape confirmed
  exactly `{loadAdherence, volumeAdherence, effortDrift}` per exercise
  (planVsActual.js:27-31) so the digest's per-field averaging into the
  pre-existing `buildExecutionVerdict` is sound; `meta.effortCoverage`
  confirmed real (summary.js:143/177) for the nudge-rule-(a) gate;
  `sumEffectiveSets` confirmed pre-existing (not newly added, no
  ReferenceError risk); empty-week guard verified structurally - both-
  empty bails at line 267 before DigestSection is ever reached, and the
  current-empty/prior-has-data branch returns its own JSX at line 271
  without reaching it either, so the digest cannot appear in either
  existing empty state. CSS diff tokens-only (`var(--color-border)`,
  layout-only, no raw color). Rebased onto ac9bc69 (the FP6-dispatch
  docs commit, routine 1-commit divergence) then ff-merged `0805064`,
  pushed, origin HEAD confirmed. **This is the wave's last code unit
  after FP2/FP5's gate cleared - FP-wave is now CODE-COMPLETE except
  FP8** (still DRAFT, blocked on Seth's icon PNGs landing in
  claudefiledrop/). Next gate is the pre-main review (Opus, per the
  standing fallback), not another dispatch. SMOKE: Home's weekly report
  band, under the four stats - a week with real data shows up to 3
  muscle movers ("Chest +6 sets - Back -4 sets - Quads +3 sets"), a PR
  line when the week had any PRs, one execution-verdict sentence when
  planned-vs-actual data exists, and at most one nudge line (never more
  than one); a week with nothing new shows none of the four lines and
  the band looks exactly as it did before FP6; the both-weeks-empty and
  nudge-only empty states are unchanged
LANDED f144fee | fpfix1-standing-pr-semantics.md | standing PR records derive
  from detectPRs instead of reimplementing it (kills the warmup-set
  "Reps - 45 lb x 20" record + the first-session leak on the Exercises
  PR card); deletes the dead getPRsForSet export | MODEL opus -> Channel
  B named rung. FROM THE JULY 20 PRE-MAIN GATE (verdict: PASS WITH
  FIXES; this is the one required-before-merge fix). Root cause is a
  SECOND implementation of the same PR vocabulary: `computeStandingPRs`
  selected repsAtWeightPR by global max reps ignoring weight, contra
  FP5's contract and contra `detectPRs`, and dropped first-session
  suppression via an isFirstSession field that clean() stripped without
  ever gating on it. Proven by node-eval at the gate, not inferred.
  Untested by construction - the lone standing fixture (100x10 vs
  120x5) passes under both the buggy and the correct logic. Serializes
  against nothing currently in flight; file-disjoint from FP8.
  DISPATCHED July 20, Channel B named rung (`--model opus`, chosen over
  auto because FP5's two prior deliveries both under-verified on this
  exact file), lane `C:\dev\worktrees\cursor-lane` on branch
  `cursor/fpfix1-standing-pr-semantics` off `1a643f3`. LANDED same
  session, no bounce. Audited per land-unit: scope exact (3 files),
  lanes re-run FRESH in the lane (198/198 in 15 suites, client build
  green), delivery's node-evals NOT replayed but re-derived from
  independent fixtures - warmup case returns null, anti-drift invariant
  holds (standing record always matches a real detectPRs event), and a
  warmup-progression case confirms real work outranks a 45x25.
  ONE REVIEWER FIX on top of the delivery, undeclared by it (trivia
  tier, direct-fix exception - diagnosis was the whole job): removing
  the vestigial isFirstSession block also removed the chronological
  sort, so weightPR/e1rmPR tie resolution became caller-input-order
  dependent (proved by node-eval: same sets reversed gave Jan 15/4 reps
  vs Jan 22/6 reps). Restored the sort and added a determinism fixture
  matching the module's existing "chronological ordering independence"
  idiom. SMOKE: Exercises detail -> Personal records card shows Weight
  and e1RM rows, and a Reps row ONLY when a genuine reps-at-weight
  record exists - never a warmup set, never dated to the exercise's
  first session.
DRAFT | fp8-pwa-icons.md | manifest icons + manifest/apple-touch links
  in index.html | LAST per Seth; flips QUEUED when his exported PNGs
  land in claudefiledrop/

**SMOKE-FINDINGS ARC (FP9-FP11), authored July 20 (Opus) from Seth's
staging smoke.** Seth ruled the wave does NOT merge to main yet - it gets
edited and improved first, so these land on `frontier-parity-wave` ahead
of a re-smoke and a re-run gate. Authored from three Cursor recon lanes
(exec-blocks / ux-surfaces / e1rm-blast, session-scoped, reports in the
session scratchpad, not committed). Dispatch order: FP9 + FP10 in
PARALLEL (file-disjoint - FP9 owns setMetrics/exerciseDetail/
ExercisesView-formatter and touches NO css; FP10 owns WeeklyReport +
index.css), then FP11 alone (collides with FP9 on ExercisesView.jsx and
FP10 on index.css).

PARKED (not a unit) | docs/specs/block-execution-gap.md | the multi-week
  block layer is fully authored in schema + API + builder UI but cannot be
  TRAINED: no start-session-from-block, WorkoutSet.blockWorkoutSetId never
  written, "set as current" is localStorage only, planVsActual has no
  BlockWorkoutSet branch | Found by the July 20 recon lane while authoring
  FP9-FP11. **Seth RULED July 20: "don't do anything with the block builder
  for now, that's for another wave."** Doc exists to preserve the evidence -
  do NOT author against it. The fork (finish it vs cut the dead-end UI) is
  Seth's product call.

LANDED a356e4a | fp9-e1rm-validity-window.md | 1-12 rep validity window on Epley
  at the single producer (estimateOneRepMax), + e1rmPR renders as an
  estimate with provenance, not as a performed set | MODEL opus. Root
  cause of Seth's "266.7 lbs x 20 never happened": uncapped Epley on a
  160x20 set became all-time bestE1rm and cascaded to 5 surfaces incl.
  the PRESCRIPTIVE Working-weight-targets card (told him 227.5x5 when
  his real best five was 220). Units RULED OUT as a cause. Guard goes at
  the producer, not per-consumer - avoids recreating FPFIX1's
  two-implementations bug. Expected fixture changes: setMetrics.test.js
  :28-32 (currently ASSERTS uncapped epley at 37 reps - pins the bug),
  prs.test.js:330-354 (45x20 warmup, verified unchanged - passes via
  working sets). Audited per land-unit: scope exact (4 files, matches
  FILES TO TOUCH), lanes fresh in lane (202/202 unit tests, client build
  clean), check-hex clean. Diffs hand-verified against every acceptance
  criterion: EPLEY_VALIDITY_MAX_REPS=12 named constant with rationale
  comment; formatPRValue gives e1rmPR its own branch
  ("~267 lbs (from 160 lbs x 20)"), weightPR/repsAtWeightPR branches
  untouched. No deviations. Lane rebased onto b365914 then ff-merged.
  SMOKE: Personal records e1RM row reads as an estimate with its source
  set; Working weight targets no longer inflated by high-rep sets; an
  exercise trained only above 12 reps shows the existing
  insufficient-data unlock copy, not a broken card.
LANDED 6ddda4b | fp10-weekly-digest-hierarchy.md | Home weekly digest: PRs become
  structured rows (existing .session-set-pr-chip, grouped by exercise,
  3 + "+N more"), four digest lines get a rank instead of four identical
  muted paragraphs | MODEL opus. Presentation only - server already ships
  structured prs[]; the client flattened it into a run-on sentence that
  repeated the exercise name per PR. Tokens-only, card--live forbidden,
  every existing empty/partial state must survive. Audited per land-unit:
  scope exact (2 files, matches FILES TO TOUCH), lanes fresh in lane
  (198/198 unit unchanged, client build clean), check-hex clean.
  `.session-set-pr-chip` reused not redefined; e1rmPR row omits reps
  ("e1RM 267 lbs"); every null/empty-state branch preserved. No
  deviations. Lane rebased onto 9cc98f4 then ff-merged. SMOKE: a week
  with two PRs on one exercise names it once; a week with 5 PRs shows 3
  + "+2 more"; a week with no PRs looks unchanged; digest lines read as
  Movers/Execution/Note labels instead of a bare "Execution: " prefix.
LANDED 5ca24f4 | fp11-exercise-detail-cards.md | Top sets dedupe by (weight,reps)
  keeping earliest date + React key fix, and a visual pass on the three
  exercise-detail cards | MODEL opus, Channel B named rung, lane
  `C:\dev\worktrees\cursor-lane` branch `cursor/fp11`. Carries a real
  defect, not just polish: no dedupe at exerciseDetail.js:213-223 means 3
  working sets of 220x5 take 3 of the 5 slots, and the client key omits
  reps (ExercisesView.jsx:422) so those rows DUPLICATE React keys.
  Audited per land-unit: scope exact (4 files, matches FILES TO TOUCH),
  lanes fresh in lane (204/204 unit incl. two new dedupe tests, client
  build clean, check-hex clean). Dedupe applied at the engine before
  slicing to MAX_TOP_SETS=5, earliest performedAt kept per (weight,reps)
  key, sort order otherwise unchanged; React key now includes reps as
  defense in depth. No `card--live`, no raw colors, all empty/unlock
  states verified present in the diff. No deviations. Lane rebased onto
  d9775c4 then ff-merged. SMOKE: five distinct top sets, no console key
  warning; Working weight targets reads as a ladder/curve, not a bare
  table; Personal records e1RM row stays visually distinct as an
  estimate (FP9's contract intact).

LANDED 137e0ea | fp0-frontier-parity-report.md | report-only unit, NO
  code: per-item NOW (file:line evidence) + CHANGE + SIZE for the six
  Tier-0 review findings, four Tier-1 frontier-parity features, Tier-2
  horizon paragraph | MODEL auto -> Channel B auto rung, dispatched +
  landed July 18 same session (Fable). Audited per land-unit: lane tree
  porcelain-EMPTY (zero source mods, criterion verified directly), unit
  lane re-run fresh in lane 170/170 (14 suites), spot-checks confirmed
  by direct read (R3 dual-clock mechanism real: WeeklyReport.jsx:31-44
  counts workouts by completedAt in LOCAL bounds while Sets/Top-set ride
  /analytics/summary filtered by performedAt in UTC bounds; prs:[] stub
  at summary.js:113; "PR detection coming" at ExercisesView.jsx:386;
  HelloPage.jsx:17,49 rebrand leaks). One non-deviation noted: "WorkoutDB
  API running" in server routes/index.js:13 not listed - API messages
  are rename-boundary OUT and the sweep was scoped to client rendered
  text. No deviations declared, none found. Report preserved verbatim in
  fp0-frontier-parity-report-FINDINGS.md; R6 (tagline) + R9 (Strength
  Score design pass) + wave composition await Seth's read - NO
  implementation blocks authored yet by design

MW-wave (maintenance wave), authored July 16 (Fable), branch
`maintenance-wave` (off not-tracked-ux-wave HEAD `5e3d981` = main
`c473e21` + the CW dev-tooling arc, which therefore rides this wave's
pre-main gate). Sources: Seth's July 16 candidate list (HANDOFF items
10-16) + the NT-gate's surviving findings (issues 8/9 + the nested
`<button>`). Scope settled with Seth July 16: item 12 = custom
EXERCISES (not templates); un-finish IS the edit path for 10+11 (one
mechanism, no second editing surface); item 16 (catalog/search review
pass) NOT authored - stays a candidate alongside A3. Gate-tier rulings
baked into the blocks, do not re-litigate: the server WILL accept an
id-only identity PATCH (issue 8, ruled July 16 - fixes BOTH :531 and
:575); reopen = `completedAt`-only flip, and a reopened session leaving
history/analytics until re-finished is intended semantics.

Dispatch order: MW1+MW2 may go back-to-back (file-disjoint: client
SessionDetailPage/index.css vs server controllers + sheet + tests),
then MW3 (shares sessionController.js with MW2 AND SessionDetailPage.jsx
with MW1), then MW7 (index.css possibly overlaps MW1/MW3 - when in
doubt they collide, serialize). MW4 and MW5 are no-code diagnosis
blocks: dispatch solo anytime between reviews, never back-to-back with
anything (every block writes DELIVERY.md). MW6 stays DRAFT until MW4's
audit lands and its findings are folded into the contract.

July 16 addendum (Fable, post-rulings): MW6 finalized and QUEUED; MW8
authored and QUEUED. MW6 (SessionDetailPage.jsx +
PlanningSetCountControl.jsx + index.css-if-needed) and MW8 (5 analytics
display files + one NEW lib file, no CSS) are fully file-disjoint and
may dispatch back-to-back for one review session. These are the LAST
two code units of the wave - after they land and Seth smokes, the
pre-main gate (Fable) closes the wave.

**WAVE CODE-COMPLETE July 16 (Opus resident session): all 8 units
LANDED** (MW1 f9a6dfd, MW2 859f3d3, MW3 9511e8f, MW4 c005c2a, MW5
87d6b37, MW6 bfbbe56, MW7 b6c885f, MW8 52e84cf). Remaining: Seth
smokes MW6+MW8 on staging (MW1/2/3/7 already PASSED July 16), then
the pre-main gate (Fable + Seth).

**PRE-MAIN GATE CODE REVIEW PASSED July 17 (Fable, twenty-fifth
session).** Full accumulated diff `c473e21..a5294e3` (34 commits,
MW1-MW8 + CW arc + one off-flow fix) reviewed against the blocks, the
per-unit records above, and the archived session logs; lanes re-run
fresh at the gate (unit 170/170 in 14 suites, Vite build green,
check-hex clean); server contract, detector/auto-pair guards, and all
5 formatter swaps verified by direct diff read; cursor-watch.mjs
confirmed never imported by client or server. NO fix blocks, nothing
bounced. **Same session: Seth confirmed the MW6+MW8 smoke PASSED and
triggered the merge — MW-WAVE MERGED TO MAIN `3b325db` July 17**
(ff-only `c473e21..3b325db`, 35 commits, scratch-worktree ritual,
origin/main HEAD verified). All entries below are in `main`; they
stay for history. `maintenance-wave` becomes a deletion candidate
(gated) once Seth repoints staging Render to `main`.

- LANDED a5294e3 | (NO BLOCK FILE - off-flow direct fix, July 16
  evening Fable session) | single confirm when deleting a FILLED
  per-side L/R pair (was three dialogs: one pair-level + one per set),
  no confirm at all on a blank pair, single-set deletes keep the
  per-set confirm; mechanism: onDeleteSet gains { skipConfirm } and
  handleDeleteSet's pair branch passes it after its own pair-level
  window.confirm | 1 file (SessionDetailPage.jsx, 3 lines). Committed
  outside land-unit during what was evidently Seth's MW6 smoke and
  left unrecorded in QUEUE/HANDOFF until the July 17 gate; reviewed
  DIRECTLY at the gate (diff read, lanes fresh) - clean, on origin

- LANDED f9a6dfd | mw1-heading-pill-unnest.md | tracked pill lifted out
  of the live heading toggle - pill + summary are now SIBLINGS of the
  toggle in a shared .session-exercise-heading-lead wrapper (live and
  completed branches unified, the block's optional invite taken) |
  MODEL opus -> DELIBERATE DESCENT to B auto rung (Seth's July 16 call,
  Opus audit compensates); landed same day, audited per land-unit:
  lanes fresh (unit 170/170, Vite build, check-hex clean), full diff
  read, un-nest verified in the JSX tree (toggle children = chevron +
  name/sets only), slot-sizer idiom untouched (slot margin-left 8px
  supplies the gap, toggle padding-right zeroed to avoid doubling -
  commented), stopPropagation/preventDefault removal verified SAFE by
  direct read (pill is type=button, no ancestor click handler remains),
  CSS additions layout-only. No deviations. SMOKE (wave checklist):
  live heading at 360px with a long name - order chevron/name/sets/
  pill/summary, pill tap opens sheet without toggling collapse,
  no layout shift when pill flips Tracked/Not-tracked, completed
  view unchanged
- LANDED 859f3d3 | mw2-identity-stamp-contract.md | issues 8+9 in one
  unit: id-only identity PATCH accepted (guard counts
  identityParse.provided, identity application un-nested from the name
  branch as its own if-arm, validation helpers byte-untouched), resolve
  rows uniformly carry userExerciseId (id on userExercise, null on
  catalog/unresolved), "Use that name" gains the mutually-exclusive
  userExercise arm | MODEL opus -> DELIBERATE DESCENT to B auto rung
  (Seth's July 16 call, Opus audit compensates); landed same day,
  audited per land-unit: scope exact (5 files = FILES TO TOUCH), lanes
  fresh in lane (unit 170/170, build, check-hex clean), guard order
  verified by direct read (404 :553 -> 403 :560 -> SESSION_COMPLETED
  :570 -> identity :577, all in-transaction, userId passed to
  validateOptionalExerciseIdentity), integration tests RUN AT LAND TIME
  in the main tree per the block - 2 suites 17/17 green incl. the new
  5-row PATCH matrix (owned-id 200/name-unchanged, catalog-id converse,
  {} still 400, foreign-id 400, completed 400) and exact-shape resolve
  asserts. One flagged non-deviation accepted: userExercise.findMany
  index build now runs only in the name-derivation branch (was wasted
  work when identity provided). Bonus verified: handleLinkRow :341
  already forwards userExerciseId, so the suggest-list path gains
  custom stamping for free. SMOKE (wave checklist): resolve a custom
  exercise in the sheet -> "Use that name" -> pill flips Tracked
  without rename side effect; issue-9 path now stamps structural id
- LANDED 9511e8f | mw3-reopen-completed-session.md | POST
  /sessions/:id/reopen + two-step-confirm "Reopen workout" on the
  completed view: un-finish IS the edit path (asks 10+11) | MODEL opus
  -> DELIBERATE DESCENT to B auto rung (Seth's July 16 call); landed
  same day, audited per land-unit: scope 6 of 7 allowed files
  (index.css untouched - permitted "only if needed", affordance reuses
  btn/row/stack), lanes fresh in lane (unit 170/170, build, check-hex
  clean), handler verified by direct read (guard ladder 401 -> 400
  bad-id -> findFirst{id,userId} 404 -> 400 not-completed; update
  touches ONLY completedAt; include shape byte-identical to
  completeSession), "reopened" local-apply branch string-compares ids,
  confirm copy carries all three consequences (back to in-progress,
  leaves history/analytics until re-finished, nothing lost),
  integration RUN AT LAND TIME in main tree: lifecycle suite 11/11
  green incl. all 3 new reopen tests (round trip with post-reopen set
  write + re-complete, live 400, foreign 404). ONE DECLARED DEVIATION
  accepted: confirm auto-dismiss 10s not the idiom's 5s (three-sentence
  consequence copy needs reading time; commented at the effect).
  SMOKE (wave checklist): complete a workout -> Reopen workout ->
  confirm copy reads right -> live builder + finish dock take over in
  place -> dashboard resume hero reappears -> finish again puts it
  back in history/analytics
- LANDED c005c2a | mw4-per-side-analytics-audit.md | DIAGNOSIS, no code:
  unilateral L/R end-to-end trace with per-surface verdicts | MODEL auto
  -> Channel B auto rung, dispatched + landed July 16 (Opus resident
  session), audited per land-unit: lane 170/170 fresh, zero source
  edits, spot-checks all confirmed by direct read/grep/count (analytics
  side-blind - zero side refs in server/src/analytics; detection is
  exactly \bsingle\b at SessionDetailPage.jsx:207-211; heading :1359
  raw-row count vs toolbar :1318 pair count mismatch real; catalog 50
  one-arm / 16 single of 873 exact). VERDICTS: storage+enrichment
  CORRECT (side persists, engine side-blind by construction); volume /
  set counts / e1RM all AMBIGUOUS (L+R = 2 full sets everywhere -
  coherent but needs the pair=1-or-2 product ruling; series bucketing
  does NOT double-count sessions; planned-vs-actual adherence hits 2.0
  on paired work); display BROKEN (heading says "2 sets" while per-side
  toolbar says 1 pair); detection BROKEN (misses all ~50 One-Arm
  catalog names, false-positives on "single response"). Overall:
  trustworthy WITH CAVEATS; MW6 must NOT ship on the \bsingle\b
  detector alone. Full report preserved verbatim in
  mw4-per-side-analytics-audit-FINDINGS.md (DELIVERY.md is gitignored);
  5 product-ruling questions for Seth/Fable recorded there - MW6's
  contract finalizes against it
- LANDED 87d6b37 | mw5-decimal-values-audit.md | DIAGNOSIS, no code:
  decimal reps/RPE/RIR end-to-end trace | MODEL auto -> Channel B auto
  rung, dispatched + landed July 16 (Opus resident session), audited
  per land-unit: lane 170/170 fresh, zero source edits, spot-checks all
  confirmed by direct read/grep (parseNullableInt quote exact at :40-52;
  rir-1.5 -> clean 400 on BOTH create :822-827 and update :1037-1042;
  Math.round(reps) on exactly the 5 claimed surfaces; live reps input
  really is step=1). VERDICTS: reps 8.5 trustworthy except ONE display
  bug - analytics top-set strings Math.round to integer (AnalyticsPage
  :73, WeeklyReport :228, StatTiles :126, ExercisesView :352,
  StrengthTrendChart :22 - 8.5 renders as 9); RPE 8.5 CORRECT
  end-to-end (Float, effort pooling derives 1.5, formatEffort keeps
  fractions); RIR 1.5 NOT SUPPORTED by design - clean 400, never
  stored, never truncated. RECOMMENDATION (ruling stays Fable/Seth):
  REJECT decimal RIR, do NOT widen the column - half-steps already
  expressible via RPE 8.5; optional client-side integer gate to avoid
  the flash-error-and-reload UX. Factual correction to the block's
  context: step="0.01" is TEMPLATES only (SetRow.jsx:43); live session
  reps use step="1" (AMBIGUOUS, not broken). Fix-block candidate: the
  shared reps formatter to replace the 5 Math.round sites. Full report
  verbatim in mw5-decimal-values-audit-FINDINGS.md
- LANDED bfbbe56 | mw6-per-side-auto-first-pair.md | per-side detection
  fix (One-Arm/one-leg names covered, "single response" dodged) +
  auto-create the first L/R pair on qualifying commit or override-on
  with zero sets (delete respected, no re-trigger loop) + stepper
  relabeled "Pairs" in per-side mode (PlanningSetCountControl gains a
  default-"Sets" label prop) + collapsed-summary side cue + decimal-RIR
  client input gate | MODEL opus -> DELIBERATE DESCENT to Channel B auto
  rung, dispatched + landed July 16 (Seth's standing "run on auto, Opus
  audits" call); finalized July 16 by Fable against MW4's findings +
  Seth's rulings (mw6-seth-rulings.md) - rulings baked in: pair = 2
  sets, heading keeps raw row count, RIR stays rejected. Audited per
  land-unit: scope exact (2 files; index.css untouched - permitted
  "only if needed", RIR hint reuses muted/small), lanes fresh in lane
  (unit 170/170, build, check-hex clean IN THE LANE), full diff read,
  detector name table re-run INDEPENDENTLY by node eval with the real
  isBlankSessionExerciseName (13/13), single creation path verified by
  direct read (onCreateSet {perSide:true} -> onCreateSetForExercise
  :2238 -> createSetPairForExercise :285, L then R), commit-vs-draft
  discipline verified (onExerciseCommitted fires only from
  commitExercise PATCH success :515), override-false-wins verified
  (derivePerSideMode :221 returns early), completed path triple-guarded
  (chip unrendered, exerciseCommitted undefined, isCompleted guard),
  no-respawn verified (no effect watches empty sets; busyRef +
  sets.length guards). No deviations declared, none found. ONE JUDGED
  NOTE (accepted, not a deviation): detector narrows bare \bsingle\b -
  names like "Squat (single)" no longer auto-trigger; the block made
  the name table the contract and existing sided data keeps per-side
  mode via anySetHasSide regardless of name. SMOKE (wave checklist):
  commit "One-Arm Dumbbell Row" on a zero-set live exercise -> one L/R
  pair appears (L then R), stepper reads "Pairs" while heading says
  "2 sets", collapsed summary shows "Last R 60 x 10", typing 1.5 in RIR
  is blocked with the inline whole-numbers hint (no error flash), RPE
  8.5 still saves
- LANDED 52e84cf | mw8-reps-display-formatter.md | shared reps formatter
  (client/src/lib/repsDisplay.js, formatEffortValue semantics) replaces
  Math.round(reps) at the 5 analytics top-set sites (AnalyticsPage,
  WeeklyReport, StatTiles, ExercisesView, StrengthTrendChart) so 8.5
  reps stops rendering as 9; null-reps gating per site untouched |
  MODEL auto -> Channel B auto rung, dispatched + landed July 16 (Opus
  resident session, after MW6 landed bfbbe56); authored July 16 from
  MW5's fix-block candidate. Audited per land-unit: scope exact (6
  files = FILES TO TOUCH incl. the one NEW lib file), lanes fresh in
  lane (unit 170/170, build 129 modules), full diff read, formatter
  verified byte-for-byte the formatEffortValue body (the block's
  "mirror" ask taken literally), node eval re-run INDEPENDENTLY
  (8.5->"8.5", 8->"8", 10.25->"10.3" one-decimal policy, stated in the
  report), remaining Math.round in AnalyticsPage confirmed
  adherence/effort-coverage percentages only (out of scope), single
  definition + 5 imports verified by grep, null-reps ternaries
  untouched at all 5 sites. No deviations. One reviewer trivia fix: a
  stray blank line the swap left in StrengthTrendChart.jsx (build
  re-run green after). SMOKE (wave checklist): log 8.5 reps on a top
  set -> analytics Top set tile, weekly report, exercise detail
  top-set list, and strength trend delta chip all read "x 8.5", not
  "x 9"; integer reps still render bare (no "8.0")
- LANDED b6c885f | mw7-custom-exercise-library-view.md | third
  "Custom exercises" tab in the Library yours-area: rows with
  Main/Assists summaries, confirm-guarded delete with honest SET-NULL
  consequence copy, actionable empty state naming the "Not tracked -
  add?" pill; client half only | MODEL auto -> Channel B auto rung;
  landed July 16, audited per land-unit: scope exact (3 files), lanes
  fresh (unit 170/170, build, check-hex clean), claims verified by
  direct read/grep (window.confirm IS the page's existing delete idiom
  at :176/:201 so matching it satisfies the block; server really
  returns { userExercises } with validated {muscle:
  primary|secondary} designations; .programs-type-tablist has exactly
  one consumer so the 1fr 1fr -> repeat(3,1fr) base-rule change is
  sound, <=420px collapse untouched; community area zero-diff). FOUR
  DECLARED DEVIATIONS, all accepted: tab titled "Custom exercises"
  (matches Saved-workouts/Saved-blocks idiom), visibility filter
  hidden on the exercises tab (no public/private axis - dead UI
  otherwise), template empty-state cards gated tab!=="exercises"
  (no-op on template tabs), compact card presentation (block left it
  open). SMOKE (wave checklist): Library -> Custom exercises tab shows
  count + rows, delete confirms with the honest copy and removes the
  row without reload, empty state actionable, community area
  unchanged, 3-up tablist reads right at 360px

Off-wave dev-tooling unit, authored July 15 (Fable, Seth's go-ahead after
the build-path question). Rides `not-tracked-ux-wave` for landing (one
standalone new file added to the pending pre-main gate diff - flagged
here so the gate expects it); dev tooling only, never enters the client
build or server runtime.

- LANDED 018a6ae | cw1-cursor-watch-dashboard.md | zero-dependency local dashboard
  (`scripts/cursor-watch.mjs`, Node built-ins only, 127.0.0.1) for
  watching Channel B Cursor runs live: fs.watch + git-diff polling of the
  lane worktree, SSE to an embedded dark mission-control page (activity
  feed, diff-stat bars, typing pane, DELIVERY.md flips DELIVERY READY);
  zero tokens to run by design | MODEL auto -> B-auto rung (free);
  file-disjoint from everything (single new file), no serialization
  constraints; dispatched + LANDED July 15 same day, Channel B auto rung
  (headless CLI in the lane worktree), Fable-audited per land-unit:
  lanes re-run fresh in the lane (unit 170/170, Vite build 128 modules),
  live contract spot-checked against a scratch dir (200 text/html, file
  write -> WORKING event, DELIVERY.md -> DELIVERY READY, missing lane
  exits 1), imports all node: built-ins, no external URLs, scope exactly
  the 1 new file, no deviations
- LANDED a26a2c8 | cw2-cursor-watch-autoopen.md | auto-open flags for the CW1
  watcher (--open at startup, --open-on-activity with once-per-run
  re-arm on DELIVERY.md removal/branch change, --open-cmd test override)
  so the dashboard POPS the moment Cursor starts working; dispatch-unit
  skill amended same day to start/open the watcher at dispatch time |
  MODEL auto -> B-auto rung; SAME FILE as CW1 - serialized after CW1
  landed 018a6ae; dispatched + LANDED July 15 same day, Channel B auto
  rung, Fable-audited per land-unit: lanes re-run fresh (unit 170/170,
  Vite 128 modules), full diff read, live once-per-run + re-arm cycle
  spot-checked (atStart=False, afterFirst=1, afterSecond=1,
  afterRearmWrite=2), no deviations. Watcher now runs persistent via a
  Startup shortcut with --open-on-activity (Seth's "anything ever" ask)
- LANDED 6907d4a | cw3-cursor-watch-frontier-visuals.md | frontier-agent
  visual overhaul (phase-driven accent system, agent-presence orb,
  tool-call card feed, event-rate sparkline) + the unmissable DONE
  moment (page sweep + title/favicon state + --notify OS toast with
  --notify-cmd test override); design fully specified in the block -
  MODEL auto is DELIBERATE, named rung exhausted until 7/17 reset |
  SAME FILE as CW1/CW2 - serialized after CW2 landed a26a2c8;
  dispatched + LANDED July 15 same day, Channel B auto rung,
  Fable-audited per land-unit: lanes fresh (170/170, Vite 128), page
  driven in a REAL browser (Playwright: WAITING/WORKING/DELIVERY all
  render, titles flip, zero console errors), notify contract live
  (afterDelivery=1, afterMoreWrites=1), scope exact, no deviations;
  papercut logged (non-git watch dir lets git walk up to an enclosing
  repo - totals chip can count foreign files; real lane is always a
  worktree, unaffected). Seth's visual sign-off owed on the next live
  run. Resident watcher + Startup shortcut now run
  --open-on-activity --notify

NT-wave — **COMPLETE: MERGED TO MAIN `c473e21`, July 15** (gate passed,
smoke passed, ff-only `57b1fc8..c473e21`, 28 commits, no migration). All
five units below are in `main`; the entries stay for history. Gate
results, the rename ruling, and the one knowingly-shipped finding (nested
`<button>` on the live path) are in `docs/HANDOFF.md`. NOTE: the branch
`not-tracked-ux-wave` LIVES ON as CW1's landing branch — not a deletion
candidate.

Authored July 11
(Fable), branch `not-tracked-ux-wave` (off `e960645` = main `57b1fc8` +
one docs commit). Design/contract source:
`docs/design/not-tracked-add-flow-brainstorm.md` - direction A (catalog-
seeded stepped flow) with direction B's explicit-role picker as its final
step; body-map C parked. Seth settled the doc's three open questions July
11: (1) variant-of seeding IS in scope, (2) the retroactive-attribution
message lives in the sheet's success moment only - brief, every time,
(3) the pain is BOTH structural and visual, so NT2 carries a visual bar,
not just flow criteria. No schema change, no migration anywhere in the
wave.

Dispatch order: NT1 -> NT2 -> NTFIX1 -> NT3, strictly in that order (NT2
depends on NT1's payload; NTFIX1 fixes NT2's smoke findings and NT3 shares
both client files with NTFIX1 and NT2). NT1 and NT2 are file-disjoint
(server-only vs client-only) and may be dispatched back-to-back for one
review session per the batching rule. NTFIX1 and NT3 both touch
AddExerciseToLibrarySheet.jsx + SessionDetailPage.jsx, so they are NOT
disjoint - serialize: NTFIX1 lands, then NT3.

- LANDED f4baee3 | nt1-search-secondary-muscles.md | searchCatalog rows
  gain secondaryMuscles (additive, pure) so the client gets the full
  seeding profile from the existing search endpoint | MODEL auto,
  mechanical - audited clean (170/170 unit lane fresh, no scope creep),
  pushed to staging
- LANDED f26e783 | nt2-add-exercise-stepped-sheet.md | rebuild
  AddExerciseToLibrarySheet as the stepped flow (suggest-link / seed /
  curate with segmented Main-Assists picker / done with retroactive
  line) + link wiring into SessionDetailPage | MODEL opus (Seth's call
  July 11; Fable withheld for the pre-main gate). Delivered by Composer
  (Cursor out of Opus tokens), audited by Opus in Claude Code instead of
  Sonnet: both lanes re-run fresh green (client build; server 170/170
  tripwire), all 11 acceptance criteria verified, API row/resolve shapes
  and CSS tokens confirmed against source. One reviewer fix folded in
  (dropped a vestigial getMuscles fetch that gated the picker on discarded
  data). Findings B-D (dead ternary, create-succeeds/stamp-fails edge,
  tablist a11y) logged for the pre-main Fable gate. Pushed to staging.
- LANDED e0ba383 | ntfix1-nt2-smoke-bugs.md | NT2 smoke-test fixes B/C/D/E
  landed July 12 (Sonnet audit): cloud-branch delivery
  `cursor/ntfix1-nt2-smoke-bugs-1341` (PR #3, now MERGED) ff-merged
  `804b65b..e0ba383`; both lanes re-run fresh green (client build; server
  170/170 tripwire). (F) "Failed to fetch" = DIAGNOSED, no client defect
  (Render cold-start/502 ranked cause; did NOT reproduce on a warm backend
  in the live Playwright test) - stays open for the pre-main gate. NEW
  finding G from the live test (pre-existing NT2, for the gate): the
  id-only `{ userExerciseId }` stamp PATCH 400s every time (server merges
  identity only inside the exerciseName branch) - needs a client/server
  contract reconciliation block. (This entry was stale-QUEUED until July
  14 - the landing session updated HANDOFF but not QUEUE.)
- LANDED 98963f6 | nt3-entry-deferability-polish.md | completed-session
  pill goes interactive, create-only sheet context (skip suggest, hide
  "Use that name", no userExerciseId stamp on locked rows - which also
  sidesteps bug G on this path), tokens-only tracked-pill fade-in |
  FIRST AUTONOMOUS DISPATCH LANDED (relay v5 trial, July 14): MODEL auto
  -> Channel B auto rung, CLI headless in C:\dev\worktrees\cursor-lane,
  Fable-audited per land-unit: both lanes re-run fresh (unit 170/170,
  client build green), scope exact (3 files = FILES TO TOUCH), all 7
  criteria verified incl. by direct read (open-reset seeds name +
  clears hadSuggestStep before the completed branch forces seed; parent
  create handler skips the stamp PATCH without userExerciseId but still
  invalidates + refreshes name resolution; live path a no-op change;
  check-hex clean, motion tokens defined, slot-pill class real on both
  crossfade variants). Declared addition (fade-in) within the block's
  pill-polish allowance. One dispatch hiccup, lesson pinned in
  dispatch-unit: the CLI remembers the last-used --model, so the first
  flagless dispatch inherited the exhausted haiku and quota-refused -
  ALWAYS pass --model explicitly. **NT-WAVE IS NOW CODE-COMPLETE - next
  gate is the pre-main Fable/Opus review of the full branch diff**
  (open items for it: finding F cold-start confirmation, finding G
  stamp-contract reconciliation, NTFIX1 + NT3 staging smoke)
- LANDED 888e44d | (NO BLOCK FILE - see notes) | NTFIX2: four
  not-tracked findings-fixes - (1) finding G/HIGH stamp-contract fix,
  (2) stuck seed spinner, (3) pill interactive on a stale committed name
  mid-edit, (4) suggest->seed duplicate-search dedupe | **UNUSUAL
  PROVENANCE, recorded so it is not mistaken for a normal unit.**
  Authored July 14 by Claude Code session ee60a330 at Seth's "fix all
  findings" request - NOT by Cursor, NOT from a task block, so there is
  no block file and no DELIVERY.md (the session's own final report stood
  in for one). It fixed the four findings, ran its lanes, asked "want me
  to land this?", got no answer, and closed - leaving the work
  uncommitted in the main tree, where a pre-gate check found it July 15.
  Parked verbatim on parked/unattributed-g-fix (532125d), then audited
  per land-unit BEFORE landing: lanes re-run FRESH in the lane worktree
  (unit 170/170 in 14 suites, client build green 128 modules), never
  trusted from the report; check-hex clean; scope exactly the 2 claimed
  files, nothing unexpected; all four criteria verified by direct read,
  incl. finding G's mechanism confirmed independently against
  sessionController.js:531 (empty-patch guard counts only
  exerciseName/notes) and :575 (identity stamping nested inside the
  name-change branch). Deviations stated, not hidden: Claude Code
  authoring product code (covered by the AGENTS.md direct-fix exception
  + Seth's explicit ask, but a deviation), and fix 4 being an
  optimization beyond the findings. Behavior note for the gate: the
  stamp PATCH now carries exerciseName, so the row RENAMES to the
  sheet's name on create - NT2's handler always anticipated this
  (pre-existing oldName !== name invalidation) but the rename never
  fired while the PATCH 400'd, so it is newly LIVE behavior, not new
  code. Cursor exonerated for the orphaned work: every recorded
  cursor-agent session July 14 ended by 10:11 and all NT3 relay activity
  clusters 10:00-10:53 - no lane-isolation breach.

## Landed - N-wave (analytics UI rebalance)

N-wave, authored July 10 (Fable), branch
`analytics-rebalance-wave` (off catalog-fk-wave HEAD `3d4e874`, which is
main `13a1e59` + N-wave spec docs + one settings commit). Spec/contract
source: `docs/specs/analytics-ui-rebalance.md` (passes 1-4 + F-test).
A-wave is fully MERGED TO MAIN + prod-rolled (July 8) - see Landed.

**FILENAME COLLISION NOTE:** the June nav-wave shipped task files named
`n1-bottom-tab-bar.md` / `n2-profile-hub.md` / `n3-analytics-subviews.md`
(all LANDED, see below). The N-wave's n1/n2/n3 are DIFFERENT units with
different slugs - always dispatch by full filename, never by bare "n1".

**Split (settled with Seth July 10): Cursor takes the relay lane, Fable
implements the judgment-heavy/security units directly.** Cursor lane:
N1 -> N2 -> N3 -> N6. Fable-direct: N5 -> N4 -> N7 (N5 is the isolation
surface; N4/N7 are the mock-signed visual units). Parallel-safe pairs:
N1 (Cursor) with N5 (Fable) are file-disjoint by design; N2 (Cursor) may
run while Fable finishes N5. N4/N7 share `AnalyticsPage.jsx` with each
other AND with N3 - strictly sequential: N4 -> N7 -> N3.

- LANDED 11b9c71 | n1-effort-neutral-formatting.md | shared weight/effort
  formatters + component sweep + engine effort-unit serialization |
  Cursor delivery, FABLE-audited (deeper than the standard pass - Fable
  authored the block): unit lane 157/157 + client build re-run fresh;
  both node-eval contracts re-run independently incl. extra formatEffort
  cases (10-rir RPE display conversion, fractional, null "- RIR");
  format-definition grep = only the shared module; remaining RIR hits
  all label/HOW_*/unlock copy; formatWeight-vs-formatEstimate semantics
  spot-checked (logged weights use formatWeight, e1RMs formatEstimate);
  AnalyticsPage's kept loadWeightUnit import verified live (execution
  verdict formatters). No deviations
- LANDED 46b8736 | n2-headline-stat-rebalance.md | engine topSet +
  topSetSeries, adaptive volume headline, Top set replaces Best lift |
  Cursor delivery, Sonnet-audited: unit lane 162/162 + client build
  re-run fresh; scope exact (6 files, matches FILES TO TOUCH); topSet
  tie-break (weight then reps) and topSetSeries session-bucketing
  verified by direct read against e1rmSeries's existing pattern - same
  performedMs grouping key, confirmed mirrored as required; new fixture
  tests read (not just trusted): topSet != bestSet case, no-e1RM case,
  tie-break case, topSetSeries chronological-without-e1RM case, all 4
  substantive; grep clean for e1rm access in StatTiles/WeeklyReport and
  single EFFORT_COVERAGE_HEADLINE_THRESHOLD definition; stat order
  verified in both components (adaptive headline pair, then Top set,
  then Top gain / Workouts-Sets-Top set-Top gain). One documented
  deviation: Top set omits "x reps" when reps is null (weight-only
  sets) instead of printing "x 0" - sensible, not bounced. pickTopSet
  helper duplicated verbatim between StatTiles.jsx and WeeklyReport.jsx
  (not factored to a shared lib) - minor, not in the block's scope, not
  worth a bounce. N4 (Fable-direct) is next per the wave order
- LANDED c4e3ba8 (FABLE-DIRECT) | n5-exercise-detail-endpoint.md |
  all-time exercise index + detail endpoint + rep-target engine | built
  in worktree C:\dev\worktrees\n5 (branch unit/n5-exercise-detail,
  merged ff); unit lane 153/153 (16 new fixture tests) run fresh in BOTH
  trees; isolation verified by grep (userId in every findMany where);
  purity grep clean; routes/controller load-checked. Documented
  deviations: detail core stats ALL-TIME, from/to bounds only
  weeklyVolume (default trailing 12w); totals.effectiveSets = attributed
  count. N3 unblocked on the server side (still waits on n7 for
  AnalyticsPage)
- LANDED 4f37361 (FABLE-DIRECT) | n4-strength-tab-rework.md | strength
  tab progression-first + mock-signed top-set sparklines | built in the
  main working tree (Cursor idle, no worktree race); scope exact (3
  files); client build green; unit lane 162/162 fresh (tripwire only,
  no server touch); implementation checked against the July 9 mock
  artifact's actual source (bare-number endpoint labels, no
  intermediate dots, 2px line + 10% wash + ringed 9px end dot + 40px
  plot, delta chip "+20 lbs · top set 245 × 3"); e1rm grep clean in the
  strength view, HOW_BEST_E1RM removed; no hex in CSS diff, all new
  colors token-derived; footer link ?view=exercises (muscles fallback
  until n3 - by design). Visual smoke owed to Seth on staging. N7
  unblocked (AnalyticsPage.jsx now free)
- LANDED d1b2871 (FABLE-DIRECT) | n7-muscles-heatmap.md | binned volume
  heatmap + table de-noise + 2W day-granularity preset | unit lane
  167/167 (5 new fixtures: 14 day cells for a 2W range incl. inclusive
  range-end cell + per-week averages preserved, weekly-unchanged at 28d,
  granularity rule day<=14d/week>14d, summary day-mirror + meta key) +
  client build re-run fresh after all edits. Ramp validated with the
  dataviz ordinal validator for ALL TEN palette x mode combos (block
  asked for 8; chill exists too): shared light P 51/66/81/100 and dark P
  40/60/80/100 vs surface-2 all PASS (light-end contrast 2.01-2.94:1,
  all gaps >= 0.06, single hue); iron light is unfixable by P constants
  (raw amber = 2.12:1 ceiling on its near-white card, total dL span <
  3 gaps) so its ramp anchors DOWN toward --color-text (accent
  100/74/49/25) - PASSES (gaps >= 0.13, hue spread 6deg), same relief
  precedent as the index.css chart-emphasis note. Empty cell = border-
  token neutral, legend-keyed "not trained", not ramp step 1. In-scope
  fix: rangeForWeeks now spans exactly N*7 calendar days inclusive
  (before this the end-of-day `to` produced a 5th mostly-empty weekly
  bucket on a "4 weeks" chip and would have made 2W = 15 day cells,
  violating the 14-cell criterion). perMuscle series keys renamed
  periodStart/periodEnd (only consumer was the replaced Trend
  component). Two documented deviations outside FILES TO TOUCH, both
  export wiring: analytics/index.js re-exports the new helpers;
  StatTiles.jsx gains ONE export keyword so
  EFFORT_COVERAGE_HEADLINE_THRESHOLD stays single-definition (N2's
  landed criterion) instead of being duplicated. Day cells are hover-
  enhancement only (no focus targets), weekly cells keep per-cell
  focus + aria labels; execution table's unlock cells deliberately
  untouched (this block de-noised the muscles table only). Visual smoke
  owed to Seth on staging. N3 unblocked (n5 + n7 both landed)
- LANDED 537309c | n3-exercises-tab-shell.md | 4th tab: all-time lookup +
  inline detail with rep-target hero | Cursor delivery, Sonnet-audited:
  unit lane 167/167 + client build re-run fresh; scope exact (5 files,
  matches FILES TO TOUCH); both mandatory F-test traps verified fixed by
  direct read - tabs grid repeat(3,...) -> repeat(4,...) with shrunk
  font/padding, setView/setExerciseParam both use the functional
  URLSearchParams-merge pattern (grep for bare `setSearchParams({ view`
  = no matches); client endpoints (`/analytics/exercises`,
  `/analytics/exercise`) confirmed matching n5's landed server routes;
  getExerciseDetail sends exactly one identity param (exerciseId else
  userExerciseId); rep-target rows verified using roundToPlate + muted
  `--extrapolated` class + shared footnote; both empty states
  (no-exercises-ever links to /log-workout, no-data-in-range names a
  longer-range action) read as actionable, not bare; no hex in CSS diff.
  Two documented deviations, both sensible: exercise param encodes user
  exercises as `user:<id>` (mirrors server identity key, block named the
  param not the exact encoding); AnalyticsPage renders the exercises
  view even when the range summary is empty (so all-time lookup still
  works pre-N6 empty-state work). One un-bounced addition: tapping an
  already-selected roster row toggles the detail closed (inline-expand
  consistency, not specified but harmless). Visual smoke (4 tabs at
  360px) still owed to Seth on staging. N6 unblocked (last N-wave unit)
- LANDED 28efeba | n6-frontier-polish.md | two-variant empty state,
  range persistence, KPI tap-through | Cursor delivery, Sonnet-audited:
  unit lane 167/167 (tripwire, no server touch) + client build re-run
  fresh; scope exact (4 files, matches FILES TO TOUCH, `analyticsRangePref.js`
  is the one NEW file). New-user vs out-of-range empty-state matrix
  verified by direct read (`isNewUser` gated on `indexReady && exerciseIndex
  != null && indexExerciseCount === 0`, rides N3's `getExerciseIndex` as
  instructed, no new endpoint added); range accessor confirmed byte-for-byte
  the `weightUnitPref.js` pattern (key `workoutdb-analytics-weeks`, Set of
  2/4/8/12, invalid/missing falls back to 4, try/catch on both read and
  write); KPI tile tap-through verified - Top set and Top gain resolve
  `exerciseId` and link to `?view=exercises&exercise=...`, volume headline
  links to `?view=muscles`, `StatTile` only wraps in `<Link>` when `to` is
  truthy so the empty-stimulating tile (`to` omitted) stays a plain div, no
  dead links; `.stat-tile--link` verified >=44px with `:focus-visible` and
  `:hover` both via `color-mix(var(--color-interactive) ...)`, same idiom
  as `.range-chip`; no hex in CSS diff. No deviations. **This was the LAST
  N-wave unit - the wave is now code-complete on `analytics-rebalance-wave`,
  next gate is the pre-main Fable review of the full branch diff.**
  (Gate since passed: pre-main Opus review clean July 10, N-wave MERGED TO
  MAIN `8068ffb`, What's New follow-up `57b1fc8` - see HANDOFF.)

Settled during authoring (were "still open" in the spec): rep ladder =
1/3/5/8/10/12/15 (20 rejected - Epley error exceeds a plate increment
that far out); coverage threshold = 0.6 named constant; plate increments
2.5 lbs / 1.25 kg. Spec open item 3 (Strength folding into Exercises)
stays a post-N flag.

## Candidates (next units, not yet authored as blocks)

- **Login flash after iOS storage eviction (bkr-d3, Oct 5):** a cookie-only session (localStorage cleared, `workoutdb.sid` alive) shows the Login form for ~1 s on a hard load before self-healing. Middle ground if it matters: hold the delayed LoadingState up to ~2 s before redirecting when no token is stored. P3.

- **Duplicate in-progress UI on Home (next wave, Seth Sept 30):** the "Resume workout" card and the
  bottom "In progress · Resume" bar show at the same time (screenshot: Seth's smoke drop `image0.jpg`, Sept 30). Pick one.

- **Per-side L/R comparison analytics (ruling 3, Seth-confirmed July 16:
  own unit, NEXT wave, needs a frontier-seat design pass first).** Scope sketch
  recorded in mw6-seth-rulings.md's interpretation section: plumb `side`
  from the analytics controllers into enrichSet (engine is side-blind by
  construction today), per-side splits in exerciseDetail, comparison UI
  in the Exercises tab (each side's numbers + same/different verdict
  with the delta). Plan-adherence pairs/planned (ruling 2) rides the
  same unit - same plumbing.
- A5B: extend the picker to template + block builders (after A5 proves the
  pattern in live sessions)
- A3 curation skim: the 29 secondary-less compounds the validator surfaced
  (content pass, not urgent; A5's lifting-subset filter already handles the
  category question mechanically)
- T4 motion (last unstarted U5 unit) - needs a frontier-seat design pass first
- T3C sprite loader upgrade: BLOCKED on Seth's Gemini frames landing in
  claudefiledrop/ (art direction + prompts settled July 6, see HANDOFF)
- (U11 "what's new" candidate PROMOTED into the L-wave July 5 and shipped
  as L5. Kept here as a pointer only.)
- (prod-migrate-l1-l3-prep.md task file DELETED July 7: Seth applied both
  prod migrations by hand July 6, verified with real checksums - the
  bundle-prep task was moot before dispatch; Cursor's
  `origin/cursor/prod-migrate-l1-l3-prep-0b4a` branch is likewise
  redundant, deletable whenever.)

## Landed

- LANDED eeaa30c | a6b-exercise-id-backfill.md | idempotent dry-run-default
  backfill script stamping exerciseId/userExerciseId onto historical
  Template/Session/BlockWorkoutExercise rows | scope exact (1 file); dry-run
  against staging re-run fresh twice, identical both times, all three tables
  report zero null-identity rows (A4's write-path stamping already covers
  current staging data); assertSafeForReset guard + --apply-gating verified
  by direct grep, not just the delivery report; --apply not run anywhere per
  RUN RULES
- LANDED c7c8ca6 | a5-exercise-picker.md | GET /exercises/search (pure
  searchCatalog module, no Prisma/fs) + live-session typeahead writing
  exerciseId/userExerciseId on commit; free text stays first-class | scope
  exact (11 files, matches FILES TO TOUCH); full suite re-run fresh 185/185
  (not the 129-unit number alone - see the attribution-fix note below for
  why the full run mattered here); searchCatalog fixture tests independently
  read, not just trusted - all 5 pin real behavior (exact>prefix>substring,
  userExercise-before-catalog, alias with matchedAlias, stretching-category
  exclusion, limit); purity grep clean; no portal; no hex in CSS diff
- LANDED 0d2118e | (no task block - Sonnet direct, direct-fix exception) |
  fixed a real A4 regression surfaced while auditing A5/A6b: attribution.js's
  source check only matched "userExercise", never learned the
  "userExerciseId" tier A4 added to resolve.js/enrichSet.js, so any session
  exercise resolved via stored id (the normal case post-A4) silently got
  zero muscle attribution | root-caused by tracing resolve.js -> enrichSet.js
  -> attribution.js after `exercises.integration.test.js`'s custom-exercise
  analytics test failed on the first full suite run since staging's
  migration made the tier reachable; one-line fix, diagnosis was the bulk of
  the work so shipped directly per the stated exception rather than a
  Cursor diagnosis-block round trip; not in A5/A6b's FILES TO TOUCH, kept as
  its own commit
- LANDED 0743070 | a4-exercise-fk-linkage.md | nullable exerciseId/
  userExerciseId on TemplateExercise/SessionExercise/BlockWorkoutExercise
  (+ at-most-one CHECK), blockWorkoutSetId groundwork on WorkoutSet,
  write-path stamping helper (catalog beats userExercise, mirrors
  resolveExercise tier order), resolve.js gains a stored-userExerciseId
  tier ahead of name resolution | scope exact (13 files, matches FILES TO
  TOUCH); unit lane 124/124 + prisma validate re-run fresh; migration SQL
  verified 7 ADD COLUMN / 7 indexes / 7 SET-NULL FKs / 3 CHECK, no DROP/
  NOT NULL/DEFAULT; schema types match the block's exact spec (String? on
  Exercise FK, Int? on UserExercise FK - L3's wrong-FK-type lesson
  avoided); analyticsController id-selection precedence spot-checked
  against existing exerciseName derivation (sessionExercise ?? template
  Exercise ?? null) - identical shape; integration lane written (4 tests)
  but NOT run per the block's sequencing flag; migration NOT applied to
  any environment yet - staging needs A1's catalog migration + seed first
  (choreography below)
- LANDED 3a6bc25 | (A1, no task block - Fable direct) | Exercise catalog
  table + idempotent dbHostGuard-protected seed, reconciled from
  exercise-catalog-seed with re-timestamped migration | branch
  catalog-fk-wave; unit 119/119 + prisma validate green; migration NOT
  applied anywhere yet (wave choreography above)
- LANDED 73becdc | t3b-coldstart-lifter-loader.md | cold-start boot loader
  (the sole `tone="page"` LoadingState) swaps the breathing ring for the
  accent-tinted pixel lifter doing slow reps - mask-tint idiom, asymmetric
  rep motion + lockout glow, reduced-motion static fallback | MERGED TO
  MAIN `3767840`; deliberate placeholder pending the Gemini sprite upgrade
- LANDED c0d37fb | (no task block - Seth-directed Fable direct, off-queue) | resume-workout hero clears immediately after finishing: completeSession/deleteSession dispatch sessions:changed, ActiveSessionContext applies the completion/deletion locally (string-compared ids) then re-fetches | 2 files (sessionApi.js, ActiveSessionContext.jsx), disjoint from all L-wave units; verified end-to-end via Playwright (local server on staging DB): finish -> home shows Start hero + saved flash + workout in Recents with no poll wait; rides the combined smoke + pre-main review
- LANDED 3a530a7 | (no task block - Seth-directed Fable direct, off-queue) | logged-out first-open goes straight to /login instead of holding on the boot spinner while a cold server answers /auth/me: no stored authToken -> immediate redirect; /login self-heals valid-cookie/cleared-storage by bouncing signed-in users onward; definitive /auth/me 401 clears the dead token | 3 files (ProtectedRoute.jsx, AuthContext.jsx, LoginPage.jsx); verified end-to-end via Playwright: fresh profile -> instant /login, logout -> instant /login, logged-in reload + /login visit both land on the dashboard
- LANDED 33d613d | l5-whats-new-visuals.md | patch-notes visual treatment: hero accent band (gradient wash + 3px top rule), small-caps accent section headers with left bars, diamond list markers, overlay-fade + 12px card-rise entrance at --motion-base, reduced-motion opt-out, mobile bottom-sheet, pinned footer outside scroll; archive cards reuse the treatment | landed July 6 (Fable audited); scope exact (4 files); build + unit 119/119 fresh; zero hex in added CSS, motion/color tokens verified defined; whatsnew gate/storage/data untouched (seen-key single-hit confirmed); WhatsNewContent split into presentation subcomponents; visual sign-off deferred to Seth's combined smoke (4 palettes x 2 modes, 360px)
- LANDED 62b3ec2 | l4-custom-exercise-ui.md | "Add to library" sheet: portal overlay (start-workout-picker z-80 tier), prefilled name, 17-muscle tap-chip picker (off -> Main -> Assists), live summary line, already-tracked guard, interactive "Not tracked - add?" pill in live sessions only; success invalidates + re-resolves so the indicator flips without reload | landed July 6 (Fable audited); scope exact (4 files, FILES TO TOUCH match); unit 119/119 + client build re-run fresh; no hex (0 matches in 207-line CSS diff), all 10 referenced tokens verified defined; client muscle constant verified 17/17 identical to server catalog-derived vocabulary (getMuscles fetch doubles as availability check - accepted, block itself prescribed the client-side grouping constant); manual contract deferred to Seth's combined smoke
- LANDED fbb054b | l3-custom-exercises-server.md | UserExercise schema + CRUD + engine resolver/attribution overlay | landed July 5, scope exact (12 files); one accepted deviation: userId String not the block's Int (User.id is String cuid - the block's snippet was a wrong FK); unit lane 119/119, purity grep clean, integration tests written but NOT run (migration gate); UserExercise migration applied + verified on staging July 6 (Seth, RUNBOOK, same precedent as L1) after the review caught the same code-ahead-of-DB sequencing flag as L1
- LANDED cac5999 | l6-logging-focus-interruptions.md | draft-row focus handoff on set promotion + server-echo resync suppression + layout-stable tracked-pill slot + reps step fix | landed July 5, clean delivery (2 files); same-wave follow-ups fixed directly: wheel-scroll decimal bug 4d82311 (onWheel blur on both number inputs), residual promotion glitch ae49cbe (div-vs-Fragment branch type change remounted the draft row - unified shell + stable slot key; L6's rAF refocus hack removed as dead)
- LANDED 3f7fe14 | (A6, no task block - Fable direct) | colloquial-name alias layer: 92 curated vendored aliases + rationale doc + guarded plural fold; alias tier in resolveExercise (exerciseId > exact name > alias) | unit lane 111/111 (8 new tests incl. the 10-name smoke list pinned 10/10); integration lane deliberately NOT run (endpoint untouched, avoids wiping staging smoke accounts pre-sign-off); no client change, no schema, no migration
- LANDED ef4ac98 | l2b-tracked-indicator-visibility.md | tracked/untracked glyph becomes labeled status pills ("Tracked" / "Not tracked") on the exercise heading | scope exact (2 files), client build green, server unit 103/103 (no server touch), package.json byte-identical, no new hex (success-token family + existing color-mix pattern); labels present as JSX text children (grep for literal `>Tracked<` found nothing since that's compiled-HTML shape, not JSX source - verified by direct read instead, same precedent as N1's tryNavigate); pill moved out of the muted meta span per spec
- LANDED 4ae0fbf | l1-unilateral-side-logging.md | nullable WorkoutSet.side ("L"/"R"); exercises named "single" (or L/R toggle) log sets as Left/Right pairs, Right weight autofills from Left on blur (one-way, one-time, no focus steal); set-count/add/remove operate on pairs | scope exact (6 files), server unit 103/103 + client build green pre-migration, then migration applied to staging (Seth, RUNBOOK) and independently re-verified: `prisma migrate status` clean (13 migrations, no drift), full `npm test` 16/143 green including the side-round-trip integration test for real; reviewer flag caught pre-deploy: side is unconditionally in every create-set call, so deploying before the migration would break ALL set logging app-wide, not just per-side (sharper version of the June 8 code-ahead-of-DB incident) - migration landed first, no incident
- LANDED f66f9ea | l2-tracked-exercise-indicator.md | POST /exercises/resolve (batched, authRequired) + quiet check/hollow-circle indicator next to exercise headings, live + completed sessions | scope exact (6 files), server unit 103/103, client build green, integration 3/3 (401/400/happy path) re-run fresh; no client-side catalog duplication (the one grep hit is a pre-existing unrelated smartWorkoutName.js helper, not touched by this diff); package.json byte-identical, no new hex; module-level resolution cache + post-commit re-resolve verified by diff read
- LANDED f5767f8 | n3-analytics-subviews.md | analytics page reorg: persistent header (chips + StatTiles) + page-level Muscles\|Strength\|Execution segmented control via ?view= param; DataQuality always renders last | scope exact (3 files), build green, no hex, fetch effect deps unchanged ([weeks] only - confirmed by grep), package.json/other analytics/ files untouched; ?view=bogus and absent both default to muscles per spec
- LANDED 4dcd829 | n2-profile-hub.md | Profile becomes identity header (avatar/name/member-since) + stat strip (workouts/this week/week streak) + drill-in Appearance/Security/Feedback sub-routes | scope exact (9 files), build green, no hex, package.json byte-identical; profileStats.js weekStreak/countThisWeek contract verified 5/5 by direct node eval; sub-pages confirmed verbatim extractions (same classes/api calls) against pre-N2 ProfilePage.jsx; copy fix "Help improve LogChamp." present, old string gone; parseReviewerEmails centralized, Navbar diff is import-swap only
- LANDED b366e17 | n1b-mobile-chrome-fix.md | scene band lifted flush above tab bar; mobile top bar removed (Home masthead + page-title standardization); resume bar as frosted pill above tabs; empty-wrap phantom strip fixed | scope exact (5 files), build green, no hex, no new deps; reviewer fix: session-sticky-top mobile override was dead (placed before the base rule, same specificity - source order decides), relocated after it; block's own placement spec caused it, not a Cursor error
- LANDED d266242 | n1-bottom-tab-bar.md | mobile bottom tab bar (Home/Analytics/History/Library/Profile) + slim top bar; desktop nav unchanged; shared useGuardedNav hook | on branch ui-nav-overhaul (not main/staging-pointed yet); scope exact match, build green, no hex, no new deps, guard logic consolidated to one file; one acceptance-criterion string (literal `tryNavigate` grep hit in Navbar.jsx) didn't literally match since Navbar only needs `guardedClick` - substantive intent (single guard location, zero behavior change) verified independently, not bounced
- LANDED de03801 | t3-dynamic-loading-screens.md | animated soft-tone (pulsing three-dot indicator) + page-tone (breathing accent ring, cross-faded label/slowLabel swap) + slowLabel="Waking up the server..." wired onto all 10 LoadingState call sites | on branch ui-loading-screens (not main/staging yet); review clean - scope exact, hook/props untouched, no hex, no new deps, build green; timing skeleton (useDelayedReveal) built directly by Claude Code same session, block covered visual/animation layer only
- LANDED d21608c | u10-home-hero-dead-space.md | home layout fix (align-content: start) + weekly-report set-count formatting | Cursor ran U10/U8/U9 in ONE working tree (against the serialized-dispatch plan) - reviewed and committed together; reviewer added the rounded-delta tone fix
- LANDED d21608c | u8-volume-trend-strength-sparklines.md | volume Bars|Trend|Table small multiples + strength e1RM sparklines | reviewer fixes: sparkline dots as non-scaling round-cap strokes (circles stretched to ellipses under preserveAspectRatio=none), single-session dot centered + no duplicate value, mvt last-week label moved to a fixed third grid column (was overflowing the card edge)
- LANDED d21608c | u9-execution-legibility-balance-polish.md | execution verdict + planned-vs-did line; balance zone band + ghost tracks | reviewer fixes: weight formatting in formatPlanActual failed the block's own acceptance string ("100.0 lbs" vs "100 lbs"), newsy verdict clauses now outrank on-plan filler, sub-rep effort drift no longer reads "stopped ~0 reps early"

- LANDED f22989d | u7-home-weekly-report.md | weekly report band on Home (last-7-days vs prior-7-days, under the hero) | review clean (build re-run, no-hex grep, sessions endpoint unlimited); Seth smoked it July 3 on staging - band accepted, two layout/formatting critiques spun off as U10
- LANDED c7acb43 | b9-analytics-time-series.md | weekly volume series + per-session e1RM series + execution planned/actual summaries | reviewer tightened the inclusive-end bucket assertion; 103/103 unit lane
- LANDED 00c67dc | b8-rpe-effort-pooling.md | RPE pooled with RIR as one effort signal engine-wide
- LANDED d4b1d72 | u6-weight-unit-pref.md | lbs/kg display pref in log prefs + analytics
