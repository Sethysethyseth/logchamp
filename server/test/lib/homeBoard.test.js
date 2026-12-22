const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only. These two
   files import nothing, so dropping `export` is enough to evaluate them. */
function load(name) {
  const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib", name), "utf8");
  const names = [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
  return new Function(`${src.replace(/^export /gm, "")}\nreturn { ${names.join(", ")} };`)();
}
const board = load("homeBoard.js");
const { HOME_SECTIONS, ANALYTICS_TOP_SECTIONS, ANALYTICS_VIEW_SECTIONS, resolveLayout, resolveAnalyticsLayout } = load("screenLayout.js");

const resolve = (saved) => resolveLayout(HOME_SECTIONS, saved);
const joined = (rows) => rows.filter((r) => r.join).map((r) => r.id);
const on = (id, extra) => ({ id, on: true, ...extra });
const join = (id) => on(id, { join: true });
const LINES = [["start"], ["upnext"], ["week", "beat"], ["highlights"]];

describe("resolveLayout with join", () => {
  it("resolves a save without join as before", () => {
    const rows = resolve([{ id: "week", on: true }, { id: "start", on: false }]);
    expect(rows.slice(0, 2)).toEqual([{ id: "week", on: true }, { id: "start", on: true }]);
    expect(rows).toHaveLength(HOME_SECTIONS.length);
    expect(joined(rows)).toEqual([]);
  });

  it("has no joins by default", () => {
    expect(joined(resolve(null))).toEqual([]);
  });

  it("round-trips a join", () => {
    const rows = resolve([on("start"), on("week"), join("beat")]);
    expect(joined(rows)).toEqual(["beat"]);
    expect(resolve(JSON.parse(JSON.stringify(rows)))).toEqual(rows);
    const again = board.toRows(board.toLines(rows), rows);
    expect(again.filter((r) => r.on)).toEqual(rows.filter((r) => r.on));
  });

  it("drops a join on the first shown row", () => {
    expect(joined(resolve([join("week"), on("start")]))).toEqual([]);
  });

  it("drops a third card on a line", () => {
    expect(joined(resolve([on("start"), join("week"), join("beat")]))).toEqual(["week"]);
  });

  it("drops a join on, or right after, a hidden row", () => {
    const rows = resolve([on("start"), { id: "week", on: false, join: true }, join("beat")]);
    expect(joined(rows)).toEqual([]);
  });

  it("drops unknown ids with their joins", () => {
    const rows = resolve([on("start"), join("nope"), on("week")]);
    expect(rows.map((r) => r.id)).not.toContain("nope");
    expect(joined(rows)).toEqual([]);
  });

  it("never carries join on Analytics rows", () => {
    const rows = resolveLayout(ANALYTICS_TOP_SECTIONS, [on("tiles"), join("coach")]);
    expect(joined(rows)).toEqual([]);
  });

  it("loads a saved layout that still names the retired coach row", () => {
    const rows = resolveLayout(ANALYTICS_TOP_SECTIONS, [
      { id: "tiles", on: false },
      { id: "coach", on: true },
    ]);
    expect(rows).toEqual([{ id: "tiles", on: false }]);
  });
});

describe("board moves", () => {
  const row = (r) => (r.on ? "" : "-") + (r.join ? "+" : "") + r.id;
  const show = (rows) => rows.map(row).join(" ");
  const off = (id) => ({ id, on: false });
  const SAVED = [on("start"), off("due"), on("week"), join("beat"), off("highlights"), on("recent")];

  it("converts rows to lines and keeps hidden rows in place", () => {
    const lines = board.toLines(SAVED);
    expect(lines).toEqual([["start"], ["week", "beat"], ["recent"]]);
    expect(board.toRows(lines, SAVED)).toEqual(SAVED);
    expect(board.toRows(lines, SAVED, "week")).toEqual(SAVED);
  });

  it("moving a card leaves the hidden ones behind", () => {
    const next = board.insertLine(board.toLines(SAVED), "start", 2);
    expect(show(board.toRows(next, SAVED, "start"))).toBe("-due week +beat -highlights recent start");
  });

  it("a hidden card never lands inside a pair", () => {
    const rows = [on("start"), on("week"), off("due"), on("beat")];
    const next = board.joinLine(board.toLines(rows), "beat", 1, "r");
    expect(show(board.toRows(next, rows, "beat"))).toBe("start week +beat -due");
  });

  it("hiding and bringing back returns the same layout", () => {
    for (const id of ["week", "beat", "recent"]) {
      const lines = board.toLines(SAVED);
      const pair = lines.find((l) => l.length > 1 && l.includes(id));
      const mate = pair && { id: pair.find((x) => x !== id), side: pair[0] === id ? "l" : "r" };
      const rows = board.toRows(board.hide(lines, id), SAVED, id);
      expect(rows.find((r) => r.id === id)).toEqual(off(id));
      expect(resolve(rows).slice(0, rows.length)).toEqual(rows);
      expect(board.toLines(board.restore(rows, id, mate))).toEqual(lines);
    }
  });

  it("comes back on its own line when its partner moved on", () => {
    const rows = [off("beat"), on("start"), on("recent"), on("week")];
    expect(show(board.restore(rows, "beat", { id: "week", side: "r" }))).toBe("beat start recent week");
    const paired = [off("beat"), on("start"), join("recent")];
    expect(show(board.restore(paired, "beat", { id: "start", side: "l" }))).toBe("beat start +recent");
  });

  it("inserts before a line counted without the card", () => {
    expect(board.insertLine(LINES, "highlights", 0)).toEqual([["highlights"], ["start"], ["upnext"], ["week", "beat"]]);
    expect(board.insertLine(LINES, "start", 3)).toEqual([["upnext"], ["week", "beat"], ["highlights"], ["start"]]);
  });

  it("pulling a card out of a pair leaves the partner full", () => {
    expect(board.insertLine(LINES, "beat", 0)).toEqual([["beat"], ["start"], ["upnext"], ["week"], ["highlights"]]);
  });

  it("joins a line on either side and refuses a full one", () => {
    expect(board.joinLine(LINES, "highlights", 1, "l")[1]).toEqual(["highlights", "upnext"]);
    expect(board.joinLine(LINES, "highlights", 1, "r")[1]).toEqual(["upnext", "highlights"]);
    expect(board.joinLine(LINES, "highlights", 2, "r")).toEqual(LINES);
  });

  it("hides, but never hides start", () => {
    expect(board.hide(LINES, "week", ["start"])).toEqual([["start"], ["upnext"], ["beat"], ["highlights"]]);
    expect(board.hide(LINES, "start", ["start"])).toEqual(LINES);
  });

  it("moves by keyboard", () => {
    expect(board.moveVertical(LINES, "upnext", -1).slice(0, 2)).toEqual([["upnext"], ["start"]]);
    expect(board.moveVertical(LINES, "beat", -1)).toEqual([["start"], ["upnext"], ["beat"], ["week"], ["highlights"]]);
    expect(board.moveSideways(LINES, "beat", -1)[2]).toEqual(["beat", "week"]);
    // The line below is full, so it joins the one above, on the right.
    expect(board.moveSideways(LINES, "upnext", 1)[0]).toEqual(["start", "upnext"]);
    expect(board.moveSideways(LINES, "upnext", 1, ["start"])).toEqual(LINES);
    expect(board.moveSideways(LINES, "upnext", -1)[0]).toEqual(["upnext", "start"]);
  });

  it("splits a pair on screen while Start must be full, and puts it back", () => {
    const saved = [["start", "week"], ["beat"]];
    const { lines, splits } = board.splitFull(saved, ["start"]);
    expect(lines).toEqual([["start"], ["week"], ["beat"]]);
    expect(board.rejoin(lines, splits)).toEqual(saved);
    expect(board.rejoin(board.insertLine(lines, "beat", 1), splits)).toEqual([["start"], ["beat"], ["week"]]);
  });
});

describe("pickTarget", () => {
  const box = (top, joinable = true) => ({ left: 0, top, width: 400, height: 100, joinable });
  const boxes = [box(0), box(112, false)];

  it("reads quarters of a lone line and halves of a full one", () => {
    expect(board.pickTarget(boxes, 10, 10)).toEqual({ kind: "row", at: 0 });
    expect(board.pickTarget(boxes, 10, 50)).toEqual({ kind: "pair", at: 0, side: "l" });
    expect(board.pickTarget(boxes, 390, 50)).toEqual({ kind: "pair", at: 0, side: "r" });
    expect(board.pickTarget(boxes, 10, 90)).toEqual({ kind: "row", at: 1 });
    expect(board.pickTarget(boxes, 10, 140)).toEqual({ kind: "row", at: 1 });
    expect(board.pickTarget(boxes, 10, 180)).toEqual({ kind: "row", at: 2 });
    expect(board.pickTarget(boxes, 10, 900)).toEqual({ kind: "row", at: 2 });
  });
});

describe("analytics views are permanent", () => {
  test("a layout saved with everything hidden gets every view's main card back", () => {
    const views = Object.fromEntries(
      Object.entries(ANALYTICS_VIEW_SECTIONS).map(([k, list]) => [k, list.map((s) => ({ id: s.id, on: false }))])
    );
    const out = resolveAnalyticsLayout({ top: [{ id: "tiles", on: false }], views });
    const shown = Object.fromEntries(
      Object.entries(out.views).map(([k, rows]) => [k, rows.filter((r) => r.on).map((r) => r.id)])
    );
    expect(shown).toEqual({
      muscles: ["volume"],
      strength: ["trends"],
      exercises: ["explorer"],
      execution: ["execution"],
    });
    expect(out.top.find((r) => r.id === "tiles").on).toBe(false);
  });
});
