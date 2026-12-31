# Phone app + lock screen card - the plan

> Newer (Dec 31): `docs/specs/voice-logging.md` has the voice options, what each phone allows, the device lab and what to do next.

Status: PLANNED Dec 28, 2026 with Seth. Nothing built. Waiting for a session with his computer.
Earlier design work: `docs/specs/lock-screen-card.md` on `claude/bold-curie-s6vatv` ("Tiny HUD").
Where the two disagree, this file is newer.

## Decided (Seth, Dec 28)
- The app comes first, then the card.
- The card is **one row**: minus / weight / reps / plus / check, with the rest timer and next exercise.
  It replaces the bigger card. The pinned Android card is out.
- Same look on iPhone and Android, leaning to Apple's style.
- It must be able to grow a little: more is coming in it later.
- App icon: "Light inside" (`docs/design/mocks/app-icon/README.md`).

## Not decided
- Adding Capacitor (new package, gate item 5): asked, not answered. It is not verified to do all of this.
- Undo in rest, where the app has -15s.
- What the extras are. Offered: last time's numbers, new best flash, set progress, tiny chart.
- The crown cannot be thrown on a lock screen (taps only). Needs Seth's OK as an exception to the crown rule.

## Android
1. Wrap the web app with Capacitor. Install the file straight on his Pixel: no store, no fee.
2. First test, before any polish: do the card's buttons work while the phone is LOCKED? Google's pages do not say.
3. Then the row, then the look. Ask for notifications at the first workout, not on opening the app.
4. Play Store: account (about $25 once, from memory), then 12 testers for 14 days for new personal accounts.

Building: Android tools on his computer, or maybe GitHub Actions (not tried).

## Apple
Same wrapper, card written again in Swift. Needs a Mac (or a rented one) and a developer account (about
$99 a year, from memory). TestFlight, then review. Apple turns down apps that are only a wrapped website.

## Both stores need, and LogChamp lacks
- Delete my account, inside the app (Apple guideline 5.1.1(v)). No route or button exists today.
- A privacy policy (the stowed BK0 unit; waits on Seth's facts).

## Limits, from the docs (read Dec 28)
| | |
|---|---|
| iPhone | Taps only, max 160 points tall. Buttons do nothing until the phone is unlocked (Face ID usually does it on a glance); the mock's "no unlocking" line is wrong. |
| Android, one-row card | A custom notification: Android adds its own strip with the app name, about 252 dp tall when open. Can sink below others and may need a tap to expand. |
| Android, pinned card | Custom layouts and full color are banned; three buttons. That is why it is out. |

Design to 160 points so one layout fits both.
