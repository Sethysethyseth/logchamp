const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as arenaPick.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/liftGain.js"), "utf8");
const { liftGain } = new Function(`${src.replace(/^export /gm, "")}\nreturn { liftGain };`)();

const lift = (delta, weights) => ({
  matchedEffortTrend: delta == null ? null : { delta },
  topSetSeries: weights.map((weight) => ({ weight })),
});

describe("liftGain", () => {
  it("shows a matched-effort gain", () => {
    expect(liftGain(lift(10, [200, 210]))).toEqual({ delta: 10, kind: "effort" });
  });
  it("shows a loss", () => {
    expect(liftGain(lift(-7, [200, 195]))).toEqual({ delta: -7, kind: "effort" });
  });
  it("keeps a zero matched delta instead of falling back", () => {
    expect(liftGain(lift(0, [200, 220]))).toEqual({ delta: 0, kind: "effort" });
  });
  it("prefers the matched number over a bigger raw one", () => {
    expect(liftGain(lift(5, [100, 180]))).toEqual({ delta: 5, kind: "effort" });
  });
  it("falls back to last minus first top set", () => {
    expect(liftGain(lift(null, [200, 250, 215]))).toEqual({ delta: 15, kind: "top" });
    expect(liftGain(lift(null, [200, 185]))).toEqual({ delta: -15, kind: "top" });
    expect(liftGain(lift(null, [200, 200]))).toEqual({ delta: 0, kind: "top" });
  });
  it("is null with one session", () => expect(liftGain(lift(null, [200]))).toBeNull());
  it("is null with no data", () => {
    expect(liftGain(lift(null, []))).toBeNull();
    expect(liftGain({})).toBeNull();
    expect(liftGain(null)).toBeNull();
    expect(liftGain(undefined)).toBeNull();
  });
});
