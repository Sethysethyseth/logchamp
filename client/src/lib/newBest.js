/* The record the "New best" card shows, from a summary's `prs`. Imports nothing. */

const RANK = { weightPR: 2, e1rmPR: 1 };

/**
 * The latest day's best record: a heaviest-ever set first, then an estimated
 * 1RM, then reps at a weight; the heavier one breaks a tie. Records without a
 * weight have nothing to load on a bar and are skipped.
 * @returns {{ name: string, weight: number, reps: number | null, e1rm: number | null, at: string, more: number } | null}
 *   `e1rm` only when that same set was an estimated 1RM record too; `more` = the week's other records.
 */
export function newBest(prs) {
  const all = Array.isArray(prs) ? prs : [];
  const day = (pr) => new Date(pr.performedAt).toDateString();
  const loaded = all.filter((pr) => Number(pr?.weight) > 0 && !Number.isNaN(new Date(pr.performedAt).getTime()));
  if (!loaded.length) return null;
  const last = loaded.reduce((a, b) => (new Date(b.performedAt) > new Date(a.performedAt) ? b : a));
  const top = loaded
    .filter((pr) => day(pr) === day(last))
    .reduce((a, b) => {
      const d = (RANK[b.type] || 0) - (RANK[a.type] || 0) || Number(b.weight) - Number(a.weight);
      return d > 0 ? b : a;
    });
  const same = loaded.find(
    (pr) =>
      pr.type === "e1rmPR" &&
      pr.exerciseName === top.exerciseName &&
      pr.performedAt === top.performedAt &&
      Number(pr.weight) === Number(top.weight) &&
      pr.reps === top.reps
  );
  return {
    name: top.exerciseName,
    weight: Number(top.weight),
    reps: top.reps ?? null,
    e1rm: same ? Number(same.value) : null,
    at: top.performedAt,
    more: all.length - 1,
  };
}
