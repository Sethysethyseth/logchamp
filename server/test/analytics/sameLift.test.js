const { loadCatalog } = require("../../src/analytics");
const { sameLift } = require("../../src/analytics/sameLift");

const catalog = loadCatalog();
const same = (name, own = [], opts) => sameLift(catalog, own, name, opts)?.name ?? null;

describe("sameLift", () => {
  test.each([
    ["Press Bench Dumbbell", "Dumbbell Bench Press"],
    ["Incline DB press", "Incline Dumbbell Press"],
    ["single arm dumbbell rows", "One-Arm Dumbbell Row"],
    ["Hack Squat Machine", "Hack Squat"],
    ["Barbell Romanian Deadlift", "Romanian Deadlift"],
    ["chest press machine", "Machine Bench Press"],
    ["Cable Lateral Raise", "Standing Low-Pulley Deltoid Raise"],
    ["Quad Extensions", "Leg Extensions"],
  ])("%s is %s", (typed, lift) => {
    expect(same(typed)).toBe(lift);
  });

  test.each(["Paused Hack Squat", "Barbel Bench Press", "Bench Press 2", "Zercher Carry Up Stairs", "press", "", "!!!"])(
    "%s is not a lift we have",
    (typed) => {
      expect(same(typed)).toBeNull();
    }
  );

  test("the same words in another order can be another lift", () => {
    expect(same("low to high cable fly")).not.toBe(same("high to low cable fly"));
    expect(same("cable fly high low")).toBeNull();
  });

  test("every catalog lift is found by its own name", () => {
    const missed = [...catalog.byNormalizedName.values()]
      .filter((e) => ["strength", "powerlifting", "strongman", "olympic weightlifting"].includes(e.category))
      .filter((e) => !same(e.name));
    expect(missed.map((e) => e.name)).toEqual([]);
  });

  test("the user's own exercises count, but not the one being edited", () => {
    const own = [
      { id: 1, name: "Zercher Stair Carry" },
      { id: 2, name: "Hack Squat Machine" },
    ];
    expect(sameLift(catalog, own, "stair carry zercher")).toEqual({
      name: "Zercher Stair Carry",
      exerciseId: null,
      userExerciseId: 1,
    });
    // An old duplicate can still be respelled, but not renamed onto another lift.
    expect(same("Machine Hack Squat", own, { excludeId: 2 })).toBeNull();
    expect(same("Zercher stair carries", own, { excludeId: 1 })).toBeNull();
    expect(same("Incline DB Press", own, { excludeId: 2 })).toBe("Incline Dumbbell Press");
  });
});
