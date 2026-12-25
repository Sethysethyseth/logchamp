const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as slopCheck.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/tourGhost.js"), "utf8");
const load = (localStorage) =>
  new Function(
    "localStorage",
    `${src.replace(/^export /gm, "")}\nreturn { ghostStateFor, nextGhostState, isGhostRoute, loadGhostState, recordTourClosed, subscribeGhost };`
  )(localStorage);

const memory = () => {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
  };
};

const { ghostStateFor, nextGhostState, isGhostRoute } = load(memory());

describe("tour ghost", () => {
  test("bailing haunts, helping rests", () => {
    expect(nextGhostState(null, false, true)).toBe("haunted");
    expect(nextGhostState("haunted", false, true)).toBe("haunted");
    expect(nextGhostState("haunted", true, true)).toBe("rested");
  });

  test("rested is final on prod, not off it", () => {
    expect(nextGhostState("rested", false, true)).toBe("rested");
    expect(nextGhostState("rested", false, false)).toBe("haunted");
  });

  test("another release's state and garbage do not haunt", () => {
    expect(ghostStateFor(JSON.stringify({ releaseId: "r1", state: "haunted" }), "r1")).toBe("haunted");
    expect(ghostStateFor(JSON.stringify({ releaseId: "r1", state: "haunted" }), "r2")).toBeNull();
    for (const raw of [null, "", "nope", "null", "7", '"haunted"', '{"releaseId":"r1","state":"boo"}']) {
      expect(ghostStateFor(raw, "r1")).toBeNull();
    }
  });

  test("state is kept per account and tells whoever is listening", () => {
    const ghost = load(memory());
    const heard = jest.fn();
    ghost.subscribeGhost(heard);
    ghost.recordTourClosed("ann", "r1", false, true);
    expect(ghost.loadGhostState("ann", "r1")).toBe("haunted");
    expect(ghost.loadGhostState("bob", "r1")).toBeNull();
    expect(ghost.loadGhostState("ann", "r2")).toBeNull();
    ghost.recordTourClosed("ann", "r1", true, true);
    ghost.recordTourClosed("ann", "r1", false, true);
    expect(ghost.loadGhostState("ann", "r1")).toBe("rested");
    expect(heard).toHaveBeenCalledTimes(3);
  });

  test("storage that throws never does", () => {
    const boom = () => {
      throw new Error("private mode");
    };
    const ghost = load({ getItem: boom, setItem: boom });
    expect(() => ghost.recordTourClosed("ann", "r1", false, true)).not.toThrow();
    expect(ghost.loadGhostState("ann", "r1")).toBeNull();
  });

  test("it stays away from a workout being logged", () => {
    for (const p of ["/log-workout", "/sessions/abc"]) expect(isGhostRoute(p)).toBe(false);
    for (const p of ["/", "/sessions", "/analytics"]) expect(isGhostRoute(p)).toBe(true);
  });
});
