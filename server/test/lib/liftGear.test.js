const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as arenaPick.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/liftGear.js"), "utf8");
const { gearFor, boardName, customGearFor } = new Function(`${src.replace(/^export /gm, "")}\nreturn { gearFor, boardName, customGearFor };`)();

const catalog = [
  ...require("../../data/exercises.json"),
  ...require("../../data/exercises-added.json"),
];
const names = new Set(catalog.map((e) => e.name));

/* Names taken from the catalog. */
const KINDS = {
  db: [
    "Dumbbell Bench Press", "Incline Dumbbell Press", "Dumbbell Squat", "Hammer Curls", "Goblet Squat",
    "Side Lateral Raise", "Concentration Curls", "Hex Press", "Y Raise", "Lateral Lunge", "Curtsy Lunge",
    "Front Foot Elevated Split Squat", "Single-Leg Romanian Deadlift", "B-Stance Romanian Deadlift", "Suitcase Carry",
    "One Arm Dumbbell Preacher Curl", "Zottman Preacher Curl", "Iron Cross",
  ],
  bench: [
    "Barbell Bench Press - Medium Grip", "Close-Grip Barbell Bench Press", "Bench Press - Powerlifting", "Board Press",
    "Paused Bench Press",
  ],
  incline: ["Barbell Incline Bench Press - Medium Grip"],
  decline: ["Decline Barbell Bench Press", "Wide-Grip Decline Barbell Bench Press", "Decline Close-Grip Bench To Skull Crusher"],
  rack: [
    "Barbell Squat", "Barbell Full Squat", "Front Barbell Squat", "Barbell Lunge", "Barbell Step Ups", "Good Morning",
    "Standing Barbell Calf Raise", "Zercher Squats", "Barbell Reverse Lunge",
    "Inverted Row", "Squat with Bands", "Jerk Dip Squat",
  ],
  stand: [
    "Standing Military Press", "Barbell Shoulder Press", "Seated Barbell Military Press", "Push Press",
    "Standing Barbell Press Behind Neck", "Z Press",
  ],
  belt: ["Pullups", "Chin-Up", "Weighted Pull Ups", "Neutral Grip Pull-Up", "Dead Hang", "Toes to Bar", "Hanging Leg Raise", "Muscle Up", "Band Assisted Pull-Up"],
  hicable: [
    "Triceps Pushdown", "Triceps Pushdown - Rope Attachment", "Face Pull", "Cable Crunch", "Rope Crunch", "Straight-Arm Pulldown",
    "Kneeling High Pulley Row", "Kneeling Lat Pulldown",
  ],
  pulldown: [
    "Wide-Grip Lat Pulldown", "V-Bar Pulldown",
    "Underhand Cable Pulldowns", "Close-Grip Front Lat Pulldown",
  ],
  row: ["Seated Cable Rows", "Elevated Cable Rows"],
  floor: [
    "Barbell Deadlift", "Romanian Deadlift", "Bent Over Barbell Row", "Barbell Curl", "Barbell Shrug",
    "Clean and Press", "Sumo Deadlift", "Upright Barbell Row", "Floor Press", "Barbell Hack Squat", "Barbell Glute Bridge", "Rack Pull with Bands",
  ],
  smith: ["Smith Machine Squat", "Decline Smith Press", "Smith Machine Leg Press", "Smith Machine Calf Raise"],
  legpress: ["Leg Press", "Narrow Stance Leg Press", "Calf Press On The Leg Press Machine", "Single-Leg Press"],
  hack: ["Hack Squat", "Lying Machine Squat", "V-Squat", "Hack Squat Calf Raise"],
  legext: ["Leg Extensions", "Single-Leg Leg Extension"],
  legcurl: ["Lying Leg Curls", "Single-Leg Curl"],
  chest: ["Machine Bench Press", "Leverage Incline Chest Press"],
  shoulder: ["Leverage Shoulder Press", "Machine Shoulder (Military) Press"],
  calf: ["Standing Calf Raises", "Calf-Machine Shoulder Shrug"],
  cable: ["Cable Chest Press", "Pallof Press", "Standing Cable Wood Chop", "Cable Rear Delt Fly", "Seated Cable Fly", "Cross-Body Cable Triceps Extension", "Cable Crossover"],
  lowcable: ["Standing Biceps Cable Curl", "Upright Cable Row", "Pull Through", "Bayesian Curl", "Low Cable Crossover", "Cable Hip Abduction", "Cable Triceps Kickback"],
  mat: ["Bodyweight Squat", "Plank", "Pushups", "Crunches", "Single-Leg Calf Raise", "Cossack Squat", "Pistol Squat", "Sissy Squat", "Reverse Nordic Curl", "Side Bridge"],
  kettlebell: ["Kettlebell Swing", "One-Arm Kettlebell Row", "Alternating Floor Press", "Bent Press"],
  ezbar: ["EZ-Bar Curl", "EZ-Bar Skullcrusher", "Lying Triceps Press"],
  trapbar: ["Trap Bar Deadlift", "Rickshaw Carry"],
  safetybar: ["Safety Bar Squat"],
  landmine: ["T-Bar Row with Handle", "Landmine Press", "Meadows Row"],
  farmers: ["Farmer's Walk"],
  dips: ["Dips - Triceps Version", "Parallel Bar Dip", "Weighted Dip"],
  assisted: ["Assisted Pull-Up", "Assisted Dip"],
  preacher: ["Preacher Curl", "Spider Curl"],
  hipthrust: ["Barbell Hip Thrust", "Single-Leg Hip Thrust"],
  flatbench: ["Bench Dips", "Incline Push-Up", "Decline Push-Up", "Copenhagen Plank"],
  situp: ["Decline Sit-Up", "Decline Crunch"],
  backext: ["Hyperextensions (Back Extensions)", "Single-Leg Back Extension"],
  ghd: ["Glute Ham Raise", "Nordic Curl"],
  reversehyper: ["Reverse Hyperextension"],
  band: ["Bench Press - With Bands", "Seated Band Hamstring Curl", "Band Pull Apart", "Monster Walk"],
  straps: ["Ring Dips", "Suspended Row", "Inverted Row with Straps"],
  exball: ["Ball Leg Curl", "Physioball Hip Bridge"],
  abwheel: ["Ab Roller"],
  sled: ["Sled Push"],
  pecdeck: ["Butterfly", "Reverse Machine Flyes"],
  latraise: ["Machine Lateral Raise"],
  csrow: ["Chest Supported Row", "Leverage High Row", "Lying T-Bar Row"],
  pullover: ["Lat Pullover"],
  armmachine: ["Machine Bicep Curl", "Machine Triceps Extension"],
  dipmachine: ["Dip Machine"],
  shrug: ["Leverage Shrug", "Leverage Deadlift"],
  beltsquat: ["Belt Squat"],
  pendulum: ["Pendulum Squat"],
  thrustmachine: ["Machine Hip Thrust"],
  hips: ["Thigh Abductor", "Thigh Adductor"],
  kickback: ["Machine Glute Kickback"],
  seatedcurl: ["Seated Leg Curl"],
  standcurl: ["Standing Leg Curl"],
  seatedcalf: ["Seated Calf Raise"],
  abcrunch: ["Ab Crunch Machine"],
  rotary: ["Rotary Torso"],
  peg: ["Atlas Stones", "Tire Flip", "Svend Press", "Front Plate Raise", "Plyo Push-up", "Adductor"],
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
    expect(gearFor("Kettlebell Swing")).toBe("kettlebell");
    expect(gearFor("Overhead Press")).toBe("stand");
    expect(gearFor("")).toBe("peg");
    expect(gearFor(undefined)).toBe("peg");
  });

  it("knows machines by the names people type", () => {
    expect(gearFor("pec deck")).toBe("pecdeck");
    expect(gearFor("Chest Press")).toBe("chest");
    expect(gearFor("Hamstring Curl")).toBe("legcurl");
    expect(gearFor("Smith Bench")).toBe("smith");
    expect(gearFor("Barbell Hack Squat")).toBe("floor");
    expect(gearFor("hip abduction machine")).toBe("hips");
    expect(gearFor("Swiss Bar Bench Press")).toBe("bench");
    expect(gearFor("Cambered Bar Squat")).toBe("rack");
  });

  it("only names gear the arena can draw", () => {
    const read = (file) => fs.readFileSync(path.join(__dirname, "../../../client/src/components/arena/room", file), "utf8");
    const [gear, more] = [read("gear.js"), read("gearMore.js")];
    const table = (text, name) => text.split(`const ${name} = {`)[1].split("\n};")[0];
    for (const name of ["GEAR", "STAND", "ICON_CAMS"]) {
      const body = table(gear, name) + table(more, `${name}_MORE`);
      expect(Object.keys(KINDS).filter((kind) => !new RegExp(`\\b${kind}: `).test(body))).toEqual([]);
    }
  });

  /* The eleven lifts the preview draws; two of them are not spelled this way in the catalog. */
  it.each([
    ["Barbell Bench Press", "bench"], ["Barbell Squat", "rack"], ["Barbell Deadlift", "floor"],
    ["Bent Over Barbell Row", "floor"], ["Close-Grip Bench Press", "bench"], ["Romanian Deadlift", "floor"],
    ["Standing Military Press", "stand"], ["Incline Dumbbell Press", "db"], ["Pullups", "belt"],
    ["Seated Cable Rows", "row"], ["Wide-Grip Lat Pulldown", "pulldown"], ["band pushdown", "band"],
  ])("draws the preview's %s on %s", (name, kind) => expect(gearFor(name)).toBe(kind));

  it("gives every catalog name a kind", () => {
    const kinds = Object.keys(KINDS);
    expect(catalog.filter((e) => !kinds.includes(gearFor(e.name)))).toEqual([]);
  });
});

describe("customGearFor", () => {
  const { loadCatalog } = require("../../src/analytics");
  const { similarName } = require("../../src/analytics/similarLift");
  const gear = (name) => customGearFor({ name, like: similarName(loadCatalog(), name) });

  it.each([
    // the closest known lift decides
    ["eagle row", "row"], ["pec fly", "pecdeck"], ["incline curl", "db"], ["single leg ham curl", "legcurl"],
    ["rear delt machine", "pecdeck"], ["overhead tricep extension", "lowcable"], ["flat press", "bench"], ["strict curl", "floor"],
    // the name says it, whatever it is close to
    ["dumbbell bayesian curls", "db"], ["megamass t bar row", "landmine"], ["landmine row", "landmine"], ["cable fly", "cable"],
    ["supinated incline smith machine press", "smith"],
    // a machine never turns into a barbell, and no idea is the plain peg
    ["hip thrust machine", "thrustmachine"], ["good girl machine", "peg"], ["hammer strength row", "csrow"],
    ["Dumbbell Hip Thrust", "db"], ["Dumbbell Seated One-Leg Calf Raise", "db"], ["Barbell Seated Calf Raise", "rack"],
    ["seated calf raise machine", "seatedcalf"], ["iso press", "peg"], ["fart press", "peg"],
  ])("%s -> %s", (name, kind) => expect(gear(name)).toBe(kind));
});

describe("gear kinds", () => {
  const client = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/gearKinds.js"), "utf8");
  const offered = new Function(`${client.replace(/^export /gm, "")}\nreturn GEAR_KINDS;`)().map(([kind]) => kind);

  it("are the same in the picker, the server and the arena", () => {
    expect(offered).toEqual(require("../../src/lib/gearKinds").GEAR_KINDS);
    expect([...offered].sort()).toEqual(Object.keys(KINDS).sort());
  });
});

describe("boardName", () => {
  it.each([
    ["Belt Squat", "BELT SQ"], ["Chest Supported Row", "CHEST ROW"], ["Hyperextensions (Back Extensions)", "BACK EXT"],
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
    expect(boardName("Hyperextensions")).toBe("HYPEREXTE");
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
