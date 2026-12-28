# Missing gear models (proposal, Dec 28, 2026)

**Status: waiting for Seth's picks. Nothing in the app changed.**
Page (private): https://claude.ai/artifact/SATWx4wUH6hzfHiYh8y3dn - 39 models drawn with the app's own renderer, today's
picture beside each, Keep / Skip, "Copy picks" to paste back.

- 19 must have (191 lifts), 20 nice to have (84 lifts). `assign.mjs` says which lift gets which model.
- Biggest wrong picture today: triceps pushdown, face pull and cable crunch are drawn as the lat pulldown.
- 22 lifts only need a name match fixed in `client/src/lib/liftGear.js` (Hanging Leg Raise, Cable Crossover, ...).
- No lift in the catalog yet, so a migration comes first: Swiss bar, lower back machine, standing hip machine, neck machine,
  cambered bar, Viking press, seated tib raise.
- Weakest drawings: rotary torso, lateral raise machine, seated dip machine, pendulum squat.

Files: `models.mjs` (the shapes), `assign.mjs`, `setup.mjs` (copies the app's `gear.js` with the new kinds in it),
`render.mjs`, `page.mjs`. Paths inside point at `/home/user/logchamp`.
