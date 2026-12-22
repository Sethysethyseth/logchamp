const fs = require("fs");
const path = require("path");

/* The client modules are ES modules and Jest here loads CommonJS only: join the
   renderer with the room modules it imports, imports and exports dropped. */
const root = path.join(__dirname, "../../..");
const dir = "client/src/components/arena/room";
const src = (file) =>
  fs
    .readFileSync(path.join(root, dir, file), "utf8")
    .replace(/^import [^;]*;/gm, "")
    .replace(/^export \{[^}]*\};/gm, "")
    .replace(/^export /gm, "");
const scope = (file, out) => `const { ${out} } = (() => {\n${src(file)}\nreturn { ${out} };\n})();`;
const PIX = scope("pix.js", "BAY, CROWN, FONT, makePix");
const ROOM = (out) => scope("room.js", out);
const app = new Function([PIX, ROOM("GS, drawRoom, project, seat, towerLamps, upscale"), src("halls.js"), "return drawHall;"].join("\n"))();
const gear = new Function(
  [PIX, ROOM("GS, HD, PLAT, PX, PZ, project, seat, upscale"), src("gear.js"), "return { gearLayer, planLayer, seat };"].join("\n")
)();

const SIZE = { w: 103, h: 120 };
const DAYS = [0, 2, 4, 5, 1, 3, 6];
/* A week with a workout on each of its first `n` training days. */
const week = (n) => Array.from({ length: 7 }, (_, d) => (DAYS.indexOf(d) < n ? 1 : 0));
const crowd = [0, 0, 1, 2, 3, 2, 3, 4, 3, 4, 2].map(week);
const cells = [
  [2, 2, 2, 2],
  [2, 2, 2, 2],
  [2, 1, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
const PICTURES = [
  ["History", "history", { lines: ["24", "WORKOUTS"], crowd, spot: { week: 8, day: 2, nth: 0 } }],
  ["Library with a block", "library", { lines: ["BLOCK W3", ""], cells }],
  ["Library with none", "library", { lines: ["PROGRAMS", "NONE YET"] }],
  ["Profile", "profile", { lines: ["STREAK", "8 WEEKS"], earned: [true, true, false] }],
];

const bytes = (pic) => Buffer.from(pic.data);
const same = (a, b) => a.w === b.w && a.h === b.h && bytes(a).equals(bytes(b));

describe("the three halls", () => {
  test.each(PICTURES)("%s is the same on both sides", (_, name, facts) => {
    if (name === "history") return; // the crowd is this person's own weeks
    // a row through the rack or the lockers, inside the crowd on either side
    const pic = app(name, { ...SIZE, ...facts });
    const y = pic.h - 70;
    const cx = pic.w >> 1;
    const lit = Array.from({ length: pic.w }, (_, x) => x).filter((x) => Math.abs(x - cx) < 61 && pic.data[y * pic.w + x] >= 5);
    const [a, b] = [cx - lit[0], lit[lit.length - 1] - cx];
    expect(Math.abs(a - b)).toBeLessThanOrEqual(3);
  });

  test.each(PICTURES)("%s draws the same twice", (_, name, facts) => {
    expect(same(app(name, { ...SIZE, ...facts }), app(name, { ...SIZE, ...facts }))).toBe(true);
  });

  const history = (more) => app("history", { ...SIZE, lines: ["24", "WORKOUTS"], ...more });
  const none = Array.from({ length: 11 }, () => week(0));
  const lastWeek = (days) => [...none.slice(1), days];

  test("a workout fills its day's section, a second that day adds no seats", () => {
    const one = history({ crowd: lastWeek([0, 0, 1, 0, 0, 0, 0]) });
    const two = history({ crowd: lastWeek([0, 0, 2, 0, 0, 0, 0]) });
    expect(one.heads.length).toBeGreaterThan(0);
    expect(two.heads).toHaveLength(one.heads.length);
    expect(same(one, two)).toBe(false);
    expect(history({ crowd: lastWeek([0, 1, 1, 0, 0, 0, 0]) }).heads).toHaveLength(one.heads.length * 2);
  });

  test("the open workout's section is on its feet", () => {
    const full = { crowd: lastWeek([0, 0, 1, 0, 0, 0, 0]) };
    const at = (week, day) => history({ ...full, spot: { week, day, nth: 0 } });
    expect(same(at(10, 2), history(full))).toBe(false);
    expect(same(at(10, 3), history(full))).toBe(true); // nobody there to stand
  });

  test("no workouts: nobody in the seats", () => {
    expect(history({ crowd: none, spot: null }).heads).toHaveLength(0);
  });

  test("a 360 px phone shows both banners whole", () => {
    // their frames (step 6) are the first and last lit columns on the banners' row
    const w = 90;
    const pic = app("profile", { w, h: 120, lines: ["STREAK", "8 WEEKS"], earned: [true, true, true] });
    const y = (pic.crown + 9 + 1) * 2;
    const lit = Array.from({ length: w }, (_, x) => x).filter((x) => pic.data[y * pic.w + x * 2] === 6);
    expect(lit[0]).toBe(w / 2 - 37 - 7);
    expect(lit[lit.length - 1]).toBe(w / 2 + 37 + 7);
  });

  test("the crown's row is where the board's crown is drawn", () => {
    const pic = app("library", { ...SIZE, lines: ["BLOCK W3", ""], cells });
    const row = (y) => Array.from({ length: pic.w }, (_, x) => pic.data[y * 2 * pic.w + x]).filter((v) => v === 8).length;
    expect(row(pic.crown)).toBeGreaterThan(0);
    expect(row(pic.crown - 1)).toBe(0);
  });
});

describe("the platform's gear", () => {
  const KINDS = ["bench", "incline", "decline", "rack", "floor", "stand", "db", "belt", "pulldown", "row", "peg"];
  const at = (more) => ({ weight: 135, seat: gear.seat("analytics", { w: 60, h: 100 }), fast: true, ...more });
  const key = (l) => [l.x, l.y, l.w, l.h, Buffer.from(l.steps).toString("base64")].join();

  test.each(KINDS)("%s does a rep and comes back to where it stood", (kind) => {
    const still = key(gear.gearLayer(at({ kind })));
    expect(key(gear.gearLayer(at({ kind, act: 0.4 })))).not.toBe(still);
    expect(key(gear.gearLayer(at({ kind, act: 1 })))).toBe(still);
  });

  test.each(KINDS)("%s moves as it lands", (kind) => {
    const still = key(gear.gearLayer(at({ kind })));
    expect(key(gear.gearLayer(at({ kind, t: 0.35 })))).not.toBe(still);
  });

  test("the plan's stacks wave and settle", () => {
    const stacks = [{ done: 1, ok: true }, { done: 0.6, ok: false }];
    const still = key(gear.planLayer(at({ stacks })));
    expect(key(gear.planLayer(at({ stacks, act: 0.3 })))).not.toBe(still);
    expect(key(gear.planLayer(at({ stacks, act: 1 })))).toBe(still);
  });
});
