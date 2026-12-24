const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as liftGear.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/slopCheck.js"), "utf8");
const { SLOP_CATEGORY, buildSlopMessage, parseSlopMessage, summarizeSlop, slopReaction, slopVerdict } = new Function(
  `${src.replace(/^export /gm, "")}\nreturn { SLOP_CATEGORY, buildSlopMessage, parseSlopMessage, summarizeSlop, slopReaction, slopVerdict };`
)();

const row = (userId, message, category = SLOP_CATEGORY) => ({ userId, category, message });

describe("slop check", () => {
  test("nothing scored and nothing said sends nothing", () => {
    expect(buildSlopMessage("r1", {})).toBeNull();
    expect(buildSlopMessage("r1", { flow: 0, blocks: 11, ai: 2.5 }, "  ")).toBeNull();
  });

  test("a message reads back as it was written", () => {
    const message = buildSlopMessage("r1", { flow: 1, blocks: 10 }, " nice\nflow: 9/10 ");
    expect(message).toBe("Slop check r1\nflow: 1/10\nblocks: 10/10\nNote: nice\nflow: 9/10");
    expect(parseSlopMessage(message)).toEqual({
      releaseId: "r1",
      scores: { flow: 1, blocks: 10 },
      note: "nice\nflow: 9/10",
    });
  });

  test("a note on its own is worth sending, and ordinary feedback is not a slop check", () => {
    expect(parseSlopMessage(buildSlopMessage("r1", {}, "hi"))).toEqual({ releaseId: "r1", scores: {}, note: "hi" });
    expect(parseSlopMessage("The timer is broken")).toBeNull();
    expect(parseSlopMessage(null)).toBeNull();
  });

  test("the summary counts a person once, by their newest score", () => {
    const rows = [
      row("ann", buildSlopMessage("r2", { flow: 2 })),
      row("ann", buildSlopMessage("r2", { flow: 10, blocks: 9 })),
      row("bob", buildSlopMessage("r2", { flow: 5 }, "ok")),
      row("bob", buildSlopMessage("r1", { search: 1 })),
      row("cat", buildSlopMessage("r2", {}, "only words")),
      row("dan", buildSlopMessage("r2", { flow: 10 }), "Bug"),
    ];
    expect(summarizeSlop(rows)).toEqual([
      {
        releaseId: "r2",
        people: 2,
        average: 5.3,
        stops: [
          { id: "blocks", average: 9, count: 1 },
          { id: "flow", average: 3.5, count: 2 },
        ],
      },
      { releaseId: "r1", people: 1, average: 1, stops: [{ id: "search", average: 1, count: 1 }] },
    ]);
    expect(summarizeSlop([])).toEqual([]);
  });

  test("every score and every average gets a line", () => {
    for (let n = 1; n <= 10; n += 1) expect(slopReaction(n)).toBeTruthy();
    for (const a of [null, 1, 2.6, 5, 7, 10]) expect(slopVerdict(a)).toBeTruthy();
  });

  test("the server takes the category the tour sends", () => {
    const controller = fs.readFileSync(path.join(__dirname, "../../src/controllers/feedbackController.js"), "utf8");
    expect(controller).toMatch(new RegExp(`CATEGORIES = new Set\\(.*"${SLOP_CATEGORY}"`));
  });
});
