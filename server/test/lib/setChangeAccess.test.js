const A = require("../../src/ai/setChangeAccess");
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { InMemoryTransport } = require("@modelcontextprotocol/sdk/inMemory.js");
const { createMcpServerForUser } = require("../../src/ai/mcpServer");

const ME = "me";
const NOW = new Date("2026-12-23T12:00:00.000Z");
const MIN = 60 * 1000;

/** Just enough Prisma, over plain rows, to run the real where clauses. */
function fakeDb({ allowed = true } = {}) {
  const sessions = [
    { id: 1, userId: ME, performedAt: NOW, completedAt: NOW },
    { id: 2, userId: ME, performedAt: NOW, completedAt: null },
    { id: 3, userId: "other", performedAt: NOW, completedAt: NOW },
  ];
  const set = (id, sessionId, more) => ({ id, sessionId, order: id, weight: 160, reps: 66, rir: 2, rpe: null, side: null, notes: "secret", durationSec: null, ...more });
  let sets = [set(10, 1), set(11, 1, { side: "L" }), set(12, 1, { side: "R" }), set(20, 2), set(30, 3)];
  let changes = [];
  const sessionOf = (s) => sessions.find((x) => x.id === s.sessionId);
  const owned = (s, w) => sessionOf(s).userId === w.userId && (!w.completedAt || sessionOf(s).completedAt != null);
  const cmp = (have, want) => {
    if (want && typeof want === "object" && !(want instanceof Date)) {
      return (!want.gte || (have && have >= want.gte)) && (!want.lt || (have && have < want.lt)) && (!want.in || want.in.includes(have));
    }
    return have === want;
  };
  const hits = (row, where) => Object.entries(where).every(([k, v]) => (k === "workoutSession" ? owned(row, v) : cmp(row[k], v)));
  const db = {
    aiConsent: { findUnique: async () => ({ grantedAt: NOW, revokedAt: null, setEditsAllowedAt: allowed ? NOW : null }) },
    workoutSession: {
      findFirst: async ({ where }) => {
        const s = sessions.find((x) => hits(x, where));
        return s && { ...s, name: null, workoutTemplate: { name: "Legs" }, sessionExercises: [{ exerciseName: "Leg Extensions", sets: sets.filter((x) => x.sessionId === s.id) }] };
      },
    },
    workoutSet: {
      findMany: async ({ where }) =>
        sets.filter((s) => hits(s, where)).map((s) => ({ ...s, workoutSession: sessionOf(s), sessionExercise: { exerciseName: "Leg Extensions", sets: sets.filter((x) => x.sessionId === s.sessionId) } })),
      updateMany: async ({ where, data }) => {
        const found = sets.filter((s) => hits(s, where));
        sets = sets.map((s) => (found.includes(s) ? { ...s, ...data } : s));
        return { count: found.length };
      },
    },
    aiSetChange: {
      create: async ({ data }) => {
        const row = { id: changes.length + 1, appliedAt: null, undoneAt: null, ...data };
        changes.push(row);
        return row;
      },
      count: async ({ where }) => changes.filter((c) => hits(c, where)).length,
      findFirst: async ({ where }) => changes.find((c) => hits(c, where)) ?? null,
      findMany: async ({ where }) => changes.filter((c) => hits(c, where)),
      deleteMany: async ({ where }) => {
        changes = changes.filter((c) => !hits(c, where));
      },
      updateMany: async ({ where, data }) => {
        const found = changes.filter((c) => hits(c, where));
        changes = changes.map((c) => (found.includes(c) ? { ...c, ...data } : c));
        return { count: found.length };
      },
    },
    $transaction: async (fn) => {
      const before = [sets, changes];
      try {
        return await fn(db);
      } catch (err) {
        [sets, changes] = before;
        throw err;
      }
    },
  };
  return { db, get: (id) => sets.find((s) => s.id === id), edit: (id, data) => { sets = sets.map((s) => (s.id === id ? { ...s, ...data } : s)); }, changes: () => changes };
}

const at = (ms = 0) => ({ now: () => new Date(NOW.getTime() + ms) });

describe("permission", () => {
  test("off: nothing can be read, proposed, applied, undone or listed by an assistant", async () => {
    const { db, changes } = fakeDb({ allowed: false });
    const results = await Promise.all([
      A.loadWorkout(ME, 1, { prisma: db }),
      A.proposeSetChange(ME, [{ setId: 10, reps: 6 }], { prisma: db }),
      A.applySetChange(ME, 1, { prisma: db }),
      A.undoSetChangeForAssistant(ME, 1, { prisma: db }),
      A.listSetChangesForAssistant(ME, { prisma: db }),
    ]);
    expect(results).toEqual(Array(5).fill({ error: "set_access_off" }));
    expect(changes()).toEqual([]);
  });
});

describe("reading a workout", () => {
  test("sets with ids and per-side labels, never notes", async () => {
    const { db } = fakeDb();
    const out = await A.loadWorkout(ME, 1, { prisma: db });
    expect(out).toMatchObject({ workoutId: 1, name: "Legs", finished: true });
    expect(out.exercises[0].sets.map((s) => [s.setId, s.label])).toEqual([[10, "Set 1"], [11, "Set 1 left"], [12, "Set 1 right"]]);
    expect(JSON.stringify(out)).not.toContain("secret");
  });
  test("someone else's workout looks like a missing one", async () => {
    const { db } = fakeDb();
    for (const id of [3, 99, -1, 3e9, "1"]) {
      expect(await A.loadWorkout(ME, id, { prisma: db })).toEqual({ error: "workout_not_found" });
    }
  });
});

describe("proposing", () => {
  test("stores before and after and changes nothing", async () => {
    const { db, get } = fakeDb();
    const out = await A.proposeSetChange(ME, [{ setId: 10, reps: 6, weight: 160 }], { prisma: db, ...at() });
    expect(out).toMatchObject({ changeId: 1, status: "proposed", appliedAt: null });
    expect(out.sets).toEqual([expect.objectContaining({ setId: 10, exercise: "Leg Extensions", label: "Set 1", before: { reps: 66 }, after: { reps: 6 }, was: { weight: 160, reps: 66, rir: 2, rpe: null } })]);
    expect(get(10).reps).toBe(66);
  });
  test.each([
    ["another person's set", [{ setId: 30, reps: 6 }], "sets_not_found"],
    ["a set in an unfinished workout", [{ setId: 20, reps: 6 }], "sets_not_found"],
    ["one good and one bad set", [{ setId: 10, reps: 6 }, { setId: 30, reps: 6 }], "sets_not_found"],
    ["clearing reps", [{ setId: 10, reps: null }], "invalid_change"],
    ["zero reps", [{ setId: 10, reps: 0 }], "invalid_change"],
    ["negative weight", [{ setId: 10, weight: -5 }], "invalid_change"],
    ["absurd weight", [{ setId: 10, weight: 99999 }], "invalid_change"],
    ["half a rep in reserve", [{ setId: 10, rir: 1.5 }], "invalid_change"],
    ["a filter instead of a number", [{ setId: 10, reps: { gt: 0 } }], "invalid_change"],
    ["a filter instead of an id", [{ setId: { gt: 0 }, reps: 6 }], "invalid_change"],
    ["other columns", [{ setId: 10, workoutSessionId: 3, notes: "x" }], "invalid_change"],
    ["the same set twice", [{ setId: 10, reps: 6 }, { setId: 10, reps: 7 }], "invalid_change"],
    ["numbers it already has", [{ setId: 10, reps: 66 }], "invalid_change"],
    ["nothing", [], "invalid_change"],
    ["too many sets", Array.from({ length: 51 }, (_, i) => ({ setId: i + 1, reps: 5 })), "invalid_change"],
  ])("refuses %s", async (_, changes, error) => {
    const { db, changes: rows } = fakeDb();
    expect((await A.proposeSetChange(ME, changes, { prisma: db })).error).toBe(error);
    expect(rows()).toEqual([]);
  });
});

describe("applying and undoing", () => {
  const propose = (db, changes = [{ setId: 10, reps: 6 }]) => A.proposeSetChange(ME, changes, { prisma: db, ...at() });

  test("apply once, undo once, back to exactly what it was", async () => {
    const { db, get } = fakeDb();
    const start = get(10);
    await propose(db, [{ setId: 10, reps: 6, rir: null }]);
    expect((await A.applySetChange(ME, 1, { prisma: db, ...at(MIN) })).status).toBe("applied");
    expect(get(10)).toMatchObject({ weight: 160, reps: 6, rir: null });
    expect(await A.applySetChange(ME, 1, { prisma: db, ...at(MIN) })).toEqual({ error: "change_not_found" });
    expect((await A.undoSetChange(ME, 1, { prisma: db, ...at(MIN) })).status).toBe("undone");
    expect(get(10)).toEqual(start);
    expect(await A.undoSetChange(ME, 1, { prisma: db })).toEqual({ error: "change_not_found" });
  });
  test("a proposal is only good for an hour, and only for its owner", async () => {
    const { db, get } = fakeDb();
    await propose(db);
    expect(await A.applySetChange("other", 1, { prisma: db, ...at(MIN) })).toEqual({ error: "change_not_found" });
    expect(await A.applySetChange(ME, 1, { prisma: db, ...at(61 * MIN) })).toEqual({ error: "change_not_found" });
    expect(get(10).reps).toBe(66);
  });
  test("a set edited since: none of the change is written, and it stays unapplied", async () => {
    const { db, get, edit, changes } = fakeDb();
    await propose(db, [{ setId: 10, reps: 6 }, { setId: 11, reps: 6 }]);
    edit(11, { reps: 8 });
    expect(await A.applySetChange(ME, 1, { prisma: db, ...at(MIN) })).toEqual({ error: "sets_changed_since" });
    expect([get(10).reps, get(11).reps, changes()[0].status]).toEqual([66, 8, "proposed"]);
  });
  test("undo never overwrites a newer edit; other people cannot undo", async () => {
    const { db, get, edit } = fakeDb();
    await propose(db);
    await A.applySetChange(ME, 1, { prisma: db, ...at(MIN) });
    expect(await A.undoSetChange("other", 1, { prisma: db })).toEqual({ error: "change_not_found" });
    edit(10, { reps: 7 });
    expect(await A.undoSetChange(ME, 1, { prisma: db })).toEqual({ error: "sets_changed_since" });
    expect(get(10).reps).toBe(7);
  });
  test("a daily limit on applied changes", async () => {
    const { db } = fakeDb();
    for (let i = 0; i < A.DAILY_LIMIT; i++) {
      const { changeId } = await propose(db, [{ setId: 10, reps: i + 1 }]);
      expect((await A.applySetChange(ME, changeId, { prisma: db, ...at(MIN) })).status).toBe("applied");
    }
    const { changeId } = await propose(db, [{ setId: 10, reps: 100 }]);
    expect(await A.applySetChange(ME, changeId, { prisma: db, ...at(MIN) })).toEqual({ error: "daily_limit" });
  });
  test("the list shows changes that were made, not open proposals", async () => {
    const { db } = fakeDb();
    await propose(db);
    await propose(db, [{ setId: 11, reps: 6 }]);
    await A.applySetChange(ME, 2, { prisma: db, ...at(MIN) });
    expect((await A.listSetChanges(ME, { prisma: db })).changes.map((c) => c.changeId)).toEqual([2]);
  });
});

describe("tools", () => {
  test("writes are marked as such, and identity is never an argument", async () => {
    const seen = [];
    const spy = (name) => async (userId, arg) => {
      seen.push([name, userId, arg]);
      return { ok: true };
    };
    const setChanges = Object.fromEntries(["loadWorkout", "proposeSetChange", "applySetChange", "undoSetChangeForAssistant", "listSetChangesForAssistant"].map((n) => [n, spy(n)]));
    const [c, s] = InMemoryTransport.createLinkedPair();
    const server = createMcpServerForUser(ME, "me@example.com", { setChanges });
    const client = new Client({ name: "t", version: "1" });
    await server.connect(s);
    await client.connect(c);
    const { tools } = await client.listTools();
    const hints = (name) => tools.find((t) => t.name === name).annotations;
    expect(hints("get_workout").readOnlyHint).toBe(true);
    for (const name of ["apply_set_changes", "undo_set_changes"]) {
      expect(hints(name)).toMatchObject({ readOnlyHint: false, destructiveHint: true });
    }
    const call = (name, args) => client.callTool({ name, arguments: { ...args, userId: "other" } });
    await call("get_workout", { workoutId: 1 });
    await call("propose_set_changes", { changes: [{ setId: 10, reps: 6, workoutSessionId: 3 }] });
    await call("apply_set_changes", { changeId: 1 });
    await call("undo_set_changes", { changeId: 1 });
    await call("list_set_changes", {});
    expect(seen.map((x) => x[1])).toEqual(Array(5).fill(ME));
    expect(seen[1][2]).toEqual([{ setId: 10, reps: 6 }]);
    await client.close();
  });
});
