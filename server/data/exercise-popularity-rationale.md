# Exercise Popularity Rationale

`exercise-popularity.json` says how common a lift is. It only orders SEARCH
results (`server/src/analytics/searchCatalog.js`). It never decides what a
logged set counts toward, so a wrong tier costs a scroll, not wrong analytics.
Change this file in the same commit as the JSON.

## Why it exists

The vendored catalog has 675 lifting entries and no hint of which ones people
do. Ties used to fall back to word count and the alphabet, so "row" opened with
Inverted, Shotgun and Sled rows and "press" with Bent Press.

## Tiers

- **staple** - what the bare name means in most gyms, or on most programs.
- **common** - seen every week in an ordinary gym; the usual variants.
- **known** - a lifter would recognise it; not a first guess.
- **not listed** - rare, strongman, band and kettlebell variants. Still found,
  just after the others.

Hand-picked from general gym knowledge, not from LogChamp's own usage counts.
Your own logged lifts outrank any tier after a few sessions.

## Judgment calls

- Chains, bands, boards and "Bench Press - Powerlifting" are left out on
  purpose: they are what crowded out the plain lift.
- Both the bar and the rope pushdown are staples: gyms are split on it.
- "Butterfly" is a staple because it is this catalog's name for the pec deck.
- The lifts we added (Dec 22, 2026) are tiered like the rest: Bulgarian split
  squat is a staple, the machine and single-arm / single-leg versions people
  logged as custom exercises are common, the others known. The 48 everyday lifts
  after them are common or known by the same reading; none is a staple.
- "Standing Low-Pulley Deltoid Raise" is common: it is the cable lateral raise.
