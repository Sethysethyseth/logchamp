const fs = require("fs");
const path = require("path");

/* Client ES modules that import nothing: dropping `export` runs them here
   (same approach as slopCheck.test.js). */
const read = (file) => fs.readFileSync(path.join(__dirname, "../../../client/src", file), "utf8");
const { stopsFor, nextStop, nextPlace, prevPlace } = new Function(
  `${read("lib/tourSteps.js").replace(/^export /gm, "")}\nreturn { stopsFor, nextStop, nextPlace, prevPlace };`
)();
const { RELEASES } = new Function(`${read("data/whatsNew.js").replace(/^export /gm, "")}\nreturn { RELEASES };`)();
const tour = RELEASES.find((r) => r.tour).tour;
const all = stopsFor(tour.stops, { arena: true, blocks: true });
const ids = (stops) => stops.map((s) => s.id);

describe("the What's New walk", () => {
  test("leaves out what someone does not have", () => {
    expect(ids(all)).toEqual(["flow", "analytics", "blocks", "search", "ai", "arrange"]);
    expect(ids(stopsFor(tour.stops, { arena: false, blocks: true }))).not.toContain("flow");
    expect(ids(stopsFor(tour.stops, { arena: true, blocks: false }))).toEqual(["flow", "analytics", "search", "ai", "arrange"]);
  });

  test("Next goes through every beat to the end, and Back returns the same way", () => {
    const seen = [];
    for (let at = "hello"; at !== "end"; at = nextPlace(all, at)) seen.push(at);
    expect(seen).toHaveLength(10); // hello + 9 beats
    let at = "end";
    for (const want of [...seen].reverse()) {
      at = prevPlace(all, at);
      expect(at).toEqual(want);
    }
    expect(prevPlace(all, "hello")).toBe("hello");
  });

  test("a score skips the rest of the stop", () => {
    expect(nextStop(all, { stop: "analytics", beat: 0 })).toEqual({ stop: "blocks", beat: 0 });
    expect(nextStop(all, { stop: "arrange", beat: 0 })).toBe("end");
  });

  test("the block stop turning up late does not move you", () => {
    const early = stopsFor(tour.stops, { arena: true, blocks: false });
    const at = nextPlace(early, { stop: "flow", beat: 1 });
    expect(nextPlace(all, at)).toEqual({ stop: "analytics", beat: 1 });
  });

  test("no stops at all goes straight to the end", () => {
    expect(nextPlace([], "hello")).toBe("end");
  });
});
