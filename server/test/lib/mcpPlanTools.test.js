const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { InMemoryTransport } = require("@modelcontextprotocol/sdk/inMemory.js");
const { createMcpServerForUser } = require("../../src/ai/mcpServer");
const planAccess = require("../../src/ai/planAccess");
const { createWorkoutDraft } = require("../../src/ai/workoutDraftAccess");
const { lookupExercises } = require("../../src/ai/exerciseLookup");

const ME = "me";
const NOW = new Date("2026-12-23T12:00:00.000Z");
const NY = "America/New_York";

const consent = (more) => ({ grantedAt: NOW, revokedAt: null, ...more });
const set = (order, more) => ({ order, reps: 8, repsMax: 12, weight: 100, rir: 2, ...more });
const day = (order, name) => ({
  order,
  name,
  exercises: [{ order: 1, exerciseName: "Leg Press", notes: "slow", restSec: 90, blockWorkoutSets: [set(1), set(2)] }],
});
const block = (id, userId, more) => ({
  id,
  userId,
  name: `Block ${id}`,
  isDraft: false,
  sourceUnit: null,
  useRIR: true,
  updatedAt: NOW,
  _count: { weeks: 2 },
  weeks: [
    { order: 1, workouts: [day(1, "Push"), day(2, "Legs")] },
    { order: 2, workouts: [day(1, "Push"), day(2, "Legs")] },
  ],
  ...more,
});

function fakeDb({ allow = consent({ plansAllowedAt: NOW, blockDraftsAllowedAt: NOW }), today = 0, open = 0 } = {}) {
  const blocks = [block(1, ME), block(2, "other"), block(3, ME, { isDraft: true, sourceUnit: "kg" })];
  const workouts = [
    { id: 5, userId: ME, name: "Arms", isDraft: false, useRPE: true, updatedAt: NOW, exercises: [{ order: 1, exerciseName: "Barbell Curl", templateSets: [{ order: 1, reps: 10, weight: 60, rpe: 8 }] }] },
    { id: 6, userId: "other", name: "Secret", exercises: [] },
  ];
  const mine = (rows) => async ({ where }) => rows.filter((r) => r.userId === where.userId && (where.id === undefined || r.id === where.id));
  const first = (rows) => async (q) => (await mine(rows)(q))[0] ?? null;
  const created = [];
  return {
    created,
    aiConsent: { findUnique: async () => allow },
    blockTemplate: { findMany: mine(blocks), findFirst: first(blocks) },
    blockRun: {
      findFirst: async ({ where }) =>
        where.userId === ME && {
          id: 9,
          blockTemplateId: 1,
          blockTemplate: blocks[0],
          sessions: [{ id: 1, blockWeekOrder: 1, blockWorkoutOrder: 1, completedAt: NOW }],
        },
    },
    userExercise: { findMany: async () => [] },
    workoutTemplate: {
      findMany: mine(workouts),
      findFirst: first(workouts),
      count: async ({ where }) => (where.isDraft ? open : today),
      create: async ({ data }) => {
        created.push(data);
        return { id: 77, name: data.name, exercises: data.exercises.create };
      },
    },
  };
}

describe("reading plans", () => {
  const { loadPlans, loadBlockPlan, loadSavedWorkout } = planAccess;

  test("off by default, and off again once AI access is", async () => {
    for (const allow of [null, consent(), consent({ plansAllowedAt: NOW, revokedAt: NOW })]) {
      const prisma = fakeDb({ allow });
      expect(await loadPlans(ME, {}, { prisma })).toEqual({ error: "plans_off" });
      expect(await loadBlockPlan(ME, { blockId: 1 }, { prisma })).toEqual({ error: "plans_off" });
      expect(await loadSavedWorkout(ME, { savedWorkoutId: 5 }, { prisma })).toEqual({ error: "plans_off" });
    }
  });

  test("lists only the user's own, with the next day in full", async () => {
    const out = await loadPlans(ME, { unit: "lb" }, { prisma: fakeDb() });
    expect(out.blocks.map((b) => b.blockId)).toEqual([1, 3]);
    expect(out.savedWorkouts.map((w) => w.savedWorkoutId)).toEqual([5]);
    expect(out.running.nextUp).toMatchObject({ week: 1, day: 2, name: "Legs", effort: "rir", exercises: [{ name: "Leg Press", notes: "slow" }] });
  });

  test("another user's plan looks like one that does not exist", async () => {
    const prisma = fakeDb();
    for (const blockId of [2, 99, -1, 3e9]) expect(await loadBlockPlan(ME, { blockId }, { prisma })).toEqual({ error: "plan_not_found" });
    for (const savedWorkoutId of [6, 99]) expect(await loadSavedWorkout(ME, { savedWorkoutId }, { prisma })).toEqual({ error: "plan_not_found" });
  });

  test("one week, a missing week, and a draft in the unit it was written in", async () => {
    const prisma = fakeDb();
    const week = await loadBlockPlan(ME, { blockId: 1, week: 2, unit: "lb" }, { prisma });
    expect([week.weeksTotal, week.week, week.block.weeks.length, week.block.unit]).toEqual([2, 2, 1, "lb"]);
    expect(await loadBlockPlan(ME, { blockId: 1, week: 3 }, { prisma })).toEqual({ error: "week_not_found", weeksTotal: 2 });
    expect((await loadBlockPlan(ME, { blockId: 3, unit: "lb" }, { prisma })).block.unit).toBe("kg");
  });

  test("a saved workout can be sent straight back as a draft", async () => {
    const prisma = fakeDb();
    const { workout } = await loadSavedWorkout(ME, { savedWorkoutId: 5, unit: "lb" }, { prisma });
    expect((await createWorkoutDraft(ME, workout, { unit: "lb" }, { prisma })).savedWorkoutId).toBe(77);
  });
});

describe("workout drafts", () => {
  const workout = (more) => ({
    name: "Legs",
    unit: "kg",
    effort: "rir",
    exercises: [
      { name: "Leg Press", notes: "slow", restSec: 90, sets: [{ reps: 8, repsMax: 12, weight: 100, rir: 2 }, { reps: 6, repsMax: 8, weight: 110, rir: 1 }] },
      { name: "Plank", sets: 2, durationSec: 30 },
      { name: "Moon Lunge", sets: 3, reps: 10 },
    ],
    ...more,
  });

  test("lands as a private draft, converted to the user's unit, with nothing lost", async () => {
    const prisma = fakeDb();
    const out = await createWorkoutDraft(ME, workout({ userId: "other", isDraft: false, isPublic: true }), { unit: "lb" }, { prisma });
    expect(out).toMatchObject({ weightUnit: "lb", unmatchedExercises: ["Moon Lunge"], stats: { exercises: 3, sets: 7 } });
    const [row] = prisma.created;
    expect(row).toMatchObject({ userId: ME, isDraft: true, isPublic: false, source: "connector", useRIR: true, useRPE: false });
    const [press, plank] = row.exercises.create;
    expect(press.templateSets.create.map((s) => s.weight)).toEqual([220.5, 242.5]);
    expect(press.notes).toBe("slow\nReps: 8-12 / 6-8. Rest: 90 sec");
    expect(plank.notes).toBe("Time: 30 sec");
  });

  test("a user who never picked a unit gets the numbers as written", async () => {
    const prisma = fakeDb();
    expect((await createWorkoutDraft(ME, workout(), {}, { prisma })).weightUnit).toBe("kg");
    expect(prisma.created[0].exercises.create[0].templateSets.create[0].weight).toBe(100);
  });

  test.each([
    ["the switch off", { allow: consent({ plansAllowedAt: NOW }) }, {}, "drafts_off"],
    ["no unit", {}, { unit: undefined }, "unit_required"],
    ["a bad set", {}, { exercises: [{ name: "Squat", sets: [{ reps: -1 }] }] }, "invalid_workout"],
    ["no exercises", {}, { exercises: undefined }, "invalid_workout"],
    ["ten today", { today: 10 }, {}, "daily_limit"],
    ["twenty open", { open: 20 }, {}, "too_many_drafts"],
  ])("refused: %s", async (_, db, more, error) => {
    const prisma = fakeDb(db);
    const out = await createWorkoutDraft(ME, workout(more), {}, { prisma });
    expect(out.error).toBe(error);
    if (out.errors) expect(out.errors[0].path).toMatch(/^exercises/);
    expect(prisma.created).toEqual([]);
  });
});

test("exercise lookup says what a name is tracked as, custom lifts included", async () => {
  const prisma = { userExercise: { findMany: async () => [{ id: 4, name: "Moon Lunge", normalizedName: "moon lunge", muscles: { quadriceps: "primary" } }] } };
  const { results } = await lookupExercises(ME, { names: ["leg press", "moon lunge", "rdl", "zzqqxx"], limit: 3 }, { prisma, loadExerciseUsage: async () => new Map() });
  expect(results.map((r) => r.trackedAs)).toEqual([expect.stringMatching(/leg press/i), "Moon Lunge", expect.stringMatching(/deadlift/i), null]);
  expect(results[1].matches[0]).toMatchObject({ custom: true, userExerciseId: 4 });
  for (const r of results) expect(r.matches.length).toBeLessThanOrEqual(3);
});

describe("over MCP", () => {
  async function withClient(deps, fn) {
    const [a, b] = InMemoryTransport.createLinkedPair();
    const server = createMcpServerForUser(ME, "me@example.com", deps);
    const client = new Client({ name: "test", version: "1.0.0" });
    await server.connect(b);
    await client.connect(a);
    try {
      const call = async (name, args = {}) => {
        const result = await client.callTool({ name, arguments: args });
        return { error: result.isError === true, ...JSON.parse(result.content[0].text) };
      };
      return await fn(call, client);
    } finally {
      await client.close();
      await server.close();
    }
  }

  test("plain dates reach the loaders as the user's own days", async () => {
    const loadSummary = jest.fn(async () => ({ perExercise: [] }));
    const loadRecentSessions = jest.fn(async () => ({ sessions: [{ workoutId: 1, date: "2026-12-23T02:00:00.000Z" }] }));
    await withClient({ prefs: { weightUnit: "kg", timeZone: NY }, loadSummary, loadRecentSessions }, async (call) => {
      const out = await call("get_training_summary", { from: "2026-12-22", to: "2026-12-22" });
      expect(out.lifter).toMatchObject({ weightUnit: "kg", timeZone: NY });
      expect(out.lifter.weightUnitNote).toBeUndefined();
      expect((await call("get_recent_sessions", { from: "2026-12-22" })).sessions[0].day).toBe("2026-12-22");
      expect((await call("get_training_summary", { from: "2026-12-22", to: "" })).error).toMatch(/required/);
      expect((await call("get_training_summary", { from: "2026-02-31", to: "2026-12-22" })).error).toMatch(/from must be/);
    });
    expect(loadSummary.mock.calls[0][1]).toMatchObject({ from: new Date("2026-12-22T05:00:00Z"), to: new Date("2026-12-23T04:59:59.999Z") });
    expect(loadRecentSessions.mock.calls[0][1].from).toEqual(new Date("2026-12-22T05:00:00Z"));
  });

  test("an unknown unit and time zone are said out loud, not guessed", async () => {
    await withClient({ lookupExercises: async () => ({ results: [] }) }, async (call) => {
      const { lifter } = await call("search_exercises", { names: ["squat"] });
      expect(lifter).toMatchObject({ weightUnit: "lb", weightUnitNote: expect.any(String), timeZone: "UTC", timeZoneNote: expect.any(String) });
    });
  });

  test("identity comes from the connection, and hints say what writes", async () => {
    const createDraft = jest.fn(async () => ({ savedWorkoutId: 1 }));
    const plans = { loadPlans: jest.fn(async () => ({})), loadBlockPlan: jest.fn(async () => ({ error: "plans_off" })) };
    await withClient({ createWorkoutDraft: createDraft, plans }, async (call, client) => {
      await call("create_workout_draft", { userId: "other", name: "A", unit: "lb", effort: "rir", exercises: [] });
      await call("list_plans", { userId: "other" });
      expect((await call("get_plan", { blockId: 1 })).error).toMatch(/Let assistants see plans and notes/);
      expect((await call("get_plan", { blockId: 1, savedWorkoutId: 2 })).error).toMatch(/exactly one/);
      expect((await call("get_plan")).error).toMatch(/exactly one/);
      const { tools } = await client.listTools();
      const readOnly = (n) => tools.find((t) => t.name === n).annotations.readOnlyHint;
      expect(["list_plans", "get_plan", "search_exercises", "create_workout_draft"].map(readOnly)).toEqual([true, true, true, false]);
      expect(client.getInstructions()).toMatch(/cannot log workouts/);
    });
    for (const f of [createDraft, plans.loadPlans, plans.loadBlockPlan]) expect(f.mock.calls[0][0]).toBe(ME);
  });
});
