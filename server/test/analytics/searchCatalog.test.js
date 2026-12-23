const { loadCatalog, searchCatalog, normalizeExerciseName } = require("../../src/analytics");
const { buildUserExerciseIndex } = require("../../src/analytics/userExercises");

function makeCatalog(entries, aliases = []) {
  const byId = new Map();
  const byNormalizedName = new Map();
  const byAlias = new Map();

  for (const entry of entries) {
    byId.set(entry.id, entry);
    byNormalizedName.set(normalizeExerciseName(entry.name), entry);
  }

  for (const [aliasKey, targetId] of aliases) {
    byAlias.set(aliasKey, byId.get(targetId));
  }

  return { byId, byNormalizedName, byAlias, muscleWeights: {} };
}

function namesOf(payload) {
  return payload.results.map((row) => row.name);
}

describe("searchCatalog", () => {
  test("exact beats whole-word / prefix / substring on name", () => {
    const catalog = makeCatalog([
      {
        id: "exact",
        name: "Bench Press",
        category: "strength",
        primaryMuscles: ["chest"],
        equipment: "barbell",
      },
      {
        id: "prefix",
        name: "Bench Press Incline",
        category: "strength",
        primaryMuscles: ["chest"],
        equipment: "barbell",
      },
      {
        id: "substring",
        name: "Old Bench Press Variation",
        category: "strength",
        primaryMuscles: ["chest"],
        equipment: "barbell",
      },
    ]);

    const { results } = searchCatalog(catalog, new Map(), "bench press", { limit: 10 });

    expect(results.map((row) => row.exerciseId)).toEqual([
      "exact",
      "prefix",
      "substring",
    ]);
  });

  test("userExercise rows rank before catalog rows within the same match rank", () => {
    const catalog = makeCatalog([
      {
        id: "catalog-row",
        name: "Cable Fly",
        category: "strength",
        primaryMuscles: ["chest"],
        equipment: "cable",
      },
    ]);
    const userIndex = buildUserExerciseIndex([
      {
        id: 42,
        name: "Cable Fly Custom",
        normalizedName: "cable fly custom",
        muscles: { chest: "primary" },
      },
    ]);

    const { results } = searchCatalog(catalog, userIndex, "cable", { limit: 10 });

    expect(results[0]).toMatchObject({
      source: "userExercise",
      userExerciseId: 42,
      name: "Cable Fly Custom",
    });
    expect(results[1]).toMatchObject({
      source: "catalog",
      exerciseId: "catalog-row",
      name: "Cable Fly",
    });
  });

  test("alias query returns the canonical catalog entry with matchedAlias set", () => {
    const catalog = loadCatalog();
    const { results } = searchCatalog(catalog, new Map(), "skullcrushers", { limit: 5 });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0]).toMatchObject({
      source: "catalog",
      exerciseId: "EZ-Bar_Skullcrusher",
      name: "EZ-Bar Skullcrusher",
      matchedAlias: "skullcrusher",
    });
  });

  test("stretching-category catalog entries are excluded", () => {
    const catalog = loadCatalog();
    const stretchingEntry = Array.from(catalog.byId.values()).find(
      (entry) => entry.category === "stretching"
    );
    expect(stretchingEntry).toBeDefined();

    const fragment = stretchingEntry.name.slice(0, 6).toLowerCase();
    const { results } = searchCatalog(catalog, new Map(), fragment, { limit: 25 });

    expect(results.every((row) => row.source !== "catalog" || row.exerciseId !== stretchingEntry.id)).toBe(
      true
    );
  });

  test("catalog row returns secondaryMuscles verbatim when present", () => {
    const catalog = makeCatalog([
      {
        id: "bench-press-powerlifting",
        name: "Bench Press - Powerlifting",
        category: "powerlifting",
        primaryMuscles: ["triceps"],
        secondaryMuscles: ["chest", "forearms", "lats", "shoulders"],
        equipment: "barbell",
      },
    ]);

    const { results } = searchCatalog(catalog, new Map(), "bench press", { limit: 5 });

    expect(results[0]).toMatchObject({
      source: "catalog",
      exerciseId: "bench-press-powerlifting",
      primaryMuscles: ["triceps"],
      secondaryMuscles: ["chest", "forearms", "lats", "shoulders"],
    });
  });

  test("catalog row with no secondary muscles returns secondaryMuscles: []", () => {
    const catalog = makeCatalog([
      {
        id: "no-secondary",
        name: "Cable Fly",
        category: "strength",
        primaryMuscles: ["chest"],
        equipment: "cable",
      },
    ]);

    const { results } = searchCatalog(catalog, new Map(), "cable fly", { limit: 5 });

    expect(results[0].secondaryMuscles).toEqual([]);
  });

  test("userExercise row derives secondaryMuscles from muscles map", () => {
    const userIndex = buildUserExerciseIndex([
      {
        id: 7,
        name: "Custom Press",
        normalizedName: "custom press",
        muscles: { chest: "primary", triceps: "secondary", shoulders: "secondary" },
      },
    ]);

    const { results } = searchCatalog(makeCatalog([]), userIndex, "custom press", { limit: 5 });

    expect(results[0]).toMatchObject({
      source: "userExercise",
      userExerciseId: 7,
      primaryMuscles: ["chest"],
      secondaryMuscles: ["shoulders", "triceps"],
    });
  });

  test("respects limit", () => {
    const catalog = makeCatalog(
      Array.from({ length: 12 }, (_, index) => ({
        id: `lift-${index}`,
        name: `Strength Move ${index}`,
        category: "strength",
        primaryMuscles: ["chest"],
        equipment: "barbell",
      }))
    );

    const { results, total, hasMore } = searchCatalog(catalog, new Map(), "strength", {
      limit: 4,
    });
    expect(results).toHaveLength(4);
    expect(total).toBe(12);
    expect(hasMore).toBe(true);
  });

  test('press ranks whole-word matches ahead of substring-only, with Leg/Seated DB/DB Bench Press in first 40', () => {
    const catalog = loadCatalog();
    const { results } = searchCatalog(catalog, new Map(), "press", { limit: 40 });
    const names = namesOf({ results });

    const wordPress = (name) =>
      normalizeExerciseName(name)
        .split(/\s+/)
        .some((w) => w === "press" || w === "presses");

    let sawSubstringOnly = false;
    for (const name of names) {
      if (!wordPress(name)) {
        sawSubstringOnly = true;
      } else if (sawSubstringOnly) {
        throw new Error(`whole-word "${name}" appeared after a substring-only hit`);
      }
    }

    expect(names).toEqual(expect.arrayContaining([
      "Leg Press",
      "Seated Dumbbell Press",
      "Dumbbell Bench Press",
    ]));
  });

  test('curl returns key curls; "dumbbell curl" ranks Dumbbell Bicep Curl first via alias', () => {
    const catalog = loadCatalog();
    const curl = searchCatalog(catalog, new Map(), "curl", { limit: 40 });
    const curlNames = namesOf(curl);
    expect(curlNames).toEqual(
      expect.arrayContaining(["Dumbbell Bicep Curl", "Alternate Hammer Curl"])
    );

    const dbCurl = searchCatalog(catalog, new Map(), "dumbbell curl", { limit: 40 });
    expect(dbCurl.results[0].name).toBe("Dumbbell Bicep Curl");
  });

  test('"seated row" returns Seated Cable Rows in the top 5 (all-words, any order)', () => {
    const catalog = loadCatalog();
    const { results } = searchCatalog(catalog, new Map(), "seated row", { limit: 40 });
    const top5 = results.slice(0, 5).map((r) => r.name);
    expect(top5).toContain("Seated Cable Rows");
  });

  test("limit 50 is honoured and hasMore is true when more matches exist", () => {
    const catalog = loadCatalog();
    const payload = searchCatalog(catalog, new Map(), "press", { limit: 50 });
    expect(payload.results.length).toBeLessThanOrEqual(50);
    expect(payload.total).toBeGreaterThan(50);
    expect(payload.hasMore).toBe(true);

    const exact = searchCatalog(catalog, new Map(), "leg press", { limit: 50 });
    expect(exact.hasMore).toBe(false);
    expect(exact.total).toBe(exact.results.length);
  });

  test("usage tier: used whole-word presses beat unused short names for press", () => {
    const catalog = loadCatalog();
    const usageByKey = new Map([
      ["catalog:Barbell_Bench_Press_-_Medium_Grip", 5],
      ["catalog:Seated_Dumbbell_Press", 2],
    ]);
    const { results } = searchCatalog(catalog, new Map(), "press", {
      limit: 40,
      usageByKey,
    });
    const names = namesOf({ results });

    expect(names[0]).toBe("Barbell Bench Press - Medium Grip");
    expect(names.slice(0, 3)).toContain("Seated Dumbbell Press");
  });

  describe("the plain lift comes first with no history", () => {
    const catalog = loadCatalog();
    const first = (q, options) => searchCatalog(catalog, new Map(), q, { limit: 5, ...options }).results[0]?.name;

    test.each([
      ["bench press", "Barbell Bench Press - Medium Grip"],
      ["bench", "Barbell Bench Press - Medium Grip"],
      ["t bar", "T-Bar Row with Handle"],
      ["incline bench", "Barbell Incline Bench Press - Medium Grip"],
      ["squat", "Barbell Squat"],
      ["deadlift", "Barbell Deadlift"],
      ["curl", "Barbell Curl"],
      ["pull up", "Pullups"],
      ["pull u", "Pullups"],
      ["push-ups", "Pushups"],
      ["shrug", "Barbell Shrug"],
      ["calf raise", "Standing Calf Raises"],
      ["leg curl", "Lying Leg Curls"],
    ])("%s -> %s", (query, name) => {
      expect(first(query)).toBe(name);
    });

    test("press offers the everyday presses, not the rare short names", () => {
      const names = namesOf(searchCatalog(catalog, new Map(), "press", { limit: 5 }));
      expect(names).toEqual(expect.arrayContaining(["Leg Press", "Barbell Bench Press - Medium Grip", "Dumbbell Bench Press"]));
      expect(names).not.toContain("Bent Press");
    });

    test("row offers the three everyday rows before any sled or suspended row", () => {
      const names = namesOf(searchCatalog(catalog, new Map(), "row", { limit: 3 }));
      expect(names.sort()).toEqual(["Bent Over Barbell Row", "One-Arm Dumbbell Row", "Seated Cable Rows"]);
    });
  });

  describe("spelling, spacing and shorthand", () => {
    const catalog = loadCatalog();
    const search = (q) => searchCatalog(catalog, new Map(), q, { limit: 5 });

    test.each([
      ["pullup", "pull up"],
      ["dead lift", "deadlift"],
      ["latpulldown", "lat pulldown"],
      ["benchpress", "bench press"],
      ["bb row", "barbell row"],
      ["db curls", "dumbbell curl"],
      ["cable flyes", "cable fly"],
    ])("%s finds what %s finds", (typed, plain) => {
      expect(namesOf(search(typed))).toEqual(namesOf(search(plain)));
      expect(search(typed).fuzzy).toBe(false);
    });

    test("bb means barbell, never the middle of dumbbell", () => {
      expect(namesOf(search("bb row")).some((n) => /dumbbell/i.test(n))).toBe(false);
    });

    test("equipment counts even when the name leaves it out", () => {
      expect(namesOf(search("dumbbell hammer curl"))).toContain("Hammer Curls");
      expect(namesOf(search("barbell rdl"))[0]).toBe("Romanian Deadlift");
    });

    test.each([
      ["dumbel press", "Dumbbell Bench Press"],
      ["romainian deadlift", "Romanian Deadlift"],
      ["sqaut", "Barbell Squat"],
    ])("typo %s is a guess, marked fuzzy", (typed, name) => {
      const payload = search(typed);
      expect(payload.results[0].name).toBe(name);
      expect(payload.fuzzy).toBe(true);
    });

    test.each([
      ["bech press", "Barbell Bench Press - Medium Grip"],
      ["bicep crul", "Barbell Curl"],
      ["abducter", "Thigh Abductor"],
    ])("a short typo is read as an everyday word: %s", (typed, name) => {
      expect(search(typed)).toMatchObject({ fuzzy: true, results: expect.arrayContaining([expect.objectContaining({ name })]) });
    });

    test.each([
      ["the bench press", "Barbell Bench Press - Medium Grip"],
      ["curls with dumbbells", "Dumbbell Bicep Curl"],
      ["squats on smith machine", "Smith Machine Squat"],
      ["alternating bicep curls", "Dumbbell Alternate Bicep Curl"],
      ["press ups", "Pushups"],
      ["tbar row", "T-Bar Row with Handle"],
      ["resistance band squat", "Squat with Bands"],
    ])("glue words and spellings do not matter: %s", (typed, name) => {
      expect(search(typed).results[0].name).toBe(name);
      expect(search(typed).fuzzy).toBe(false);
    });

    test("a lift the catalog lacks is not guessed into another one", () => {
      for (const q of ["meadows row", "jefferson curl", "tibialis raise", "copenhagen plank", "kroc row", "dragon flag"]) {
        expect(search(q).results).toEqual([]);
      }
    });
  });

  describe("other names for a lift", () => {
    const catalog = loadCatalog();
    const first = (q) => searchCatalog(catalog, new Map(), q, { limit: 5 }).results[0]?.name;

    /* Typed by real people who then had to make a custom exercise. */
    test.each([
      ["hip abductor", "Thigh Abductor"],
      ["hip abductions", "Thigh Abductor"],
      ["hip adduction machine", "Thigh Adductor"],
      ["peck deck", "Butterfly"],
      ["peck fly", "Butterfly"],
      ["quad extensions", "Leg Extensions"],
      ["single quad extension", "Single-Leg Leg Extension"],
      ["seated hamstring curl", "Seated Leg Curl"],
      ["sitting hamstring curls", "Seated Leg Curl"],
      ["laying leg curl", "Lying Leg Curls"],
      ["sitting calf raises", "Seated Calf Raise"],
      ["single arm lat pulldown", "One Arm Lat Pulldown"],
      ["single arm lat raise", "One-Arm Side Laterals"],
      ["single arm cable biceps curl", "Standing One-Arm Cable Curl"],
      ["hammer strength shoulder press", "Leverage Shoulder Press"],
      ["incline bench fly", "Incline Dumbbell Flyes"],
      ["skullcrusher dumbbell", "Lying Dumbbell Tricep Extension"],
      ["hyper extension", "Hyperextensions (Back Extensions)"],
      ["one arm row", "One-Arm Dumbbell Row"],
      ["single arm row", "One-Arm Dumbbell Row"],
      ["singl", "One-Arm Dumbbell Row"],
    ])("%s -> %s", (query, name) => {
      expect(first(query)).toBe(name);
    });

    test("they help search only: the resolver does not know them", () => {
      const { resolveExercise } = require("../../src/analytics");
      expect(resolveExercise({ exerciseName: "hip abductor" }).resolved).toBe(false);
      expect(resolveExercise({ exerciseName: "peck deck" }).resolved).toBe(false);
    });

    test("every term belongs to a real lift and to one lift only", () => {
      const entries = Object.entries(require("../../data/exercise-search-terms.json"));
      expect(entries.filter(([id]) => !catalog.byId.has(id))).toEqual([]);
      const terms = entries.flatMap(([, list]) => list);
      expect(new Set(terms).size).toBe(terms.length);
      expect(terms.filter((t) => catalog.byAlias.has(t) || catalog.byNormalizedName.has(t))).toEqual([]);
    });
  });

  describe("a word too many", () => {
    const catalog = loadCatalog();
    const search = (q) => searchCatalog(catalog, new Map(), q, { limit: 5 });

    test.each([
      ["seated hammer curl", "Hammer Curls"],
      ["seated leg press", "Leg Press"],
      ["45 degree leg press", "Leg Press"],
      ["wide grip cable row", "Seated Cable Rows"],
      ["rope face pull", "Face Pull"],
      ["paused squat", "Barbell Squat"],
    ])("%s offers %s, as a guess", (query, name) => {
      expect(search(query).results[0].name).toBe(name);
      expect(search(query).fuzzy).toBe(true);
    });

    test("one odd lift by that name does not hide the plain one", () => {
      const { results, fuzzy } = search("weighted dips");
      expect(results[0].name).toBe("Weighted Bench Dip");
      expect(namesOf({ results })).toContain("Dips - Triceps Version");
      expect(fuzzy).toBe(false);
    });
  });

  describe("muscles", () => {
    const catalog = loadCatalog();

    test.each([
      ["abs", "abdominals"],
      ["traps", "traps"],
      ["quads", "quadriceps"],
      ["glutes", "glutes"],
      ["chest", "chest"],
    ])("%s lists lifts for it", (query, muscle) => {
      const { results, fuzzy } = searchCatalog(catalog, new Map(), query, { limit: 3 });
      expect(results.map((r) => r.primaryMuscles[0])).toEqual([muscle, muscle, muscle]);
      expect(fuzzy).toBe(true); // needs a tap: Enter must not turn "abs" into a plank
    });

    test("back is pulling, not the back squat", () => {
      const names = namesOf(searchCatalog(catalog, new Map(), "back", { limit: 5 }));
      expect(names).toContain("Pullups");
      expect(names).not.toContain("Barbell Squat");
    });
  });

  describe("your own lifts", () => {
    const catalog = loadCatalog();

    test("the variant you log beats what the short name usually means", () => {
      const usageByKey = new Map([["catalog:Dumbbell_Bicep_Curl", 8]]);
      expect(searchCatalog(catalog, new Map(), "curl", { usageByKey }).results[0].name).toBe("Dumbbell Bicep Curl");
    });

    test("one old log does not push the plain lift down", () => {
      const usageByKey = new Map([["catalog:Barbell_Guillotine_Bench_Press", 0.3]]);
      expect(searchCatalog(catalog, new Map(), "bench press", { usageByKey }).results[0].name).toBe(
        "Barbell Bench Press - Medium Grip"
      );
    });

    test("typing a full name wins over your habits", () => {
      const usageByKey = new Map([["catalog:Narrow_Stance_Leg_Press", 200]]);
      expect(searchCatalog(catalog, new Map(), "leg press", { usageByKey }).results[0].name).toBe("Leg Press");
    });
  });

  test("popularity list names real lifts, each once", () => {
    const catalog = loadCatalog();
    const ids = Object.values(require("../../data/exercise-popularity.json")).flat();
    expect(ids.filter((id) => !catalog.byId.has(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
