import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import "../styles/analytics-motion.css";
import "../styles/five-tabs.css";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { MusclesEmptyGhost, StrengthEmptyGhost } from "../components/analytics/EmptyStateGhosts.jsx";
import { LiftList } from "../components/analytics/LiftList.jsx";
import { LiftPage } from "../components/analytics/LiftPage.jsx";
import { MuscleList } from "../components/analytics/MuscleList.jsx";
import { RangeBar } from "../components/analytics/RangeBar.jsx";
import { Lift as LiftBox, Muscles as MusclesBox } from "../components/glance/AnalyticsGlance.jsx";
import { GlancePage } from "../components/glance/GlancePage.jsx";
import { PinnedViewSwitch, ViewSwitch } from "../components/lifts/ViewSwitch.jsx";
import { Reveal } from "../components/motion/Reveal.jsx";
import { useHoldUntilSeen } from "../components/motion/useHoldUntilSeen.js";
import { useOpenLift } from "../components/motion/useOpenLift.js";
import { useSlideIn } from "../components/motion/useSlideIn.js";
import { hasPlayedEntrance, markEntrancePlayed, setAnalyticsQuiet } from "../lib/analyticsSessionCache.js";
import { loadAnalyticsScope, saveAnalyticsScope } from "../lib/analyticsScopePref.js";
import { publishArenaFacts } from "../lib/arenaFacts.js";
import { pickedLift, readArenaPick, subscribeArenaPick } from "../lib/arenaPick.js";
import { pullUpPage } from "../lib/glance.js";
import { hasGlance } from "../lib/glanceFacts.js";
import { liftGroups } from "../lib/liftGroups.js";
import { startUnderTabs, tabsPinned } from "../lib/pinnedTabs.js";
import { useAnalyticsSummary, useLiftIndex } from "../lib/useAnalyticsSummary.js";

const VIEWS = [
  ["lifts", "Lifts"],
  ["muscles", "Muscles"],
];

/** What the numbers cover: the weeks, and on Lifts whether block workouts count. */
function Cover({ weeks, onWeeks, blocks, onBlocks, finding, onFind }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="an-cover">
      <div className="an-cover__line">
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          Last {weeks} weeks
          <i className="wk-chev" aria-hidden="true" />
        </button>
        {onBlocks ? (
          <button type="button" role="switch" aria-checked={blocks} className="rb__blocks" onClick={() => onBlocks(!blocks)}>
            <span>Block workouts</span>
            <i aria-hidden="true" />
          </button>
        ) : null}
        {onFind ? (
          <button type="button" className="an-find" aria-label="Find a lift" aria-expanded={finding} onClick={onFind}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6" />
              <path d="m15.2 15.2 4.8 4.8" />
            </svg>
          </button>
        ) : null}
      </div>
      <Reveal open={open}>
        <RangeBar weeks={weeks} onWeeks={onWeeks} />
      </Reveal>
    </div>
  );
}

/** Nothing in these weeks, and what to do about it. */
function Nothing({ view, weeks, isNew, leftOut, onCountBlocks }) {
  if (leftOut) {
    return (
      <section className="stack analytics-empty-surface">
        <p className="analytics-unlock">Every workout in the last {weeks} weeks was from a block.</p>
        <button type="button" className="btn btn-secondary" onClick={onCountBlocks}>
          Count block workouts
        </button>
      </section>
    );
  }
  return (
    <section className="stack analytics-empty-surface">
      {view === "muscles" ? <MusclesEmptyGhost /> : <StrengthEmptyGhost />}
      <p className="analytics-unlock">
        {view === "muscles" ? "Log 3 workouts and this becomes your volume trend." : "Two sessions of the same lift unlock its trend."}
      </p>
      {isNew ? (
        <p className="small">
          <Link to="/log-workout">Log your first workout</Link>
        </p>
      ) : (
        <p className="muted">No sets in the last {weeks} weeks.</p>
      )}
    </section>
  );
}

/** Addresses from before the five tabs: a block's page and Execution moved. */
function movedTo(params) {
  const block = params.get("block");
  if (block || params.get("scope") === "blocks") return `/blocks?view=progress${block ? `&block=${encodeURIComponent(block)}` : ""}`;
  return params.get("view") === "execution" ? "/sessions?show=saved" : null;
}

/** Analytics: Lifts and Muscles. A lift opens onto the platform. Blocks have their own tab. */
export function AnalyticsPage() {
  const [params] = useSearchParams();
  const moved = movedTo(params);
  return moved ? <Navigate to={moved} replace /> : <LiftsAndMuscles />;
}

function LiftsAndMuscles() {
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "muscles" ? "muscles" : "lifts";
  const wanted = params.get("exercise");
  const muscle = params.get("muscle");
  /* ?scope= shows it that way without saving it as the choice. */
  const asked = ["regular", "all"].includes(params.get("scope")) ? params.get("scope") : null;
  const [saved, setSaved] = useState(loadAnalyticsScope);
  const liftScope = asked ?? saved ?? "all";
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const { summary, shownWeeks, shownScope, shownKey, weeks, setWeeks, busy, error } = useAnalyticsSummary(
    view === "muscles" ? "all" : liftScope
  );
  const index = useLiftIndex();
  const pick = useSyncExternalStore(subscribeArenaPick, readArenaPick, readArenaPick);

  /* A second visit replays the entrance faster; a new range plays it in full. */
  const [first] = useState(() => ({ quiet: hasPlayedEntrance(), weeks }));
  const quiet = first.quiet && weeks === first.weeks;
  setAnalyticsQuiet(quiet);
  useEffect(() => {
    if (summary) markEntrancePlayed();
  }, [summary]);

  useEffect(() => {
    publishArenaFacts({ analytics: { weeks: shownWeeks, summary } });
  }, [summary, shownWeeks]);

  const go = (next) => setParams(asked ? { ...next, scope: asked } : next);
  const groups = useMemo(() => liftGroups(index.exercises, summary), [index.exercises, summary]);
  const { host, open, close } = useOpenLift(wanted, (id) => go(id ? { exercise: id } : {}));
  const inside = Boolean(wanted);
  const listKey = `${view}:${shownKey}`;
  /* The list is kept while a lift is open, so Back finds it as you left it: nothing in it plays again. */
  const [still, setStill] = useState(null);
  if (inside && still !== listKey) setStill(listKey);

  const slide = useSlideIn(view === "lifts" ? 0 : 1);
  /* Tapped while it is stuck to the top: the new view starts at its top too. */
  const fromPinned = useRef(false);
  useLayoutEffect(() => {
    if (fromPinned.current && slide.current) startUnderTabs(slide.current);
    fromPinned.current = false;
  }, [view, slide]);
  const setView = (v) => {
    fromPinned.current = v !== view && tabsPinned();
    setParams({ ...(v === "lifts" ? {} : { view: v }), ...(asked ? { scope: asked } : {}) }, { replace: true });
  };
  const switchProps = { views: VIEWS, view, onView: setView, label: "Analytics" };

  const setBlocks = (on) => {
    const next = on ? "all" : "regular";
    setSaved(next);
    saveAnalyticsScope(next);
    if (asked) setParams(view === "lifts" ? {} : { view }, { replace: true });
  };

  useHoldUntilSeen(host, ".li-group", summary && !inside ? listKey : null);

  const muscles = (summary?.perMuscle ?? []).filter((m) => m.effectiveSets > 0);
  const empty = summary && !(summary.perMuscle?.length || summary.perExercise?.length);
  const blockWorkouts = summary?.meta?.blockWorkouts ?? 0;
  const leftOut = shownScope === "regular" ? blockWorkouts : 0;
  const lift = summary ? pickedLift(summary.perExercise, pick.lift) : null;
  const loading = !summary && !error;

  let glance = null;
  if (summary && !inside && !muscle && hasGlance(summary)) {
    glance = (
      <>
        <ViewSwitch {...switchProps} />
        {view === "muscles" ? (
          <MusclesBox rows={muscles} picked={pick.muscle} />
        ) : lift ? (
          <LiftBox ex={lift} onOpen={(e) => open(lift.exerciseId, e.currentTarget)} />
        ) : null}
        <button type="button" className="glance__view an-more glance__opt" onClick={pullUpPage}>
          {view === "muscles" ? (
            <>
              <b>{muscles.length}</b> {muscles.length === 1 ? "muscle" : "muscles"} in {shownWeeks} weeks
            </>
          ) : (
            <>
              <b>{groups.up.length}</b> {groups.up.length === 1 ? "lift" : "lifts"} going up
            </>
          )}
          <i className="glance__chev" aria-hidden="true" />
        </button>
      </>
    );
  }

  const away = { ...groups, up: [], down: [], same: [] };
  return (
    <GlancePage
      className={`stack analytics-page an-page${quiet ? " mx-quiet" : ""}`}
      label="Analytics at a glance"
      loading={loading && !inside && !muscle}
      elsewhere={inside || view !== "lifts"}
      glance={glance}
    >
      {loading ? <LoadingState tone="skeleton" variant="list" rows={5} delayed={false} slowLabel="Taking longer than usual…" /> : null}
      {inside && (summary || error) ? (
        <LiftPage
          key={wanted}
          id={wanted}
          row={groups.all.find((r) => r.id === wanted)}
          weeks={weeks}
          scope={shownScope}
          record={params.get("pr")}
          onBack={close}
        />
      ) : null}
      {summary || error ? (
        <div ref={host} hidden={inside} data-still={still === listKey ? "" : undefined}>
          <PinnedViewSwitch {...switchProps} />
          <div ref={slide}>
            <Cover
              weeks={weeks}
              onWeeks={setWeeks}
              blocks={liftScope === "all"}
              onBlocks={view === "lifts" && (blockWorkouts > 0 || liftScope === "regular") ? setBlocks : null}
              finding={finding}
              onFind={view === "lifts" && groups.all.length ? () => setFinding((f) => !f) : null}
            />
            {view === "lifts" ? (
              <Reveal open={finding}>
                <input
                  type="search"
                  className="exercises-search-input an-search"
                  placeholder="Find a lift"
                  aria-label="Find a lift"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </Reveal>
            ) : null}
            <ErrorMessage error={error} />
            {summary && !error ? (
              <div key={listKey} className={`analytics-content${busy ? " is-refreshing" : ""}`}>
                {leftOut && !empty && view === "lifts" ? (
                  <p className="muted small an-left">
                    {leftOut} block {leftOut === 1 ? "workout" : "workouts"} left out.
                  </p>
                ) : null}
                {empty ? (
                  <Nothing
                    view={view}
                    weeks={shownWeeks}
                    isNew={index.ready && index.exercises?.length === 0}
                    leftOut={leftOut}
                    onCountBlocks={() => setBlocks(true)}
                  />
                ) : null}
                {view === "lifts" ? (
                  <LiftList groups={empty ? away : groups} weeks={shownWeeks} query={finding ? query : ""} onOpen={open} />
                ) : muscles.length ? (
                  <MuscleList summary={summary} rows={muscles} wanted={muscle} />
                ) : empty ? null : (
                  <Nothing view={view} weeks={shownWeeks} isNew={false} leftOut={0} />
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </GlancePage>
  );
}
