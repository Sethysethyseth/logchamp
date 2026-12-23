# Idea: lock screen mini workout display

When you open or wake your phone during a workout, show the current workout on the lock screen, the way Spotify shows the playing song (a media-style card above the notifications).

## What the card shows
- Exercise name in large text, like a song title (for example "Bench Press")
- Set info as the subtitle, like an artist name (for example "Set 3 of 4 · 185 lb × 8")
- A progress bar for the rest timer between sets, in place of the song scrubber
- Buttons in place of the media controls: previous set, next set, and a check mark to log the current set as done
- Optional: background art or color from the LogChamp theme, like album art

## Notes for implementation
- Android: an ongoing notification (media-style or Live Update / progress-style notification) that updates as sets are logged
- iPhone: a Live Activity on the lock screen and Dynamic Island
- Logging from the card should use the same save path as the app so analytics stay correct
- Inspiration: Seth's lock screen screenshot of the Spotify player on Android, Dec 21, 2026

## Tiny version
Seth, Dec 23, 2026: he pictures a tiny HUD on the home screen that you log on. Mock and notes: `docs/specs/lock-screen-card.md`, "Tiny HUD".

## Design
Worked out Dec 21, 2026: `docs/specs/lock-screen-card.md`, with a tappable preview at `docs/design/mocks/lock-screen/preview.html`.
