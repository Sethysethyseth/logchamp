# Lock screen workout card - design

Status: PROPOSED Dec 21, 2026. Nothing built. Seth has not ruled on the
three calls at the end. Preview (tap the cards, every state, 5 palettes,
light / dark): `docs/design/mocks/lock-screen/preview.html`.
Origin: `docs/ideas/lock-screen-workout-display.md`.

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
| Buttons, resting | Undo / Skip / +15s | `clearRestRun`, `nudgeRestRun` |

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
- No schema change expected.
- Lifts are readable on a locked phone: off switch in Training prefs.

## Calls for Seth

1. Android: Pinned (recommended) or Full color.
2. Wrap LogChamp as a native app, Android first (recommended)?
3. Resting buttons: Undo in place of the app's -15s (recommended)?
