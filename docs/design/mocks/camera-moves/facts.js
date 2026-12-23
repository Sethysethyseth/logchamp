const FACTS = (() => {
  const plan = [0, 2, 4, 6];
  const crowd = Array.from({ length: 11 }, () => Array.from({ length: 7 }, (_, d) => (plan.includes(d) ? 1 : 0)));
  return {
    lines: { home: ["THIS WEEK", "41 SETS"], analytics: ["CG BENCH", "170 X 8"], history: ["STREAK", "15 WEEKS"], library: ["BLOCK W4", ""], profile: ["WORKOUTS", "51"] },
    days: [1, 0, 1, 0, 1, 0, 1].map(Boolean),
    cells: [[2, 2, 2], [2, 2, 2], [2, 2, 2], [2, 1, 0], [0, 0, 0], [0, 0, 0]],
    earned: [true, false, false],
    history: { crowd, spot: { week: 10, day: 6, nth: 0 }, workouts: 51, weeks: 10 },
    gear: { kind: "bench", weight: 170 },
  };
})();
