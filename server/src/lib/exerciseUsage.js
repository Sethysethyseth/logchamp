const prisma = require("./prisma");

/**
 * How much one user uses each lift, keyed like searchCatalog's rows
 * ("catalog:<id>", "user:<id>"). Usage unions logged session appearances with
 * saved-block appearances. What you log now counts in full; older logs and
 * lifts that only sit in a saved program (repeated every week) count for less.
 */
async function loadExerciseUsage(userId) {
  const rows = await prisma.$queryRaw`
    SELECT key, SUM(n)::float8 AS n
    FROM (
      SELECT
        CASE
          WHEN se."exerciseId" IS NOT NULL THEN 'catalog:' || se."exerciseId"
          WHEN se."userExerciseId" IS NOT NULL THEN 'user:' || se."userExerciseId"::text
          ELSE NULL
        END AS key,
        CASE WHEN ws."performedAt" > now() - interval '90 days' THEN 1 ELSE 0.3 END AS n
      FROM "SessionExercise" se
      INNER JOIN "WorkoutSession" ws ON ws.id = se."workoutSessionId"
      WHERE ws."userId" = ${userId}
      UNION ALL
      SELECT
        CASE
          WHEN bwe."exerciseId" IS NOT NULL THEN 'catalog:' || bwe."exerciseId"
          WHEN bwe."userExerciseId" IS NOT NULL THEN 'user:' || bwe."userExerciseId"::text
          ELSE NULL
        END AS key,
        0.2 AS n
      FROM "BlockWorkoutExercise" bwe
      INNER JOIN "BlockWorkout" bw ON bw.id = bwe."blockWorkoutId"
      INNER JOIN "BlockWeek" bwk ON bwk.id = bw."blockWeekId"
      INNER JOIN "BlockTemplate" bt ON bt.id = bwk."blockTemplateId"
      WHERE bt."userId" = ${userId}
    ) t
    WHERE key IS NOT NULL
    GROUP BY key
      `;
  const usage = new Map();
  for (const row of rows) {
    const key = row && row.key != null ? String(row.key) : "";
    const n = Number(row && row.n);
    if (key && Number.isFinite(n) && n > 0) usage.set(key, n);
  }
  return usage;
}

module.exports = { loadExerciseUsage };
