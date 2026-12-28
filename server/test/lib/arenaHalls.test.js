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
const GEAR_PARTS =
  scope("gearParts.js", "along, ball, barbell, box, clamp01, cyl, drop, ease, GROOVE, hyp, inPounds, pad, pegs, plateSizes, post, PR, pressMachine, PT, pulled, racked, rails, shift, sidePlates, sled, stack, stackFrame, sway, swing, widthOf") +
  scope("gearMore.js", "GEAR_MORE, ICON_CAMS_MORE, STAND_MORE");
const GEAR = `const { box, cyl, gearLayer, paintLayer, shade } = (() => {\n${ROOM("GS, HD, PLAT, PX, PZ, project, seat, upscale")}\n${GEAR_PARTS}\n${src("gear.js")}\nreturn { box, cyl, gearLayer, paintLayer, shade };\n})();`;
const KEEP = scope("cat.js", "CAT_BOX, drawCat, makeCat, pickVictim") + scope("keepsakes.js", "KEEPSAKES, LIGHTS, ROOF, YEAR, drawConfetti, drawKeepsakes, keepsakeWeeks");
const { drawHall: app, hangOver } = new Function([PIX, GEAR, ROOM("GS, HD, drawRoom, project, upscale"), KEEP, src("halls.js"), "return { drawHall, hangOver };"].join("\n"))();
const gear = new Function(
  [PIX, ROOM("GS, HD, PLAT, PX, PZ, project, seat, upscale"), GEAR_PARTS, src("gear.js"), "return { gearLayer, planLayer, plateSizes, seat };"].join("\n")
)();

const { CAT_BOX, drawCat, makeCat, pickVictim, KEEPSAKES, YEAR, keepsakeWeeks } = new Function([PIX, KEEP, "return { CAT_BOX, drawCat, makeCat, pickVictim, KEEPSAKES, YEAR, keepsakeWeeks };"].join("\n"))();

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
  ["Library with none", "library", { lines: ["NO BLOCK", "RUNNING"] }],
  ["Profile", "profile", { lines: ["STREAK", "8 WEEKS"], earned: [true, true, false] }],
];

const bytes = (pic) => Buffer.from(pic.data);
const same = (a, b) => a.w === b.w && a.h === b.h && bytes(a).equals(bytes(b));

describe("the three halls", () => {
  test.each(PICTURES)("%s is the same on both sides", (_, name, facts) => {
    if (name === "history") return; // the crowd is this person's own weeks
    // the racks and the lockers down either wall
    const pic = app(name, { ...SIZE, ...facts });
    const [y0, y1, reach] = [pic.h - 130, pic.h - 60, 40];
    let off = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < reach; x++) off += Math.abs(pic.data[y * pic.w + x] - pic.data[y * pic.w + pic.w - 1 - x]);
    expect(off / ((y1 - y0) * reach)).toBeLessThan(0.3);
  });

  test.each(PICTURES)("%s has a way in that ends where the camera stands", (_, name, facts) => {
    const rest = app(name, { ...SIZE, ...facts });
    expect(same(app(name, { ...SIZE, ...facts, push: 1 }), rest)).toBe(true);
    const steps = [0, 0.5].map((push) => app(name, { ...SIZE, ...facts, push }));
    for (const step of steps) {
      expect([step.w, step.h]).toEqual([rest.w, rest.h]);
      expect(step.hung).toBeUndefined(); // the board is not part of the move
      expect(Math.max(...step.data)).toBeLessThanOrEqual(8);
    }
    expect(same(...steps)).toBe(false);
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

  test("rows climb and get smaller: more than a week apart is further up and closer together", () => {
    const at = (weekAgo) => {
      const heads = history({ crowd: none.map((d, i) => (i === 10 - weekAgo ? [0, 0, 0, 1, 0, 0, 0] : d)) }).heads;
      const xs = heads.map(([x]) => x);
      return { y: heads[0][1], wide: Math.max(...xs) - Math.min(...xs) };
    };
    const [front, middle, back] = [0, 5, 10].map(at);
    expect(front.y).toBeGreaterThan(middle.y);
    expect(middle.y).toBeGreaterThan(back.y);
    expect(front.y - middle.y).toBeGreaterThan(middle.y - back.y);
    expect(front.wide).toBeGreaterThan(back.wide);
  });

  test("the house fills with every workout you have finished, and nobody leaves", () => {
    const pics = [0, 10, 100, 400, 1000, 3000].map((workouts) => history({ crowd: none, workouts }));
    const empty = pics[0];
    const moved = pics.map((pic) => pic.data.reduce((n, v, i) => n + (v !== empty.data[i] ? 1 : 0), 0));
    for (let i = 1; i < 5; i += 1) expect(moved[i]).toBeGreaterThan(moved[i - 1]);
    expect(same(pics[4], pics[5])).toBe(true); // full at 1,000
    expect(pics.every((pic) => pic.heads.length === 0)).toBe(true); // flashes stay with your own weeks
  });

  test("most of the house comes in the first ten weeks", () => {
    const dim = (workouts) => {
      const [pic, zero] = [history({ crowd: none, workouts }), history({ crowd: none })];
      return pic.data.reduce((n, v, i) => n + (v !== zero.data[i] ? 1 : 0), 0);
    };
    expect(dim(40)).toBeGreaterThan(dim(999) / 2);
    expect(dim(400)).toBeGreaterThan(dim(40));
  });

  test("each week of a streak adds something, up to ten, then a full year does", () => {
    expect(KEEPSAKES).toHaveLength(10);
    expect([undefined, 0, 1, 10, 11, YEAR - 1, YEAR, 300].map(keepsakeWeeks)).toEqual([0, 0, 1, 10, 10, 10, YEAR, YEAR]);
    for (const size of [SIZE, { w: 103, h: 200 }]) {
      let last = history({ ...size, crowd: none, weeks: 0 });
      for (const weeks of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, YEAR]) {
        const next = history({ ...size, crowd: none, weeks });
        expect(same(next, last)).toBe(false);
        expect(Math.max(...next.data)).toBeLessThanOrEqual(8);
        last = next;
      }
    }
    for (const size of [{ w: 90, h: 80 }, { w: 40, h: 24 }, { w: 320, h: 150 }]) expect(() => history({ ...size, crowd: none, weeks: YEAR, workouts: 1000 })).not.toThrow();
  });

  test("the cat comes in week 2 and what is behind it is kept for its trick", () => {
    expect(history({ crowd: none, weeks: 1 }).cat).toBeNull();
    const { cat, data, w } = history({ crowd: none, weeks: 2 });
    const without = history({ crowd: none, weeks: 1 });
    const [bx, by, bw] = CAT_BOX;
    cat.under.forEach((v, i) => expect(v).toBe(without.data[(cat.y + by + Math.floor(i / bw)) * w + cat.x + bx + (i % bw)]));
    // the box covers all of the sitting cat
    const seen = [];
    drawCat((x, y) => seen.push([x, y]), 0, 0);
    expect(seen.every(([x, y]) => x >= bx && x < bx + bw && y >= by && y < by + CAT_BOX[3])).toBe(true);
    expect(data[(cat.y + 1) * w + cat.x]).toBe(8);
    for (let t = 0; t <= 1; t += 0.02) expect(() => drawCat((x, y, v) => expect(v >= 0 && v <= 8).toBe(true), 0, 0, t)).not.toThrow();
  });

  test("picked up and let go, the cat lands on someone, fights, and is home again", () => {
    const pic = history({ crowd: lastWeek([1, 1, 1, 1, 1, 1, 1]), weeks: 2, workouts: 40 });
    for (const [x, y] of [[20, 180], [103, 60], [200, 230], [2, 10], [120, 150]]) {
      const cat = makeCat();
      expect(cat.grab(0, pic.cat, x, y)).toBe(true);
      cat.drop(0, pic.heads, 0.5);
      const modes = [];
      for (let t = 0; t < 8000 && cat.busy(); t += 16) {
        if (modes.at(-1) !== cat.mode()) modes.push(cat.mode());
        cat.draw((a, b, v) => {
          if (!(Number.isInteger(a) && Number.isInteger(b) && v >= 0 && v <= 8)) throw new Error(`bad pixel ${a},${b},${v}`);
        });
        cat.step(t);
      }
      expect(modes).toEqual(["fall", "fight", "leap", "smug"]);
      expect(cat.busy()).toBe(false);
    }
    // only people who are lit up: with no workouts lately there is nobody to fight
    expect(history({ crowd: [], weeks: 2, workouts: 400 }).heads).toEqual([]);
    // put back where it was, it just sits down; an empty house only sends it home
    const cat = makeCat();
    cat.grab(0, pic.cat, pic.cat.x + 3, pic.cat.y + 12);
    cat.drop(0, pic.heads);
    expect(cat.busy()).toBe(false);
    cat.grab(0, pic.cat, 10, 200);
    expect(cat.grab(0, pic.cat, 10, 200)).toBe(false);
    cat.drop(0, []);
    expect(cat.mode()).toBe("leap");
    // over the stands it takes the next one down
    const [hx, hy] = pickVictim([[50, 100], [50, 140], [90, 100]], 46, 100);
    expect([hx, hy]).toEqual([50, 140]);
    expect(pickVictim([], 0, 0)).toBeNull();
  });

  test("week 3 brings four more lights on a phone", () => {
    expect(history({ crowd: none, weeks: 2 }).bulbs).toHaveLength(0);
    expect(history({ crowd: none, weeks: 3 }).bulbs).toHaveLength(6);
  });

  test("no workouts: nobody in the seats", () => {
    expect(history({ crowd: none, spot: null }).heads).toHaveLength(0);
  });

  test("a 360 px phone shows both banners whole", () => {
    // their frames (step 6) are the first and last lit columns on the banners' row
    const w = 90;
    const pic = app("profile", { w, h: 120, lines: ["STREAK", "8 WEEKS"], earned: [true, true, true] });
    const y = (120 - 20.5 - 68 + 0.5 + 8) * 2;
    const lit = Array.from({ length: w }, (_, x) => x).filter((x) => pic.data[y * pic.w + x * 2] === 6);
    expect(lit[0]).toBe(w / 2 - 28 - 7);
    expect(lit[lit.length - 1]).toBe(w / 2 + 28 + 7);
  });

  test("the crown's row is where the board's crown is drawn", () => {
    const pic = app("library", { ...SIZE, lines: ["BLOCK W3", ""], cells });
    // the weight room's board hangs in front of the gear, so it is its own layer
    const { hung } = pic;
    const row = (y) => Array.from({ length: hung.w }, (_, x) => hung.data[y * hung.w + x]).filter((v) => v === 8).length;
    expect(row(pic.crown)).toBeGreaterThan(0);
    expect(row(pic.crown - 1)).toBe(0);
  });

  test("a crown someone picked up leaves its place empty, and nothing else changes", () => {
    const opts = { ...SIZE, lines: ["WORKOUTS", "35"], earned: [true, true, true], shelf: true };
    const pic = app("profile", opts);
    const { x, y, w, h, px } = pic.crowns.board;
    expect([x, y, w, h]).toEqual([(Math.round(SIZE.w / 2) - 4) * 2, pic.crown * 2, 18, 12]);
    // the crown's colours are there, and are not among what is behind it
    const patch = (from) => Array.from({ length: w * h }, (_, i) => from.data[(y + Math.floor(i / w)) * from.w + x + (i % w)]);
    expect(patch(pic).filter((v) => v === 7).length).toBeGreaterThan(100);
    expect([...px].some((v) => v >= 7)).toBe(false);

    // the bowl hangs the board over its own picture: `bare` leaves out the crown only
    const blank = () => ({ w: pic.w, h: pic.h, data: new Uint8Array(pic.w * pic.h) });
    const [worn, bare] = [blank(), blank()];
    hangOver(worn, pic.hung);
    hangOver(bare, pic.hung, 0, true);
    const off = [];
    worn.data.forEach((v, i) => v !== bare.data[i] && off.push([i % pic.w, Math.floor(i / pic.w)]));
    expect(off.length).toBeGreaterThan(100);
    expect(off.every(([i, j]) => i >= x && i < x + w && j >= y && j < y + h)).toBe(true);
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

  test("the plates on the bar add up to the board's weight", () => {
    for (let lb = 45; lb <= 765; lb += 5) expect(45 + 2 * gear.plateSizes(lb, "lb", 45).reduce((a, b) => a + b, 0)).toBe(lb);
    expect(gear.plateSizes(225, "lb", 45)).toEqual([45, 45]);
    expect(gear.plateSizes(170, "lb", 45)).toEqual([45, 10, 5, 2.5]);
    expect(gear.plateSizes(100, "kg", 20)).toHaveLength(2); // 25 and 15 a side
  });

  test.each(KINDS)("%s looks different with more on it", (kind) => {
    const [a, b, c] = [60, 100, 145].map((weight) => key(gear.gearLayer(at({ kind, weight }))));
    expect(new Set([a, b, c]).size).toBe(3);
  });

  test("the plan's stacks wave and settle", () => {
    const stacks = [{ done: 1, ok: true }, { done: 0.6, ok: false }];
    const still = key(gear.planLayer(at({ stacks })));
    expect(key(gear.planLayer(at({ stacks, act: 0.3 })))).not.toBe(still);
    expect(key(gear.planLayer(at({ stacks, act: 1 })))).toBe(still);
  });
});
