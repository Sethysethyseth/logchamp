/* Sets saved within one round trip can ask for the same place in the workout:
   none may be lost. The database is faked: it refuses a taken place, as the real one does. */
const mockSets = [];
const mockDb = {
  $transaction: (run) => run(mockDb),
  workoutSession: { findUnique: async () => ({ id: 1, userId: "u", completedAt: null }) },
  sessionExercise: { findFirst: async () => ({ id: 1 }) },
  workoutSet: {
    aggregate: async () => ({ _max: { order: Math.max(...mockSets.map((s) => s.order)) } }),
    create: async ({ data }) => {
      await new Promise((r) => setTimeout(r, 2));
      if (mockSets.some((s) => s.order === data.order)) throw Object.assign(new Error("taken"), { code: "P2002" });
      mockSets.push(data);
      return data;
    },
  },
};
jest.mock("../../src/lib/prisma", () => mockDb);
const { createSetForSession } = require("../../src/controllers/sessionController");

const save = (order, weight) =>
  new Promise((resolve, reject) => {
    const res = { status: (code) => ({ json: (body) => resolve({ code, body }) }) };
    createSetForSession(
      { authUserId: "u", params: { id: "1" }, body: { sessionExerciseId: 1, order, weight, reps: 5 } },
      res,
      reject
    );
  });

test("four sets that all ask for place 2 are all saved, each in its own place", async () => {
  mockSets.push({ order: 1, weight: 90 });
  const saved = await Promise.all([100, 105, 110, 115].map((w) => save(2, w)));
  expect(saved.map((s) => s.code)).toEqual([201, 201, 201, 201]);
  expect(mockSets.map((s) => s.order).sort()).toEqual([1, 2, 3, 4, 5]);
  expect(mockSets.map((s) => s.weight).sort((a, b) => a - b)).toEqual([90, 100, 105, 110, 115]);
});
