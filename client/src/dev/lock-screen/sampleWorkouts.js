/** Two made-up workouts in the shapes the API returns. */

const times = (n, set) => Array.from({ length: n }, () => ({ ...set }));
const sides = (n, set) => ["L", "R"].flatMap((side) => times(n, { ...set, side }));

/** [name, plan, last time's sets] */
const BLOCK_DAY = [
  [
    "Bench Press",
    { restSec: 150, sets: times(3, { reps: 8 }) },
    [{ weight: 185, reps: 8 }, { weight: 185, reps: 8 }, { weight: 180, reps: 9 }],
  ],
  ["Single-Arm Dumbbell Row", { restSec: 90, sets: times(2, { reps: 10 }) }, sides(2, { weight: 72.5, reps: 10 })],
  [
    "Chest-Supported Incline Dumbbell Rear Delt Raise",
    { restSec: 60, sets: times(2, { reps: 15, weight: 17.5 }) },
    times(2, { weight: 15, reps: 15 }),
  ],
  ["Pull-Up", { sets: times(2, { reps: 8 }) }, times(2, { reps: 8, weight: null })],
  ["Plank", { restSec: 45, sets: [{ durationSec: 45 }, { durationSec: 60 }] }, []],
];

const QUICK = [
  ["Back Squat", null, [{ weight: 225, reps: 5 }, { weight: 225, reps: 5 }, { weight: 235, reps: 3 }]],
  ["Romanian Deadlift", null, []],
  ["Standing Calf Raise", null, times(2, { weight: 135, reps: 12 })],
];

export function sampleWorkout(kind, nowMs) {
  const block = kind === "block";
  const rows = block ? BLOCK_DAY : QUICK;
  const startedAt = new Date(nowMs).toISOString();
  return {
    session: {
      id: 1,
      name: block ? "Winter Strength · W3 · Upper A" : "Leg day",
      startedAt,
      performedAt: startedAt,
      completedAt: null,
      workoutTemplate: null,
      blockContext: block ? { weekOrder: 3, dayName: "Upper A", blockName: "Winter Strength" } : null,
      sessionExercises: rows.map(([exerciseName, plan], i) => ({ id: i + 1, order: i + 1, exerciseName, plan })),
      sets: [],
    },
    lastPerformance: {
      exercises: rows.map(([, , sets], i) => ({
        sessionExerciseId: i + 1,
        sets: sets.map((set, k) => ({ order: k + 1, side: null, durationSec: null, ...set })),
      })),
    },
  };
}
