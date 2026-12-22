const fs = require("fs");
const path = require("path");

/* The client modules are ES modules and Jest here loads CommonJS only: join each
   renderer with the room modules it imports, imports and exports dropped. The
   design mock (docs/) is read the same way, as the picture to match. */
const root = path.join(__dirname, "../../..");
const load = (dir, halls) => {
  const src = (file) =>
    fs
      .readFileSync(path.join(root, file), "utf8")
      .replace(/^import [^;]*;/gm, "")
      .replace(/^export \{[^}]*\};/gm, "")
      .replace(/^export /gm, "");
  const scope = (file, out) => `const { ${out} } = (() => {\n${src(`${dir}/${file}`)}\nreturn { ${out} };\n})();`;
  return new Function(
    [
      scope("pix.js", "BAY, CROWN, FONT, makePix"),
      scope("room.js", "GS, HD, PLAT, PX, PZ, project, upscale"),
      scope("gear.js", "box, cyl, paintLayer, post, shade"),
      src(halls),
      "return drawHall;",
    ].join("\n")
  )();
};

const app = load("client/src/components/arena/room", "client/src/components/arena/room/halls.js");
const mock = load("docs/design/mocks/tabs-3d", "docs/design/mocks/tabs-3d/halls.js");

const SIZE = { w: 103, h: 120 };
const crowd = [0, 0, 1, 2, 3, 2, 3, 4, 3, 4, 2];
const cells = [
  [2, 2, 2, 2],
  [2, 2, 2, 2],
  [2, 1, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
/* The four pictures of halls.png. */
const PICTURES = [
  ["History", "history", { lines: ["24", "WORKOUTS"], crowd, spot: { col: 8, row: 1 } }],
  ["Library with a block", "library", { lines: ["BLOCK W3", ""], cells }],
  ["Library with none", "library", { lines: ["PROGRAMS", "NONE YET"] }],
  ["Profile", "profile", { lines: ["STREAK", "8 WEEKS"], earned: [true, true, false] }],
];

const bytes = (pic) => Buffer.from(pic.data);
const same = (a, b) => a.w === b.w && a.h === b.h && bytes(a).equals(bytes(b));

describe("the three halls", () => {
  test.each(PICTURES)("%s is the mock's picture, byte for byte", (_, name, facts) => {
    const got = app(name, { ...SIZE, ...facts });
    const want = mock(name, { ...SIZE, ...facts });
    expect([got.w, got.h]).toEqual([206, 240]);
    expect(same(got, want)).toBe(true);
  });

  test.each(PICTURES)("%s draws the same twice", (_, name, facts) => {
    expect(same(app(name, { ...SIZE, ...facts }), app(name, { ...SIZE, ...facts }))).toBe(true);
  });

  const history = (more) => app("history", { ...SIZE, lines: ["24", "WORKOUTS"], ...more });
  const week = (n) => [...Array(10).fill(0), n];

  test("a row holds 17 fans and no more", () => {
    expect(history({ crowd: week(24) }).heads).toHaveLength(17);
    expect(same(history({ crowd: week(24) }), history({ crowd: week(17) }))).toBe(true);
  });

  test("an open workout past the end of its row stands up the last fan", () => {
    const stood = (row) => history({ crowd: week(24), spot: { col: 10, row } });
    expect(same(stood(20), stood(16))).toBe(true);
    expect(same(stood(20), history({ crowd: week(24), spot: null }))).toBe(false);
  });

  test("no workouts, or an open one older than the stands: nobody stands", () => {
    expect(history({ crowd: Array(11).fill(0), spot: null }).heads).toHaveLength(0);
    expect(history({ crowd: week(1), spot: null }).heads).toHaveLength(1);
  });

  test("a 360 px phone shows the 1K banner whole", () => {
    // its frame (step 6) is the last lit column on the banner's row; cut off, that column is the canvas edge
    const w = 90;
    const pic = app("profile", { w, h: 120, lines: ["STREAK", "8 WEEKS"], earned: [true, true, true] });
    const y = (pic.crown + 9 + 8) * 2;
    const lit = Array.from({ length: w }, (_, x) => x).filter((x) => pic.data[y * pic.w + x * 2] === 6);
    expect(lit[lit.length - 1]).toBe(w / 2 + 37 + 7);
    expect(lit).toContain(w / 2 + 37 - 7);
  });

  test("the crown's row is where the board's crown is drawn", () => {
    const pic = app("library", { ...SIZE, lines: ["BLOCK W3", ""], cells });
    const row = (y) => Array.from({ length: pic.w }, (_, x) => pic.data[y * 2 * pic.w + x]).filter((v) => v === 8).length;
    expect(row(pic.crown)).toBeGreaterThan(0);
    expect(row(pic.crown - 1)).toBe(0);
  });
});
