# App icon concepts (Dec 28, 2026)

**PICKED (Seth, Dec 28): `coin_inside.png`, "Light inside"**, as the future phone app's cover and the web app's icon today.
He did not name a blue; it uses the Arena blue it was shown in. Canvas pages: Round 1, Round 2.
Canvas (private to Seth): https://claude.ai/artifact/QsjRRqTyDJNAbdjCy38T6a

## Round 2: where it is going

Seth, Dec 28: "kinda like the less prominent version of the plate" (the thin ring of the very first draft) "mayyybe
with the light coming down of the spotlit". He picked the light inside.

| File | Light |
|---|---|
| `coin_through.png` | one beam from above, through the plate |
| `coin_inside.png` | the beam stays inside the plate |
| `coin_cross.png` | the Arena's two beams crossing |
| `coin_through-soft.png` | the first one in the first draft's greyer blue |

## Round 1

| File | Idea |
|---|---|
| `spotlit.png` | the app's crown under the Arena light |
| `barbell.png` | the crown sits on a loaded barbell |
| `plate.png` | a weight plate that doubles as a champion's coin |
| `bars.png` | a crown built from chart bars, going up |
| `letter.png` | an L holding the crown |
| `lifter.png` | the login lifter, crowned |

`python3 gen.py [out dir] [--all]` redraws them (`--all` adds the other four palettes and the softer blue; needs Pillow
and numpy). Champ uses the nine blues sampled from `champ-live.png`.

## In the app
`python3 gen.py ../../../../client/public --ship` writes the files the web app serves: `icons/icon-{192,512}.png`,
`icons/icon-maskable-{192,512}.png` (extra margin, the ring stays inside Android's safe circle), `apple-touch-icon.png`,
`icons/favicon-48.png`. Wired in `client/index.html` and `client/public/manifest.webmanifest`. This closes FP8.

Still to make with the phone app: Android's foreground / background pair (mark inside the middle 66 of 108) and a
1024 px one for Apple.
