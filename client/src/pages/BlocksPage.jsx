import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "../styles/analytics-motion.css";
import "../styles/five-tabs.css";
import * as blockRunApi from "../api/blockRunApi.js";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { GearIcon } from "../components/analytics/GearIcon.jsx";
import { BlockLiftPage } from "../components/blocks/progress/BlockLiftPage.jsx";
import { BlockView } from "../components/blocks/progress/BlockView.jsx";
import { NextDay } from "../components/blocks/progress/NextDay.jsx";
import { WholeBlockPage } from "../components/blocks/progress/WholeBlockPage.jsx";
import { nextUp } from "../components/blocks/run/nextUp.js";
import { GlancePage } from "../components/glance/GlancePage.jsx";
import { ActingNotes } from "../components/library/ActingNotes.jsx";
import { LibraryBlockCard } from "../components/library/LibraryBlockCard.jsx";
import { LibraryCommunitySection } from "../components/library/LibraryCommunitySection.jsx";
import { SavedRow } from "../components/library/SavedRow.jsx";
import { blockMetaLine } from "../components/library/meta.js";
import { Fold } from "../components/lifts/Fold.jsx";
import { MiniLine } from "../components/lifts/MiniLine.jsx";
import { PinnedViewSwitch, ViewSwitch } from "../components/lifts/ViewSwitch.jsx";
import { useHoldUntilSeen } from "../components/motion/useHoldUntilSeen.js";
import { useOpenLift } from "../components/motion/useOpenLift.js";
import { useSlideIn } from "../components/motion/useSlideIn.js";
import { useActiveSession } from "../context/ActiveSessionContext.jsx";
import { publishArenaFacts } from "../lib/arenaFacts.js";
import { blockStand } from "../lib/arenaPlatform.js";
import { plainSet } from "../lib/blockFormat.js";
import { blockOverall } from "../lib/blockOverall.js";
import { paceWords } from "../lib/blockPace.js";
import { liftsToShow, overallPace, signedPct } from "../lib/blockView.js";
import { PUBLIC_PROGRAMS } from "../lib/featureFlags.js";
import { pullUpPage } from "../lib/glance.js";
import { libraryPick } from "../lib/glanceFacts.js";
import { boardName, gearFor } from "../lib/liftGear.js";
import { sessionDisplayTitle } from "../lib/sessionDisplay.js";
import { useBlockProgress } from "../lib/useBlockProgress.js";
import { readRunHint, useMyBlocks } from "../lib/useMyBlocks.js";
import { plainWeight } from "../lib/weightDisplay.js";

const VIEWS = [
  ["next", "Up next"],
  ["progress", "Progress"],
];

/* The next set of a lift, standing on the mat. */
const rackOf = (t) => ({
  key: `next ${t.name} ${t.next.weight}`,
  lines: [boardName(t.name), `${plainWeight(t.next.weight)}${t.next.reps != null ? ` X ${Math.round(t.next.reps)}` : ""}`],
  gear: gearFor(t.name),
  weight: Number(t.next.weight),
  name: t.name,
});

const leftLine = (left) =>
  [left.nextDay ? `Stopped in week ${left.nextDay.weekOrder}` : "Stopped", left.totalDays != null ? `${left.doneDays} of ${left.totalDays} days` : null]
    .filter(Boolean)
    .join(", ");

/** Nothing running: the one block to start or pick back up. */
function leadOf(my) {
  const one = libraryPick({ activeRun: null, blocks: my.blocks, leftOff: my.runs.left });
  if (one.kind === "none") return null;
  const { block, leftOff } = one;
  const busy = my.key === my.keyOf(block.id);
  if (one.kind === "paused") {
    return {
      name: block.name,
      line: leftLine(leftOff),
      go: busy ? "Starting…" : "Pick it back up",
      onGo: () => void my.doStart(block, { resumeRunId: leftOff.runId }),
    };
  }
  return { name: block.name, line: blockMetaLine(block) || "Not started yet", go: busy ? "Starting…" : "Start block", onGo: () => void my.start(block) };
}

/** Every block that is not the running one, each with all you can do to it. */
function YourBlocks({ my }) {
  const { runs, confirm } = my;
  return (
    <section className="li-group">
      <h2>{runs.active ? "Other blocks" : "Your blocks"}</h2>
      {my.others.length ? (
        <ul className="bk bk-lib">
          {my.others.map((b) => {
            const left = b.isDraft ? null : runs.left[b.id];
            return (
              <SavedRow
                key={b.id}
                name={b.name}
                line={left ? leftLine(left) : blockMetaLine(b)}
                tag={b.isDraft ? "Draft" : null}
                keep={confirm?.block.id === b.id}
              >
                <LibraryBlockCard
                  bare
                  block={b}
                  isActive={false}
                  leftOff={left ?? null}
                  busy={my.busy}
                  isActing={my.key === my.keyOf(b.id)}
                  actingAction={my.action}
                  onStart={my.start}
                  onTogglePublic={my.togglePublic}
                  onDelete={my.remove}
                  confirmStartBlock={confirm}
                  activeRun={runs.active ? { blockTemplateId: runs.active.run.blockTemplateId, name: runs.active.block?.name || "" } : null}
                  onConfirmResume={() => void my.doStart(b, { resumeRunId: confirm?.leftOff?.runId })}
                  onConfirmStartOver={() => void my.doStart(b)}
                  onConfirmCancel={() => my.setConfirm(null)}
                />
                {left ? (
                  <p className="bl-links">
                    <Link to={`/blocks?view=progress&block=${left.runId}`}>How it went</Link>
                  </p>
                ) : null}
              </SavedRow>
            );
          })}
        </ul>
      ) : null}
      {my.status === "ready" && !my.blocks.length ? (
        <p className="muted bl-none">A block is a plan for several weeks. Build one, or bring one in from a sheet.</p>
      ) : null}
      <div className="bl-new">
        <Link className="btn btn-secondary" to="/create-template?type=block">
          New block
        </Link>
        <Link className="btn btn-secondary" to="/blocks/import">
          Import
        </Link>
      </div>
    </section>
  );
}

/** Blocks: train the next day, and see how all of it is going. The weight room is its own. */
export function BlocksPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { activeSession, refresh } = useActiveSession();
  const view = params.get("view") === "progress" ? "progress" : "next";
  const block = view === "progress" ? params.get("block") : null;
  const wanted = view === "progress" ? params.get("lift") : null;
  const my = useMyBlocks();
  const plan = useBlockProgress(block, () => setParams({ view: "progress" }, { replace: true }));
  const { summary } = plan;
  const [setUp, setSetUp] = useState(null); // the lift you tapped, set up in the room
  const [running] = useState(readRunHint);

  const base = view === "progress" ? { view, ...(block ? { block } : {}) } : {};
  const { host, open, close } = useOpenLift(wanted, (id) => setParams(id ? { ...base, lift: id } : base));
  const slide = useSlideIn(view === "next" ? 0 : 1);
  const switchProps = { views: VIEWS, view, onView: (v) => setParams(v === "next" ? {} : { view: v }, { replace: true }), label: "Blocks" };

  const { active } = my.runs;
  const up = active ? nextUp(active) : null;
  const targets = active && my.targets?.source?.kind === "block" ? (my.targets.rows ?? []) : [];
  const tapped = view === "next" ? targets.find((t) => t.name === setUp) : null;
  const inside = Boolean(wanted);
  /* What stands in the room: the block's weeks, the lift you set up, or a bar. An open lift says its own. */
  useEffect(() => {
    if (inside) return;
    publishArenaFacts({ rack: view === "progress" ? (summary ? blockStand(summary) : null) : tapped ? rackOf(tapped) : null });
  }, [view, inside, summary, tapped]);
  useEffect(() => () => publishArenaFacts({ rack: null }), []);

  const overall = useMemo(() => (summary ? blockOverall(summary) : null), [summary]);
  const lift = summary && inside && wanted !== "all" ? liftsToShow(summary.lifts, summary.onPlan?.fidelity).find((l) => l.key === wanted) : null;
  const opened = summary && inside ? (wanted === "all" && overall ? "all" : lift ? "lift" : null) : null;
  const lost = Boolean(summary && inside && !opened && !plan.busy); // a link to a lift this block does not have
  useEffect(() => {
    if (lost) close();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per lost link
  }, [lost]);

  /* Back finds the list as you left it: nothing in it plays again. */
  const listKey = `progress:${summary?.run.id ?? ""}`;
  const [still, setStill] = useState(null);
  if (opened ? still !== listKey : still && still !== listKey) setStill(opened ? listKey : null); // another block plays
  useHoldUntilSeen(host, ".li-group, .bv-all", view === "progress" && summary && !inside ? listKey : null);

  const ready = view === "next" ? my.runs.ready && my.status !== "loading" : Boolean(summary || plan.none || plan.error);
  const lead = ready && view === "next" && !active && !my.runs.failed ? leadOf(my) : null;
  const live = activeSession ?? null;
  const starting = my.key === "day";
  let go = up?.day ? `Start ${up.day}` : "Start";
  if (live) go = `Resume ${sessionDisplayTitle(live)}`;
  if (starting) go = "Starting…";
  const onGo = () => {
    if (live) return navigate(`/sessions/${live.id}`);
    return my.act("day", "start", async () => {
      const data = await blockRunApi.startFromBlock({
        blockRunId: active.run.id,
        weekOrder: up.next.weekOrder,
        workoutOrder: up.next.workoutOrder,
      });
      if (data?.session?.id == null) return;
      await refresh();
      navigate(`/sessions/${data.session.id}`);
    });
  };
  const setRoom = (name, show) => {
    setSetUp((was) => (was === name && !show ? null : name));
    if (show) window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pace = summary ? overallPace(summary.lifts) : null;
  let glance = null;
  if (ready && !inside && view === "progress" && summary && overall) {
    const pts = (key) => overall.flatMap((r) => (r[key] == null ? [] : [{ x: r.week, y: r[key] }]));
    glance = (
      <>
        <ViewSwitch {...switchProps} />
        <button type="button" className="glance__box bl-prog" onClick={(e) => open("all", e.currentTarget)}>
          <i className="glance__edge" aria-hidden="true" />
          <span className="glance__name" data-vt="name">Whole block</span>
          <span className="glance__split">
            <span className="glance__big" data-vt="top">{paceWords(pace)}</span>
            <span className="glance__note">{pace ? `${signedPct(pace.pct)} against the plan` : ""}</span>
          </span>
          <MiniLine line={pts("you")} plan={pts("plan")} />
        </button>
        <button type="button" className="glance__view an-more glance__opt" onClick={pullUpPage}>
          <b>{summary.lifts.length}</b> {summary.lifts.length === 1 ? "lift" : "lifts, one by one"}
          <i className="glance__chev" aria-hidden="true" />
        </button>
      </>
    );
  } else if (ready && !inside && view === "next" && !my.error && (up || lead)) {
    glance = (
      <>
        <ViewSwitch {...switchProps} />
        <div className="glance__box bl-glance">
          <i className="glance__edge" aria-hidden="true" />
          <span className="glance__split">
            <span className="glance__head">{up ? (up.done ? "Every day is done" : up.day ?? up.name) : lead.name}</span>
            <span className="glance__note">{up ? up.where : lead.line}</span>
          </span>
          {up?.next && targets.length ? (
            <span className="bl-kit">
              {targets.slice(0, 4).map((t) => (
                <button key={t.name} type="button" aria-pressed={setUp === t.name} aria-label={`Set up ${t.name}`} onClick={() => setRoom(t.name)}>
                  <GearIcon name={t.name} weight={t.next.weight} />
                  <b>{plainSet(t.next)}</b>
                </button>
              ))}
            </span>
          ) : null}
          <span className="glance__actions">
            {up ? (
              up.done ? (
                <Link className="btn" to="/blocks?view=progress">
                  See how it went
                </Link>
              ) : (
                <Link className="btn" to="/blocks/current">
                  Open {up.day ?? "block"}
                </Link>
              )
            ) : (
              <button type="button" className="btn" disabled={my.busy} onClick={lead.onGo}>
                {lead.go}
              </button>
            )}
          </span>
        </div>
      </>
    );
  }

  const off = summary?.offBlockWorkouts ?? 0;
  const logged = summary && (summary.progress.daysDone > 0 || summary.weeks.some((w) => (w.loggedSets ?? 0) > 0));
  const progressBody = summary ? (
    <div className={plan.busy ? "is-refreshing" : undefined}>
      {plan.error ? <ErrorMessage error={plan.error} /> : null}
      {logged ? null : (
        <p className="muted">
          {summary.run.endedAt
            ? "This run ended before a workout was logged from it."
            : "Nothing logged from this block yet. Train a day and it fills in; after two weeks each lift gets a guess."}
        </p>
      )}
      <BlockView
        key={summary.run.id}
        summary={summary}
        runs={plan.runs}
        onRun={(id) => setParams({ view, block: String(id) }, { replace: true })}
        onOpen={open}
      />
      {off > 0 ? (
        <p className="muted small bl-off">
          {off} other {off === 1 ? "workout" : "workouts"} during this block not counted here.{" "}
          <Link to="/analytics">See them in Analytics</Link>
        </p>
      ) : null}
    </div>
  ) : plan.error ? (
    <>
      <ErrorMessage error={plan.error} />
      <button type="button" className="btn btn-secondary" onClick={plan.retry}>
        Try again
      </button>
    </>
  ) : (
    <section className="bl-empty">
      <p>Start a block and it shows here, week by week, against its plan.</p>
      <button type="button" className="btn btn-secondary" onClick={() => switchProps.onView("next")}>
        See your blocks
      </button>
    </section>
  );

  return (
    <GlancePage
      className="stack analytics-page blocks-page"
      label="Blocks at a glance"
      loading={!ready && !inside}
      elsewhere={inside || view !== "next"}
      glance={glance}
    >
      {ready || (view === "next" && my.error) ? null : (
        <LoadingState tone="skeleton" variant="library" rows={running ? 3 : 2} delayed={false} slowLabel="Taking longer than usual…" />
      )}
      {opened === "all" ? <WholeBlockPage key={summary.run.id} summary={summary} onBack={close} /> : null}
      {opened === "lift" ? <BlockLiftPage key={wanted} lift={lift} onBack={close} /> : null}
      {ready ? (
        <div ref={host} hidden={inside && Boolean(opened)} data-still={still === listKey ? "" : undefined}>
          <PinnedViewSwitch {...switchProps} />
          <div ref={slide} className="bl-body">
            {view === "progress" ? (
              progressBody
            ) : (
              <>
                <ActingNotes acting={my} />
                {my.runs.failed ? (
                  <section className="bl-empty">
                    <p>Could not check which block is running.</p>
                    <button type="button" className="btn btn-secondary" onClick={() => void my.load()}>
                      Try again
                    </button>
                  </section>
                ) : null}
                {up ? (
                  <NextDay up={up} targets={targets} setUp={setUp} onSetUp={(name) => setRoom(name, true)} go={go} busy={my.busy} onGo={() => void onGo()} />
                ) : lead ? (
                  <section className="card bl-now">
                    <p className="muted">No block running</p>
                    <h2>{lead.name}</h2>
                    <p>{lead.line}</p>
                    <button type="button" className="btn bl-start" disabled={my.busy} onClick={lead.onGo}>
                      {lead.go}
                    </button>
                  </section>
                ) : null}
                <YourBlocks my={my} />
                {PUBLIC_PROGRAMS ? (
                  <Fold title="From other lifters" value="">
                    <LibraryCommunitySection />
                  </Fold>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </GlancePage>
  );
}
