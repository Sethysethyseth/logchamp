const fs = require("fs");
const path = require("path");

/* Client ES modules, read as CommonJS (the way arenaHalls.test.js does). */
const root = path.join(__dirname, "../../../client/src");
const src = (file) =>
  fs
    .readFileSync(path.join(root, file), "utf8")
    .replace(/^import [^;]*;/gm, "")
    .replace(/^export /gm, "");
const { isMoonshot, moonshotAt } = new Function(`${src("lib/moonshot.js")}\nreturn { isMoonshot, moonshotAt };`)();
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
