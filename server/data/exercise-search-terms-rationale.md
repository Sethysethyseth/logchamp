# Exercise Search Terms Rationale

`exercise-search-terms.json` lists other names people type for a lift the
catalog calls something else. SEARCH ONLY: it helps a lift show up, and the
lifter still taps it. Since Dec 28, 2026 a term also stops a custom exercise of
that name from being made (`sameLift.js`). It never decides what a typed name counts toward; that is
`exercise-aliases.json`, which has stricter rules. Change this file in the same
commit as the JSON. OK'd by Seth, Dec 22, 2026.

## Where the terms come from

Dec 22, 2026: 26 of the 53 custom exercises on prod were lifts the catalog
already had under another name ("quad extensions", "hip abductor", "peck deck").
The rest are common gym names for the same movement.

A second pass the same day graded search on 428 typed queries and 148 more it
had not seen. The terms it added are abbreviations (cgbp, bss, ghr, tgu), app names
("iso lateral", "chest supported") and nicknames (lat prayer, prowler, french press).

## Rules

- Same movement and same equipment, or it does not belong here.
- Single words that always mean the same ("single" / "one", "laying" / "lying",
  "sitting" / "seated") live in `SAME_WORD` in
  `server/src/analytics/searchWords.js`, not here.
- Write the term with the word search uses: "one arm", not "single arm".
- "Hammer Strength" and "plate loaded" mean the catalog's "Leverage" machines.
- A name shared by two lifts goes to the common one ("reverse lunge" is the
  dumbbell one).

## Lifts we already had (Dec 22, 2026)

Five names on the missing-lifts list turned out to be catalog lifts, by their
instructions, so they are terms and not new lifts: cable lateral raise, landmine
row, V-up, reverse grip bench press, wrist extension. Not aliases: an alias to an
upstream lift would beat a custom exercise of that name and move its history.
