const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as liftGear.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/quickSetSlots.js"), "utf8");
const { pairBySide, pairStartOrder, buildCanonicalQuickSlots, applyQuickHold, quickHoldIsStale } = new Function(
  `${src.replace(/^export /gm, "")}\nreturn { pairBySide, pairStartOrder, buildCanonicalQuickSlots, applyQuickHold, quickHoldIsStale };`
)();

/* "L1 R2 _ R4": side + order, which is also the id. A plain set is "S3". */
const sets = (text) =>
  text.split(" ").filter((t) => t !== "_").map((t) => {
    const order = Number(t.slice(1));
    return { id: order, order, side: t[0] === "S" ? null : t[0] };
  });
const show = (text) =>
  pairBySide(sets(text)).map(({ left, right, plain }) =>
    [left && `L${left.id}`, right && `R${right.id}`, plain && `S${plain.id}`].filter(Boolean).join("+")
  );

describe("pairBySide", () => {
  test.each([
    ["whole pairs", "L1 R2 L3 R4", ["L1+R2", "L3+R4"]],
    ["right of set 1 deleted", "L1 _ L3 R4", ["L1", "L3+R4"]],
    ["left of set 1 deleted", "R2 L3 R4", ["R2", "L3+R4"]],
    ["left of set 2 deleted", "L1 R2 _ R4", ["L1+R2", "R4"]],
    ["middle right deleted", "L1 R2 L3 _ L5 R6", ["L1+R2", "L3", "L5+R6"]],
    ["all lefts logged first", "L1 L2 R3 R4", ["L1+R3", "L2+R4"]],
    ["lefts first, another lift in between", "L1 L3 R5 R7", ["L1+R5", "L3+R7"]],
    ["right before left", "R1 L2", ["L2+R1"]],
    ["sets logged before L/R was turned on", "S1 S2 L3 R4", ["S1", "S2", "L3+R4"]],
    ["right side always first", "R1 L2 R3 L4", ["L2+R1", "L4+R3"]],
    ["one set", "R1", ["R1"]],
  ])("%s", (_, text, expected) => {
    expect(show(text)).toEqual(expected);
  });

  test("a pair added after a deleted right starts its own set", () => {
    // L3 lost its right (4); the next free order is 4 again.
    const start = pairStartOrder(sets("L3"), 4);
    expect(start).toBe(5);
    expect(show(`L3 L${start} R${start + 1}`)).toEqual(["L3", "L5+R6"]);
    // Nothing to keep apart: whole pairs, plain sets, or a gap already there.
    expect(pairStartOrder(sets("L1 R2"), 3)).toBe(3);
    expect(pairStartOrder(sets("S1"), 2)).toBe(2);
    expect(pairStartOrder(sets("L1"), 5)).toBe(5);
    expect(pairStartOrder([], 1)).toBe(1);
  });

  test("never two of the same side together, never a set lost", () => {
    for (let bits = 1; bits < 3 ** 7; bits += 1) {
      const list = [];
      for (let i = 0, n = bits; i < 7; i += 1, n = Math.floor(n / 3)) {
        if (n % 3) list.push({ id: i, order: i, side: n % 3 === 1 ? "L" : "R" });
      }
      const units = pairBySide(list);
      expect(units.every((u) => (!u.left || u.left.side === "L") && (!u.right || u.right.side === "R"))).toBe(true);
      expect(units.flatMap((u) => [u.left, u.right]).filter(Boolean)).toHaveLength(list.length);
    }
  });
});

describe("quick logger rows after a side is deleted", () => {
  const build = (text, sideGhostPairs = 0) =>
    buildCanonicalQuickSlots({ seId: 9, sortedSets: sets(text), perSideMode: true, sideGhostPairs }).rows;

  test("the side left behind keeps its own label", () => {
    const [first, second] = build("L1 _ L3 R4");
    expect(first).toMatchObject({ type: "single", setId: 1, side: "L", labelOverride: "Set 1 - Left" });
    expect(second.sides.map((s) => [s.labelOverride, s.setId])).toEqual([["Set 2 - Left", 3], ["Set 2 - Right", 4]]);
  });

  test("with last time on screen, the side still to log keeps its row", () => {
    const rows = build("L1", 2);
    expect(rows).toHaveLength(2);
    expect(rows[0].sides.map((s) => [s.side, s.isDraft])).toEqual([["L", false], ["R", true]]);
    expect(rows[1].sides.every((s) => s.isDraft)).toBe(true);
  });

  test("a hold that shows a deleted set is stale; one that only gains a set is not", () => {
    const held = build("L1 R2");
    expect(quickHoldIsStale(held, sets("L1"), new Map())).toBe(true);
    expect(quickHoldIsStale(held, sets("L1 R2 L3"), new Map())).toBe(false);
  });

  test("a pair added while rows are held arrives as the next numbered pair", () => {
    const added = applyQuickHold(build("L1 R2"), sets("L1 R2 L3 R4"), new Map()).rows[1];
    expect(added.sides.map((s) => s.labelOverride)).toEqual(["Set 2 - Left", "Set 2 - Right"]);
    const half = applyQuickHold(build("L1 R2"), sets("L1 R2 L3"), new Map()).rows[1];
    expect(half.labelOverride).toBe("Set 2 - Left");
  });
});
