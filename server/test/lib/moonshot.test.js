const fs = require("fs");
const path = require("path");

/* Client ES modules, read as CommonJS (the way arenaHalls.test.js does). */
const root = path.join(__dirname, "../../../client/src");
const src = (file) =>
  fs
    .readFileSync(path.join(root, file), "utf8")
    .replace(/^import [^;]*;/gm, "")
    .replace(/^export /gm, "");
const { isMoonshot, jetHomeAt, moonshotAt } = new Function(`${src("lib/moonshot.js")}\nreturn { isMoonshot, jetHomeAt, moonshotAt };`)();
const { makePix, moon, moonAt } = new Function(
  `const { BAY, CROWN, makePix } = (() => {\n${src("components/arena/room/pix.js")}\nreturn { BAY, CROWN, makePix };\n})();
   const GS = 2; const project = () => [0, 0];
   ${src("components/arena/room/city.js")}\nreturn { makePix, moon, moonAt };`
)();

describe("the login crown's moonshot", () => {
  test("only a hard throw, mostly up, leaves the ground", () => {
    expect(isMoonshot(0, -2600)).toBe(true);
    expect(isMoonshot(900, -2200)).toBe(true);
    expect(isMoonshot(0, -1000)).toBe(false); // a lob
    expect(isMoonshot(4000, -2200)).toBe(false); // sideways
    expect(isMoonshot(0, 3000)).toBe(false); // down
  });

  test("it starts in the hand, ends on the moon, shrinks on the way and stays on screen", () => {
    const from = { x: 200, y: 140, vx: 300, vy: -3800 };
    const to = { x: 310, y: 70, scale: 0.2 };
    expect(moonshotAt(from, to, 0)).toEqual({ x: 200, y: 140, scale: 1 });
    const end = moonshotAt(from, to, 1);
    expect([end.x, end.y]).toEqual([310, 70]);
    expect(end.scale).toBeCloseTo(0.2);
    let last = 2;
    for (let t = 0; t <= 1; t += 0.05) {
      const p = moonshotAt(from, to, t);
      expect(p.scale).toBeLessThan(last);
      expect(p.y).toBeGreaterThan(0);
      last = p.scale;
    }
  });
});

describe("the way home once the moon is broken", () => {
  const moon = { x: 310, y: 60, w: 68, scale: 0.27 };
  const home = { x: 206, y: 180 };
  const at = (t) => jetHomeAt(moon, home, 412, t);

  test("it starts in the gap and ends exactly in its place on the board", () => {
    expect([at(0).x, at(0).y, at(0).scale]).toEqual([310, 60, 0.27]);
    expect(at(1).x).toBeCloseTo(206);
    expect(at(1).y).toBeCloseTo(180);
    expect(at(1).scale).toBeCloseTo(1);
    expect(at(1).tilt).toBeCloseTo(0);
  });

  test("it stays on screen the whole way, never jumps, and passes the far side", () => {
    let last = at(0);
    let left = 999;
    for (let t = 0.01; t <= 1; t += 0.01) {
      const p = at(t);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(412);
      expect(p.y).toBeGreaterThan(0);
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(30);
      left = Math.min(left, p.x);
      last = p;
    }
    expect(left).toBeLessThan(412 * 0.2);
  });

  test("it goes all the way around the moon before it heads home, and never through it again", () => {
    let turned = 0;
    let was = null;
    for (let t = 0.07; t <= 0.45; t += 0.01) {
      const p = at(t);
      const a = Math.atan2(p.y - moon.y, p.x - moon.x);
      if (was != null) turned += Math.atan2(Math.sin(a - was), Math.cos(a - was));
      was = a;
      expect(Math.hypot(p.x - moon.x, p.y - moon.y)).toBeGreaterThan(moon.w / 2);
    }
    expect(turned).toBeGreaterThan((200 * Math.PI) / 180);
  });

  test("lined up with the gap on the way in, from below left", () => {
    const from = { x: 206, y: 150, vx: 100, vy: -3000 };
    const p = moonshotAt(from, { ...moon, through: true }, 0.93);
    expect(p.x).toBeLessThan(moon.x);
    expect(p.y).toBeGreaterThan(moon.y);
  });
});

describe("the plate moon", () => {
  const draw = (state) => {
    const pix = makePix(80, 80);
    moon(pix, { x: 40, y: 40, r: 17 }, state);
    return pix.data;
  };
  const lit = (d) => d.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

  test("every hit takes more of it, and no hit draws the same plate twice", () => {
    const whole = lit(draw({ hits: 0 }));
    const cracked = lit(draw({ hits: 1 }));
    const bitten = lit(draw({ hits: 2 }));
    expect(cracked).toBeLessThan(whole);
    expect(bitten).toBeLessThan(cracked);
    expect(Buffer.from(draw({ hits: 3 })).equals(Buffer.from(draw({ hits: 2 })))).toBe(false);
  });

  test("a crack opens from nothing", () => {
    expect(Buffer.from(draw({ hits: 1, k: 0 })).equals(Buffer.from(draw({ hits: 0 })))).toBe(true);
  });

  test("it hangs inside the picture on any screen", () => {
    for (const [w, base] of [[180, 60], [206, 210], [640, 300]]) {
      const m = moonAt(w, base);
      expect(m.y - m.r).toBeGreaterThanOrEqual(0);
      expect(m.x + m.r).toBeLessThan(w);
    }
  });
});
