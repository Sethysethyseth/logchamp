# Lock screen workout card - design

Status: PROPOSED Dec 21, 2026. LOCALHOST DEMO built Dec 23 (below), with
the shared logic it needs (`client/src/lib/lockScreenCard.js`, unit tested).
No native app, nothing in the real app or in any deploy. Seth has not ruled
on the three calls at the end; the demo is for judging them.
Older static preview: `docs/design/mocks/lock-screen/preview.html`.
Origin: `docs/ideas/lock-screen-workout-display.md`.

## Tiny HUD (Dec 23, 2026) - start here when this is picked up

PARKED by Seth, Dec 23: "I'll do it later." He wants the HUD TINY, usable from
the home screen, and worked "like you're logging, but a smaller version".
Playable mock: `docs/design/mocks/lock-screen/tiny-hud.html` (one file, open it
in a browser). Same page as an artifact, private to Seth:
https://claude.ai/artifact/39HAVMefUgVAQXUwinds5Q
It has its own small made-up workout; it does NOT use `lockScreenCard.js`.

Seth has seen it and has NOT said yes to it. Ask first: does this small row
replace the bigger card below?

| | iPhone | Android |
|---|---|---|
| Closed | Dynamic Island: crown + `185x8`, or the rest clock | floating pill or dot, dragged anywhere, sticks to the nearer side |
| Open | one row: − / weight / reps / + / check. Tap a number to pick what − and + change | same row, and a number slides up or down |
| Resting | clock, Undo, Skip, +15s | same |
| Lock screen | the same row as a Live Activity | pinned card, three buttons: − 1 rep, Log set, + 1 rep |

Differs from the bigger card: weight and reps CAN be changed on it; the double
arrow moves to the next lift; there is no Back; in rest, +15s (not Skip) sits
where the check was.

Built around these platform limits; none tried on a device:
- iPhone: buttons only, no typing or sliding. A quick tap on the island opens
  the app; holding it opens the HUD.
- Android: floating needs the "display over other apps" permission and cannot
  sit over the lock screen. The pinned card takes three buttons, so weight
  cannot be changed there.
- Both need the native app shell (next section but one).

Suggested, not decided: pill over dot; Android first; Undo in rest.

Order (Seth, Dec 23): HUD first, audio logging after it
(`docs/ideas/audio-logging.md`).

## Demo

Windows PowerShell, from the repo's `client` folder:

```
npm install
npm run dev
```

Open http://localhost:5173/lock-screen-demo.html (Vite prints the port if
5173 is taken). The server does not need to run.

On a phone on the same Wi-Fi: `npm run dev:mobile`, then open the "Network"
address Vite prints with `/lock-screen-demo.html` on the end. Windows may ask
to allow Node through the firewall: allow private networks. Fill the whole
screen with "Add to Home Screen".

| Real | Simulated |
|---|---|
| What the card shows, what each button does, the exact save (`lockScreenCard.js`, on the app's own helpers) | The phone, its lock screen, wallpaper, island and status chip |
| Rest from timestamps, also with the screen off | The server: saves go to memory, and a page reload starts over |
| Palette tokens, scenes, crown, swipe gesture | "In the app": a plain stand-in for the workout page |
| | Signal, login and clock speed switches |

It makes no API call and writes no storage. `npm run build` only builds
`index.html`, so the demo is not in any deploy. Code:
`client/lock-screen-demo.html`, `client/src/dev/lock-screen/`.

The demo cannot show: how often Android lets an app redraw the bar, how phone
makers restyle the card, real buzzing on iPhone, or how it feels over other
apps' notifications.

### Changed from the design after using it

1. **Resting buttons are Undo / +15s / Skip**, not Undo / Skip / +15s. Log set
   and Skip shared the middle, so a second tap on Log set ended the rest and a
   third logged another set. Now the second tap is harmless.
2. **A button that just changed ignores a repeat tap for 0.7 s**, and Log set
   shows "Logged" meanwhile. A button also ignores taps for 0.7 s when it
   changed by itself (rest ran out). Tapping a different button is instant.
3. **No rest between Left and Right of the same set.** The real app starts
   rest after each side today (`BlockExerciseCard.jsx` `beginRest`); on the
   card that meant Skip after every left side. Order is left, right, left,
   right, starting with the plan's lead side.
4. **Next goes to the next exercise**, not to a later set of the same one.
   Saved sets fill planned rows in order, so set 4 logged before set 3 would
   be stored as set 3.
5. **After a log the card carries on from there**, and returns to skipped sets
   at the end. "First unlogged set overall" jumped back at every log.
6. **Undo on a middle set empties its row instead of deleting it.** Deleting
   slides every later set up a row. The last set is deleted, as in the app.
7. **Pull-ups and the like log reps alone** only if that lift was done without
   weight last time or earlier today. Otherwise an unknown weight says
   "Open to log".
8. A quick workout with no planned total stays on its exercise until Next.

## The constraint that shapes everything

LogChamp is a web app: no native shell, no service worker. An iPhone lock
screen card is a Live Activity (ActivityKit), which needs a native app. An
Android pinned card is a Live Update, also native. So this feature = a
native shell around the web app plus a small native card per platform.

Capacitor is the likely shell. NOT verified: its docs were unreachable from
the cloud session. Check custom native plugins on both platforms first.

## Content

| Slot | Value | Source today |
|---|---|---|
| Title | exercise that owns the next unlogged set | `nextIncompleteSetId` (`SessionDetailPage.jsx`), `nextLoggableSlotIndex` (block days) |
| Set line | `Set 3 of 4 · 185 lbs × 8`; no planned total -> `Set 3`; timed -> seconds; per-side -> Left / Right | set slots, weight unit pref |
| Load | block day: plan reps + last time's weight. Repeat last on: last time's set. Else: previous set of this exercise today (NEW rule). Else: button reads "Open to log" | `planSetWithLastTimeWeight`, `GET /sessions/:id/last-performance` |
| Bar | resting: time left. Otherwise: one segment per set of this exercise | `readRestRun` (`restTimer.js`) |
| Top line | workout name + elapsed | `sessionDisplayTitle`, `startedAt` |
| Buttons, lifting | Back / Log set / Next. Back and Next move the pointer only; on a logged set the main button is Undo | - |
| Buttons, resting | Undo / +15s / Skip (demo, change 1) | `clearRestRun`, `nudgeRestRun` |

Left off: RIR / RPE (Finish already asks), editing numbers (tap opens the
app), Finish, Discard, PRs, charts, coach.

"Logged" is not one rule today: quick log needs weight AND reps (or
seconds), block days need reps (or seconds). The card must use the rule of
the session it shows.

## Lifecycle

| Moment | Card |
|---|---|
| Start (quick, template, block day) | opens. Never on reopen, never from "an unfinished session exists" (old ones count as active) |
| Log set | saves, advances, starts rest (plan rest, else pref; none if the timer is off) |
| Rest ends | one buzz; "Rest over" holds until the next action (the app clears it after 3 s) |
| No signal | set queued on the phone, "N sets waiting to sync", sent in order |
| Token refused (401) | "Open to sign in" |
| All sets logged | "All sets logged", opens the app to finish |
| Finish | summary, clears after 15 min |
| Discard / sign out | gone at once |
| Swiped away | stays gone for that workout; "Show on lock screen" in Setup restores it |
| 90 min with no set | "Still training?" |
| 3 h idle | closes. The workout itself stays open |
| Finished elsewhere | closes on the next server call (`Completed sessions cannot be modified`); instant needs push |

The 15 min / 90 min / 3 h values are proposals.

## Platform rules (docs read Dec 21, 2026)

**iPhone**
- Started only while the app is in the foreground (or from a
  `LiveActivityIntent`, or push).
- Active up to 8 h, then can stay up to 4 h more. Under 4 KB of data, max
  160 pt tall. The card itself has no network access.
- Lock screen background is ours to set: full palette + scene. Dynamic
  Island is always black: accent on crown and clock only.
- The app cannot wake itself to update the card. Give the system the rest
  end time so it counts down alone; schedule a local notification for the
  buzz. Closing on time at 3 h idle needs server push.

**Android**
- Live Update (pinned: top of the lock screen, always open, status chip)
  must be ongoing, have a title, ask for promotion, and use an allowed style
  such as ProgressStyle. NOT allowed: custom layouts, `setColorized(true)`.
  Media style is not on the allowed list, so the literal Spotify look and
  pinning are mutually exclusive.
- Theme therefore = accent on the bar and icon + scene as the thumbnail.
- "Starting a workout" is Google's own example of a valid use. Do not repost
  a card the user dismissed.
- Foreground service type `health` needs one of a list of permissions (e.g.
  `ACTIVITY_RECOGNITION`). Check whether a service is needed at all.
- Anything less than pinned: a colorized notification takes a solid palette
  background but can sink below others.

## Theme

Send the resolved token values (accent, on-accent, bg, surfaces, ink) and
scene id with each start, so all 5 palettes and the custom one work. Use the
RESOLVED mode: Arena is always dark. Light mode has no scene photo, as in
the app.

## Build order

1. Extract "next set + the exact payload logging it would send" from
   `SessionDetailPage.jsx` / `BlockSetRow.jsx` into one pure, tested lib.
   App and card share it: this is the "same save path" requirement.
   HALF DONE: the lib exists (`lockScreenCard.js`); the pages still hold their
   own copies and must be switched over to it.
2. Refetch the live session when the app returns to the foreground.
   `SessionDetailPage` loads on mount only, so a set logged from the card
   would not appear and could collide on `order`.
3. Android shell + card.
4. iPhone shell + card (Mac with Xcode, paid Apple developer account).
5. Push, only if on-time closing on iPhone matters.

## Traps

- The rest run is in `sessionStorage`: hand it to the native side on every
  `REST_TIMER_EVENT`.
- `@@unique([workoutSessionId, order])` stops a double tap saving twice, but
  the 400 can also mean a different set took that number. Refetch and
  compare; do not assume saved.
- The card posts with the Bearer token (30 days, void on password change).
- The card cannot see page-only state: planned rows the lifter removed
  (`bk-log-hidden-planned:*` in localStorage; the lib takes them as
  `hiddenPlanned`), the Left / Right switch before a sided set is saved, and
  the Sets number on a quick workout.
- "Block day: last time's weight" is used even with Repeat last off (as the
  Content table says). The app's own log-as-planned tap only does that with
  it on, and would save reps without a weight.
- No schema change expected.
- Lifts are readable on a locked phone: off switch in Training prefs.

## Calls for Seth

1. Android: Pinned (recommended) or Full color.
2. Wrap LogChamp as a native app, Android first (recommended)?
3. Resting buttons: Undo in place of the app's -15s (recommended)?

The demo has switches for 1 ("Card") and 3 ("In rest, left is").
