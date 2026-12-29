const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as liftGear.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/quickSetSlots.js"), "utf8");
const NAMES = "pairBySide, pairStartOrder, orderForSide, afterRemoval, countNeedsSets, buildCanonicalQuickSlots, applyQuickHold";
const { pairBySide, pairStartOrder, orderForSide, afterRemoval, countNeedsSets, buildCanonicalQuickSlots, applyQuickHold } =
  new Function(`${src.replace(/^export /gm, "")}\nreturn { ${NAMES} };`)();

/* "L1 R2 _ R4": side + order, which is also the id. A plain set is "S3". */
const sets = (text) =>
  text.split(" ").filter((t) => t !== "_").map((t) => {
    const order = Number(t.slice(1));
    return { id: order, order, side: t[0] === "S" ? null : t[0] };
  });
const show = (text, sessionOrders) =>
  pairBySide(sets(text), sessionOrders).map(({ left, right, plain }) =>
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

  test("a side that was removed stays gone, and can be asked back for", () => {
    const rows = (sideChoices) =>
      buildCanonicalQuickSlots({ seId: 9, sortedSets: sets("L1 _ L3 R4"), perSideMode: true, sideGhostPairs: 3, sideChoices }).rows;
    expect(rows({ 1: "closed" })[0]).toMatchObject({ type: "single", setId: 1, side: "L" });
    expect(rows({ 1: "open" })[0].sides.map((s) => s.setId)).toEqual([1, null]);
    expect(build("L1 _ L3 R4")[0].type).toBe("single");
  });

  test("a pair added while rows are held arrives as the next numbered pair", () => {
    const added = applyQuickHold(build("L1 R2"), sets("L1 R2 L3 R4"), new Map()).rows[1];
    expect(added.sides.map((s) => s.labelOverride)).toEqual(["Set 2 - Left", "Set 2 - Right"]);
    const half = applyQuickHold(build("L1 R2"), sets("L1 R2 L3"), new Map()).rows[1];
    expect(half.labelOverride).toBe("Set 2 - Left");
  });
});

/* The workout knows every order in use, so a deleted side is told from another lift's set. */
describe("halves of different sets stay apart", () => {
  const own = (text) => sets(text).map((s) => s.order);
  test.each([
    ["right of set 1 and left of set 2 deleted", "L1 _ _ R4 L5 R6", ["L1", "R4", "L5+R6"]],
    ["first left and last right deleted", "_ R2 L3 _", ["R2", "L3"]],
    ["first left and last right deleted, three sets", "_ R2 L3 R4 L5 _", ["R2", "L3+R4", "L5"]],
    ["whole middle set deleted", "L1 R2 _ _ L5 R6", ["L1+R2", "L5+R6"]],
    ["right side always first", "R1 L2 R3 L4", ["L2+R1", "L4+R3"]],
  ])("%s", (_, text, expected) => {
    expect(show(text, own(text))).toEqual(expected);
  });

  test("another lift in between is not a deleted side", () => {
    expect(show("L1 R3", [1, 2, 3])).toEqual(["L1+R3"]);
    expect(show("L1 L3 R5 R7", [1, 2, 3, 4, 5, 6, 7])).toEqual(["L1+R5", "L3+R7"]);
  });
});

describe("where a side is saved", () => {
  /* Plays a workout the way the logger does: type into a row, delete, look at the rows. */
  function play(steps) {
    let list = [];
    const rows = new Map(); // row name -> { L, R } ids
    let id = 0;
    for (const step of steps) {
      const [verb, side, row] = step.split(" ");
      const slot = rows.get(row) ?? {};
      if (verb === "del") {
        list = list.filter((s) => s.id !== slot[side]);
        delete slot[side];
      } else {
        const beside = list.find((s) => s.id === slot[side === "L" ? "R" : "L"]) ?? null;
        const order = orderForSide(side, beside, list, list.map((s) => s.order));
        slot[side] = id += 1;
        list = [...list, { id, side, order }].sort((a, b) => a.order - b.order);
      }
      rows.set(row, slot);
    }
    const got = pairBySide(list, list.map((s) => s.order)).map(({ left, right }) => `${left?.id ?? "-"}/${right?.id ?? "-"}`);
    const want = [...rows.values()].filter((r) => r.L || r.R).map((r) => `${r.L ?? "-"}/${r.R ?? "-"}`);
    return { got: got.sort(), want: want.sort(), orders: list.map((s) => s.order) };
  }

  test.each([
    ["in order", ["log L a", "log R a", "log L b", "log R b"]],
    ["next set logged after a deleted right", ["log L a", "log R a", "log L b", "log R b", "del R b", "log L c", "log R c"]],
    ["the deleted right logged again, last", ["log L a", "log R a", "log L b", "log R b", "del R a", "log R a"]],
    ["both lefts first, then the second right", ["log L a", "log L b", "log R b", "log R a"]],
    ["both rights first", ["log R a", "log R b", "log L a", "log L b"]],
  ])("%s", (_, steps) => {
    const { got, want } = play(steps);
    expect(got).toEqual(want);
  });

  test("any mix of logging and deleting keeps every pair together", () => {
    let seed = 7;
    const rand = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let round = 0; round < 3000; round += 1) {
      const has = {};
      const steps = [];
      for (let i = 0; i < 10; i += 1) {
        const key = `${"LR"[rand(2)]} ${"abcd"[rand(4)]}`;
        steps.push(`${has[key] ? "del" : "log"} ${key}`);
        has[key] = !has[key];
      }
      const { got, want, orders } = play(steps);
      expect([steps, got]).toEqual([steps, want]);
      expect(new Set(orders).size).toBe(orders.length);
    }
  });
});

describe("last-time rows after a removal", () => {
  const before = pairBySide(sets("L1 R2 L3 R4"));
  test("one side: its row stays, the missing side is closed", () => {
    expect(afterRemoval({ before, sets: sets("L1 L3 R4"), rowCount: 3 })).toEqual({ cap: null, closed: [1] });
  });
  test("a whole row: one row fewer on screen, never none", () => {
    expect(afterRemoval({ before, sets: sets("L3 R4"), rowCount: 3 })).toEqual({ cap: 2, closed: [] });
    expect(afterRemoval({ before: before.slice(0, 1), sets: [], rowCount: 1 }).cap).toBe(1);
  });
  test("the count only saves or deletes sets for what empty rows cannot cover", () => {
    expect(countNeedsSets(2, 1, 3)).toBe(false); // hide one empty row
    expect(countNeedsSets(3, 1, 3)).toBe(false); // show it again
    expect(countNeedsSets(4, 1, 3)).toBe(true); // more than last time
    expect(countNeedsSets(1, 2, 3)).toBe(true); // fewer than logged
  });
});
