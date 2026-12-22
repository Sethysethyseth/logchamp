const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as arenaPick.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/liftGear.js"), "utf8");
const { gearFor, boardName } = new Function(`${src.replace(/^export /gm, "")}\nreturn { gearFor, boardName };`)();

const catalog = [
  ...require("../../data/exercises.json"),
  ...require("../../data/exercises-added.json"),
];
const names = new Set(catalog.map((e) => e.name));

/* Names taken from the catalog. */
const KINDS = {
  db: [
    "Dumbbell Bench Press", "Incline Dumbbell Press", "Dumbbell Squat", "Hammer Curls", "Goblet Squat",
    "Side Lateral Raise", "Concentration Curls",
  ],
  bench: [
    "Barbell Bench Press - Medium Grip", "Close-Grip Barbell Bench Press", "Bench Press - Powerlifting", "Board Press",
  ],
  incline: ["Barbell Incline Bench Press - Medium Grip"],
  decline: ["Decline Barbell Bench Press", "Wide-Grip Decline Barbell Bench Press"],
  rack: [
    "Barbell Squat", "Barbell Full Squat", "Front Barbell Squat", "Barbell Lunge", "Barbell Step Ups", "Good Morning",
    "Standing Barbell Calf Raise", "Zercher Squats",
  ],
  stand: [
    "Standing Military Press", "Barbell Shoulder Press", "Seated Barbell Military Press", "Push Press",
    "Standing Barbell Press Behind Neck",
  ],
  belt: ["Pullups", "Chin-Up", "Weighted Pull Ups", "Dips - Triceps Version", "Parallel Bar Dip"],
  pulldown: [
    "Wide-Grip Lat Pulldown", "V-Bar Pulldown", "Triceps Pushdown", "Face Pull", "Kneeling High Pulley Row",
    "Cable Crossover",
  ],
  row: ["Seated Cable Rows", "Elevated Cable Rows"],
  floor: [
    "Barbell Deadlift", "Romanian Deadlift", "Bent Over Barbell Row", "Barbell Curl", "EZ-Bar Curl", "Barbell Shrug",
    "Barbell Hip Thrust", "Clean and Press", "Sumo Deadlift", "Upright Barbell Row", "Floor Press",
  ],
  peg: [
    "Leg Press", "Machine Bench Press", "Smith Machine Squat", "Cable Chest Press", "Leg Extensions",
    "Bodyweight Squat", "Bench Press - With Bands", "Dip Machine", "Plank",
  ],
};

describe("gearFor", () => {
  const cases = Object.entries(KINDS).flatMap(([kind, list]) => list.map((name) => [name, kind]));

  it("covers at least 40 catalog names", () => {
    expect(cases.length).toBeGreaterThanOrEqual(40);
    expect(cases.map(([name]) => name).filter((name) => !names.has(name))).toEqual([]);
  });

  it.each(cases)("%s -> %s", (name, kind) => expect(gearFor(name)).toBe(kind));

  it("ignores case, and takes names the catalog does not have", () => {
    expect(gearFor("BARBELL BENCH PRESS")).toBe("bench");
    expect(gearFor("barbell squat")).toBe("rack");
    expect(gearFor("Kettlebell Swing")).toBe("db");
    expect(gearFor("Overhead Press")).toBe("stand");
    expect(gearFor("")).toBe("peg");
    expect(gearFor(undefined)).toBe("peg");
  });

  /* The eleven lifts the preview draws; two of them are not spelled this way in the catalog. */
  it.each([
    ["Barbell Bench Press", "bench"], ["Barbell Squat", "rack"], ["Barbell Deadlift", "floor"],
    ["Bent Over Barbell Row", "floor"], ["Close-Grip Bench Press", "bench"], ["Romanian Deadlift", "floor"],
    ["Standing Military Press", "stand"], ["Incline Dumbbell Press", "db"], ["Pullups", "belt"],
    ["Seated Cable Rows", "row"], ["Wide-Grip Lat Pulldown", "pulldown"],
  ])("draws the preview's %s on %s", (name, kind) => expect(gearFor(name)).toBe(kind));

  it("gives every catalog name a kind", () => {
    const kinds = Object.keys(KINDS);
    expect(catalog.filter((e) => !kinds.includes(gearFor(e.name)))).toEqual([]);
  });
});

describe("boardName", () => {
  it.each([
    ["Barbell Bench Press", "BENCH"],
    ["Barbell Squat", "SQUAT"],
    ["Barbell Deadlift", "DEADLIFT"],
    ["Bent Over Barbell Row", "ROW"],
    ["Close-Grip Bench Press", "CG BENCH"],
    ["Romanian Deadlift", "RDL"],
    ["Standing Military Press", "PRESS"],
    ["Incline Dumbbell Press", "INC PRESS"],
    ["Pullups", "PULLUPS"],
    ["Seated Cable Rows", "CABLE ROW"],
    ["Wide-Grip Lat Pulldown", "PULLDOWN"],
  ])("uses the board's own name for %s", (name, led) => {
    expect(boardName(name)).toBe(led);
    expect(boardName(name.toUpperCase())).toBe(led);
  });

  it("drops filler words and cuts at a word", () => {
    expect(boardName("Barbell Curl")).toBe("CURL");
    expect(boardName("Barbell Incline Bench Press - Medium Grip")).toBe("INCLINE");
    expect(boardName("Dumbbell Bench Press")).toBe("BENCH");
    expect(boardName("Hyperextensions (Back Extensions)")).toBe("HYPEREXTE");
  });

  it("shortens long openers instead of cutting them off", () => {
    expect(boardName("Close-Grip Barbell Bench Press")).toBe("CG BENCH");
    expect(boardName("Wide-Grip Barbell Bench Press")).toBe("WG BENCH");
    expect(boardName("Single-Leg Leg Extension")).toBe("1-LEG LEG");
    expect(boardName("Stiff-Legged Barbell Deadlift")).toBe("STIFF");
    expect(boardName("Straight-Arm Pulldown")).toBe("PULLDOWN");
    expect(boardName("Alternating Floor Press")).toBe("FLOOR");
    expect(boardName(undefined)).toBe("");
  });

  it("never passes 9 characters, for any catalog name", () => {
    expect(catalog.map((e) => boardName(e.name)).filter((n) => !n || n.length > 9)).toEqual([]);
  });
});
