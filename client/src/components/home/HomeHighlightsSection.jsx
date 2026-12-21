import { WeeklyDigest, weeklyDigest, weeklyFacts } from "../analytics/WeeklyReport.jsx";
import { HomeSectionCard } from "./HomeSectionCard.jsx";

/** "Highlights": PR rows, Movers, Execution and Note lines for the last 7 days. */
export function HomeHighlightsSection({ report }) {
  if (report.status !== "ready") return null;
  const facts = weeklyFacts(report.current, report.prior);
  if (!facts.currentHasData) return null;

  const digest = weeklyDigest(report.current, report.prior, facts.priorEmpty);
  if (!digest) return null;

  /* The half-width card shows one PR row; this counts the rest. */
  const more = new Set(digest.prs.map((p) => p.exerciseName)).size - 1;

  return (
    <HomeSectionCard id="highlights" title="Highlights" aside="last 7 days">
      <WeeklyDigest digest={digest} />
      {more > 0 ? <p className="home-highlights__more muted small">+{more} more</p> : null}
    </HomeSectionCard>
  );
}
