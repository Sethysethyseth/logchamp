# Phone lab

A small Android test app: the lock screen card, plus voice. Seth said yes to building it (and to Capacitor) on Dec 31, 2026.
It has a made-up workout and never talks to LogChamp's server. It is not the real app.

## Put it on a phone (no computer, no store)
1. On the phone, signed in to GitHub: Actions > **Device lab** > the newest green run > Artifacts > **app**.
2. Open the download, then `logchamp-lab.apk`. Android asks to allow installs from there: allow it.
3. Already have an older one? Remove it first (each build is signed with a new test key).

## The test
Start the workout, say a set, tap Right or Wrong. Then lock the phone and do it from the card. About 30 sets in a real gym.
**Send results** shares what was heard and what was meant (text, no sound).

## Files
| | |
|---|---|
| `www/understand.js` | The second pass: from what the phone heard to the most likely set. Page, card and tests all use this one file. |
| `www/lab.js` | The page |
| `android/.../CardService.java` | The card and its buttons |
| `android/.../Ear.java` | Listening, with today's words as hints |
| `lab-test.sh` | Taps the card on a locked phone on GitHub, prints what happened and the pictures into the log |

`npm test` runs the second pass's tests. The app is built on GitHub, not in a cloud session (`dl.google.com` is closed there).
