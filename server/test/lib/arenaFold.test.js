const fs = require("fs");
const path = require("path");

const src = fs
  .readFileSync(path.join(__dirname, "../../../client/src/lib/arenaFold.js"), "utf8")
  .replace(/^export /gm, "");
const load = () => new Function(`${src}\nreturn { noteArenaEdge, setArenaFoldRoom, arenaArrivalScroll };`)();

/* A 487 px room that folds to 44 px: 443 px of scroll. */
const arriveAfter = (shown) => {
  const fold = load();
  if (shown !== undefined) fold.noteArenaEdge(shown);
  fold.setArenaFoldRoom(443, 487);
  return fold.arenaArrivalScroll();
};

describe("arenaArrivalScroll: a tab change never moves the page's top edge", () => {
  test("nothing left yet, or left with the whole room showing: the top", () => {
    expect(arriveAfter()).toBe(0);
    expect(arriveAfter(Infinity)).toBe(0);
    expect(arriveAfter(487)).toBe(0);
  });
  test("part of the room showing: the same part", () => {
    expect(arriveAfter(221)).toBe(266);
    expect(arriveAfter(88)).toBe(399);
  });
  test("folded stays folded, and never scrolls past the fold", () => {
    expect(arriveAfter(44)).toBe(443);
    expect(arriveAfter(0)).toBe(443);
  });
  test("a page with no open room starts at its top", () => {
    const fold = load();
    fold.noteArenaEdge(44);
    fold.setArenaFoldRoom(0, 160);
    expect(fold.arenaArrivalScroll()).toBe(0);
  });
});
