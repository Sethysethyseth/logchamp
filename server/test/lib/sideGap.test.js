const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/sideGap.js"), "utf8");
const { sideGap, gapText, sidesVerdict } = new Function(
  `${src.replace(/^export /gm, "")}\nreturn { sideGap, gapText, sidesVerdict };`
)();
const days = (...pairs) => pairs.map(([l, r]) => ({ left: l && { e1rm: l }, right: r && { e1rm: r } }));

describe("left against right", () => {
  test("the gap is how much stronger the stronger side is, right above zero", () => {
    expect(sideGap(100, 110)).toBeCloseTo(10);
    expect(sideGap(110, 100)).toBeCloseTo(-10);
    expect(sideGap(null, 100)).toBeNull();
    expect([gapText(7.4), gapText(-4), gapText(0.3)]).toEqual(["right +7%", "left +4%", "even"]);
  });

  test.each([
    ["even", 100, "Balanced"],
    ["under 5%", 104, "Balanced, right +4%"],
    ["5 to 10%", 110, "Right is slightly stronger, 10%"],
    ["over 10%", 111, "Right leads by 11%"],
  ])("%s", (_, right, text) => {
    expect(sidesVerdict(days([100, right], [90, 90], [95, 95])).text).toBe(text);
  });

  test("fewer than three workouts with both sides says so", () => {
    expect(sidesVerdict(days([100, 110], [100, null], [100, 110]))).toMatchObject({
      gap: null,
      text: "Log both sides in 1 more workout to compare them",
    });
  });

  test("says how the gap moved", () => {
    expect(sidesVerdict(days([100, 115], [100, 110], [105, 110])).was).toBe("right +15% at the start, right +5% last time");
  });
});
