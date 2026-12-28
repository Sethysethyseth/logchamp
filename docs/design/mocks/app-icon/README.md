# App icon concepts (Dec 28, 2026)

Round 1, for Seth to pick from. Nothing chosen, nothing in the app.
Canvas (private to Seth): https://claude.ai/artifact/QsjRRqTyDJNAbdjCy38T6a

| File | Idea |
|---|---|
| `spotlit.png` | the app's crown under the Arena light |
| `barbell.png` | the crown sits on a loaded barbell |
| `plate.png` | a weight plate that doubles as a champion's coin |
| `bars.png` | a crown built from chart bars, going up |
| `letter.png` | an L holding the crown |
| `lifter.png` | the login lifter, crowned |

`python3 gen.py [out dir] [--all]` redraws them (`--all` adds the other four palettes; needs Pillow
and numpy). Champ uses the nine blues sampled from `champ-live.png`.

Once one is picked: it replaces the "LC" monogram idea in `docs/tasks/fp8-pwa-icons.md`. Still to make then:
the web app's icons (192, 512, maskable, apple-touch, favicon: today the manifest has none and the
favicon is Vite's) and the Android foreground / background pair. Android crops hardest, so keep the
mark inside the middle 66 of 108; `plate` and `lifter` reach past that today.
