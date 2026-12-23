const fs = require("fs");
const path = require("path");
const { loadCatalog, resolveExercise, searchCatalog } = require("../../src/analytics");
const { buildUserExerciseIndex } = require("../../src/analytics/userExercises");
const { stampExerciseIdentity } = require("../../src/lib/exerciseIdentity");
const upstream = require("../../data/exercises.json");
const added = require("../../data/exercises-added.json");

const catalog = loadCatalog();
const migrationsDir = path.join(__dirname, "..", "..", "prisma", "migrations");

describe("lifts we added to the catalog", () => {
  test("each one has its database row in a migration", () => {
    const sql = fs
      .readdirSync(migrationsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => fs.readFileSync(path.join(migrationsDir, d.name, "migration.sql"), "utf8"))
      .join("\n");
    expect(added.filter((e) => !sql.includes(`('${e.id}', '${e.name}'`)).map((e) => e.id)).toEqual([]);
  });

  test("none repeats an upstream id or name, and all use known muscles", () => {
    const ids = new Set(upstream.map((e) => e.id));
    const muscles = new Set(upstream.flatMap((e) => [...e.primaryMuscles, ...e.secondaryMuscles]));
    for (const e of added) {
      expect(ids.has(e.id)).toBe(false);
      expect(resolveExercise({ exerciseName: e.name }).catalogEntry.id).toBe(e.id);
      expect([...e.primaryMuscles, ...e.secondaryMuscles].filter((m) => !muscles.has(m))).toEqual([]);
    }
  });

  test.each([
    ["belt squat", "Belt Squat"],
    ["bulgarian split", "Bulgarian Split Squat"],
    ["chest supported row", "Chest Supported Row"],
    ["single leg press", "Single-Leg Press"],
    ["single leg ham curl", "Single-Leg Curl"],
    ["single leg calve raise", "Single-Leg Calf Raise"],
    ["single leg hyper extension", "Single-Leg Back Extension"],
    ["dumbbell bayesian curls", null],
    ["bayesian curls", "Bayesian Curl"],
    ["assisted dips", "Assisted Dip"],
    ["lat pullover", "Lat Pullover"],
    ["plate loaded lat pulldown", "Plate-Loaded Lat Pulldown"],
    ["triceps single arm pushdown", "Single-Arm Triceps Pushdown"],
    ["tricep single arm pushdown", "Single-Arm Triceps Pushdown"],
    ["dumbbell rdl", "Dumbbell Romanian Deadlift"],
    ["lateral raise machine", "Machine Lateral Raise"],
    ["split squat", "Bulgarian Split Squat"],
    ["assisted pull up machine", "Assisted Pull-Up"],
    ["weighted dips", "Weighted Dip"],
    ["single leg rdl", "Single-Leg Romanian Deadlift"],
    ["kettlebell swings", "Kettlebell Swing"],
    ["hip thrust machine", "Machine Hip Thrust"],
    ["ssb squat", "Safety Bar Squat"],
    ["tib raise", "Tibialis Raise"],
    ["neutral grip pull ups", "Neutral Grip Pull-Up"],
    ["cable lateral raise", "Standing Low-Pulley Deltoid Raise"],
    ["landmine row", "Bent Over Two-Arm Long Bar Row"],
    ["v ups", "Jackknife Sit-Up"],
    ["reverse grip bench", "Reverse Triceps Bench Press"],
  ])("search: %s -> %s", (query, name) => {
    const found = searchCatalog(catalog, new Map(), query, { limit: 1 });
    expect(found.fuzzy ? null : (found.results[0]?.name ?? null)).toBe(name);
  });

  describe("someone who already made their own", () => {
    const mine = [
      { id: 7, name: "Belt Squat", normalizedName: "belt squat", muscles: { glutes: "primary" } },
      { id: 8, name: "Assisted dips", normalizedName: "assisted dips", muscles: { chest: "primary" } },
      { id: 9, name: "Bench Press", normalizedName: "bench press", muscles: { chest: "primary" } },
    ];

    test("keeps it, for old rows and new ones, plural or not", () => {
      const index = buildUserExerciseIndex(mine);
      expect(resolveExercise({ exerciseName: "belt squat" }, catalog, index).userExercise.id).toBe(7);
      expect(resolveExercise({ exerciseName: "Assisted Dips" }, catalog, index).userExercise.id).toBe(8);
      expect(stampExerciseIdentity("Belt Squat", mine)).toEqual({ exerciseId: null, userExerciseId: 7 });
    });

    test("anyone else gets the catalog lift", () => {
      expect(stampExerciseIdentity("Belt Squat", [])).toEqual({ exerciseId: "Belt_Squat", userExerciseId: null });
    });

    test("picking the catalog lift on purpose still uses it", () => {
      const index = buildUserExerciseIndex(mine);
      expect(resolveExercise({ exerciseName: "Belt Squat", exerciseId: "Belt_Squat" }, catalog, index).catalogEntry.id).toBe("Belt_Squat");
    });

    test("upstream lifts still win over a custom of the same name", () => {
      const index = buildUserExerciseIndex(mine);
      expect(resolveExercise({ exerciseName: "bench press" }, catalog, index).catalogEntry.id).toBe("Barbell_Bench_Press_-_Medium_Grip");
    });
  });
});
