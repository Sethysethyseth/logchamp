const { loadCatalog } = require("../../src/analytics");
const { similarLift } = require("../../src/analytics/similarLift");

const catalog = loadCatalog();
const main = (name) => similarLift(catalog, name)?.primaryMuscles[0] ?? null;

describe("similarLift", () => {
  test.each([
    ["reverse belt squat", "quadriceps"],
    ["bulgarian split", "quadriceps"],
    ["assisted dips", "triceps"],
    ["dumbbell bayesian curls", "biceps"],
    ["single leg ham curl", "hamstrings"],
    ["plate loaded lat pulldown", "lats"],
    ["lateral raise machine", "shoulders"],
    ["supinated incline smith machine press", "chest"],
    ["megamass t bar row", "middle back"],
    ["hip abductor", "abductors"],
    ["front plank", "abdominals"],
    ["reverse plank", "abdominals"],
  ])("%s works %s", (name, muscle) => {
    expect(main(name)).toBe(muscle);
  });

  test("a name that could be anything gets no guess", () => {
    for (const name of ["cimerian horizontal press", "iso press", "fart press", "machine", "cable", "zzz", ""]) {
      expect([name, main(name)]).toEqual([name, null]);
    }
  });

  test("when it does guess an everyday lift it has never seen, it is usually right", () => {
    let right = 0;
    let wrong = 0;
    for (const id of catalog.popularity.keys()) {
      const entry = catalog.byId.get(id);
      const guess = similarLift(catalog, entry.name, { skipId: id });
      if (!guess) continue;
      if (guess.primaryMuscles[0] === entry.primaryMuscles[0]) right += 1;
      else wrong += 1;
    }
    expect(right / (right + wrong)).toBeGreaterThan(0.85);
    expect(right).toBeGreaterThan(140);
  });
});
