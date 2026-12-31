import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import * as analyticsApi from "../api/analyticsApi.js";
import * as exerciseApi from "../api/exerciseApi.js";
import * as sessionApi from "../api/sessionApi.js";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { GlyphIcon } from "../components/GlyphIcon.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { ExercisePickerSuggestions } from "../components/workout/ExercisePickerSuggestions.jsx";
import { PlanningSetCountControl } from "../components/templates/PlanningSetCountControl.jsx";
import { ViewModeToggle } from "../components/templates/ViewModeToggle.jsx";
import { WorkoutTemplateTableView } from "../components/templates/WorkoutTemplateTableView.jsx";
import { WorkoutSetRowShell } from "../components/workout/WorkoutSetRowShell.jsx";
import { MetricInfoButton } from "../components/workout/MetricInfoButton.jsx";
import { AddExerciseToLibrarySheet } from "../components/workout/AddExerciseToLibrarySheet.jsx";
import { ConfirmPanel } from "../components/ConfirmPanel.jsx";
import { CompletedSessionSummary } from "../components/workout/CompletedSessionSummary.jsx";
import {
  hasPendingFlip,
  setFlipSource,
  useFlipIn,
  useFlipOutOnUnmount,
} from "../components/motion/useFlip.js";
import { getAdHocSessionTitle, setAdHocSessionTitle } from "../lib/adHocSessionTitle.js";
import { sessionDisplayTitle } from "../lib/sessionDisplay.js";
import { flushLiveSessionDrafts, registerLiveSetDraftFlush } from "../lib/confirmLeaveLiveSession.js";
import { smartWorkoutNameFromSessionExercises } from "../lib/smartWorkoutName.js";
import { getTrainingPrefs, useTrainingPrefs } from "../lib/trainingPrefs.js";
import { useArenaView } from "../lib/arenaPref.js";
import { publishArenaFacts } from "../lib/arenaFacts.js";
import { TrainingPrefsSheet } from "../components/prefs/TrainingPrefsSheet.jsx";
import { TrainingPrefsStrip } from "../components/prefs/TrainingPrefsStrip.jsx";
import { loadRowChoices, saveRowChoices } from "../lib/quickRowChoices.js";
import {
  afterRemoval,
  applyQuickHold,
  buildCanonicalQuickSlots,
  cloneQuickRows,
  countNeedsSets,
  orderForSide,
  pairBySide,
  pairStartOrder,
} from "../lib/quickSetSlots.js";
import { keyboardLooksOpen, restLeaveDecision } from "../lib/restLeave.js";
import { keyboardCap, nextKeyboardBaseline, readViewportReading, visibleBandFromReading } from "../lib/visibleBand.js";
import { clearRestRun, restDurationFor, startRestRun } from "../lib/restTimer.js";
import { isDropSet, nextWeight, realDrops } from "../lib/dropSets.js";
import { DropRows, DropSetButton, DropSteps } from "../components/workout/DropSet.jsx";
import { RestTimerBar } from "../components/workout/RestTimerBar.jsx";
import { loadWeightUnit } from "../lib/weightUnitPref.js";
import { makeId } from "../lib/makeId.js";
import "../styles/training-prefs.css";
import "../styles/logger.css";
import "../styles/logger-motion.css";
import { LoggerLiveStrip } from "../components/workout/LoggerLiveStrip.jsx";
import { sceneSignal } from "../lib/sceneSignal.js";
import { useSessionLiveLoggingGuard } from "../context/SessionLiveLoggingGuardContext.jsx";
import {
  BLANK_SESSION_EXERCISE_NAME,
  inputToSessionExerciseName,
  isBlankSessionExerciseName,
  sessionExerciseNameForInput,
} from "../lib/sessionExerciseName.js";
import { Eyebrow } from "../components/blocks/ui/Eyebrow.jsx";
import {
  AsPlannedControl,
  BlockExerciseCard,
  BlockSessionHeader,
  EffortCapWarn,
  PlanLine,
  TimedSecInput,
  blockSetIsLogged,
  doseGhostFromPlan,
  durationPlaceholderFromPlan,
  effortPlaceholderFromPlan,
  fillDraftFromPlanExceptEffort,
  isOverEffortCap,
  isTimedPlanExercise,
  isTimedPlanSet,
  parseSeconds,
  planSetAt,
  repsPlaceholderFromPlan,
  weightGhostFromPlan,
  weightPlaceholderFromPlan,
} from "../components/blocks/log/index.js";
import { derivePerSideMode } from "../components/blocks/log/perSideMode.js";
import "../styles/blocks/bk-ui.css";
import "../styles/blocks/bk-log.css";

const exerciseResolutionCache = new Map();

/** Exercise-identity key for PR matching: id-based when resolved, name fallback otherwise. */
function prMatchKey(exerciseId, userExerciseId, exerciseName) {
  if (exerciseId != null) return `id:${exerciseId}`;
  if (userExerciseId != null) return `user:${userExerciseId}`;
  if (exerciseName != null) return `name:${exerciseName}`;
  return null;
}

function exerciseResolutionCacheKey(name) {
  const trimmed = String(name ?? "").trim();
  if (!trimmed) return null;
  return trimmed.toLowerCase();
}

async function cacheExerciseResolutions(names, onUpdate) {
  const unique = [];
  const seen = new Set();
  for (const raw of names) {
    const trimmed = String(raw ?? "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (!exerciseResolutionCache.has(key)) unique.push(trimmed);
  }
  if (unique.length === 0) return;
  try {
    const data = await exerciseApi.resolveExerciseNames(unique);
    const results = Array.isArray(data?.results) ? data.results : [];
    for (const row of results) {
      const key = exerciseResolutionCacheKey(row.name);
      if (key) exerciseResolutionCache.set(key, row);
    }
    onUpdate?.();
  } catch {
    // Network failure: render no indicator rather than a wrong one.
  }
}

async function refreshExerciseResolution(name, onUpdate) {
  const trimmed = String(name ?? "").trim();
  if (!trimmed) return;
  try {
    const data = await exerciseApi.resolveExerciseNames([trimmed]);
    const row = data?.results?.[0];
    if (row) {
      const key = exerciseResolutionCacheKey(row.name);
      if (key) exerciseResolutionCache.set(key, row);
      onUpdate?.();
    }
  } catch {
    // Keep prior cache entry or absent state on failure.
  }
}

function invalidateExerciseResolution(name) {
  const key = exerciseResolutionCacheKey(name);
  if (key) exerciseResolutionCache.delete(key);
}

function buildSessionExerciseNamePatch(storedName, identity = {}) {
  const patch = { exerciseName: storedName };
  if (identity.exerciseId) {
    patch.exerciseId = identity.exerciseId;
  } else if (identity.userExerciseId) {
    patch.userExerciseId = identity.userExerciseId;
  }
  return patch;
}

function lookupExerciseTrackedStatus(exerciseName) {
  const key = exerciseResolutionCacheKey(exerciseName);
  if (!key) return null;
  const row = exerciseResolutionCache.get(key);
  if (!row) return null;
  return row.resolved ? "resolved" : "unresolved";
}

function ExerciseTrackedIndicator({ status, interactive = false, onOpenAddToLibrary }) {
  const unresolvedIcon = (
    <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
      <circle
        cx="7"
        cy="7"
        r="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeDasharray="2.5 2"
      />
    </svg>
  );

  const unresolvedPillMarkup = interactive ? (
    <button
      type="button"
      className="session-exercise-tracked-pill session-exercise-tracked-pill--unresolved session-exercise-tracked-pill--action"
      title="Not tracked - add to library?"
      aria-label="Not tracked - add to library?"
      onClick={() => onOpenAddToLibrary?.()}
    >
      {unresolvedIcon}
      Not tracked - add?
      <span className="session-exercise-tracked-pill-plus" aria-hidden="true">
        +
      </span>
    </button>
  ) : (
    <span className="session-exercise-tracked-pill session-exercise-tracked-pill--unresolved">
      {unresolvedIcon}
      Not tracked
    </span>
  );

  return (
    <span className="session-exercise-tracked-slot">
      <span className="session-exercise-tracked-slot-sizer" aria-hidden="true">
        {unresolvedPillMarkup}
      </span>
      {status === "resolved" ? (
        <span
          className="session-exercise-tracked-slot-pill session-exercise-tracked-pill session-exercise-tracked-pill--resolved"
          title="Tracked - counts toward your analytics"
          aria-label="Tracked - counts toward your analytics"
        >
          <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
            <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="1.25" />
            <path
              d="M4.25 7.25 L6.25 9.25 L9.75 4.75"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Tracked
        </span>
      ) : null}
      {status === "unresolved" ? (
        interactive ? (
          <span className="session-exercise-tracked-slot-pill">{unresolvedPillMarkup}</span>
        ) : (
          <span
            className="session-exercise-tracked-slot-pill session-exercise-tracked-pill session-exercise-tracked-pill--unresolved"
            title="Not in the exercise library yet - analytics can't attribute this one"
            aria-label="Not in the exercise library yet - analytics can't attribute this one"
          >
            {unresolvedIcon}
            Not tracked
          </span>
        )
      ) : null}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatLastTimeCaption(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function lastTimeRowsForSide(sets, side) {
  const list = Array.isArray(sets) ? sets : [];
  if (side !== "L" && side !== "R") return list;
  const sided = list.filter((s) => s.side === side);
  if (sided.length > 0) return sided;
  if (list.some((s) => s.side === "L" || s.side === "R")) return [];
  return list;
}

function ghostPlanFromLastSet(set) {
  if (!set) return null;
  const plan = {};
  if (set.weight != null && String(set.weight).trim() !== "") plan.weight = set.weight;
  if (set.reps != null && String(set.reps).trim() !== "") plan.reps = set.reps;
  if (set.durationSec != null && String(set.durationSec).trim() !== "") {
    plan.durationSec = set.durationSec;
  }
  if (set.rir != null && String(set.rir).trim() !== "") plan.rir = set.rir;
  if (set.rpe != null && String(set.rpe).trim() !== "") plan.rpe = set.rpe;
  if (plan.weight == null && plan.reps == null && plan.durationSec == null) return null;
  return plan;
}

function lastTimeGhostTimed(planSet) {
  return planSet != null && planSet.durationSec != null && planSet.reps == null;
}

function lastTimeFieldsForRow(lastSets, index, side) {
  // Index is last time's set k for this row, including a set that is already
  // logged. Callers pass logged rows here so an empty effort field keeps
  // last time's RPE/RIR as a placeholder after "Log set k as last time".
  const rows = lastTimeRowsForSide(lastSets, side);
  const planSet = ghostPlanFromLastSet(rows[index]);
  if (!planSet) return null;
  return {
    planSet,
    timedMode: lastTimeGhostTimed(planSet),
    lastTimeSetNumber: index + 1,
  };
}

/**
 * Last-time rows after the Sets select capped them. Without a cap every
 * last-time row ghosts; with one, only the first `cap` rows (per side for
 * sided history) do, so picking a lower number hides extra ghost rows
 * instead of adding blank sets.
 */
function capLastSets(list, cap) {
  if (cap == null || !Array.isArray(list)) return list;
  let left = 0;
  let right = 0;
  let plain = 0;
  return list.filter((s) => {
    if (s?.side === "L") return (left += 1) <= cap;
    if (s?.side === "R") return (right += 1) <= cap;
    return (plain += 1) <= cap;
  });
}

/**
 * Rows on screen for the Sets (or Pairs) select: logged rows plus last-time
 * ghost rows that render after them. Repeat last pads the list up to last
 * time, so the logged count alone reads short.
 */
function visibleSetCountForExercise({
  perSideMode,
  sets,
  sortedSets,
  lastSets,
  plan,
  isCompleted,
  renderUnits,
}) {
  if (perSideMode) {
    const lastPairs = Math.max(
      lastTimeRowsForSide(lastSets, "L").length,
      lastTimeRowsForSide(lastSets, "R").length
    );
    if (sets.length === 0) {
      if (!isCompleted && lastSets.length > 0) return Math.max(1, lastPairs);
      return 1;
    }
    const extra =
      plan == null && lastSets.length > 0 ? Math.max(0, lastPairs - renderUnits.length) : 0;
    return Math.max(1, renderUnits.length + extra);
  }

  if (sets.length === 0) {
    if (!isCompleted && lastSets.length > 0) {
      let n = 0;
      for (let i = 0; i < lastSets.length; i += 1) {
        if (lastTimeFieldsForRow(lastSets, i, null)) n += 1;
      }
      return Math.max(1, n);
    }
    return 1;
  }

  let extra = 0;
  if (plan == null && lastSets.length > 0) {
    for (let i = sortedSets.length; i < lastSets.length; i += 1) {
      if (lastTimeFieldsForRow(lastSets, i, null)) extra += 1;
    }
  }
  return Math.max(1, sortedSets.length + extra);
}

function nextSetOrder(session) {
  const sets = Array.isArray(session?.sets) ? session.sets : [];
  const max = sets.reduce((acc, s) => (s.order > acc ? s.order : acc), 0);
  return max + 1;
}

/** Every order in use in the workout, whatever exercise it belongs to. */
function setOrders(session) {
  return (Array.isArray(session?.sets) ? session.sets : []).map((s) => s.order);
}

function buildCreateSetBodyFromLast(last, sessionExerciseId, order, side) {
  const body = { sessionExerciseId, order };
  if (side) body.side = side;
  if (last) {
    const w = last.weight != null ? String(last.weight).trim() : "";
    if (w !== "") body.weight = last.weight;
    // Intentionally do NOT copy reps: it can make a new set look completed.
    const rpe = last.rpe != null ? String(last.rpe).trim() : "";
    if (rpe !== "") body.rpe = last.rpe;
    const rir = last.rir != null ? String(last.rir).trim() : "";
    if (rir !== "") body.rir = last.rir;
    const note = last.notes != null ? String(last.notes).trim() : "";
    if (note) body.notes = note;
  }
  return body;
}

function groupSetsIntoRenderUnits(sortedSets, perSideMode, sessionOrders) {
  if (!perSideMode) {
    return sortedSets.map((s, i) => ({
      type: "single",
      pairOrdinal: null,
      sets: [s],
      setOrdinal: i + 1,
    }));
  }
  return pairBySide(sortedSets, sessionOrders).map(({ left, right, plain }, i) => ({
    type: left && right ? "pair" : "single",
    pairOrdinal: i + 1,
    setOrdinal: i + 1,
    sets: [left, right, plain].filter(Boolean),
  }));
}

function perSideSetLabel(set, pairOrdinal, setOrdinal) {
  if (set.side === "L") return `Set ${pairOrdinal} - Left`;
  if (set.side === "R") return `Set ${pairOrdinal} - Right`;
  return `Set ${setOrdinal ?? "—"}`;
}

async function createSetPairForExercise(sessionId, sessionExerciseId, getLatestSession) {
  for (const side of ["L", "R"]) {
    const latest = await getLatestSession();
    if (!latest) return;
    const setsList = (Array.isArray(latest.sets) ? latest.sets : [])
      .filter((s) => s.sessionExerciseId === sessionExerciseId)
      .sort((a, b) => a.order - b.order);
    const next = nextSetOrder(latest);
    const order = side === "L" ? pairStartOrder(setsList, next, setOrders(latest)) : next;
    const lastSameSide = [...setsList].reverse().find((s) => s.side === side) ?? null;
    const body = buildCreateSetBodyFromLast(lastSameSide, sessionExerciseId, order, side);
    await sessionApi.createSet(sessionId, body);
  }
}

/** True when a session set row has no logged targets or notes (safe to drop when lowering set count). */
function sessionSetRowIsBlank(set) {
  if (!set || typeof set !== "object") return true;
  const t = (v) => (v == null ? "" : String(v)).trim();
  return (
    t(set.weight) === "" &&
    t(set.reps) === "" &&
    t(set.durationSec) === "" &&
    t(set.rir) === "" &&
    t(set.rpe) === "" &&
    t(set.notes) === ""
  );
}

/**
 * Weight + reps present — minimum “this set is logged” signal for UX (optional fields ignored).
 * Timed sets (durationSec) count as logged the same way for Finish / effort (BK9).
 */
function sessionSetHasCoreLogged(set) {
  if (!set || typeof set !== "object") return false;
  const t = (v) => (v == null ? "" : String(v)).trim();
  if (t(set.durationSec) !== "") return true;
  return t(set.weight) !== "" && t(set.reps) !== "";
}

/** Whether a set has a value for the active effort signal (`"rir"` | `"rpe"`). */
function sessionSetHasSignalEffort(set, signal) {
  if (!set || typeof set !== "object") return false;
  const t = (v) => (v == null ? "" : String(v)).trim();
  if (signal === "rir") return t(set.rir) !== "";
  if (signal === "rpe") return t(set.rpe) !== "";
  return true;
}

/**
 * The effort currency ALREADY logged on a session's sets, or null. RIR wins
 * when both appear, matching the stored-boolean mapping on the edit pages.
 *
 * Seeding must prefer this over the device pref / template value: the lock is
 * signal-agnostic (any rir OR rpe locks), so re-seeding a session to a signal
 * its sets have no values for would lock the control onto that signal AND
 * block Finish, with no way back - the exact mid-workout dead end F3's
 * enforcement boundary forbids.
 */
function sessionLoggedEffortSignal(sets) {
  const list = Array.isArray(sets) ? sets : [];
  if (list.some((s) => sessionSetHasSignalEffort(s, "rir"))) return "rir";
  if (list.some((s) => sessionSetHasSignalEffort(s, "rpe"))) return "rpe";
  return null;
}

function sessionSetDraftDirty(draft, set) {
  const norm = (v) => (v == null ? "" : String(v)).trim();
  const draftDur =
    draft.durationSec !== undefined && draft.durationSec !== ""
      ? String(parseSeconds(draft.durationSec) ?? draft.durationSec)
      : "";
  return (
    norm(draft.weight) !== norm(set.weight) ||
    norm(draft.reps) !== norm(set.reps) ||
    draftDur !== norm(set.durationSec) ||
    norm(draft.rir) !== norm(set.rir) ||
    norm(draft.rpe) !== norm(set.rpe) ||
    norm(draft.notes) !== norm(set.notes)
  );
}

/** POST create-set field payload from local draft (promotion path). Omits blank fields. */
function promotionPayloadFromDraft(d) {
  const payload = {};
  const t = (v) => (v == null ? "" : String(v)).trim();
  const dur = parseSeconds(d.durationSec);
  if (dur != null) {
    payload.durationSec = dur;
  } else if (t(d.reps) !== "") {
    payload.reps = Number(String(d.reps).trim());
  }
  if (t(d.weight) !== "") payload.weight = Number(String(d.weight).trim());
  if (t(d.rpe) !== "") payload.rpe = Number(String(d.rpe).trim());
  // rir = 0 is a real value - blank check via trim, never truthiness on the number.
  if (t(d.rir) !== "") payload.rir = Number(String(d.rir).trim());
  const n = t(d.notes);
  if (n) payload.notes = n;
  return payload;
}

function payloadKey(p) {
  return JSON.stringify(p);
}

/** Every set has weight+reps (server row); false if there are zero sets. */
function sessionExerciseAllSetsCoreLogged(sets) {
  if (!Array.isArray(sets) || sets.length === 0) return false;
  return sets.every((s) => sessionSetHasCoreLogged(s));
}

/** Last set in order with core logged — for collapsed summaries. */
function sessionExerciseLastLoggedSummary(sets) {
  if (!Array.isArray(sets)) return null;
  for (let i = sets.length - 1; i >= 0; i -= 1) {
    const s = sets[i];
    if (sessionSetHasCoreLogged(s)) {
      const w = String(s.weight ?? "").trim();
      const dur = s.durationSec != null ? String(s.durationSec).trim() : "";
      if (dur !== "") {
        const label = w !== "" ? `${w} × ${dur}s` : `${dur}s`;
        if (s.side === "L" || s.side === "R") return `${s.side} ${label}`;
        return label;
      }
      const r = String(s.reps ?? "").trim();
      if (s.side === "L" || s.side === "R") {
        return `${s.side} ${w} × ${r}`;
      }
      return `${w} × ${r}`;
    }
  }
  return null;
}

/** True when a live RIR draft is non-empty and not a whole number. */
function isNonIntegerRirValue(v) {
  const t = String(v ?? "").trim();
  if (t === "") return false;
  if (!/^-?\d+(\.\d+)?$/.test(t)) return true;
  const n = Number(t);
  return Number.isFinite(n) && !Number.isInteger(n);
}

/** Same field layout as `ExerciseEditor` (Create Workout); persists via session exercise API. */
function SessionExerciseFields({
  sessionExercise,
  sessionId,
  disabled,
  useExerciseNotes,
  /** Full-width notes under the exercise name (quick log layout). */
  stackExerciseNotes = false,
  /** Merge API row into session state without refetch (live logging). */
  onExerciseCommitted,
  onSaved,
  /** Live session: mark this exercise active when user focuses name/notes. */
  onInteractStart,
  /** Live session: report draft tracked/untracked status while typing (write-free). */
  onDraftTrackedStatusChange,
  /** After a successful discard, skip any remaining blur/debounce writes. */
  writesFrozenRef,
}) {
  const nameInputId = `session-ex-name-${sessionExercise.id}`;
  const suggestionsListId = `${nameInputId}-suggestions`;
  const nameWrapRef = useRef(null);
  const pendingIdentityRef = useRef(null);
  const skipBlurCommitRef = useRef(false);
  const searchSeqRef = useRef(0);
  const resolveSeqRef = useRef(0);
  const nameFocusedRef = useRef(false);
  const nameEditedSinceFocusRef = useRef(false);
  const bandBaseRef = useRef(null);
  const listScrollKeyRef = useRef(null);

  const [name, setName] = useState(() =>
    sessionExerciseNameForInput(sessionExercise.exerciseName)
  );
  const [notes, setNotes] = useState(sessionExercise.notes ?? "");
  const [fieldError, setFieldError] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- sync local inputs when server exercise row changes */
    setName(sessionExerciseNameForInput(sessionExercise.exerciseName));
    setNotes(sessionExercise.notes ?? "");
    pendingIdentityRef.current = null;
    setSuggestions([]);
    setSuggestionsOpen(false);
    setActiveIndex(-1);
    onDraftTrackedStatusChange?.(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [sessionExercise.id, sessionExercise.exerciseName, sessionExercise.notes, onDraftTrackedStatusChange]);

  useEffect(() => {
    if (disabled || !onDraftTrackedStatusChange) return undefined;

    const trimmed = String(name ?? "").trim();
    if (trimmed.length < 2) {
      onDraftTrackedStatusChange(null);
      return undefined;
    }

    const storedName = inputToSessionExerciseName(name);
    if (storedName === sessionExercise.exerciseName) {
      onDraftTrackedStatusChange(null);
      return undefined;
    }

    let cancelled = false;
    const seq = resolveSeqRef.current + 1;
    resolveSeqRef.current = seq;
    const timer = window.setTimeout(() => {
      exerciseApi
        .resolveExerciseNames([storedName])
        .then((data) => {
          if (cancelled || seq !== resolveSeqRef.current) return;
          const row = data?.results?.[0];
          onDraftTrackedStatusChange(row?.resolved ? "resolved" : "unresolved");
        })
        .catch(() => {
          if (!cancelled && seq === resolveSeqRef.current) {
            onDraftTrackedStatusChange(null);
          }
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [disabled, name, sessionExercise.exerciseName, onDraftTrackedStatusChange]);

  useEffect(() => {
    if (disabled) return undefined;

    const trimmed = String(name ?? "").trim();
    const allowList = nameFocusedRef.current && nameEditedSinceFocusRef.current;
    if (!allowList || trimmed.length < 2) {
      /* eslint-disable react-hooks/set-state-in-effect -- clear stale suggestions when the query is too short or the user has not edited since focus */
      setSuggestions([]);
      setSuggestionsOpen(false);
      setActiveIndex(-1);
      /* eslint-enable react-hooks/set-state-in-effect */
      return undefined;
    }

    const seq = searchSeqRef.current + 1;
    searchSeqRef.current = seq;
    const timer = window.setTimeout(async () => {
      try {
        const data = await exerciseApi.searchExercises(trimmed, { limit: 10 });
        if (seq !== searchSeqRef.current) return;
        if (!nameFocusedRef.current || !nameEditedSinceFocusRef.current) return;
        const results = Array.isArray(data?.results) ? data.results : [];
        setSuggestions(results);
        setSuggestionsOpen(results.length > 0);
        // Spelling guesses need a tap: Enter must keep the name as typed.
        setActiveIndex(results.length > 0 && !data.fuzzy ? 0 : -1);
      } catch {
        if (seq !== searchSeqRef.current) return;
        setSuggestions([]);
        setSuggestionsOpen(false);
        setActiveIndex(-1);
      }
    }, 200);

    return () => window.clearTimeout(timer);
  }, [disabled, name]);

  useLayoutEffect(() => {
    if (disabled || !suggestionsOpen) {
      listScrollKeyRef.current = null;
      return undefined;
    }

    function measure(allowScroll) {
      const wrap = nameWrapRef.current;
      if (!wrap) return;
      const input = wrap.querySelector("input");
      const focused = Boolean(input && document.activeElement === input);
      const reading = readViewportReading(focused);
      bandBaseRef.current = nextKeyboardBaseline(bandBaseRef.current, reading);
      const band = visibleBandFromReading(reading, bandBaseRef.current?.baseline);
      const capBottom = keyboardCap(band, reading);
      const list = wrap.querySelector(".exercise-picker-suggestions");
      const sticky = wrap.closest(".session-exercise-block")?.querySelector(".session-exercise-heading-sticky");
      const stickyH = sticky ? sticky.getBoundingClientRect().height : 0;
      const visibleRows = Math.min(3, suggestions.length);
      const needed = visibleRows > 0 ? visibleRows * 44 + 12 : 0;

      // Once, when the list opens: move the field up in the visible band so
      // the downward list clears the keyboard. Later keystrokes no-op once
      // the field already fits. minFieldTop is the stuck heading, not the
      // heading's current rect (that rect scrolls with the field). Only the
      // open, a new row count, or a keyboard change may scroll - never the
      // lifter's own scrolling (scroll events pass allowScroll = false).
      const scrollKey = `${visibleRows}:${Math.round(capBottom / 40)}`;
      const mayScroll = allowScroll && listScrollKeyRef.current !== scrollKey;
      if (allowScroll) listScrollKeyRef.current = scrollKey;
      if (mayScroll && focused && needed > 0 && input) {
        const minFieldTop = band.top + stickyH + 4;
        const field = input.getBoundingClientRect();
        const maxFieldBottom = capBottom - 4 - needed;
        if (field.bottom > maxFieldBottom + 1) {
          const delta = Math.min(field.bottom - maxFieldBottom, Math.max(0, field.top - minFieldTop));
          if (delta > 1) window.scrollBy(0, delta);
        }
      }

      const wrapRect = wrap.getBoundingClientRect();
      const listTop = wrapRect.bottom + 4;
      const stickyBottom = sticky ? Math.max(sticky.getBoundingClientRect().bottom, band.top + stickyH) : band.top;
      const below = capBottom - listTop;
      const above = wrapRect.top - stickyBottom - 4;
      const placeAbove = needed > 0 && below < needed && above > below;
      if (list) list.classList.toggle("exercise-picker-suggestions--above", placeAbove);

      let limit = placeAbove ? wrapRect.top - 4 : capBottom;
      const dock = document.querySelector(".session-finish-dock");
      if (!placeAbove && dock && !document.documentElement.classList.contains("bk-log-kbd")) {
        const cs = window.getComputedStyle(dock);
        const hidden = cs.visibility === "hidden" || cs.display === "none";
        if (!hidden) limit = Math.min(limit, dock.getBoundingClientRect().top);
      }
      const next = placeAbove
        ? Math.max(0, Math.floor(wrapRect.top - 4 - stickyBottom) - 1)
        : Math.max(0, Math.floor(limit - listTop) - 1);
      if (list) list.style.maxHeight = `${next}px`;
    }

    const refit = () => measure(true);
    const follow = () => measure(false);
    measure(true);
    window.addEventListener("resize", refit);
    window.addEventListener("scroll", follow, true);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", refit);
    vv?.addEventListener("scroll", follow);
    const vk = navigator.virtualKeyboard;
    vk?.addEventListener("geometrychange", refit);
    return () => {
      window.removeEventListener("resize", refit);
      window.removeEventListener("scroll", follow, true);
      vv?.removeEventListener("resize", refit);
      vv?.removeEventListener("scroll", follow);
      vk?.removeEventListener("geometrychange", refit);
    };
  }, [disabled, suggestionsOpen, suggestions.length]);

  useEffect(() => {
    if (disabled) return undefined;

    function onDocDown(e) {
      if (!nameWrapRef.current || nameWrapRef.current.contains(e.target)) return;
      setSuggestionsOpen(false);
    }

    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, [disabled]);

  async function commitExercise(patch) {
    if (disabled || writesFrozenRef?.current) return;
    setFieldError(null);
    try {
      const data = await sessionApi.updateSessionExercise(sessionId, sessionExercise.id, patch);
      if (writesFrozenRef?.current) return;
      const row = data?.sessionExercise;
      if (row && onExerciseCommitted) {
        onExerciseCommitted(row);
      } else if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      if (writesFrozenRef?.current) return;
      setName(sessionExerciseNameForInput(sessionExercise.exerciseName));
      setNotes(sessionExercise.notes ?? "");
      pendingIdentityRef.current = null;
      setFieldError(err);
    }
  }

  function applySuggestion(row) {
    nameEditedSinceFocusRef.current = false;
    setName(row.name);
    pendingIdentityRef.current = {
      exerciseId: row.exerciseId ?? undefined,
      userExerciseId: row.userExerciseId ?? undefined,
    };
    setSuggestionsOpen(false);
    setActiveIndex(-1);
  }

  function buildNamePatch(storedName, identity = pendingIdentityRef.current) {
    const patch = { exerciseName: storedName };
    if (identity?.exerciseId) {
      patch.exerciseId = identity.exerciseId;
    } else if (identity?.userExerciseId) {
      patch.userExerciseId = identity.userExerciseId;
    }
    return patch;
  }

  async function commitSelectedName(storedName, identity) {
    skipBlurCommitRef.current = true;
    pendingIdentityRef.current = null;
    try {
      await commitExercise(buildNamePatch(storedName, identity));
    } finally {
      skipBlurCommitRef.current = false;
    }
  }

  async function commitName() {
    if (skipBlurCommitRef.current) return;
    setSuggestionsOpen(false);
    const nextStored = inputToSessionExerciseName(name);
    if (nextStored === sessionExercise.exerciseName) {
      pendingIdentityRef.current = null;
      return;
    }

    const patch = buildNamePatch(nextStored);
    pendingIdentityRef.current = null;
    await commitExercise(patch);
  }

  async function commitNotes() {
    const n = notes.trim();
    const prev = (sessionExercise.notes ?? "").trim();
    if (n === prev) return;
    await commitExercise({ notes: n ? n : null });
  }

  function handleNameKeyDown(e) {
    if (e.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (!suggestionsOpen || suggestions.length === 0) {
      if (e.key === "Enter") {
        e.currentTarget.blur();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      return;
    }

    if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      const row = suggestions[activeIndex];
      applySuggestion(row);
      void commitSelectedName(inputToSessionExerciseName(row.name), {
        exerciseId: row.exerciseId ?? undefined,
        userExerciseId: row.userExerciseId ?? undefined,
      });
    }
  }

  async function selectSuggestion(row) {
    applySuggestion(row);
    const storedName = inputToSessionExerciseName(row.name);
    if (storedName === sessionExercise.exerciseName) {
      pendingIdentityRef.current = null;
      return;
    }
    await commitSelectedName(storedName, {
      exerciseId: row.exerciseId ?? undefined,
      userExerciseId: row.userExerciseId ?? undefined,
    });
  }

  if (disabled) {
    if (stackExerciseNotes && useExerciseNotes) {
      return (
        <div className="stack session-exercise-fields-readonly" style={{ gap: 10 }}>
          <div>
            <div className="muted small" style={{ fontWeight: 600 }}>
              Exercise name
            </div>
            <div style={{ marginTop: 6 }}>
              {sessionExerciseNameForInput(sessionExercise.exerciseName) || "—"}
            </div>
          </div>
          <div>
            <div className="muted small" style={{ fontWeight: 600 }}>
              Exercise notes <span className="muted small">(optional)</span>
            </div>
            <div className="muted session-exercise-notes-readonly" style={{ marginTop: 6 }}>
              {sessionExercise.notes?.trim() ? sessionExercise.notes : "—"}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="grid-2">
        <div>
          <div className="muted small" style={{ fontWeight: 600 }}>
            Exercise name
          </div>
          <div style={{ marginTop: 6 }}>
            {sessionExerciseNameForInput(sessionExercise.exerciseName) || "—"}
          </div>
        </div>
        <div>
          <div className="muted small" style={{ fontWeight: 600 }}>
            Notes <span className="muted small">(optional)</span>
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            {sessionExercise.notes?.trim() ? sessionExercise.notes : "—"}
          </div>
        </div>
      </div>
    );
  }

  const nameField = (
    <label>
      Exercise name
      <div className="exercise-picker-input-wrap" ref={nameWrapRef}>
        <input
          id={nameInputId}
          value={name}
          autoComplete="off"
          placeholder="Type or pick a suggestion"
          aria-expanded={suggestionsOpen && suggestions.length > 0}
          aria-controls={suggestions.length > 0 ? suggestionsListId : undefined}
          aria-autocomplete="list"
          onChange={(e) => {
            pendingIdentityRef.current = null;
            nameEditedSinceFocusRef.current = true;
            setName(e.target.value);
          }}
          onFocus={() => {
            nameFocusedRef.current = true;
            nameEditedSinceFocusRef.current = false;
          }}
          onBlur={() => {
            nameFocusedRef.current = false;
            nameEditedSinceFocusRef.current = false;
            void commitName();
          }}
          onKeyDown={handleNameKeyDown}
        />
        <ExercisePickerSuggestions
          id={suggestionsListId}
          open={suggestionsOpen}
          results={suggestions}
          activeIndex={activeIndex}
          onSelect={(row) => {
            void selectSuggestion(row);
          }}
        />
      </div>
    </label>
  );

  const notesStacked =
    useExerciseNotes && stackExerciseNotes ? (
      <label className="session-exercise-notes-field">
        Exercise notes <span className="muted small">(optional)</span>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => {
            void commitNotes();
          }}
          placeholder="e.g. stance, injury caution, equipment"
        />
      </label>
    ) : null;

  const notesInline =
    useExerciseNotes && !stackExerciseNotes ? (
      <label>
        Notes <span className="muted small">(optional)</span>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => {
            void commitNotes();
          }}
          placeholder="—"
        />
      </label>
    ) : null;

  return (
    <div
      className="stack session-exercise-fields"
      style={{ gap: 8 }}
      onFocusCapture={
        !disabled && onInteractStart
          ? () => {
              onInteractStart();
            }
          : undefined
      }
    >
      {stackExerciseNotes && useExerciseNotes ? (
        <div className="stack session-exercise-fields-stacked-notes" style={{ gap: 8 }}>
          {nameField}
          {notesStacked}
        </div>
      ) : (
        <div className={useExerciseNotes ? "grid-2" : "stack"} style={{ gap: useExerciseNotes ? undefined : 8 }}>
          {nameField}
          {notesInline}
        </div>
      )}
      {fieldError ? <ErrorMessage error={fieldError} /> : null}
    </div>
  );
}

/** Set row for live session logging; draft (zero sets) or persisted set (PATCH on blur). */
const SessionSetRow = memo(function SessionSetRow({
  isDraft = false,
  useRIR = true,
  useRPE = true,
  useSetNotes = true,
  onInteractStart,
  resumeVersion,
  sessionExerciseId,
  onPromoteDraft,
  set,
  setOrdinal,
  setLabelOverride,
  sideBadgeLetter,
  partnerSet,
  onAutofillPartnerWeight,
  lockSetOrder = false,
  disabled = false,
  onUpdateSet,
  onDeleteSet,
  isNext = false,
  hasPR = false,
  /** Soft cue: core-logged set missing the active effort signal value. */
  highlightMissingEffort = false,
  /** After a successful discard, skip remaining debounce/blur writes. */
  writesFrozenRef,
  /**
   * BK9: matching plan set for placeholders / as-planned / caps.
   * Prop ABSENCE on non-block paths must not change behavior.
   */
  plan = undefined,
  planSet = undefined,
  timedMode = false,
  /** Distinguishes multiple unsaved ghost rows. Absent keeps the original draft field ids. */
  draftSlot = null,
  /** When set, this row's plan is last time: ghost placeholders and the set-number button. */
  lastTimeSetNumber = null,
  /** This row is a drop set: { open, last, onEdit, rows(start) }. Absent on every other row. */
  dropSet = null,
}) {
  const rootRef = useRef(null);
  const [draft, setDraft] = useState(() =>
    isDraft
      ? { reps: "", weight: "", rpe: "", rir: "", notes: "", durationSec: "" }
      : {
          order: String(set.order ?? ""),
          reps: set.reps ?? "",
          weight: set.weight ?? "",
          rpe: set.rpe ?? "",
          rir: set.rir ?? "",
          notes: set.notes ?? "",
          durationSec: set.durationSec != null ? String(set.durationSec) : "",
        }
  );
  const [rirGateHint, setRirGateHint] = useState(null);
  const draftRef = useRef(draft);
  const promotingRef = useRef(false);
  const lastSentKeyRef = useRef(null);
  const failedKeyRef = useRef(null); // a new set that did not save: not again by itself, only when asked or changed

  const fieldIds = useMemo(
    () =>
      isDraft
        ? {
            weight: `log-draft-${sessionExerciseId}${draftSlot == null ? "" : `-${draftSlot}`}-weight`,
            reps: `log-draft-${sessionExerciseId}${draftSlot == null ? "" : `-${draftSlot}`}-reps`,
            durationSec: `log-draft-${sessionExerciseId}${draftSlot == null ? "" : `-${draftSlot}`}-duration`,
            rir: `log-draft-${sessionExerciseId}${draftSlot == null ? "" : `-${draftSlot}`}-rir`,
            rpe: `log-draft-${sessionExerciseId}${draftSlot == null ? "" : `-${draftSlot}`}-rpe`,
            notes: `log-draft-${sessionExerciseId}${draftSlot == null ? "" : `-${draftSlot}`}-notes`,
          }
        : {
            weight: `log-set-${set.id}-weight`,
            reps: `log-set-${set.id}-reps`,
            durationSec: `log-set-${set.id}-duration`,
            rir: `log-set-${set.id}-rir`,
            rpe: `log-set-${set.id}-rpe`,
            notes: `log-set-${set.id}-notes`,
          },
    [isDraft, sessionExerciseId, set?.id, draftSlot]
  );

  useLayoutEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    if (!isDraft) return;
    const empty = { reps: "", weight: "", rpe: "", rir: "", notes: "", durationSec: "" };
    setDraft(empty);
    draftRef.current = empty;
    lastSentKeyRef.current = null;
    setRirGateHint(null);
  }, [isDraft, resumeVersion]);

  function payloadFromDraft(d) {
    const payload = {};
    payload.order = lockSetOrder ? Number(set.order) : Number(d.order);
    if (timedMode) {
      const sec = parseSeconds(d.durationSec);
      payload.durationSec = sec == null ? "" : sec;
      payload.reps = "";
    } else {
      payload.reps = d.reps === "" ? "" : Number(d.reps);
    }
    payload.weight = d.weight === "" ? "" : Number(d.weight);
    payload.rpe = d.rpe === "" ? "" : Number(d.rpe);
    // Decimal RIR is rejected server-side; never send a non-integer.
    // rir = 0 is a real value - empty string is the only blank.
    if (d.rir === "" || isNonIntegerRirValue(d.rir)) {
      payload.rir = "";
    } else {
      payload.rir = Number(d.rir);
    }
    payload.notes = d.notes === "" ? "" : d.notes;
    return payload;
  }

  function onRirChange(e) {
    const v = e.target.value;
    // Allow empty or digits only — block decimals at the keystroke.
    if (v === "" || /^\d*$/.test(v)) {
      setRirGateHint(null);
      setDraft((d) => ({ ...d, rir: v }));
      return;
    }
    setRirGateHint("Whole numbers only — decimal RIR won't count.");
  }

  useEffect(() => {
    if (isDraft) return;
    const next = {
      order: String(set.order ?? ""),
      reps: set.reps ?? "",
      weight: set.weight ?? "",
      rpe: set.rpe ?? "",
      rir: set.rir ?? "",
      notes: set.notes ?? "",
      durationSec: set.durationSec != null ? String(set.durationSec) : "",
    };
    const echoedKey = payloadKey(payloadFromDraft(next));
    if (echoedKey === payloadKey(payloadFromDraft(draftRef.current))) {
      lastSentKeyRef.current = echoedKey;
      return;
    }
    if (rootRef.current?.contains(document.activeElement)) {
      // Record what the SERVER now holds, not the local draft: the draft may
      // already contain unsent keystrokes, and keying them as "sent" would
      // silently suppress their flush on blur/debounce (lost-reps bug).
      lastSentKeyRef.current = echoedKey;
      return;
    }
    setDraft(next);
    lastSentKeyRef.current = echoedKey;
    // payloadFromDraft closes over `set` + lockSetOrder; deps list mirrors those inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-sync when server fields change
  }, [
    isDraft,
    set?.id,
    set?.order,
    set?.reps,
    set?.weight,
    set?.rpe,
    set?.rir,
    set?.notes,
    set?.durationSec,
    lockSetOrder,
    timedMode,
  ]);

  const tryPromote = useCallback(async () => {
    if (!isDraft) return;
    if (writesFrozenRef?.current) return;
    if (promotingRef.current) return;
    const cur = draftRef.current;
    if (sessionSetRowIsBlank(cur)) return;
    if (isNonIntegerRirValue(cur.rir)) {
      setRirGateHint("Whole numbers only — decimal RIR won't count.");
      return;
    }
    const k = payloadKey(promotionPayloadFromDraft(cur));
    if (k === lastSentKeyRef.current) return;
    promotingRef.current = true;
    try {
      const created = await onPromoteDraft(cur);
      if (writesFrozenRef?.current) return;
      lastSentKeyRef.current = k;
      // The POST above sent a snapshot (`cur`) taken before the await; keystrokes
      // typed into this same row while it was in flight already live in local
      // state but never reached the server under the just-created set's id -
      // patch them on now.
      if (created && created.id != null && onUpdateSet) {
        const latest = draftRef.current;
        if (isNonIntegerRirValue(latest.rir)) {
          setRirGateHint("Whole numbers only — decimal RIR won't count.");
          return;
        }
        const latestKey = payloadKey(promotionPayloadFromDraft(latest));
        if (latestKey !== k) {
          lastSentKeyRef.current = latestKey;
          const patch = {
            order: created.order,
            weight: latest.weight === "" ? "" : Number(latest.weight),
            rpe: latest.rpe === "" ? "" : Number(latest.rpe),
            rir: latest.rir === "" ? "" : Number(latest.rir),
            notes: latest.notes === "" ? "" : latest.notes,
          };
          if (timedMode) {
            const sec = parseSeconds(latest.durationSec);
            patch.durationSec = sec == null ? "" : sec;
            patch.reps = "";
          } else {
            patch.reps = latest.reps === "" ? "" : Number(latest.reps);
          }
          onUpdateSet(created.id, patch);
        }
      }
    } catch {
      lastSentKeyRef.current = null;
      failedKeyRef.current = k;
    } finally {
      promotingRef.current = false;
    }
  }, [isDraft, onPromoteDraft, onUpdateSet, timedMode, writesFrozenRef]);

  function flushNow() {
    if (isDraft || disabled || writesFrozenRef?.current) return;
    if (isNonIntegerRirValue(draftRef.current.rir)) {
      setRirGateHint("Whole numbers only — decimal RIR won't count.");
      return;
    }
    const latest = payloadFromDraft(draftRef.current);
    const k = payloadKey(latest);
    if (k === lastSentKeyRef.current) return;
    lastSentKeyRef.current = k;
    onUpdateSet(set.id, latest);
  }

  function onFieldBlur() {
    if (isDraft) void tryPromote();
    else flushNow();
  }

  function onWeightFieldBlur() {
    if (isDraft) {
      void tryPromote();
      return;
    }
    flushNow();
    if (
      !disabled &&
      set?.side === "L" &&
      partnerSet &&
      onAutofillPartnerWeight
    ) {
      const w = (draftRef.current.weight ?? "").toString().trim();
      if (w !== "") {
        onAutofillPartnerWeight(partnerSet.id, w, partnerSet);
      }
    }
  }

  function applyLastTime() {
    if (planSet == null || disabled || writesFrozenRef?.current) return;
    const filled = fillDraftFromPlanExceptEffort(draftRef.current, planSet, timedMode);
    setDraft(filled);
    draftRef.current = filled;
    if (isDraft) {
      void tryPromote();
    } else {
      flushNow();
    }
  }

  function applyAsPlanned() {
    // Guard: only when a plan set is present. Never fills effort.
    if (planSet == null || disabled || writesFrozenRef?.current) return;
    const cur = { ...draftRef.current };
    if (timedMode && planSet.durationSec != null) {
      cur.durationSec = String(planSet.durationSec);
    } else if (planSet.reps != null) {
      cur.reps = String(planSet.reps);
    }
    if (planSet.weight != null) {
      cur.weight = String(planSet.weight);
    }
    setDraft(cur);
    draftRef.current = cur;
    if (isDraft) {
      void tryPromote();
    } else {
      flushNow();
    }
  }

  useEffect(() => {
    if (writesFrozenRef?.current) return;
    if (isDraft) {
      const cur = draftRef.current;
      if (sessionSetRowIsBlank(cur)) return;
      if (isNonIntegerRirValue(cur.rir)) return;
      const k = payloadKey(promotionPayloadFromDraft(cur));
      if (k === lastSentKeyRef.current || k === failedKeyRef.current) return;
      const t = setTimeout(() => {
        if (writesFrozenRef?.current || k === failedKeyRef.current) return;
        void tryPromote();
      }, 900);
      return () => clearTimeout(t);
    }
    if (disabled) return;
    if (isNonIntegerRirValue(draft.rir)) return;
    const latest = payloadFromDraft(draft);
    if (payloadKey(latest) === lastSentKeyRef.current) return;
    const t = setTimeout(() => {
      if (writesFrozenRef?.current) return;
      if (isNonIntegerRirValue(draftRef.current.rir)) return;
      const cur = payloadFromDraft(draftRef.current);
      const k = payloadKey(cur);
      if (k === lastSentKeyRef.current) return;
      lastSentKeyRef.current = k;
      onUpdateSet(set.id, cur);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, disabled, isDraft, tryPromote]);

  const flushLeaveRef = useRef(null);
  flushLeaveRef.current = () => {
    if (isDraft) void tryPromote();
    else flushNow();
  };
  useEffect(() => registerLiveSetDraftFlush(() => flushLeaveRef.current()), []);

  function focusNextField(from) {
    const chain = ["weight", timedMode ? "durationSec" : "reps"];
    if (useRIR) chain.push("rir");
    if (useRPE) chain.push("rpe");
    if (useSetNotes) chain.push("notes");
    const i = chain.indexOf(from);
    if (i < 0 || i + 1 >= chain.length) return;
    const id = fieldIds[chain[i + 1]];
    document.getElementById(id)?.focus();
  }

  function onEnterNext(e, from) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    focusNextField(from);
  }

  const optionalColCount = (useRIR ? 1 : 0) + (useRPE ? 1 : 0);

  const orderField =
    !isDraft && !disabled && !lockSetOrder ? (
      <label className="session-set-order" style={{ margin: 0 }}>
        <span className="muted small" style={{ fontWeight: 600 }}>
          Order
        </span>
        <input
          value={draft.order}
          onChange={(e) => setDraft((d) => ({ ...d, order: e.target.value }))}
          onBlur={flushNow}
          inputMode="numeric"
          disabled={disabled}
        />
      </label>
    ) : null;

  const setLabel =
    setLabelOverride ??
    (isDraft ? "Set 1" : lockSetOrder ? `Set ${setOrdinal ?? "—"}` : `Set ${draft.order || "—"}`);

  const coreLogged = useMemo(() => {
    if (timedMode) {
      return parseSeconds(draft.durationSec) != null;
    }
    const w = (draft.weight ?? "").toString().trim();
    const r = (draft.reps ?? "").toString().trim();
    return w !== "" && r !== "";
  }, [draft.weight, draft.reps, draft.durationSec, timedMode]);

  const corePartial = useMemo(() => {
    if (timedMode) {
      const w = (draft.weight ?? "").toString().trim();
      const d = (draft.durationSec ?? "").toString().trim();
      if (w === "" && d === "") return false;
      return parseSeconds(draft.durationSec) == null && d !== "";
    }
    const w = (draft.weight ?? "").toString().trim();
    const r = (draft.reps ?? "").toString().trim();
    if (w === "" && r === "") return false;
    return w === "" || r === "";
  }, [draft.weight, draft.reps, draft.durationSec, timedMode]);

  const wTrim = (draft.weight ?? "").toString().trim();
  const rTrim = (draft.reps ?? "").toString().trim();
  const dTrim = (draft.durationSec ?? "").toString().trim();
  const needsWeight = timedMode
    ? false
    : Boolean(!disabled && !coreLogged && !wTrim && (Boolean(rTrim) || isNext));
  const needsReps = timedMode
    ? false
    : Boolean(!disabled && !coreLogged && !rTrim && (Boolean(wTrim) || isNext));
  const needsDuration = Boolean(
    timedMode && !disabled && !coreLogged && (Boolean(wTrim) || isNext || dTrim !== "")
  );
  const needsWeightHighlight = Boolean(needsWeight && (!isNext || rTrim !== ""));
  const needsRepsHighlight = Boolean(needsReps && (!isNext || wTrim !== ""));
  const needsDurationHighlight = Boolean(
    needsDuration && (!isNext || wTrim !== "" || dTrim !== "")
  );
  const rirTrim = (draft.rir ?? "").toString().trim();
  const rpeTrim = (draft.rpe ?? "").toString().trim();
  const needsRirHighlight = Boolean(
    highlightMissingEffort && !disabled && !isDraft && coreLogged && useRIR && rirTrim === ""
  );
  const needsRpeHighlight = Boolean(
    highlightMissingEffort && !disabled && !isDraft && coreLogged && useRPE && rpeTrim === ""
  );
  const showNextHint = Boolean(
    !disabled &&
      isNext &&
      !coreLogged &&
      !wTrim &&
      !(timedMode ? dTrim : rTrim)
  );

  const synced = !isDraft && coreLogged && !sessionSetDraftDirty(draft, set);

  const [savePulse, setSavePulse] = useState(false);
  const mountedRef = useRef(false);
  const prevSyncedRef = useRef(false);

  useEffect(() => {
    if (isDraft) return;
    if (!mountedRef.current) {
      mountedRef.current = true;
      prevSyncedRef.current = synced;
      return;
    }
    if (synced && !prevSyncedRef.current) {
      setSavePulse(true);
      sceneSignal("set");
      const t = setTimeout(() => setSavePulse(false), 720);
      prevSyncedRef.current = synced;
      return () => clearTimeout(t);
    }
    prevSyncedRef.current = synced;
  }, [isDraft, synced]);

  const dropOpen = Boolean(dropSet?.open);
  /* Folded once it is done, unless it still has to be given an effort. */
  const dropFolded = Boolean(dropSet && !dropOpen && !needsRirHighlight && !needsRpeHighlight);
  const showNextCue = Boolean(!disabled && isNext && !coreLogged);
  const shellClass = isDraft
    ? ["session-set-row-card", corePartial ? "session-set-row-card--partial" : ""].filter(Boolean).join(" ")
    : [
        disabled ? "" : "session-set-row-card",
        !disabled && coreLogged ? "session-set-row-card--logged" : "",
        !disabled && showNextCue ? "session-set-row-card--next" : "",
        !disabled && !coreLogged && corePartial && !isNext ? "session-set-row-card--partial" : "",
        !disabled && savePulse ? "session-set-row-card--save-pulse" : "",
      ]
        .filter(Boolean)
        .join(" ");
  const cardClass = dropSet ? `${shellClass} ${dropOpen ? "is-drop-open" : "is-drop-done"}` : shellClass;

  const statusBadge =
    !isDraft && !disabled && coreLogged && synced ? (
      <span className="session-set-sync-badge" title="Saved" aria-label="Saved">
        <svg viewBox="0 0 7 7" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
          <path d="M0 3h1v2H0zM1 4h1v2H1zM2 5h1v2H2zM3 4h1v2H3zM4 3h1v2H4zM5 2h1v2H5zM6 1h1v2H6z" />
        </svg>
      </span>
    ) : null;

  const sideBadge =
    sideBadgeLetter && !isDraft ? (
      <span
        className="session-set-side-badge"
        title={sideBadgeLetter === "L" ? "Left side" : "Right side"}
        aria-label={sideBadgeLetter === "L" ? "Left side" : "Right side"}
      >
        {sideBadgeLetter}
      </span>
    ) : null;

  const lastTimeMode = lastTimeSetNumber != null && planSet != null;
  const weightPh = lastTimeMode
    ? weightGhostFromPlan(planSet, undefined) || "e.g. 185"
    : planSet != null
      ? weightPlaceholderFromPlan(planSet) ?? "e.g. 185"
      : "e.g. 185";
  const repsPh = lastTimeMode
    ? doseGhostFromPlan(planSet, false) || "e.g. 8"
    : planSet != null
      ? repsPlaceholderFromPlan(planSet) ?? "e.g. 8"
      : "e.g. 8";
  const durationPh = lastTimeMode
    ? doseGhostFromPlan(planSet, true) || "e.g. 45"
    : planSet != null
      ? durationPlaceholderFromPlan(planSet) ?? "e.g. 45"
      : "e.g. 45";
  // Placeholder only. A logged set still receives last time's set k via
  // lastTimeFieldsForRow, so an empty effort field keeps that grey hint
  // until the lifter types a value. The draft value stays empty.
  const rirPh =
    planSet != null ? effortPlaceholderFromPlan(plan, planSet, "rir") ?? "—" : "—";
  const rpePh =
    planSet != null ? effortPlaceholderFromPlan(plan, planSet, "rpe") ?? "—" : "—";

  const overCap =
    plan != null &&
    planSet != null &&
    isOverEffortCap(plan, planSet, draft.rpe, draft.rir);

  const showLastTimeButton =
    lastTimeMode && !disabled && (isDraft || !coreLogged);
  const ghostInputClass = lastTimeMode ? "bk-num-field logger-last-time-input" : undefined;

  return (
    <div
      ref={rootRef}
      className={lastTimeMode ? "session-set-row-root bk" : "session-set-row-root"}
      data-session-set-id={isDraft ? undefined : set.id}
      onFocusCapture={
        !disabled && onInteractStart
          ? () => {
              onInteractStart();
            }
          : undefined
      }
    >
      <WorkoutSetRowShell
        label={setLabel}
        headerExtra={
          isDraft && !showLastTimeButton && !dropSet ? null : (
            <>
              {dropSet ? <span className="drop-tag">Drop set</span> : null}
              {showLastTimeButton ? (
                <span className="logger-last-time-cue">
                  <AsPlannedControl
                    setNumber={lastTimeSetNumber}
                    onFill={applyLastTime}
                    disabled={disabled}
                  />
                </span>
              ) : null}
              {isDraft ? null : orderField}
              {isDraft ? null : sideBadge}
              {isDraft ? null : statusBadge}
              {!isDraft && hasPR && disabled ? (
                <span className="session-set-pr-chip" title="Personal record">
                  PR
                </span>
              ) : null}
              {dropFolded ? (
                <button type="button" className="drop-edit" onClick={dropSet.onEdit}>
                  Edit
                </button>
              ) : null}
            </>
          )
        }
        canRemove={!isDraft}
        onRemove={isDraft ? undefined : () => onDeleteSet(set.id)}
        disabled={isDraft ? false : disabled}
        className={cardClass}
        removeButtonMode={isDraft || !disabled ? "icon" : "default"}
      >
        {showNextHint ? (
          <p className="session-set-next-hint muted small" style={{ margin: "0 0 6px" }}>
            {timedMode
              ? "Enter seconds for this set."
              : "Enter weight & reps for this set."}
          </p>
        ) : null}
        {planSet != null && !disabled && !lastTimeMode ? (
          <div className="bk-log-set-targets">
            <AsPlannedControl onFill={applyAsPlanned} disabled={disabled} />
          </div>
        ) : null}
        {dropFolded ? <DropSteps set={set} last={dropSet.last} /> : null}
        <div key="set-fields" className="session-set-field-groups" hidden={dropFolded || undefined}>
          <div className="session-set-core-row grid-set-row" style={{ "--set-cols": 2 }}>
            <label
              className={[
                "session-set-field session-set-field--primary",
                needsWeightHighlight ? "session-set-field--needs-value" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="session-set-field-label">Weight</span>
              <input
                id={fieldIds.weight}
                type="number"
                value={draft.weight}
                onChange={(e) => setDraft((d) => ({ ...d, weight: e.target.value }))}
                onBlur={onWeightFieldBlur}
                onWheel={(e) => e.currentTarget.blur()}
                onKeyDown={(e) => onEnterNext(e, "weight")}
                enterKeyHint="next"
                inputMode="decimal"
                min="0"
                step="0.01"
                className={ghostInputClass}
                disabled={isDraft ? false : disabled}
                placeholder={weightPh}
                aria-invalid={needsWeightHighlight ? true : undefined}
              />
            </label>
            {timedMode ? (
              <TimedSecInput
                id={fieldIds.durationSec}
                value={draft.durationSec}
                onChange={(e) => setDraft((d) => ({ ...d, durationSec: e.target.value }))}
                onBlur={onFieldBlur}
                onKeyDown={(e) => onEnterNext(e, "durationSec")}
                enterKeyHint={useRIR || useRPE || useSetNotes ? "next" : "done"}
                disabled={isDraft ? false : disabled}
                placeholder={durationPh}
                invalid={needsDurationHighlight}
              />
            ) : (
              <label
                className={[
                  "session-set-field session-set-field--primary",
                  needsRepsHighlight ? "session-set-field--needs-value" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="session-set-field-label">Reps</span>
                <input
                  id={fieldIds.reps}
                  type="number"
                  value={draft.reps}
                  onChange={(e) => setDraft((d) => ({ ...d, reps: e.target.value }))}
                  onBlur={onFieldBlur}
                  onWheel={(e) => e.currentTarget.blur()}
                  onKeyDown={(e) => onEnterNext(e, "reps")}
                  enterKeyHint={useRIR || useRPE || useSetNotes ? "next" : "done"}
                  inputMode="decimal"
                  min="0"
                  step="1"
                  className={ghostInputClass}
                  disabled={isDraft ? false : disabled}
                  placeholder={repsPh}
                  aria-invalid={needsRepsHighlight ? true : undefined}
                />
              </label>
            )}
          </div>

          {useRIR || useRPE ? (
            <div className="session-set-optional-row grid-set-row" style={{ "--set-cols": optionalColCount }}>
              {useRIR ? (
                <label
                  className={[
                    "session-set-field session-set-field--secondary",
                    needsRirHighlight ? "session-set-field--needs-value" : "",
                    overCap && plan?.effort === "rir" ? "session-set-field--over-cap" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  {...(needsRirHighlight ? { "data-missing-effort": "true" } : {})}
                >
                  <span className="session-set-field-label session-set-field-label-line">
                    <span>RIR</span> <MetricInfoButton metric="rir" />
                  </span>
                  <span className="muted small" style={{ fontWeight: 500, lineHeight: 1.2, marginTop: -1 }}>
                    Reps in reserve
                  </span>
                  <input
                    id={fieldIds.rir}
                    value={draft.rir}
                    onChange={onRirChange}
                    onBlur={onFieldBlur}
                    onKeyDown={(e) => onEnterNext(e, "rir")}
                    enterKeyHint={useRPE || useSetNotes ? "next" : "done"}
                    inputMode="numeric"
                    className={ghostInputClass}
                    disabled={isDraft ? false : disabled}
                    placeholder={rirPh}
                    title="Optional"
                    aria-invalid={needsRirHighlight ? true : undefined}
                  />
                  {rirGateHint ? (
                    <span className="muted small" style={{ display: "block", marginTop: 4 }}>
                      {rirGateHint}
                    </span>
                  ) : null}
                  {overCap && plan?.effort === "rir" ? <EffortCapWarn show /> : null}
                </label>
              ) : null}
              {useRPE ? (
                <label
                  className={[
                    "session-set-field session-set-field--secondary",
                    needsRpeHighlight ? "session-set-field--needs-value" : "",
                    overCap && plan?.effort === "rpe" ? "session-set-field--over-cap" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  {...(needsRpeHighlight ? { "data-missing-effort": "true" } : {})}
                >
                  <span className="session-set-field-label session-set-field-label-line">
                    <span>RPE</span> <MetricInfoButton metric="rpe" />
                  </span>
                  <span className="muted small" style={{ fontWeight: 500, lineHeight: 1.2, marginTop: -1 }}>
                    Rating of perceived exertion
                  </span>
                  <input
                    id={fieldIds.rpe}
                    value={draft.rpe}
                    onChange={(e) => setDraft((d) => ({ ...d, rpe: e.target.value }))}
                    onBlur={onFieldBlur}
                    onKeyDown={(e) => onEnterNext(e, "rpe")}
                    enterKeyHint={useSetNotes ? "next" : "done"}
                    inputMode="decimal"
                    className={ghostInputClass}
                    disabled={isDraft ? false : disabled}
                    placeholder={rpePh}
                    title="Optional"
                    aria-invalid={needsRpeHighlight ? true : undefined}
                  />
                  {overCap && plan?.effort === "rpe" ? <EffortCapWarn show /> : null}
                </label>
              ) : null}
            </div>
          ) : null}
        </div>

        {dropOpen ? dropSet.rows({ weight: draft.weight, ready: coreLogged }) : null}

        {useSetNotes && !dropFolded ? (
          <label className="session-set-notes-field mt-2">
            <span className="session-set-field-label session-set-field-label--secondary">Notes</span>
            <input
              id={fieldIds.notes}
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              onBlur={onFieldBlur}
              enterKeyHint="done"
              disabled={isDraft ? false : disabled}
              placeholder="Optional"
              title="Optional"
            />
          </label>
        ) : null}
      </WorkoutSetRowShell>
    </div>
  );
});

SessionSetRow.displayName = "SessionSetRow";


/**
 * One exercise + sets — mirrors `ExerciseEditor` + `WorkoutBuilder` exercise block structure.
 * Heading shows live set count (e.g. Bench · 3 sets). Session has no “remove exercise” API.
 */
function SessionExerciseBlock({
  se,
  sets,
  sessionId,
  isCompleted,
  showPlannedTargets,
  useRIR,
  useRPE,
  useExerciseNotes,
  useSetNotes,
  /** Quick (ad-hoc) log: exercise notes sit under the name. */
  isQuickLog = false,
  onExerciseCommitted,
  onSaved,
  onCreateSet,
  onPromoteDraftSet = () => Promise.resolve(),
  onUpdateSet,
  onDeleteSet,
  onDeleteExercise,
  onAdjustSetCount,
  setCountBusy,
  /** Live builder: collapsible blocks + active exercise chrome. */
  collapsible = false,
  isCollapsed = false,
  onToggleCollapsed,
  isActiveExercise = false,
  allSetsLogged = false,
  lastLoggedSummary = null,
  onActivateExercise,
  /** First incomplete set in the whole session (by exercise order, then set order). */
  nextIncompleteSetId = null,
  /** null = blank/unknown; resolved | unresolved from catalog lookup. */
  trackedStatus = null,
  onOpenAddToLibrary,
  /** Callback: (exerciseName, weight, reps) => boolean. Passed from parent for completed views. */
  setHasPR = () => false,
  /** Soft-cue missing effort fields after "Add RIR" / "Add RPE" from finish. */
  highlightMissingEffort = false,
  /** Discard in flight / succeeded: freeze field writes without flipping completed chrome. */
  writesFrozen = false,
  writesFrozenRef,
  /** BK9: weight unit for plan rx line (lb/kg). Absent on non-block paths. */
  weightUnit = undefined,
  /** Last time for this exercise, when mirror-last is on. Null leaves the logger unchanged. */
  lastPerformance = null,
  /** Orders of every set in the workout: tells a deleted side from a set of another exercise. */
  sessionOrders = null,
  /** The drop set button is on (Setup, or the chip at the top). Sets that are one show either way. */
  dropSets = false,
  /** The last drop set of this lift, whatever set it was. */
  lastDropSet = null,
  /** (sessionExerciseId, "start" | "end" | "edit" | "close"): holds rest back between drops. */
  onDropSet,
}) {
  const [draftResumeVersion, setDraftResumeVersion] = useState(0);
  const [draftTrackedStatus, setDraftTrackedStatus] = useState(null);
  const [perSideOverride, setPerSideOverride] = useState(null);
  const prevSetsLenRef = useRef(null);
  const autoCreateBusyRef = useRef(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  /** Last-time rows the lifter put away: { cap, sides }, kept across a reload. */
  const [rowChoices, setRowChoices] = useState(() => loadRowChoices(sessionId, se.id));
  useEffect(() => saveRowChoices(sessionId, se.id, rowChoices), [sessionId, se.id, rowChoices]);
  /** Rows held in place while focus is inside the set stack: { rows, bindings } or null. */
  const [quickHold, setQuickHold] = useState(null);
  /** The row you were last in: { key, setId }. What the drop set button acts on. */
  const [at, setAt] = useState(null);
  /** The drop set being logged: { key, setId, rows, ending, fresh } or null. */
  const [drop, setDrop] = useState(null);
  const dropSavedRef = useRef(null);
  const dropRef = useRef(null);
  useLayoutEffect(() => {
    dropRef.current = drop;
  }, [drop]);
  /** "+ Add set" was tapped: { then, had: the set ids before it }. */
  const addedRef = useRef(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a different exercise starts from its own defaults
    setPerSideOverride(null);
    setDraftTrackedStatus(null);
    autoCreateBusyRef.current = false;
  }, [se.id]);

  useEffect(() => {
    const prev = prevSetsLenRef.current;
    if (prevSetsLenRef.current === null) {
      prevSetsLenRef.current = sets.length;
      return;
    }
    prevSetsLenRef.current = sets.length;
    if (!isCompleted && sets.length === 0 && prev > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the draft row when the last set goes
      setDraftResumeVersion((v) => v + 1);
    }
  }, [sets.length, isCompleted]);

  const rawName = se.exerciseName ?? "";
  const perSideMode = derivePerSideMode(perSideOverride, rawName, sets);
  // Guard: plan chrome only when SessionExercise.plan is present (block sessions).
  const plan = se.plan != null && typeof se.plan === "object" ? se.plan : null;
  const timedExercise = plan != null && isTimedPlanExercise(plan);
  const allLastSets =
    !isCompleted && plan == null && Array.isArray(lastPerformance?.sets)
      ? lastPerformance.sets
      : [];
  const lastSets = capLastSets(allLastSets, rowChoices.cap);
  const lastTimeLabel =
    lastSets.length > 0 ? formatLastTimeCaption(lastPerformance.lastPerformedAt) : null;

  /** Live path only: one L/R pair via createSetPairForExercise when mode is on and sets are empty. */
  const maybeAutoCreateFirstPair = useCallback(() => {
    if (isCompleted || writesFrozen) return;
    if (sets.length > 0) return;
    if (autoCreateBusyRef.current || setCountBusy) return;
    autoCreateBusyRef.current = true;
    Promise.resolve(onCreateSet(se.id, { perSide: true })).finally(() => {
      autoCreateBusyRef.current = false;
    });
  }, [isCompleted, writesFrozen, sets.length, setCountBusy, onCreateSet, se.id]);

  const handleExerciseCommitted = useCallback(
    (row) => {
      onExerciseCommitted?.(row);
      // Qualifying event (a): committed name change leaves derived mode true with zero sets.
      // Draft keystrokes never reach here — only commitExercise / commitName.
      if (sets.length > 0) return;
      const nextMode = derivePerSideMode(perSideOverride, row?.exerciseName ?? "", sets);
      if (!nextMode) return;
      maybeAutoCreateFirstPair();
    },
    [onExerciseCommitted, sets, perSideOverride, maybeAutoCreateFirstPair]
  );

  const exerciseCommitted = isCompleted ? undefined : handleExerciseCommitted;
  const sortedSets = useMemo(
    () => [...sets].sort((a, b) => a.order - b.order),
    [sets]
  );
  const quickLive = !isCompleted && plan == null;
  const quickCanonical = useMemo(() => {
    if (!quickLive) return null;
    const plainGhostIndexes = [];
    for (let i = 0; i < lastSets.length; i += 1) {
      if (lastTimeFieldsForRow(lastSets, i, null)) plainGhostIndexes.push(i);
    }
    return buildCanonicalQuickSlots({
      seId: se.id,
      sortedSets,
      perSideMode,
      plainGhostIndexes,
      sideGhostPairs: Math.max(
        lastTimeRowsForSide(lastSets, "L").length,
        lastTimeRowsForSide(lastSets, "R").length
      ),
      sessionOrders,
      sideChoices: rowChoices.sides,
    });
  }, [quickLive, se.id, sortedSets, lastSets, perSideMode, sessionOrders, rowChoices.sides]);
  const freshQuickHold = () => ({ rows: cloneQuickRows(quickCanonical.rows), bindings: new Map() });
  const lastRowCount = (list) =>
    perSideMode
      ? Math.max(lastTimeRowsForSide(list, "L").length, lastTimeRowsForSide(list, "R").length)
      : list.filter((_, i) => lastTimeFieldsForRow(list, i, null)).length;
  // A set that went takes its row with it: no empty last-time row in its place,
  // and the rows held for the finger that is on them start over.
  const [seenSets, setSeenSets] = useState(sortedSets);
  if (seenSets !== sortedSets) {
    setSeenSets(sortedSets);
    if (seenSets.some((s) => !sortedSets.some((left) => left.id === s.id))) {
      setQuickHold(null);
      const before = perSideMode
        ? pairBySide(seenSets, [...(sessionOrders ?? []), ...seenSets.map((s) => s.order)])
        : seenSets.map((s) => ({ left: null, right: null, plain: s }));
      const { cap, closed } = afterRemoval({
        before,
        sets: sortedSets,
        rowCount: Math.max(before.length, lastRowCount(lastSets)),
      });
      setRowChoices((prev) => ({
        cap: cap != null && allLastSets.length > 0 ? cap : prev.cap,
        sides: { ...prev.sides, ...Object.fromEntries(closed.map((id) => [id, "closed"])) },
      }));
    }
  }
  const quickModel =
    quickHold && quickCanonical
      ? applyQuickHold(quickHold.rows, sortedSets, quickHold.bindings, sessionOrders)
      : quickCanonical;
  const renderUnits = useMemo(
    () => groupSetsIntoRenderUnits(sortedSets, perSideMode, sessionOrders),
    [sortedSets, perSideMode, sessionOrders]
  );
  const pairCount = visibleSetCountForExercise({
    perSideMode,
    sets,
    sortedSets,
    lastSets,
    plan,
    isCompleted,
    renderUnits,
  });
  const loggedSetCount = sets.filter((s) => sessionSetHasCoreLogged(s)).length;
  const removeExerciseBody =
    loggedSetCount === 0
      ? "Nothing is logged yet."
      : loggedSetCount === 1
        ? "Your 1 logged set will be deleted."
        : `Your ${loggedSetCount} logged sets will be deleted.`;

  const onAutofillPartnerWeight = useCallback(
    (partnerSetId, weight, partnerSet) => {
      if (!partnerSet || sessionSetHasCoreLogged(partnerSet)) return;
      const wBlank =
        partnerSet.weight == null || String(partnerSet.weight).trim() === "";
      if (!wBlank) return;
      const num = Number(String(weight).trim());
      if (!Number.isFinite(num)) return;
      onUpdateSet(partnerSetId, { weight: num });
    },
    [onUpdateSet]
  );

  // Each side goes on its own. A blank side has nothing to lose, so no question.
  const handleDeleteSet = useCallback(
    (set) => {
      if (writesFrozen || !onDeleteSet) return;
      void onDeleteSet(set.id, { skipConfirm: perSideMode && sessionSetRowIsBlank(set) });
    },
    [onDeleteSet, perSideMode, writesFrozen]
  );

  const namePart =
    isBlankSessionExerciseName(rawName) || !String(rawName).trim()
      ? `Exercise ${se.order}`
      : String(rawName).trim();
  const setCountLabel = `${sets.length} ${sets.length === 1 ? "set" : "sets"}`;

  const expanded = isCompleted || !collapsible || !isCollapsed;
  const summaryLine =
    collapsible && isCollapsed && !isCompleted
      ? lastLoggedSummary
        ? `Last ${lastLoggedSummary}`
        : sets.length === 0
          ? "No sets yet"
          : "No sets logged yet"
      : null;

  const blockClass = [
    "card stack exercise-editor session-exercise-block",
    !isCompleted ? "session-exercise-block--live" : "",
    collapsible && isActiveExercise && !isCompleted ? "session-exercise-block--active" : "",
    collapsible && allSetsLogged && sets.length > 0 ? "session-exercise-block--all-logged" : "",
    collapsible && isCollapsed && !isCompleted ? "session-exercise-block--collapsed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const displayTrackedStatus = draftTrackedStatus ?? trackedStatus;
  // The pill's visual reflects the draft (live typing feedback), but its
  // click-to-add affordance keys off the COMMITTED name - that is the name
  // onOpenAddToLibrary opens the sheet with, so a mid-edit draft must not make
  // it interactive with a stale name.
  const trackedPillInteractive =
    trackedStatus === "unresolved" && displayTrackedStatus === "unresolved";

  const headingNameAndSets = (
    <span className="session-exercise-heading-text">
      <strong className="session-exercise-heading">{namePart}</strong>
      <span className="session-exercise-heading-meta muted">
        {" "}
        · {setCountLabel}
      </span>
    </span>
  );

  const trackedIndicator = (
    <ExerciseTrackedIndicator
      status={displayTrackedStatus}
      interactive={trackedPillInteractive}
      onOpenAddToLibrary={trackedPillInteractive ? onOpenAddToLibrary : undefined}
    />
  );

  const headingSummary = summaryLine ? (
    <span className="session-exercise-heading-summary muted small"> · {summaryLine}</span>
  ) : null;

  const isLiveCollapsible = collapsible && !isCompleted;

  async function promoteQuickSlot(slotKey, side, draft, besideSetId) {
    const payload = side === "L" || side === "R" ? { ...draft, side, besideSetId } : draft;
    const created = await onPromoteDraftSet(se.id, payload);
    if (created?.id != null) {
      const bind = (row) => (row && row.setId == null && row.key === slotKey ? { ...row, setId: created.id } : row);
      setAt(bind);
      setDrop(bind);
      /* Right now, not after the next render: Finish waits only for what is already on its way. */
      const open = dropRef.current;
      if (open && open.setId == null && open.key === slotKey) saveDrops(created.id, open.rows);
      setQuickHold((hold) =>
        hold ? { ...hold, bindings: new Map(hold.bindings).set(slotKey, created.id) } : hold
      );
    }
    return created;
  }

  const slots = (quickModel?.rows ?? []).flatMap((row) => (row.type === "pair" ? row.sides : [row]));
  const isRow = (slot, row) => row != null && (row.setId != null ? slot.setId === row.setId : slot.setId == null && slot.key === row.key);
  const setOf = (slot) => (slot?.setId != null ? sortedSets.find((s) => s.id === slot.setId) ?? null : null);
  const openSlot = drop ? slots.find((slot) => isRow(slot, drop)) ?? null : null;
  /* The set you are on: the open one, the one you were last in, else the next empty one, else the last. */
  const dropTarget =
    openSlot ??
    slots.find((slot) => isRow(slot, at)) ??
    slots.find((slot) => !sessionSetHasCoreLogged(setOf(slot))) ??
    slots.at(-1) ??
    null;
  const dropTargetLabel = dropTarget
    ? `${dropTarget.pairOrdinal ?? dropTarget.ordinal ?? ""}${dropTarget.side ?? ""}`
    : perSideMode
      ? "1L"
      : "1";

  const saveDrops = (setId, rows) => {
    const drops = realDrops(rows);
    const key = JSON.stringify(drops);
    if (setId == null || key === dropSavedRef.current) return;
    dropSavedRef.current = key;
    onUpdateSet(setId, { drops: drops.length ? drops : null });
  };
  const focusIn = (selector) => document.querySelector(selector)?.focus();
  const newRow = (weight) => ({ id: makeId(), weight, reps: "" });

  function addDrop(from, open) {
    const rows = open.rows;
    const blank = rows.find((r) => !(Number(r.reps) > 0));
    if (blank) return focusIn(`[data-drop-field="${blank.id}-reps"]`);
    const step = realDrops(lastDropSet?.drops)[rows.length] ?? null;
    const row = newRow(nextWeight(rows.at(-1)?.weight ?? from, step, loadWeightUnit()));
    flushSync(() => setDrop({ ...open, rows: [...rows, row] }));
    return focusIn(`[data-drop-field="${row.id}-${row.weight ? "reps" : "weight"}"]`);
  }

  function openDrop(slot) {
    /* Another one is open: keep what is in it first. */
    if (drop && !isRow(slot, drop)) {
      if (drop.setId == null && realDrops(drop.rows).length > 0) return endDrop();
      saveDrops(drop.setId, drop.rows);
    }
    const set = setOf(slot);
    const rows = realDrops(set?.drops).map((d) => ({ id: makeId(), weight: String(d.weight), reps: String(d.reps) }));
    const next = { key: slot.key, setId: slot.setId, rows, ending: false, fresh: rows.length === 0 };
    dropSavedRef.current = JSON.stringify(realDrops(rows));
    setAt({ key: slot.key, setId: slot.setId });
    onActivateExercise?.();
    onDropSet?.(se.id, next.fresh ? "start" : "edit");
    if (next.fresh && sessionSetHasCoreLogged(set)) return addDrop(set.weight, next);
    flushSync(() => setDrop(next));
    if (next.fresh) {
      /* The weight may be filled in already: start at the first empty box. */
      const boxes = [...document.querySelectorAll(`[data-drop-exercise="${se.id}"] .is-drop-open .session-set-core-row input`)];
      (boxes.find((el) => el.value === "") ?? boxes[0])?.focus();
    }
    return undefined;
  }

  function endDrop() {
    if (!drop) return;
    document.activeElement?.blur?.();
    /* Its first weight and reps are still on their way: end it when they are in. */
    const started = document.querySelector(`[data-drop-exercise="${se.id}"] .is-drop-open`);
    const typed = [...(started?.querySelectorAll(".session-set-core-row input") ?? [])].every((el) => el.value !== "");
    if (drop.setId == null && typed) {
      setDrop({ ...drop, ending: true });
      return;
    }
    closeDrop(drop);
  }
  function closeDrop(open) {
    saveDrops(open.setId, open.rows);
    const done = open.setId != null && realDrops(open.rows).length > 0;
    if (done && open.fresh) sceneSignal("set");
    const logged = sessionSetHasCoreLogged(sortedSets.find((s) => s.id === open.setId));
    onDropSet?.(se.id, open.fresh && logged ? "end" : "close"); // also when it was undone: the set itself still earns a rest
    setDrop(null);
  }

  const dropFlushRef = useRef(null);
  useLayoutEffect(() => {
    dropFlushRef.current = () => drop && saveDrops(drop.setId, drop.rows);
  });
  useEffect(() => registerLiveSetDraftFlush(() => dropFlushRef.current?.()), []);
  useEffect(() => {
    if (!drop || drop.setId == null) return undefined;
    if (drop.ending) {
      closeDrop(drop);
      return undefined;
    }
    const t = setTimeout(() => dropFlushRef.current?.(), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- closeDrop reads only what `drop` holds
  }, [drop]);
  /* Its set was deleted. */
  const dropGone = drop != null && drop.setId != null && !sortedSets.some((s) => s.id === drop.setId);
  useEffect(() => {
    if (!dropGone) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the set it was on is no longer there
    setDrop(null);
    onDropSet?.(se.id, "close");
  }, [dropGone, onDropSet, se.id]);
  /* "+ Add set": the new set is the one you are on. */
  useEffect(() => {
    if (!addedRef.current) return;
    const { then, had } = addedRef.current;
    const forDrop = then === "drop";
    const newest = sortedSets.filter((s) => !had.has(s.id)).sort((a, b) => b.id - a.id)[0];
    if (!newest) return; // some other save came back first
    addedRef.current = null;
    const pair = (quickModel?.rows ?? []).find((row) => row.type === "pair" && row.sides.some((x) => x.setId === newest.id));
    const row = { key: null, setId: pair?.sides[0]?.setId ?? newest.id };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the set the button just made
    setAt(row);
    if (forDrop) queueMicrotask(() => openDrop(row));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new set moves it
  }, [sortedSets]);

  const addSet = (then) => {
    onActivateExercise?.();
    addedRef.current = { then, had: new Set(sortedSets.map((s) => s.id)) };
    onCreateSet(se.id, perSideMode ? { perSide: true } : undefined);
  };

  function dropPropFor(slot, set) {
    const open = openSlot === slot;
    if (!open && !isDropSet(set)) return null;
    return {
      open,
      last: lastDropSet,
      onEdit: () => openDrop(slot),
      rows: ({ weight, ready }) => (
        <DropRows
          rows={drop.rows}
          last={lastDropSet}
          ready={ready}
          onChange={(id, edit) => setDrop((d) => d && { ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, ...edit } : r)) })}
          onRemove={(id) => setDrop((d) => d && { ...d, rows: d.rows.filter((r) => r.id !== id) })}
          onAdd={() => addDrop(weight, drop)}
          onEnd={endDrop}
        />
      ),
    };
  }

  function renderQuickSlot(slot, pair) {
    const set = slot.setId != null ? sortedSets.find((s) => s.id === slot.setId) : null;
    const ghost =
      slot.ghostIndex != null ? lastTimeFieldsForRow(lastSets, slot.ghostIndex, slot.side) : null;
    const partnerSet =
      pair && slot.side === "L"
        ? sortedSets.find((s) => s.id === pair.sides[1]?.setId) ?? null
        : null;
    const ghostProps = ghost
      ? {
          planSet: ghost.planSet,
          timedMode: ghost.timedMode,
          lastTimeSetNumber: ghost.lastTimeSetNumber,
        }
      : {};
    if (!set) {
      const besideSetId = pair?.sides.find((other) => other.side !== slot.side)?.setId ?? null;
      return (
        <SessionSetRow
          key={slot.key}
          isDraft
          draftSlot={slot.draftSlot}
          resumeVersion={draftResumeVersion}
          sessionExerciseId={se.id}
          setLabelOverride={slot.labelOverride ?? undefined}
          sideBadgeLetter={slot.side}
          useRIR={useRIR}
          useRPE={useRPE}
          useSetNotes={useSetNotes}
          onInteractStart={() => {
            setAt({ key: slot.key, setId: null });
            onActivateExercise?.();
          }}
          dropSet={dropPropFor(slot, null)}
          onPromoteDraft={(d) => promoteQuickSlot(slot.key, slot.side, d, besideSetId)}
          onUpdateSet={onUpdateSet}
          writesFrozenRef={writesFrozenRef}
          disabled={writesFrozen}
          {...ghostProps}
        />
      );
    }
    return (
      <SessionSetRow
        key={slot.key}
        set={set}
        setOrdinal={slot.ordinal ?? undefined}
        setLabelOverride={
          slot.labelOverride ??
          (perSideMode ? perSideSetLabel(set, slot.pairOrdinal, slot.ordinal) : undefined)
        }
        sideBadgeLetter={slot.side}
        partnerSet={partnerSet}
        onAutofillPartnerWeight={partnerSet ? onAutofillPartnerWeight : undefined}
        lockSetOrder
        disabled={writesFrozen}
        useRIR={useRIR}
        useRPE={useRPE}
        useSetNotes={useSetNotes || String(set.notes ?? "").trim() !== ""}
        isNext={!isCompleted && nextIncompleteSetId != null && set.id === nextIncompleteSetId}
        dropSet={dropPropFor(slot, set)}
        onInteractStart={
          !writesFrozen
            ? () => {
                setAt({ key: slot.key, setId: set.id });
                onActivateExercise?.();
              }
            : undefined
        }
        onUpdateSet={onUpdateSet}
        onDeleteSet={() => handleDeleteSet(set)}
        hasPR={false}
        highlightMissingEffort={highlightMissingEffort}
        writesFrozenRef={writesFrozenRef}
        {...ghostProps}
      />
    );
  }

  return (
    <div className={blockClass} data-drop-exercise={se.id}>
      <div
        className={
          isLiveCollapsible
            ? "session-exercise-heading-sticky logger-exercise-sticky"
            : "session-exercise-heading-sticky session-exercise-heading-sticky--static"
        }
      >
        <div
          className={
            isLiveCollapsible
              ? "row session-exercise-heading-row logger-exercise-sticky__row"
              : "row session-exercise-heading-row session-exercise-heading-toggle-static"
          }
        >
          <div className="session-exercise-heading-lead">
            {isLiveCollapsible ? (
              <button
                type="button"
                className="session-exercise-heading-toggle"
                onClick={() => onToggleCollapsed?.()}
                aria-expanded={expanded}
              >
                <span className="session-exercise-heading-chevron" aria-hidden="true">
                  {isCollapsed ? "▸" : "▾"}
                </span>
                {headingNameAndSets}
              </button>
            ) : (
              headingNameAndSets
            )}
            {trackedIndicator}
            {headingSummary}
          </div>
          {dropSets && quickLive ? (
            <DropSetButton
              setLabel={dropTargetLabel}
              open={drop != null}
              on={isDropSet(setOf(dropTarget))}
              disabled={writesFrozen}
              onClick={() => (drop ? endDrop() : dropTarget ? openDrop(dropTarget) : addSet("drop"))}
            />
          ) : null}
          {!isCompleted && onDeleteExercise ? (
            <button
              type="button"
              className="logger-exercise-more"
              aria-label={`Remove ${namePart}`}
              onClick={() => setConfirmRemove(true)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
      {lastTimeLabel ? (
        <p className="muted small logger-last-time">Last time: {lastTimeLabel}</p>
      ) : null}

      {expanded ? (
        <>
          <SessionExerciseFields
            sessionExercise={se}
            sessionId={sessionId}
            disabled={isCompleted || writesFrozen}
            useExerciseNotes={useExerciseNotes}
            stackExerciseNotes={Boolean(isQuickLog && useExerciseNotes)}
            onExerciseCommitted={exerciseCommitted}
            onSaved={onSaved}
            onInteractStart={!isCompleted && !writesFrozen ? onActivateExercise : undefined}
            onDraftTrackedStatusChange={!isCompleted && !writesFrozen ? setDraftTrackedStatus : undefined}
            writesFrozenRef={writesFrozenRef}
          />

          {plan != null ? (
            <div className="bk">
              <PlanLine plan={plan} notes={se.notes} unit={weightUnit} />
            </div>
          ) : null}

          {showPlannedTargets && plan == null ? (
            <div className="muted small session-planned-targets">
              Planned: {se.targetSets != null ? `${se.targetSets} sets` : "—"} ·{" "}
              {se.targetReps ? `${se.targetReps} reps` : "—"}
            </div>
          ) : null}

          <div
            className="stack session-exercise-sets-stack"
            onFocusCapture={() => {
              if (!isCompleted && onActivateExercise) onActivateExercise();
              if (quickLive) setQuickHold((hold) => hold ?? freshQuickHold());
            }}
            onBlurCapture={(e) => {
              if (!quickLive) return;
              if (e.currentTarget.contains(e.relatedTarget)) return;
              setQuickHold(null);
            }}
          >
            <div className="exercise-editor-set-toolbar row session-set-toolbar">
              {!isCompleted ? (
                <>
                  <PlanningSetCountControl
                    {...(perSideMode ? { label: "Pairs" } : {})}
                    value={pairCount}
                    disabled={setCountBusy || writesFrozen}
                    onChange={(n) => {
                      // With last-time rows on screen the select counts them too:
                      // empty ones are only shown or hidden, never saved.
                      if (allLastSets.length > 0) {
                        setQuickHold(null);
                        setRowChoices((prev) => ({ ...prev, cap: n }));
                        if (!countNeedsSets(n, sets.length === 0 ? 0 : renderUnits.length, lastRowCount(allLastSets))) return;
                      }
                      onAdjustSetCount(se.id, n, perSideMode ? { perSide: true } : undefined);
                    }}
                  />
                  <button
                    type="button"
                    className={`session-side-mode-chip ${perSideMode ? "session-side-mode-chip--on" : ""}`}
                    title="Log left/right sides separately"
                    aria-pressed={perSideMode}
                    onClick={() => {
                      setQuickHold(null);
                      if (perSideMode) {
                        setPerSideOverride(false);
                        return;
                      }
                      // Qualifying event (b): manual L/R override toggled ON.
                      setPerSideOverride(true);
                      if (!isCompleted && sets.length === 0) {
                        maybeAutoCreateFirstPair();
                      }
                    }}
                  >
                    L/R
                  </button>
                </>
              ) : (
                <span className="muted small" style={{ fontWeight: 600 }}>
                  Sets
                </span>
              )}
            </div>

            <>
              <div className="stack session-set-rows">
                {quickLive ? (
                  quickModel?.kind === "message" ? (
                    <div className="muted small session-empty-sets">
                      Tap "+ Add set" below to log your first left/right pair.
                    </div>
                  ) : (
                    (quickModel?.rows || []).map((row) =>
                      row.type === "pair" ? (
                        <div key={row.key} className="session-set-pair stack">
                          {row.sides.map((side) => renderQuickSlot(side, row))}
                        </div>
                      ) : perSideMode && row.side && row.setId != null ? (
                        <div key={row.key} className="session-set-pair stack">
                          {renderQuickSlot(row, null)}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm session-set-add-side"
                            disabled={writesFrozen}
                            onClick={() => {
                              setQuickHold(null);
                              setRowChoices((prev) => ({
                                ...prev,
                                sides: { ...prev.sides, [row.setId]: "open" },
                              }));
                            }}
                          >
                            + {row.side === "L" ? "Right" : "Left"} side
                          </button>
                        </div>
                      ) : (
                        renderQuickSlot(row, null)
                      )
                    )
                  )
                ) : sets.length === 0 ? (
                  isCompleted ? (
                    <div className="muted small session-empty-sets">No sets logged.</div>
                  ) : perSideMode && lastSets.length === 0 ? (
                    <div className="muted small session-empty-sets">
                      Tap "+ Add set" below to log your first left/right pair.
                    </div>
                  ) : lastSets.length > 0 && perSideMode ? (
                    Array.from(
                      {
                        length: Math.max(
                          lastTimeRowsForSide(lastSets, "L").length,
                          lastTimeRowsForSide(lastSets, "R").length
                        ),
                      },
                      (_, i) => (
                        <div key={`ghost-pair-${se.id}-${i}`} className="session-set-pair stack">
                          {["L", "R"].map((side) => {
                            const ghost = lastTimeFieldsForRow(lastSets, i, side);
                            return (
                              <SessionSetRow
                                key={`ghost-${se.id}-${side}-${i}`}
                                isDraft
                                draftSlot={`${side}-${i}`}
                                resumeVersion={draftResumeVersion}
                                sessionExerciseId={se.id}
                                setLabelOverride={
                                  side === "L" ? `Set ${i + 1} - Left` : `Set ${i + 1} - Right`
                                }
                                sideBadgeLetter={side}
                                useRIR={useRIR}
                                useRPE={useRPE}
                                useSetNotes={useSetNotes}
                                onInteractStart={onActivateExercise}
                                onPromoteDraft={(d) => onPromoteDraftSet(se.id, { ...d, side })}
                                onUpdateSet={onUpdateSet}
                                writesFrozenRef={writesFrozenRef}
                                disabled={writesFrozen}
                                {...(ghost
                                  ? {
                                      planSet: ghost.planSet,
                                      timedMode: ghost.timedMode,
                                      lastTimeSetNumber: ghost.lastTimeSetNumber,
                                    }
                                  : {})}
                              />
                            );
                          })}
                        </div>
                      )
                    )
                  ) : lastSets.length > 0 ? (
                    lastSets.map((_, i) => {
                      const ghost = lastTimeFieldsForRow(lastSets, i, null);
                      if (!ghost) return null;
                      return (
                        <SessionSetRow
                          key={`session-set-slot-${se.id}-ghost-${i}`}
                          isDraft
                          draftSlot={i === 0 ? null : i}
                          resumeVersion={draftResumeVersion}
                          sessionExerciseId={se.id}
                          setLabelOverride={i === 0 ? undefined : `Set ${i + 1}`}
                          useRIR={useRIR}
                          useRPE={useRPE}
                          useSetNotes={useSetNotes}
                          onInteractStart={onActivateExercise}
                          onPromoteDraft={(d) => onPromoteDraftSet(se.id, d)}
                          onUpdateSet={onUpdateSet}
                          writesFrozenRef={writesFrozenRef}
                          disabled={writesFrozen}
                          planSet={ghost.planSet}
                          timedMode={ghost.timedMode}
                          lastTimeSetNumber={ghost.lastTimeSetNumber}
                        />
                      );
                    })
                  ) : (
                    <SessionSetRow
                      key={`session-set-slot-${se.id}`}
                      isDraft
                      resumeVersion={draftResumeVersion}
                      sessionExerciseId={se.id}
                      useRIR={useRIR}
                      useRPE={useRPE}
                      useSetNotes={useSetNotes}
                      onInteractStart={onActivateExercise}
                      onPromoteDraft={(d) => onPromoteDraftSet(se.id, d)}
                      onUpdateSet={onUpdateSet}
                      writesFrozenRef={writesFrozenRef}
                      disabled={writesFrozen}
                      {...(plan != null
                        ? {
                            plan,
                            planSet: planSetAt(plan, 0),
                            timedMode: isTimedPlanSet(plan, 0) || timedExercise,
                          }
                        : {})}
                    />
                  )
                ) : (
                  renderUnits.map((unit, idx) => {
                    const planIndex =
                      (unit.type === "pair" ? unit.pairOrdinal : unit.setOrdinal) != null
                        ? (unit.type === "pair" ? unit.pairOrdinal : unit.setOrdinal) - 1
                        : idx;
                    const rowPlanSet = plan != null ? planSetAt(plan, planIndex) : undefined;
                    const rowTimed =
                      plan != null && (isTimedPlanSet(plan, planIndex) || timedExercise);
                    if (unit.type === "pair") {
                      const leftSet = unit.sets.find((s) => s.side === "L") ?? unit.sets[0];
                      const rightSet = unit.sets.find((s) => s.side === "R") ?? unit.sets[1];
                      return (
                        <div key={`pair-${leftSet.id}-${rightSet.id}`} className="session-set-pair stack">
                          {[leftSet, rightSet].map((s) => {
                            const ghost =
                              plan == null && lastSets.length > 0
                                ? lastTimeFieldsForRow(
                                    lastSets,
                                    (unit.pairOrdinal ?? 1) - 1,
                                    s.side === "L" || s.side === "R" ? s.side : null
                                  )
                                : null;
                            return (
                            <SessionSetRow
                              key={s.id}
                              set={s}
                              setLabelOverride={perSideSetLabel(s, unit.pairOrdinal, unit.setOrdinal)}
                              sideBadgeLetter={s.side === "L" || s.side === "R" ? s.side : null}
                              partnerSet={s.side === "L" ? rightSet : null}
                              onAutofillPartnerWeight={onAutofillPartnerWeight}
                              lockSetOrder
                              disabled={isCompleted || writesFrozen}
                              useRIR={useRIR}
                              useRPE={useRPE}
                              useSetNotes={
                                useSetNotes || String(s.notes ?? "").trim() !== ""
                              }
                              isNext={
                                !isCompleted &&
                                nextIncompleteSetId != null &&
                                s.id === nextIncompleteSetId
                              }
                              onInteractStart={!isCompleted && !writesFrozen ? onActivateExercise : undefined}
                              onUpdateSet={onUpdateSet}
                              onDeleteSet={() => handleDeleteSet(s)}
                              hasPR={isCompleted && setHasPR(se, s.weight, s.reps)}
                              highlightMissingEffort={highlightMissingEffort}
                              writesFrozenRef={writesFrozenRef}
                              {...(plan != null
                                ? { plan, planSet: rowPlanSet, timedMode: rowTimed }
                                : ghost
                                  ? {
                                      planSet: ghost.planSet,
                                      timedMode: ghost.timedMode,
                                      lastTimeSetNumber: ghost.lastTimeSetNumber,
                                    }
                                  : {})}
                            />
                            );
                          })}
                        </div>
                      );
                    }
                    const s = unit.sets[0];
                    const ghost =
                      plan == null && lastSets.length > 0
                        ? lastTimeFieldsForRow(
                            lastSets,
                            planIndex,
                            perSideMode && (s.side === "L" || s.side === "R") ? s.side : null
                          )
                        : null;
                    return (
                      <SessionSetRow
                        key={idx === 0 && !perSideMode ? `session-set-slot-${se.id}` : s.id}
                        set={s}
                        setOrdinal={unit.setOrdinal}
                        setLabelOverride={
                          perSideMode ? perSideSetLabel(s, unit.pairOrdinal, unit.setOrdinal) : undefined
                        }
                        sideBadgeLetter={perSideMode && (s.side === "L" || s.side === "R") ? s.side : null}
                        lockSetOrder
                        disabled={isCompleted || writesFrozen}
                        useRIR={useRIR}
                        useRPE={useRPE}
                        useSetNotes={
                          useSetNotes || String(s.notes ?? "").trim() !== ""
                        }
                        isNext={
                          !isCompleted &&
                          nextIncompleteSetId != null &&
                          s.id === nextIncompleteSetId
                        }
                        onInteractStart={!isCompleted && !writesFrozen ? onActivateExercise : undefined}
                        onUpdateSet={onUpdateSet}
                        onDeleteSet={() => handleDeleteSet(s)}
                        hasPR={isCompleted && setHasPR(se, s.weight, s.reps)}
                        highlightMissingEffort={highlightMissingEffort}
                        writesFrozenRef={writesFrozenRef}
                        {...(plan != null
                          ? { plan, planSet: rowPlanSet, timedMode: rowTimed }
                          : ghost
                            ? {
                                planSet: ghost.planSet,
                                timedMode: ghost.timedMode,
                                lastTimeSetNumber: ghost.lastTimeSetNumber,
                              }
                            : {})}
                      />
                    );
                  })
                )}
                {!quickLive && sets.length > 0 && plan == null && lastSets.length > 0
                  ? perSideMode
                    ? Array.from(
                        {
                          length: Math.max(
                            0,
                            Math.max(
                              lastTimeRowsForSide(lastSets, "L").length,
                              lastTimeRowsForSide(lastSets, "R").length
                            ) -
                              renderUnits.length
                          ),
                        },
                        (_, offset) => {
                          const i = renderUnits.length + offset;
                          return (
                            <div key={`ghost-pair-${se.id}-${i}`} className="session-set-pair stack">
                              {["L", "R"].map((side) => {
                                const ghost = lastTimeFieldsForRow(lastSets, i, side);
                                return (
                                  <SessionSetRow
                                    key={`ghost-${se.id}-${side}-${i}`}
                                    isDraft
                                    draftSlot={`${side}-${i}`}
                                    resumeVersion={draftResumeVersion}
                                    sessionExerciseId={se.id}
                                    setLabelOverride={
                                      side === "L" ? `Set ${i + 1} - Left` : `Set ${i + 1} - Right`
                                    }
                                    sideBadgeLetter={side}
                                    useRIR={useRIR}
                                    useRPE={useRPE}
                                    useSetNotes={useSetNotes}
                                    onInteractStart={onActivateExercise}
                                    onPromoteDraft={(d) =>
                                      onPromoteDraftSet(se.id, { ...d, side })
                                    }
                                    onUpdateSet={onUpdateSet}
                                    writesFrozenRef={writesFrozenRef}
                                    disabled={writesFrozen}
                                    {...(ghost
                                      ? {
                                          planSet: ghost.planSet,
                                          timedMode: ghost.timedMode,
                                          lastTimeSetNumber: ghost.lastTimeSetNumber,
                                        }
                                      : {})}
                                  />
                                );
                              })}
                            </div>
                          );
                        }
                      )
                    : lastSets.slice(sortedSets.length).map((_, offset) => {
                        const i = sortedSets.length + offset;
                        const ghost = lastTimeFieldsForRow(lastSets, i, null);
                        if (!ghost) return null;
                        return (
                          <SessionSetRow
                            key={`session-set-slot-${se.id}-ghost-${i}`}
                            isDraft
                            draftSlot={i}
                            resumeVersion={draftResumeVersion}
                            sessionExerciseId={se.id}
                            setLabelOverride={`Set ${i + 1}`}
                            useRIR={useRIR}
                            useRPE={useRPE}
                            useSetNotes={useSetNotes}
                            onInteractStart={onActivateExercise}
                            onPromoteDraft={(d) => onPromoteDraftSet(se.id, d)}
                            onUpdateSet={onUpdateSet}
                            writesFrozenRef={writesFrozenRef}
                            disabled={writesFrozen}
                            planSet={ghost.planSet}
                            timedMode={ghost.timedMode}
                            lastTimeSetNumber={ghost.lastTimeSetNumber}
                          />
                        );
                      })
                  : null}
              </div>
              {!isCompleted ? (
                <div className="stack session-add-set-footer">
                  <button
                    type="button"
                    className="btn btn-secondary session-add-set-footer-btn"
                    onClick={() => addSet("add")}
                    disabled={setCountBusy || writesFrozen}
                  >
                    + Add set
                  </button>
                </div>
              ) : null}
            </>
          </div>
        </>
      ) : null}
      <ConfirmPanel
        open={confirmRemove}
        tone="danger"
        title={`Remove ${namePart}?`}
        body={removeExerciseBody}
        confirmLabel="Remove exercise"
        cancelLabel="Keep exercise"
        onConfirm={() => {
          setConfirmRemove(false);
          void onDeleteExercise(se.id);
        }}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  );
}

const LOGGER_LAYOUT_KEY = "workoutdb-logger-layout";
function loadLoggerLayout() {
  try {
    return localStorage.getItem(LOGGER_LAYOUT_KEY) === "table" ? "table" : "builder";
  } catch {
    return "builder";
  }
}
function saveLoggerLayout(mode) {
  try {
    localStorage.setItem(LOGGER_LAYOUT_KEY, mode === "table" ? "table" : "builder");
  } catch {
    /* quota / private mode */
  }
}

export function SessionDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const sessionId = Number(id);
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const sessionRef = useRef(null);
  sessionRef.current = session;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingExercise, setAddingExercise] = useState(false);
  const [sessionNotesDraft, setSessionNotesDraft] = useState("");
  /* The layout choice is a logger setting like the rest: it carries over to
     the next workout on this device (it used to reset to Builder each time). */
  const [liveViewMode, setLiveViewModeState] = useState(loadLoggerLayout);
  const setLiveViewMode = useCallback((mode) => {
    setLiveViewModeState(mode);
    saveLoggerLayout(mode);
  }, []);
  const [seededUseRIR, setSeededUseRIR] = useState(false);
  const [seededUseRPE, setSeededUseRPE] = useState(false);
  const [workoutNoteOpen, setWorkoutNoteOpen] = useState(false);
  const [arenaSetupOpen, setArenaSetupOpen] = useState(false);
  /* The Finish dock sits exactly on the bottom nav: measure the nav rather
     than assume its height (index.css, --finish-dock-bottom). A callback
     ref, so it follows the dock whenever it mounts. */
  const finishDockWatch = useRef(null);
  const finishDockRef = useCallback((dock) => {
    finishDockWatch.current?.disconnect();
    finishDockWatch.current = null;
    const nav = document.querySelector(".bottom-nav");
    if (!dock || !nav || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const h = nav.offsetHeight; // 0 while the keyboard hides the nav: keep the last value
      if (h > 0) dock.style.setProperty("--finish-dock-bottom", `${h}px`);
    };
    measure();
    finishDockWatch.current = new ResizeObserver(measure);
    finishDockWatch.current.observe(nav, { box: "border-box" });
  }, []);
  const quickNoteRef = useRef(null);
  const trainingPrefs = useTrainingPrefs();
  const arenaView = useArenaView();
  const weightUnit = loadWeightUnit();
  const [quickTitleDraft, setQuickTitleDraft] = useState("");
  const [scrollToExerciseId, setScrollToExerciseId] = useState(null);
  const [adjustingSetCountExerciseId, setAdjustingSetCountExerciseId] = useState(null);
  const [completeBusy, setCompleteBusy] = useState(false);
  /* Rows that arrive after the first paint animate in; the ones a session
     opens with do not (logger-motion.css keys off `logger--settled`). */
  const [loggerSettled, setLoggerSettled] = useState(false);
  const sessionLoaded = session != null;
  useEffect(() => {
    if (!sessionLoaded) return undefined;
    const id = window.setTimeout(() => setLoggerSettled(true), 700);
    return () => window.clearTimeout(id);
  }, [sessionLoaded]);
  const [reopenBusy, setReopenBusy] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(false);
  const [discardBusy, setDiscardBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [missingEffortHighlightOn, setMissingEffortHighlightOn] = useState(false);
  const [scrollMissingSetId, setScrollMissingSetId] = useState(null);
  const [setCountConfirm, setSetCountConfirm] = useState(null);
  const [setCountConfirmBusy, setSetCountConfirmBusy] = useState(false);
  const [deleteSetId, setDeleteSetId] = useState(null);
  const [deleteSetBusy, setDeleteSetBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [discardMessage, setDiscardMessage] = useState(null);
  const [resolutionTick, setResolutionTick] = useState(0);
  const [addToLibrarySheet, setAddToLibrarySheet] = useState(null);
  const [sessionPRs, setSessionPRs] = useState([]);
  const exerciseAnchorRefs = useRef(new Map());
  const sessionNoteTogglesInitRef = useRef(null);

  const isCompleted = Boolean(session?.completedAt);
  const rowPreview = location.state?.mxRow;
  const previewMatches = Boolean(rowPreview && String(rowPreview.id) === String(sessionId));

  /* MXF1: a card surface grows from the tapped History row into the header
     slot. It starts on the first paint, from the row data passed with the
     navigation, and never attaches to a live session. */
  const flipHeadRef = useRef(null);
  const flipRefs = useRef({ head: flipHeadRef });
  const [holdFor, setHoldFor] = useState(() =>
    hasPendingFlip(String(sessionId)) ? String(sessionId) : null
  );
  if (hasPendingFlip(String(sessionId)) && holdFor !== String(sessionId)) {
    setHoldFor(String(sessionId));
  }
  const holdHead = holdFor === String(sessionId);
  const flipActive = previewMatches || (!loading && isCompleted);
  useFlipIn(String(sessionId), flipRefs.current, {
    enabled: flipActive,
    onDone: () => setHoldFor(null),
  });
  useFlipOutOnUnmount(String(sessionId), flipRefs.current, {
    enabled: flipActive,
  });
  /* While a completed session is shown it is a shrink source: leaving it for
     History fades instead of sliding (the route layer decides before this
     page unmounts). Never registered for a live session. */
  useLayoutEffect(() => {
    if (!flipActive) return undefined;
    setFlipSource(String(sessionId));
    return () => setFlipSource(null);
  }, [flipActive, sessionId]);

  const setsByExercise = useMemo(() => {
    const sets = Array.isArray(session?.sets) ? session.sets : [];
    const map = new Map();
    for (const s of sets) {
      const key = s.sessionExerciseId ?? "unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.order - b.order);
    }
    return map;
  }, [session]);

  const sessionOrders = useMemo(() => setOrders(session), [session]);

  const orderedSessionExercises = useMemo(() => {
    const ex = session?.sessionExercises;
    if (!Array.isArray(ex)) return [];
    return [...ex].sort((a, b) => a.order - b.order);
  }, [session?.sessionExercises]);

  const [lastPerformanceById, setLastPerformanceById] = useState(() => new Map());
  const mirrorLast = trainingPrefs.mirrorLast === true;
  const wantsLast = mirrorLast || trainingPrefs.dropSets;
  const mirrorExerciseKey =
    wantsLast && session && !session.completedAt
      ? orderedSessionExercises
          .map((e) =>
            [e.id, e.exerciseId ?? "", e.userExerciseId ?? "", e.exerciseName ?? ""].join(":")
          )
          .join("|")
      : "";

  useEffect(() => {
    if (!wantsLast || session?.id == null || session.completedAt || !Number.isInteger(sessionId)) {
      setLastPerformanceById((prev) => (prev.size === 0 ? prev : new Map()));
      return;
    }
    let cancelled = false;
    sessionApi
      .getLastPerformance(sessionId)
      .then((data) => {
        if (cancelled) return;
        const map = new Map();
        for (const row of data?.exercises || []) {
          if (row && row.sessionExerciseId != null) map.set(row.sessionExerciseId, row);
        }
        setLastPerformanceById(map);
      })
      .catch(() => {
        if (!cancelled) setLastPerformanceById((prev) => (prev.size === 0 ? prev : new Map()));
      });
    return () => {
      cancelled = true;
    };
  }, [wantsLast, session?.id, session?.completedAt, sessionId, mirrorExerciseKey]);

  /* No rest between drops: it starts when the drop set ends. */
  const droppingRef = useRef(new Set());
  const onDropSet = useCallback(
    (sessionExerciseId, what) => {
      if (what === "start") {
        droppingRef.current.add(sessionExerciseId);
        clearRestRun(sessionId);
        return;
      }
      droppingRef.current.delete(sessionExerciseId);
      const rest = getTrainingPrefs().restTimer;
      if (what !== "end" || !rest.enabled) return;
      const name = sessionRef.current?.sessionExercises?.find((e) => e.id === sessionExerciseId)?.exerciseName;
      startRestRun(sessionId, { durationSec: rest.seconds, exerciseName: String(name ?? "").trim() || "Exercise" });
    },
    [sessionId]
  );

  const nextIncompleteSetId = useMemo(() => {
    if (!session || session.completedAt) return null;
    for (const se of orderedSessionExercises) {
      const list = setsByExercise.get(se.id) || [];
      for (const s of list) {
        if (!sessionSetHasCoreLogged(s)) return s.id;
      }
    }
    return null;
  }, [session, orderedSessionExercises, setsByExercise]);

  const nextIncompleteOwnerExerciseId = useMemo(() => {
    if (nextIncompleteSetId == null) return null;
    for (const se of orderedSessionExercises) {
      const list = setsByExercise.get(se.id) || [];
      if (list.some((s) => s.id === nextIncompleteSetId)) return se.id;
    }
    return null;
  }, [nextIncompleteSetId, orderedSessionExercises, setsByExercise]);

  const [collapsedExerciseIds, setCollapsedExerciseIds] = useState(() => new Set());
  const [activeExerciseId, setActiveExerciseId] = useState(null);
  const activeExerciseInitRef = useRef(false);
  const prevFocusedNextSetRef = useRef(null);
  const { setActive: setLiveLoggingGuard } = useSessionLiveLoggingGuard();
  const lastUserScrollAtRef = useRef(0);
  const lastViewportShiftAtRef = useRef(0);
  const writesFrozenRef = useRef(false);
  /** Quick-log only: set id -> core-logged. Null map means "not seeded yet". */
  const quickLoggedRef = useRef({ sessionId: null, map: null });
  const restPendingRef = useRef(new Set());
  const restStartedRef = useRef(new Set());
  const restFocusRef = useRef(null);
  const restKbdRef = useRef(false);
  const discardLeavingRef = useRef(false);
  const discardBtnRef = useRef(null);
  const keepLoggingBtnRef = useRef(null);
  const sessionNoteRef = useRef(null);
  /** bks2: per-exercise slot stats for the block session progress bar. */
  const [blockSlotStats, setBlockSlotStats] = useState(() => new Map());

  function isElementInViewport(el, { padTop = 0, padBottom = 0 } = {}) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!vh) return false;
    return r.top >= 0 + padTop && r.bottom <= vh - padBottom;
  }

  const tableExercises = useMemo(() => {
    const ex = session?.sessionExercises;
    if (!Array.isArray(ex)) return [];
    const sorted = [...ex].sort((a, b) => a.order - b.order);
    return sorted.map((se) => {
      const sets = setsByExercise.get(se.id) || [];
      return {
        id: se.id,
        exerciseName: se.exerciseName,
        notes: se.notes ?? "",
        sets: sets.map((s) => ({
          id: s.id,
          weight: s.weight ?? "",
          reps: s.reps ?? "",
          rir: s.rir ?? "",
          rpe: s.rpe ?? "",
          notes: s.notes ?? "",
        })),
      };
    });
  }, [session?.sessionExercises, setsByExercise]);

  /* `keepError`: reloading because something failed must not wipe the message about it.
     `quiet`: no placeholder. It takes the rows off the page, and what is typed in them with it. */
  const load = useCallback(async ({ keepError = false, quiet = false } = {}) => {
    if (!quiet) setLoading(true);
    if (!keepError) setError(null);
    try {
      const data = await sessionApi.getSessionById(sessionId);
      setSession(data.session);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const bumpResolutions = useCallback(() => {
    setResolutionTick((t) => t + 1);
  }, []);

  const openAddToLibrarySheet = useCallback((exerciseName, sessionExerciseId) => {
    const trimmed = String(exerciseName ?? "").trim();
    if (!trimmed || isBlankSessionExerciseName(trimmed)) return;
    setAddToLibrarySheet({
      exerciseName: trimmed,
      sessionExerciseId: sessionExerciseId ?? null,
    });
  }, []);

  const closeAddToLibrarySheet = useCallback(() => {
    setAddToLibrarySheet(null);
  }, []);

  const mergeSessionExerciseRow = useCallback(
    (row) => {
      if (!row?.id) return;
      setSession((prev) => {
        if (!prev?.sessionExercises) return prev;
        const list = prev.sessionExercises.map((e) => (e.id === row.id ? { ...e, ...row } : e));
        return { ...prev, sessionExercises: list };
      });
      if (row.exerciseName != null && !isBlankSessionExerciseName(row.exerciseName)) {
        void refreshExerciseResolution(row.exerciseName, bumpResolutions);
      }
    },
    [bumpResolutions]
  );

  const handleAddToLibraryLink = useCallback(
    async ({ sessionExerciseId, name, exerciseId, userExerciseId }) => {
      const oldName = addToLibrarySheet?.exerciseName;
      const storedName = inputToSessionExerciseName(name);
      const patch = buildSessionExerciseNamePatch(storedName, { exerciseId, userExerciseId });
      const data = await sessionApi.updateSessionExercise(sessionId, sessionExerciseId, patch);
      const row = data?.sessionExercise;
      if (row) mergeSessionExerciseRow(row);
      if (oldName) invalidateExerciseResolution(oldName);
      invalidateExerciseResolution(storedName);
      void refreshExerciseResolution(storedName, bumpResolutions);
      if (oldName && oldName !== storedName) {
        void refreshExerciseResolution(oldName, bumpResolutions);
      }
    },
    [addToLibrarySheet?.exerciseName, sessionId, mergeSessionExerciseRow, bumpResolutions]
  );

  const handleAddToLibraryCreateCommitted = useCallback(
    async ({ name, userExerciseId }) => {
      const sessionExerciseId = addToLibrarySheet?.sessionExerciseId;
      const oldName = addToLibrarySheet?.exerciseName;
      const storedName = inputToSessionExerciseName(name);
      if (sessionExerciseId && userExerciseId) {
        // The stamp PATCH must carry exerciseName: the server only applies the
        // identity fields alongside a name change and rejects an empty patch.
        // Keep it best-effort so name-based resolution below still runs if it fails.
        try {
          const data = await sessionApi.updateSessionExercise(sessionId, sessionExerciseId, {
            exerciseName: storedName,
            userExerciseId,
          });
          const row = data?.sessionExercise;
          if (row) mergeSessionExerciseRow(row);
        } catch {
          // Library entry exists; name-based resolution below still flips the pill.
        }
      }
      invalidateExerciseResolution(name);
      if (oldName && oldName !== name) invalidateExerciseResolution(oldName);
      void refreshExerciseResolution(name, bumpResolutions);
      if (oldName && oldName !== name) {
        void refreshExerciseResolution(oldName, bumpResolutions);
      }
    },
    [addToLibrarySheet, sessionId, mergeSessionExerciseRow, bumpResolutions]
  );

  const appendSessionExerciseRow = useCallback((row) => {
    if (!row?.id) return;
    setSession((prev) => {
      if (!prev) return prev;
      return { ...prev, sessionExercises: [...(prev.sessionExercises || []), row] };
    });
  }, []);

  const appendSetRow = useCallback((apiSet) => {
    if (!apiSet?.id) return;
    setSession((prev) => {
      if (!prev) return prev;
      return { ...prev, sets: [...(prev.sets || []), apiSet] };
    });
  }, []);

  const removeSetRow = useCallback((setId) => {
    setSession((prev) => {
      if (!prev?.sets) return prev;
      return { ...prev, sets: prev.sets.filter((s) => s.id !== setId) };
    });
  }, []);

  useEffect(() => {
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      setError(new Error("Invalid session id"));
      setLoading(false);
      return;
    }
    load();
  }, [sessionId, load]);

  useEffect(() => {
    const names = (session?.sessionExercises || [])
      .map((se) => se.exerciseName)
      .filter((n) => !isBlankSessionExerciseName(n));
    if (names.length === 0) return;
    void cacheExerciseResolutions(names, bumpResolutions);
  }, [session?.sessionExercises, bumpResolutions]);

  useEffect(() => {
    if (!session || !session.completedAt || !session.performedAt) {
      setSessionPRs([]);
      return;
    }
    let cancelled = false;
    async function fetchPRs() {
      try {
        const sessionDate = session.performedAt.slice(0, 10);
        const from = `${sessionDate}T00:00:00.000Z`;
        const to = `${sessionDate}T23:59:59.999Z`;
        const summary = await analyticsApi.getSummary({ from, to });
        if (!cancelled && Array.isArray(summary?.prs)) {
          setSessionPRs(summary.prs);
        }
      } catch {
        if (!cancelled) setSessionPRs([]);
      }
    }
    fetchPRs();
    return () => {
      cancelled = true;
    };
  }, [session?.id, session?.completedAt, session?.performedAt]);

  const setHasPR = useMemo(() => {
    if (sessionPRs.length === 0) return () => false;
    // sessionPRs is already scoped to this session's calendar day by the
    // fetch's from/to window - no additional per-set date match needed
    // (a session-level timestamp cannot equal an individual PR set's
    // timestamp except by coincidence).
    const prSet = new Set();
    for (const pr of sessionPRs) {
      const key = prMatchKey(pr.identity?.exerciseId, pr.identity?.userExerciseId, pr.exerciseName);
      if (key != null) prSet.add(`${key}:${pr.weight}:${pr.reps}`);
    }
    return (se, weight, reps) => {
      if (weight == null || reps == null) return false;
      const key = prMatchKey(se?.exerciseId, se?.userExerciseId, se?.exerciseName);
      if (key == null) return false;
      return prSet.has(`${key}:${weight}:${reps}`);
    };
  }, [sessionPRs]);

  const trackedStatusByExerciseId = useMemo(() => {
    const map = new Map();
    for (const se of orderedSessionExercises) {
      map.set(se.id, lookupExerciseTrackedStatus(se.exerciseName));
    }
    return map;
  }, [orderedSessionExercises, resolutionTick]);

  useEffect(() => {
    activeExerciseInitRef.current = false;
    setActiveExerciseId(null);
    setCollapsedExerciseIds(new Set());
    prevFocusedNextSetRef.current = null;
    setBlockSlotStats(new Map());
  }, [sessionId]);

  useEffect(() => {
    if (discardLeavingRef.current || !session || session.completedAt) {
      setLiveLoggingGuard(false);
      return;
    }
    setLiveLoggingGuard(true);
    return () => {
      setLiveLoggingGuard(false);
    };
  }, [session, session?.completedAt, setLiveLoggingGuard]);

  useEffect(() => {
    if (!session || session.completedAt) return;
    const onBeforeUnload = (e) => {
      if (discardLeavingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [session, session?.completedAt]);

  useEffect(() => {
    function markScroll() {
      lastUserScrollAtRef.current = Date.now();
    }
    function markViewportShift() {
      lastViewportShiftAtRef.current = Date.now();
    }
    window.addEventListener("wheel", markScroll, { passive: true });
    window.addEventListener("touchmove", markScroll, { passive: true });
    window.addEventListener("scroll", markScroll, { passive: true });
    window.addEventListener("keydown", markScroll, { passive: true });
    window.visualViewport?.addEventListener("resize", markViewportShift, { passive: true });
    window.visualViewport?.addEventListener("scroll", markViewportShift, { passive: true });
    return () => {
      window.removeEventListener("wheel", markScroll);
      window.removeEventListener("touchmove", markScroll);
      window.removeEventListener("scroll", markScroll);
      window.removeEventListener("keydown", markScroll);
      window.visualViewport?.removeEventListener("resize", markViewportShift);
      window.visualViewport?.removeEventListener("scroll", markViewportShift);
    };
  }, []);

  useEffect(() => {
    if (nextIncompleteOwnerExerciseId == null) return;
    if (!session || session.completedAt) return;
    setCollapsedExerciseIds((prev) => {
      if (!prev.has(nextIncompleteOwnerExerciseId)) return prev;
      const next = new Set(prev);
      next.delete(nextIncompleteOwnerExerciseId);
      return next;
    });
  }, [nextIncompleteOwnerExerciseId, session]);

  useLayoutEffect(() => {
    if (nextIncompleteSetId == null) return;
    if (prevFocusedNextSetRef.current === nextIncompleteSetId) return;
    prevFocusedNextSetRef.current = nextIncompleteSetId;
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-session-set-id="${nextIncompleteSetId}"]`);
      if (!el) return;

      // Only assist when it clearly helps; avoid fighting active scrolling/viewport shifts (keyboard).
      const now = Date.now();
      const msSinceScroll = now - (lastUserScrollAtRef.current || 0);
      const msSinceViewportShift = now - (lastViewportShiftAtRef.current || 0);
      if (msSinceScroll < 900) return;
      if (msSinceViewportShift < 700) return;

      // If already visible, do nothing (prevents "jumping" when the user is on the right spot).
      if (isElementInViewport(el, { padTop: 72, padBottom: 120 })) return;

      /* auto: avoid competing with smooth scroll while the user is already focusing inputs */
      el.scrollIntoView({ block: "nearest", behavior: "auto" });
    });
  }, [nextIncompleteSetId]);

  // Keyed on a stable boolean, NOT the session object: every set autosave
  // replaces `session`, and re-running these effects dropped keypad mode
  // mid-typing (critic R3 P1-1).
  const liveBlockDay = Boolean(session && !session.completedAt && session.blockContext);

  // Live block-day focus mode: hide bottom nav + persistent Resume bar so
  // Finish never sits on a nav target (and the bar is not on its own session).
  useEffect(() => {
    if (!liveBlockDay) {
      document.documentElement.classList.remove("bk-log-focus");
      return;
    }
    document.documentElement.classList.add("bk-log-focus");
    return () => {
      document.documentElement.classList.remove("bk-log-focus");
    };
  }, [liveBlockDay]);

  const liveLogging = Boolean(session && !session.completedAt);

  useEffect(() => {
    if (!liveLogging) {
      document.documentElement.classList.remove("bk-log-kbd");
      return;
    }
    // Ignore iOS URL-bar collapse; real soft keyboards shrink far more.
    const BK_LOG_KBD_VIEWPORT_SHRINK_PX = 150;

    function isLoggerField(el) {
      return (
        el instanceof HTMLElement &&
        (el.tagName === "INPUT" || el.tagName === "TEXTAREA") &&
        Boolean(el.closest(".session-detail-page"))
      );
    }

    function syncKbdClass() {
      const focused = isLoggerField(document.activeElement);
      const vv = window.visualViewport;
      // Fallback when visualViewport is missing: keep focus-only behaviour.
      const keyboardOpen = vv
        ? window.innerHeight - vv.height > BK_LOG_KBD_VIEWPORT_SHRINK_PX
        : focused;
      document.documentElement.classList.toggle("bk-log-kbd", focused && keyboardOpen);
    }

    function onFocusIn(e) {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      if (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA") return;
      syncKbdClass();
    }
    function onFocusOut() {
      // Defer so focus moving between fields does not flicker the chrome.
      requestAnimationFrame(() => {
        syncKbdClass();
      });
    }
    function onViewportChange() {
      syncKbdClass();
    }

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", onViewportChange, { passive: true });
    window.visualViewport?.addEventListener("scroll", onViewportChange, { passive: true });
    // A field may already be focused when this (re)runs.
    syncKbdClass();
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", onViewportChange);
      window.visualViewport?.removeEventListener("scroll", onViewportChange);
      document.documentElement.classList.remove("bk-log-kbd");
    };
  }, [liveLogging]);

  // Quick-log sets: a false -> true of sessionSetHasCoreLogged only ARMS rest.
  // It starts once focus has left that set's row (see restLeaveDecision).
  // Block days arm inside the block card. Seed on open so sets that are
  // already logged do not start a timer.
  useEffect(() => {
    if (!session || session.completedAt || session.blockContext) {
      quickLoggedRef.current = { sessionId: session?.id ?? null, map: null };
      restPendingRef.current = new Set();
      return;
    }
    if (quickLoggedRef.current.sessionId !== session.id) {
      quickLoggedRef.current = { sessionId: session.id, map: null };
      restPendingRef.current = new Set();
      restStartedRef.current = new Set();
    }
    const next = new Map();
    for (const s of session.sets || []) {
      if (s?.id == null) continue;
      next.set(s.id, sessionSetHasCoreLogged(s));
    }
    const prev = quickLoggedRef.current.map;
    quickLoggedRef.current = { sessionId: session.id, map: next };
    if (prev == null) return;
    for (const [id, logged] of next) {
      const key = String(id);
      if (!logged) {
        restPendingRef.current.delete(key);
        restStartedRef.current.delete(key);
        continue;
      }
      if (prev.get(id) === true || restStartedRef.current.has(key)) continue;
      restPendingRef.current.add(key);
    }
  }, [session, sessionId]);

  useEffect(() => {
    if (!session || session.completedAt || session.blockContext) return undefined;

    function keyboardOpenNow() {
      const vv = window.visualViewport;
      const active = document.activeElement;
      const focused =
        active instanceof HTMLElement &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA");
      return keyboardLooksOpen({
        innerHeight: window.innerHeight,
        visualViewportHeight: vv ? vv.height : null,
        focused,
      });
    }

    function startFor(id) {
      const prefs = getTrainingPrefs();
      if (!prefs.restTimer.enabled) return;
      const set = (session.sets || []).find((s) => String(s.id) === String(id));
      if (droppingRef.current.has(set?.sessionExerciseId)) return;
      const names = new Map();
      for (const se of session.sessionExercises || []) {
        const n = String(se.exerciseName ?? "").trim();
        names.set(se.id, n || "Exercise");
      }
      const seconds = restDurationFor({
        planRestSec: null,
        prefSeconds: prefs.restTimer.seconds,
      });
      const exerciseName = names.get(set?.sessionExerciseId) || "Exercise";
      const active = document.activeElement;
      startRestRun(sessionId, { durationSec: seconds, exerciseName });
      if (active instanceof HTMLElement && document.activeElement !== active) {
        active.focus({ preventScroll: true });
      }
    }

    function consider(id, focusedId, keyboardOpen, keyboardWasOpen) {
      if (id == null) return;
      const key = String(id);
      const decision = restLeaveDecision({
        coreLogged: restPendingRef.current.has(key),
        alreadyStarted: restStartedRef.current.has(key),
        focusInsideRow: focusedId != null && String(focusedId) === key,
        keyboardOpen,
        keyboardWasOpen,
      });
      if (decision !== "start") return;
      restPendingRef.current.delete(key);
      restStartedRef.current.add(key);
      startFor(key);
    }

    function typingSetId() {
      const active = document.activeElement;
      if (!(active instanceof Element)) return null;
      const row = active.closest("[data-session-set-id]");
      const inPage = row instanceof Element && row.closest(".session-detail-page");
      return inPage ? row.getAttribute("data-session-set-id") : null;
    }

    function sample() {
      const focusedId = typingSetId();
      const keyboardOpen = keyboardOpenNow();
      const keyboardWasOpen = restKbdRef.current;
      const prevFocus = restFocusRef.current;
      restKbdRef.current = keyboardOpen;
      restFocusRef.current = focusedId;
      if (prevFocus != null && String(prevFocus) !== String(focusedId)) {
        consider(prevFocus, focusedId, keyboardOpen, keyboardWasOpen);
      }
      if (focusedId != null) consider(focusedId, focusedId, keyboardOpen, keyboardWasOpen);
    }

    function onFocusOut() {
      requestAnimationFrame(sample);
    }

    // A set can turn core-logged AFTER focus already left it: a draft row is
    // promoted on blur, so its save lands once the user is in the next set.
    // No later focusout names that row again, so check new arms right away.
    const nowId = typingSetId();
    for (const key of [...restPendingRef.current]) {
      if (nowId != null && String(nowId) === key) continue;
      consider(key, nowId, keyboardOpenNow(), restKbdRef.current);
    }

    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", sample);
    return () => {
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", sample);
    };
  }, [session, sessionId]);

  useEffect(() => {
    if (scrollMissingSetId == null) return;
    const id = scrollMissingSetId;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const row = document.querySelector(`[data-session-set-id="${id}"]`);
    const field = row?.querySelector('[data-missing-effort="true"] input');
    if (field) {
      const block = field.closest(".session-exercise-block");
      const sticky = block?.querySelector(".session-exercise-heading-sticky");
      const dock = document.querySelector(".session-finish-dock");
      const stickyBottom = sticky ? sticky.getBoundingClientRect().bottom : 0;
      const dockTop = dock ? dock.getBoundingClientRect().top : window.innerHeight;
      const mid = (stickyBottom + dockTop) / 2;
      const rect = field.getBoundingClientRect();
      const delta = rect.top + rect.height / 2 - mid;
      if (Math.abs(delta) > 1) {
        window.scrollBy({ top: delta, behavior: reduce ? "auto" : "smooth" });
      }
    }
    setScrollMissingSetId(null);
  }, [scrollMissingSetId]);

  useEffect(() => {
    if (!confirmLeave) return;
    const t = setTimeout(() => setConfirmLeave(false), 10000);
    return () => clearTimeout(t);
  }, [confirmLeave]);

  const onBlockSlotStatsChange = useCallback((exerciseId, stats) => {
    setBlockSlotStats((prev) => {
      const next = new Map(prev);
      next.set(exerciseId, stats);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!session || session.completedAt) return;
    if (activeExerciseInitRef.current) return;
    const ex = orderedSessionExercises;
    if (ex.length === 0) return;
    const firstIncomplete = ex.find((se) => {
      const st = setsByExercise.get(se.id) || [];
      return !sessionExerciseAllSetsCoreLogged(st);
    });
    setActiveExerciseId(firstIncomplete?.id ?? ex[0].id);
    activeExerciseInitRef.current = true;
  }, [session, session?.completedAt, orderedSessionExercises, setsByExercise]);

  useEffect(() => {
    if (session) setSessionNotesDraft(session.notes ?? "");
  }, [session, session?.id, session?.notes]);

  useEffect(() => {
    if (!session || session.workoutTemplate || session.blockContext) return;
    const fromServer = session.name != null ? String(session.name).trim() : "";
    setQuickTitleDraft(fromServer || getAdHocSessionTitle(session.id) || "");
  }, [session, session?.id, session?.name, session?.workoutTemplate, session?.blockContext]);

  useEffect(() => {
    if (!session || session.completedAt) {
      if (!session) sessionNoteTogglesInitRef.current = null;
      return;
    }
    const id = session.id;
    if (sessionNoteTogglesInitRef.current === id) return;
    sessionNoteTogglesInitRef.current = id;

    setWorkoutNoteOpen(false);

    if (session.workoutTemplate) {
      const setsList = session.sets || [];
      const tplRIR = Boolean(session.workoutTemplate.useRIR);
      const tplRPE = Boolean(session.workoutTemplate.useRPE);
      // RESOLUTION: RIR wins when both true; both-false stays off (no auto-select).
      // A currency already on this session's sets outranks the template's
      // current value - editing the template mid-session must not re-seed a
      // locked session onto a signal it has no values for.
      const tplSignal = tplRIR ? "rir" : tplRPE ? "rpe" : null;
      const seeded = sessionLoggedEffortSignal(setsList) ?? tplSignal;
      setSeededUseRIR(seeded === "rir");
      setSeededUseRPE(seeded === "rpe");
      return;
    }

    // BK9: block sessions seed from blockContext with the SAME resolution rules.
    if (session.blockContext) {
      const setsList = session.sets || [];
      const ctxRIR = Boolean(session.blockContext.useRIR);
      const ctxRPE = Boolean(session.blockContext.useRPE);
      const ctxSignal = ctxRIR ? "rir" : ctxRPE ? "rpe" : null;
      const seeded = sessionLoggedEffortSignal(setsList) ?? ctxSignal;
      setSeededUseRIR(seeded === "rir");
      setSeededUseRPE(seeded === "rpe");
      return;
    }

    // Quick log effort is derived each render from the device pref, unless
    // this session's sets already carry a signal.
    setSeededUseRIR(false);
    setSeededUseRPE(false);
  }, [session]);

  function setExerciseAnchorRef(exerciseId, el) {
    if (el == null) exerciseAnchorRefs.current.delete(exerciseId);
    else exerciseAnchorRefs.current.set(exerciseId, el);
  }

  useLayoutEffect(() => {
    if (scrollToExerciseId == null) return;
    const id = scrollToExerciseId;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        exerciseAnchorRefs.current.get(id)?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
        setScrollToExerciseId(null);
      });
    });
  }, [scrollToExerciseId, session?.sessionExercises]);

  // Same auto-dismiss idiom as the Remove-exercise confirm, but with a
  // longer window - the reopen copy is three sentences, not three words.
  useEffect(() => {
    if (!confirmReopen || reopenBusy) return;
    const t = setTimeout(() => setConfirmReopen(false), 10000);
    return () => clearTimeout(t);
  }, [confirmReopen, reopenBusy]);

  useEffect(() => {
    if (!confirmDiscard || discardBusy) return;
    const t = setTimeout(() => setConfirmDiscard(false), 10000);
    return () => clearTimeout(t);
  }, [confirmDiscard, discardBusy]);

  useEffect(() => {
    if (!confirmDiscard || discardBusy) return;
    keepLoggingBtnRef.current?.focus();
  }, [confirmDiscard, discardBusy]);

  useEffect(() => {
    if (!confirmDiscard) return;
    function onKeyDown(e) {
      if (e.key !== "Escape") return;
      if (discardBusy) return;
      e.preventDefault();
      setConfirmDiscard(false);
      discardBtnRef.current?.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDiscard, discardBusy]);

  const pendingSetSavesRef = useRef(new Set());
  const setPatchChainsRef = useRef(new Map());
  /* Edits that got no answer, by set: { setId: patch }. The newest one per set. */
  const unsavedRef = useRef({});
  const [unsavedCount, setUnsavedCount] = useState(0);
  const [createFailed, setCreateFailed] = useState(false); // a new set: its row still holds what was typed
  const createFailuresRef = useRef(0);
  const noteUnsaved = useCallback((setId, patch) => {
    const next = { ...unsavedRef.current };
    if (patch) next[setId] = patch;
    else delete next[setId];
    unsavedRef.current = next;
    setUnsavedCount(Object.keys(next).length);
  }, []);

  const trackSetSave = useCallback((promise) => {
    const pending = pendingSetSavesRef.current;
    pending.add(promise);
    const drop = () => pending.delete(promise);
    promise.then(drop, drop);
    return promise;
  }, []);

  async function onComplete() {
    if (completeBusy) return;
    setError(null);
    setCompleteBusy(true);
    setConfirmFinish(false);
    try {
      // Commit the field being typed in (blur fires its save synchronously),
      // then drain every in-flight set write - completing must not race or
      // silently drop the last keystrokes. Loop because a draft promotion can
      // enqueue a follow-up patch while we wait.
      const failuresBefore = createFailuresRef.current;
      flushLiveSessionDrafts(); // blurs too, and tries a new set that failed before once more
      const drain = async () => {
        while (pendingSetSavesRef.current.size > 0) {
          await Promise.allSettled(Array.from(pendingSetSavesRef.current));
        }
      };
      await drain();
      if (Object.keys(unsavedRef.current).length > 0) {
        sendUnsaved();
        await drain();
        if (Object.keys(unsavedRef.current).length > 0) return; // the notice says so; finishing now would lose them
      }
      if (createFailuresRef.current !== failuresBefore) return; // the same for a new set
      const payload = (() => {
        // Template and block sessions already have a server name - do not rename on complete.
        if (!session || session.workoutTemplate || session.blockContext) return {};
        const trimmed = quickTitleDraft.trim();
        if (trimmed) return { name: trimmed };
        return {
          name: smartWorkoutNameFromSessionExercises(
            orderedSessionExercises,
            session?.startedAt || session?.performedAt || session?.completedAt
          ),
        };
      })();
      const done = await sessionApi.completeSession(sessionId, payload);
      if (session && !session.workoutTemplate && !session.blockContext) {
        setAdHocSessionTitle(sessionId, "");
      }
      const startedMs = new Date(session?.startedAt || session?.performedAt || NaN).getTime();
      navigate("/", {
        replace: true,
        state: {
          workoutSaved: {
            name: done?.session ? sessionDisplayTitle(done.session) : payload.name || null,
            sets: Array.isArray(session?.sets) ? session.sets.length : 0,
            minutes: Number.isFinite(startedMs) ? Math.round((Date.now() - startedMs) / 60000) : null,
          },
        },
      });
    } catch (err) {
      setError(err);
    } finally {
      setCompleteBusy(false);
    }
  }

  async function onReopen() {
    if (reopenBusy) return;
    setError(null);
    setReopenBusy(true);
    try {
      await sessionApi.reopenSession(sessionId);
      setConfirmReopen(false);
      // Refresh in place - the live builder UX and finish dock take over.
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setReopenBusy(false);
    }
  }

  function cancelDiscardConfirm() {
    if (discardBusy) return;
    setConfirmDiscard(false);
    discardBtnRef.current?.focus();
  }

  function requestDiscard() {
    if (discardBusy || writesFrozenRef.current) return;
    if (!session || session.completedAt || session.reopenedAt != null) return;
    setDiscardMessage(null);
    const savedSets = Array.isArray(session.sets) ? session.sets.length : 0;
    if (savedSets === 0) {
      void onDiscard();
      return;
    }
    setConfirmDiscard(true);
  }

  async function onDiscard() {
    if (discardBusy) return;
    setDiscardMessage(null);
    setError(null);
    writesFrozenRef.current = true;
    setDiscardBusy(true);
    setLiveLoggingGuard(false);
    try {
      await sessionApi.discardSession(sessionId);
      discardLeavingRef.current = true;
      setConfirmDiscard(false);
      navigate("/", { replace: true, state: { workoutDiscarded: true } });
    } catch (err) {
      writesFrozenRef.current = false;
      setDiscardBusy(false);
      if (err?.status === 409) {
        setConfirmDiscard(false);
        setDiscardMessage("This workout was already finished.");
        try {
          const data = await sessionApi.getSessionById(sessionId);
          setSession(data.session);
        } catch (loadErr) {
          setError(loadErr);
        }
        return;
      }
      if (session && !session.completedAt) {
        setLiveLoggingGuard(true);
      }
      setDiscardMessage("Couldn't discard. Check your connection and try again.");
    }
  }

  const onCreateSetForExercise = useCallback(
    async (sessionExerciseId, options) => {
      if (writesFrozenRef.current) return;
      const perSide = options?.perSide === true;
      setError(null);
      try {
        if (perSide) {
          await createSetPairForExercise(sessionId, sessionExerciseId, async () => {
            const latestRes = await sessionApi.getSessionById(sessionId);
            const latest = latestRes?.session;
            if (latest) setSession(latest);
            return latest ?? null;
          });
          const end = await sessionApi.getSessionById(sessionId);
          if (end?.session) setSession(end.session);
          return;
        }

        const sess = sessionRef.current;
        if (!sess) {
          await load();
          return;
        }
        const order = nextSetOrder(sess);
        const setsList = (Array.isArray(sess.sets) ? sess.sets : [])
          .filter((s) => s.sessionExerciseId === sessionExerciseId)
          .sort((a, b) => a.order - b.order);
        const last = setsList.length ? setsList[setsList.length - 1] : null;
        const body = buildCreateSetBodyFromLast(last, sessionExerciseId, order, null);
        const data = await sessionApi.createSet(sessionId, body);
        if (writesFrozenRef.current) return;
        if (data?.set) {
          appendSetRow(data.set);
        } else {
          await load();
        }
      } catch (err) {
        if (writesFrozenRef.current) return;
        setError(err);
        await load({ keepError: true, quiet: true });
      }
    },
    [sessionId, appendSetRow, load]
  );

  const promoteDraftSet = useCallback(
    async (sessionExerciseId, draft) => {
      if (writesFrozenRef.current) return null;
      setError(null);
      try {
        const sess = sessionRef.current;
        if (!sess) {
          await load();
          return;
        }
        let order = nextSetOrder(sess);
        // The quick logger says which side is already in the row (null = neither).
        if (draft?.besideSetId !== undefined) {
          const own = (sess.sets ?? [])
            .filter((s) => s.sessionExerciseId === sessionExerciseId)
            .sort((a, b) => a.order - b.order);
          const beside = own.find((s) => s.id === draft.besideSetId) ?? null;
          order = orderForSide(draft.side, beside, own, setOrders(sess));
        }
        const body = { sessionExerciseId, order, ...promotionPayloadFromDraft(draft) };
        // Block-day per-side grids pass side on the draft; keep the existing
        // create path (sessionController validateOptionalSide) intact.
        if (draft?.side === "L" || draft?.side === "R") {
          body.side = draft.side;
        }

        const data = await sessionApi.createSet(sessionId, body);
        if (writesFrozenRef.current) return null;
        setCreateFailed(false);
        if (data?.set) {
          appendSetRow(data.set);
          return data.set;
        }
        await load();
        return null;
      } catch (err) {
        if (writesFrozenRef.current) return null;
        createFailuresRef.current += 1;
        setCreateFailed(true);
        setError(err);
        await load({ keepError: true, quiet: true });
        throw err;
      }
    },
    [sessionId, appendSetRow, load]
  );

  const promoteDraftSetTracked = useCallback(
    (sessionExerciseId, draft) => trackSetSave(promoteDraftSet(sessionExerciseId, draft)),
    [promoteDraftSet, trackSetSave]
  );

  async function onAdjustSetCountForExercise(sessionExerciseId, targetCount, options) {
    if (writesFrozenRef.current) return;
    if (!Number.isInteger(targetCount) || targetCount < 1) return;
    const perSide = options?.perSide === true;
    setError(null);
    setAdjustingSetCountExerciseId(sessionExerciseId);
    try {
      const initial = await sessionApi.getSessionById(sessionId);
      const sess = initial?.session;
      if (!sess) return;

      const sorted = (Array.isArray(sess.sets) ? sess.sets : [])
        .filter((s) => s.sessionExerciseId === sessionExerciseId)
        .sort((a, b) => a.order - b.order);

      if (perSide) {
        const units = pairBySide(sorted, setOrders(sess));
        const cur = units.length;
        if (targetCount === cur) {
          setSession(sess);
          return;
        }

        if (targetCount > cur) {
          const toAdd = targetCount - cur;
          for (let k = 0; k < toAdd; k += 1) {
            await createSetPairForExercise(sessionId, sessionExerciseId, async () => {
              const latestRes = await sessionApi.getSessionById(sessionId);
              const latest = latestRes?.session;
              if (latest) setSession(latest);
              return latest ?? null;
            });
          }
          const end = await sessionApi.getSessionById(sessionId);
          if (end?.session) setSession(end.session);
          return;
        }

        const rowsToRemove = units
          .slice(targetCount)
          .flatMap(({ left, right, plain }) => [left, right, plain].filter(Boolean));
        const anyFilled = rowsToRemove.some((s) => !sessionSetRowIsBlank(s));
        if (anyFilled) {
          setSetCountConfirm({
            count: rowsToRemove.length,
            rows: rowsToRemove,
            restore: sess,
          });
          return;
        }
        for (let i = rowsToRemove.length - 1; i >= 0; i -= 1) {
          await sessionApi.deleteSet(rowsToRemove[i].id);
        }
        const end = await sessionApi.getSessionById(sessionId);
        if (end?.session) setSession(end.session);
        return;
      }

      const cur = sorted.length;
      if (targetCount === cur) {
        setSession(sess);
        return;
      }

      if (targetCount > cur) {
        const toAdd = targetCount - cur;
        for (let k = 0; k < toAdd; k += 1) {
          const latestRes = await sessionApi.getSessionById(sessionId);
          const latest = latestRes?.session;
          if (!latest) return;
          setSession(latest);
          const setsList = (Array.isArray(latest.sets) ? latest.sets : [])
            .filter((s) => s.sessionExerciseId === sessionExerciseId)
            .sort((a, b) => a.order - b.order);
          const order = nextSetOrder(latest);
          const last = setsList.length ? setsList[setsList.length - 1] : null;
          const body = buildCreateSetBodyFromLast(last, sessionExerciseId, order, null);
          await sessionApi.createSet(sessionId, body);
        }
        const end = await sessionApi.getSessionById(sessionId);
        if (end?.session) setSession(end.session);
        return;
      }

      const toRemove = sorted.slice(targetCount);
      const anyFilled = toRemove.some((s) => !sessionSetRowIsBlank(s));
      if (anyFilled) {
        setSetCountConfirm({
          count: toRemove.length,
          rows: toRemove,
          restore: sess,
        });
        return;
      }
      for (let i = toRemove.length - 1; i >= 0; i -= 1) {
        await sessionApi.deleteSet(toRemove[i].id);
      }
      const end = await sessionApi.getSessionById(sessionId);
      if (end?.session) setSession(end.session);
    } catch (err) {
      if (writesFrozenRef.current) return;
      setError(err);
      await load({ keepError: true, quiet: true });
    } finally {
      setAdjustingSetCountExerciseId(null);
    }
  }

  function cancelSetCountRemoval() {
    if (setCountConfirmBusy) return;
    if (setCountConfirm?.restore) setSession(setCountConfirm.restore);
    setSetCountConfirm(null);
  }

  async function confirmSetCountRemoval() {
    const pending = setCountConfirm;
    if (!pending || setCountConfirmBusy) return;
    setSetCountConfirmBusy(true);
    setError(null);
    try {
      const rows = pending.rows;
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        await sessionApi.deleteSet(rows[i].id);
      }
      const end = await sessionApi.getSessionById(sessionId);
      if (end?.session) setSession(end.session);
      setSetCountConfirm(null);
    } catch (err) {
      if (!writesFrozenRef.current) {
        setError(err);
        await load({ keepError: true, quiet: true });
      }
      setSetCountConfirm(null);
    } finally {
      setSetCountConfirmBusy(false);
    }
  }

  const applyUpdateSet = useCallback(async (setId, edit) => {
    if (writesFrozenRef.current) return;
    setError(null);
    const patch = { ...unsavedRef.current[setId], ...edit }; // with whatever of this set never got through
    if (Object.keys(patch).length === 0) return; // a retry, and a newer edit already took it along
    try {
      const data = await sessionApi.updateSet(setId, patch);
      if (writesFrozenRef.current) return;
      noteUnsaved(setId, null);
      const apiSet = data?.set;
      if (apiSet && typeof apiSet === "object") {
        setSession((prev) => {
          if (!prev?.sets) return prev;
          const idx = prev.sets.findIndex((s) => s.id === setId);
          if (idx < 0) return prev;
          const nextSets = [...prev.sets];
          nextSets[idx] = {
            ...nextSets[idx],
            order: apiSet.order ?? nextSets[idx].order,
            reps: "reps" in apiSet ? apiSet.reps : nextSets[idx].reps,
            weight: "weight" in apiSet ? apiSet.weight : nextSets[idx].weight,
            rpe: "rpe" in apiSet ? apiSet.rpe : nextSets[idx].rpe,
            rir: "rir" in apiSet ? apiSet.rir : nextSets[idx].rir,
            notes: "notes" in apiSet ? apiSet.notes : nextSets[idx].notes,
            side: "side" in apiSet ? apiSet.side : nextSets[idx].side,
            drops: "drops" in apiSet ? apiSet.drops : nextSets[idx].drops,
            durationSec:
              "durationSec" in apiSet ? apiSet.durationSec : nextSets[idx].durationSec,
          };
          return { ...prev, sets: nextSets };
        });
      } else {
        await load();
      }
    } catch (err) {
      if (writesFrozenRef.current) return;
      /* The server said no: show what it has. No answer, or it broke: what was
         typed stays on screen, and the notice offers to send it again. */
      const refused = err?.status >= 400 && err.status < 500 && err.status !== 429;
      noteUnsaved(setId, refused ? null : patch);
      if (!refused) return;
      setError(err);
      await load({ keepError: true });
    }
  }, [load, noteUnsaved]);

  // Rapid entry fires PATCHes for the same set in quick succession; each one
  // carries the full row, so out-of-order arrival lets an older payload win.
  // Chain per set id to guarantee server-side ordering, and track every
  // in-flight write so onComplete can drain them before completing.
  const onUpdateSet = useCallback(
    (setId, patch) => {
      if (writesFrozenRef.current) return Promise.resolve();
      /* A folded drop set is drawn from here, so it shows its drops at once, also with no signal. */
      if ("drops" in patch) {
        setSession((prev) =>
          prev?.sets ? { ...prev, sets: prev.sets.map((s) => (s.id === setId ? { ...s, drops: patch.drops } : s)) } : prev
        );
      }
      const chains = setPatchChainsRef.current;
      const prev = chains.get(setId) ?? Promise.resolve();
      const next = prev.then(() => applyUpdateSet(setId, patch));
      chains.set(
        setId,
        next.then(
          () => {},
          () => {}
        )
      );
      return trackSetSave(next);
    },
    [applyUpdateSet, trackSetSave]
  );

  function sendUnsaved() {
    // Empty: what to send is looked up when its turn comes, or it would undo an edit that is on its way now.
    for (const setId of Object.keys(unsavedRef.current)) void onUpdateSet(Number(setId), {});
  }

  function retryUnsaved() {
    setCreateFailed(false);
    flushLiveSessionDrafts();
    sendUnsaved();
  }

  const onDeleteSet = useCallback(
    async (setId, { skipConfirm = false } = {}) => {
      if (writesFrozenRef.current) return;
      if (!skipConfirm) {
        setDeleteSetId(setId);
        return;
      }
      setDeleteSetBusy(true);
      setError(null);
      try {
        await sessionApi.deleteSet(setId);
        if (writesFrozenRef.current) return;
        noteUnsaved(setId, null);
        removeSetRow(setId);
        setDeleteSetId(null);
      } catch (err) {
        if (writesFrozenRef.current) return;
        setError(err);
        await load({ keepError: true, quiet: true });
      } finally {
        setDeleteSetBusy(false);
      }
    },
    [removeSetRow, load, noteUnsaved]
  );

  const onDeleteExercise = useCallback(
    async (sessionExerciseId) => {
      if (writesFrozenRef.current) return;
      setError(null);
      try {
        await sessionApi.deleteSessionExercise(sessionExerciseId);
        if (writesFrozenRef.current) return;
        await load();
      } catch (err) {
        if (writesFrozenRef.current) return;
        setError(err);
      }
    },
    [load]
  );

  const activateExercise = useCallback((exerciseId) => {
    if (exerciseId == null) return;
    setActiveExerciseId(exerciseId);
    setCollapsedExerciseIds((prev) => {
      if (!prev.has(exerciseId)) return prev;
      const next = new Set(prev);
      next.delete(exerciseId);
      return next;
    });
  }, []);

  const toggleExerciseCollapsed = useCallback((exerciseId) => {
    let expandedTo = null;
    setCollapsedExerciseIds((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) {
        next.delete(exerciseId);
        expandedTo = exerciseId;
      } else {
        next.add(exerciseId);
      }
      return next;
    });
    if (expandedTo != null) setActiveExerciseId(expandedTo);
  }, []);

  const onAppendExercise = useCallback(async () => {
    if (writesFrozenRef.current) return;
    setError(null);
    setAddingExercise(true);
    try {
      const data = await sessionApi.addSessionExercise(sessionId, {
        exerciseName: BLANK_SESSION_EXERCISE_NAME,
      });
      if (data?.sessionExercise) {
        appendSessionExerciseRow(data.sessionExercise);
        const newId = data.sessionExercise.id;
        if (newId != null) {
          activateExercise(newId);
          if (typeof window !== "undefined" && window.matchMedia("(max-width: 719px)").matches) {
            setScrollToExerciseId(newId);
          }
        }
      } else {
        await load();
      }
    } catch (err) {
      if (!writesFrozenRef.current) setError(err);
    } finally {
      setAddingExercise(false);
    }
  }, [sessionId, appendSessionExerciseRow, load, activateExercise]);

  async function commitSessionNotes() {
    if (writesFrozenRef.current) return;
    if (!session || session.completedAt) return;
    const n = sessionNotesDraft.trim();
    const prev = (session.notes ?? "").trim();
    if (n === prev) return;
    setError(null);
    try {
      const data = await sessionApi.updateSession(sessionId, { notes: n ? n : null });
      if (data?.session && Object.prototype.hasOwnProperty.call(data.session, "notes")) {
        setSession((p) => (p ? { ...p, notes: data.session.notes ?? null } : p));
      } else {
        await load();
      }
    } catch (err) {
      if (writesFrozenRef.current) return;
      setError(err);
      setSessionNotesDraft(session.notes ?? "");
    }
  }

  /* The strip shows the name you are typing, not the one last fetched
     (light smoke D3): publish this live workout's draft name. */
  const liveDraftName = quickTitleDraft.trim();
  useEffect(() => {
    if (!session || session.completedAt) {
      publishArenaFacts({ liveName: null });
      return undefined;
    }
    publishArenaFacts({
      liveName: { sessionId: session.id, name: liveDraftName || sessionDisplayTitle(session) },
    });
    return () => publishArenaFacts({ liveName: null });
  }, [session, liveDraftName]);

  /* Block-day strip face (`n OF total`): publish what this page already holds.
     ArenaStage reads it via arenaFacts - do not edit that file (B2). */
  useEffect(() => {
    if (!session || session.completedAt || !session.blockContext) {
      publishArenaFacts({ liveBlock: null });
      return () => publishArenaFacts({ liveBlock: null });
    }
    let logged = 0;
    let total = 0;
    for (const se of orderedSessionExercises) {
      const stats = blockSlotStats.get(se.id);
      if (stats) {
        logged += stats.logged || 0;
        total += stats.total || 0;
      } else {
        const planSets = Array.isArray(se.plan?.sets) ? se.plan.sets.length : 0;
        const list = setsByExercise.get(se.id) || [];
        logged += list.filter((s) => blockSetIsLogged(s)).length;
        total += Math.max(planSets, list.length);
      }
    }
    publishArenaFacts({
      liveBlock: {
        sessionId: session.id,
        logged,
        total,
        name: sessionDisplayTitle(session),
        startedAt: session.startedAt || session.performedAt || null,
      },
    });
    return () => publishArenaFacts({ liveBlock: null });
  }, [session, orderedSessionExercises, blockSlotStats, setsByExercise]);

  if (loading && previewMatches && !session) {
      return (
        <div className="stack session-detail-page">
          <div
            className={`row session-detail-head${holdHead ? " mx-flip-hold" : ""}`}
            ref={flipHeadRef}
          >
            <div className="session-detail-head__text">
              <h1 style={{ marginBottom: 6 }}>{rowPreview.title}</h1>
              <p className="muted small session-detail-head__sub">
                {rowPreview.when}
                {rowPreview.time ? ` · ${rowPreview.time}` : ""}
              </p>
            </div>
            <div className="session-detail-head__actions">
              <button type="button" className="btn btn-secondary" onClick={goBackFromSession}>
                Back
              </button>
            </div>
          </div>
          <div className={holdHead ? "mx-flip-reveal" : undefined}>
            <LoadingState
              tone="skeleton"
              variant="sessionbody"
              caption={false}
              label="Loading workout…"
            />
          </div>
        </div>
      );
  }

  if (loading) {
    return (
      <LoadingState
        tone="skeleton"
        variant="sessiondetail"
        label="Loading workout…"
        slowLabel="Taking longer than usual…"
      />
    );
  }

  const isFromTemplate = Boolean(session?.workoutTemplate);
  const isFromBlock = Boolean(session?.blockContext);
  const isQuickLog = !isFromTemplate && !isFromBlock;
  const useLiveBuilderUX = !isCompleted;
  const inLiveBuilder = useLiveBuilderUX && liveViewMode === "builder";
  const inLiveTable = useLiveBuilderUX && liveViewMode === "table";
  const blockContext = session?.blockContext ?? null;

  // Plain computation, not useMemo: this runs after the loading early return,
  // so a hook here changes the hook order between renders (crash).
  // Width = logged / total of CURRENT counts (0% at 0/N) - never a stub ratio.
  const blockProgress = (() => {
    if (!isFromBlock) return { logged: 0, total: 0 };
    let logged = 0;
    let total = 0;
    for (const se of orderedSessionExercises) {
      const stats = blockSlotStats.get(se.id);
      if (stats) {
        logged += stats.logged || 0;
        total += stats.total || 0;
      } else {
        const planSets = Array.isArray(se.plan?.sets) ? se.plan.sets.length : 0;
        const list = setsByExercise.get(se.id) || [];
        logged += list.filter((s) => blockSetIsLogged(s)).length;
        total += Math.max(planSets, list.length);
      }
    }
    return { logged, total };
  })();
  const blockUnloggedPlanned = Math.max(0, blockProgress.total - blockProgress.logged);

  const sourceSummary = isFromTemplate
    ? `Saved workout: ${session.workoutTemplate.name}`
    : isFromBlock
      ? `Block: ${blockContext.blockName}`
      : "Quick log (one-time)";

  /* A workout with no template or block behind it is a "raw log" (Seth, Nov 14). */
  const pageTitle = isCompleted
    ? "Workout summary"
    : isFromTemplate || isFromBlock
      ? "Log workout"
      : "Raw log";

  const sessionExercises = orderedSessionExercises;
  const totalSetsLogged = Array.isArray(session?.sets) ? session.sets.length : 0;
  const sessionSets = Array.isArray(session?.sets) ? session.sets : [];
  const liveEffortSignal = isQuickLog
    ? (sessionLoggedEffortSignal(sessionSets) ?? trainingPrefs.effortSignal)
    : seededUseRIR
      ? "rir"
      : seededUseRPE
        ? "rpe"
        : null;
  const liveUseRIR = liveEffortSignal === "rir";
  const liveUseRPE = liveEffortSignal === "rpe";
  const liveScaleName =
    liveEffortSignal === "rpe" ? "RPE" : liveEffortSignal === "rir" ? "RIR" : null;
  let liveEffortNote = null;
  if (liveScaleName && !isQuickLog) {
    liveEffortNote = `This workout's plan uses ${liveScaleName}. Your choice applies to quick workouts.`;
  } else if (liveScaleName && sessionLoggedEffortSignal(sessionSets)) {
    liveEffortNote = `This workout already has ${liveScaleName} logged, so it stays ${liveScaleName}. Your choice applies from your next workout.`;
  }
  const coreLoggedSets = sessionSets.filter((s) => sessionSetHasCoreLogged(s));
  const setsMissingEffort =
    !isCompleted && liveEffortSignal != null
      ? coreLoggedSets.filter((s) => !sessionSetHasSignalEffort(s, liveEffortSignal)).length
      : 0;
  const canFinishWorkout = totalSetsLogged >= 1;
  const highlightMissingEffort =
    missingEffortHighlightOn && !isCompleted && setsMissingEffort > 0;
  const readonlyWorkoutName = isFromTemplate
    ? session.workoutTemplate.name
    : isFromBlock
      ? session.name || `${blockContext.blockName} · W${blockContext.weekOrder} · ${blockContext.dayName}`
      : sessionDisplayTitle(session);



  function leaveSessionNow() {
    setConfirmLeave(false);
    if (typeof window !== "undefined" && window.history.length > 1) navigate(-1);
    else navigate("/");
  }

  function firstSetMissingEffort() {
    if (liveEffortSignal == null) return null;
    for (const se of orderedSessionExercises) {
      const list = [...(setsByExercise.get(se.id) || [])].sort((a, b) => a.order - b.order);
      for (const s of list) {
        if (sessionSetHasCoreLogged(s) && !sessionSetHasSignalEffort(s, liveEffortSignal)) return s;
      }
    }
    return null;
  }

  function requestFinishWorkout() {
    if (!canFinishWorkout || completeBusy || discardBusy) return;
    const effortGap = setsMissingEffort > 0;
    const planGap = isFromBlock && blockUnloggedPlanned > 0;
    if (effortGap || planGap) {
      setConfirmFinish(true);
      return;
    }
    void onComplete();
  }

  function cancelFinishConfirm() {
    if (completeBusy) return;
    const effortOnly = setsMissingEffort > 0 && !(isFromBlock && blockUnloggedPlanned > 0);
    setConfirmFinish(false);
    if (!effortOnly) return;
    setMissingEffortHighlightOn(true);
    const first = firstSetMissingEffort();
    if (!first) return;
    const owner = orderedSessionExercises.find((se) =>
      (setsByExercise.get(se.id) || []).some((s) => s.id === first.id)
    );
    if (owner) {
      setActiveExerciseId(owner.id);
      setCollapsedExerciseIds((prev) => {
        if (!prev.has(owner.id)) return prev;
        const next = new Set(prev);
        next.delete(owner.id);
        return next;
      });
    }
    setScrollMissingSetId(first.id);
  }

  async function commitQuickTitle() {
    if (writesFrozenRef.current) return;
    if (!session || session.workoutTemplate || session.blockContext || session.completedAt) return;
    const trimmed = quickTitleDraft.trim();
    const prev = (session.name ?? "").trim();
    if (trimmed === prev) return;
    setError(null);
    try {
      const data = await sessionApi.updateSession(sessionId, { name: trimmed || null });
      if (data?.session) {
        setSession(data.session);
        setAdHocSessionTitle(sessionId, "");
      } else {
        await load();
      }
    } catch (err) {
      if (writesFrozenRef.current) return;
      setError(err);
      setQuickTitleDraft(prev || getAdHocSessionTitle(sessionId) || "");
    }
  }

  function goBackFromSession() {
    if (session && !session.completedAt) {
      if (isFromBlock) {
        // Autosave path: leave without a native confirm. Only prompt inline
        // when a write is still in flight.
        if (pendingSetSavesRef.current.size > 0 || completeBusy || discardBusy) {
          setConfirmLeave(true);
          return;
        }
        leaveSessionNow();
        return;
      }
      // Non-block live workouts also lose nothing on Back - reopen from Home.
    }
    leaveSessionNow();
  }

  const finishSignalName = liveEffortSignal === "rpe" ? "RPE" : "RIR";
  const finishEffortGap = setsMissingEffort > 0;
  const finishPlanGap = isFromBlock && blockUnloggedPlanned > 0;
  const effortGapLine =
    setsMissingEffort === 1
      ? `1 set has no ${finishSignalName}`
      : `${setsMissingEffort} sets have no ${finishSignalName}`;
  const planGapLine = `${blockUnloggedPlanned} of ${blockProgress.total} planned sets not logged`;
  let finishTitle = "";
  let finishBody = null;
  let finishCancelLabel = "Keep logging";
  if (finishEffortGap && finishPlanGap) {
    finishTitle = "Finish with gaps?";
    finishCancelLabel = "Keep logging";
    finishBody = (
      <>
        <p className="muted small confirm-panel__copy">{effortGapLine}</p>
        <p className="muted small confirm-panel__copy">{planGapLine}</p>
      </>
    );
  } else if (finishEffortGap) {
    finishTitle = effortGapLine;
    finishBody =
      "They'll still be saved, but they won't count toward effort stats like stimulating sets.";
    finishCancelLabel = `Add ${finishSignalName}`;
  } else if (finishPlanGap) {
    finishTitle = planGapLine;
    finishBody = "Unlogged sets won't count toward this block day.";
    finishCancelLabel = "Keep logging";
  }

  const setCountN = setCountConfirm?.count ?? 0;
  const setCountTitle =
    setCountN === 1 ? "Remove the last set?" : `Remove the last ${setCountN} sets?`;
  const setCountBody =
    setCountN === 1
      ? "Logged values in it will be deleted."
      : "Logged values in them will be deleted.";

  /* Under Arena the live logger is one row (name, Setup, X) then the lifts. */
  const arenaLive = arenaView && !isCompleted;

  return (
    <div
      className={`stack session-detail-page${!isCompleted ? " session-detail-page--live" : ""}${
        isFromBlock ? " session-detail-page--block" : ""
      }${loggerSettled ? " logger--settled" : ""}${arenaLive ? " session-detail-page--arena" : ""}`}
    >
      {arenaLive ? (
        <div className="arena-logger-head">
          {isFromBlock && blockContext ? (
            <div className="bk bk-log-eyebrow-wrap">
              <Eyebrow>
                {`${blockContext.blockName} · W${blockContext.weekOrder}${
                  blockContext.weekLabel ? ` · ${blockContext.weekLabel}` : ""
                } · ${blockContext.dayName}`}
              </Eyebrow>
            </div>
          ) : null}
          {session && session.reopenedAt != null ? (
            /* A reopened workout has no clock: today's line says "Editing".
               It keeps that home under Arena (reviewer fix, ar-r1b B3). */
            <div className="arena-logger-editing">
              <LoggerLiveStrip
                startedAt={session.startedAt || session.performedAt}
                setsLogged={totalSetsLogged}
                reopened
                source={isFromTemplate ? session.workoutTemplate.name : null}
              />
            </div>
          ) : null}
          <div className="arena-logger-head__row">
            <label className="logger-name arena-logger-name">
              {isFromBlock ? (
                <input
                  readOnly
                  className="session-readonly-input"
                  aria-label="Workout name"
                  value={
                    blockContext
                      ? `W${blockContext.weekOrder} · ${blockContext.dayName}`
                      : sessionDisplayTitle(session)
                  }
                />
              ) : isFromTemplate ? (
                <input readOnly value={readonlyWorkoutName} className="session-readonly-input" aria-label="Workout name" />
              ) : (
                <input
                  className="logger-name__input"
                  aria-label="Workout name"
                  placeholder="Untitled - named for you at finish"
                  value={quickTitleDraft}
                  onChange={(e) => setQuickTitleDraft(e.target.value)}
                  onBlur={() => void commitQuickTitle()}
                  disabled={discardBusy}
                />
              )}
            </label>
            <button type="button" className="btn btn-secondary" onClick={() => setArenaSetupOpen(true)}>
              Setup
            </button>
            {session && session.reopenedAt == null ? (
              <button
                ref={discardBtnRef}
                type="button"
                className="session-discard-x"
                aria-label="Discard workout"
                disabled={discardBusy}
                aria-busy={discardBusy || undefined}
                onClick={() => requestDiscard()}
              >
                <GlyphIcon name="close" />
              </button>
            ) : null}
          </div>
          {/* The quick toggles, one slim row (Seth, Nov 14: they came back). */}
          <TrainingPrefsStrip
            effortSignal={liveEffortSignal}
            effortNote={liveEffortNote}
            edit={false}
            onEdit={() => setArenaSetupOpen(true)}
            timer
          />
          <TrainingPrefsSheet
            open={arenaSetupOpen}
            onClose={() => setArenaSetupOpen(false)}
            effortNote={liveEffortNote}
            layout={
              !isFromBlock
                ? { value: liveViewMode, onChange: setLiveViewMode }
                : null
            }
          />
        </div>
      ) : isFromBlock && !isCompleted ? (
        <div className="bk-log-block-head-actions bk">
          {session && session.reopenedAt == null ? (
            <button
              ref={discardBtnRef}
              type="button"
              className="session-discard-x"
              aria-label="Discard workout"
              disabled={discardBusy}
              aria-busy={discardBusy || undefined}
              onClick={() => requestDiscard()}
            >
              <GlyphIcon name="close" />
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={goBackFromSession}
          >
            Back
          </button>
        </div>
      ) : (
        <div
          className={`row session-detail-head${isCompleted && holdHead ? " mx-flip-hold" : ""}`}
          ref={isCompleted ? flipHeadRef : undefined}
        >
          <div className="session-detail-head__text">
            {!isCompleted && blockContext ? (
              <div className="bk bk-log-eyebrow-wrap">
                <Eyebrow>
                  {`${blockContext.blockName} · W${blockContext.weekOrder}${
                    blockContext.weekLabel ? ` · ${blockContext.weekLabel}` : ""
                  } · ${blockContext.dayName}`}
                </Eyebrow>
              </div>
            ) : null}
            <h1 style={{ marginBottom: 6 }}>
              {isCompleted
                ? previewMatches
                  ? rowPreview.title
                  : sessionDisplayTitle(session)
                : pageTitle}
            </h1>
            {isCompleted ? (
              <p className="muted small session-detail-head__sub" style={{ margin: 0 }}>
                Finished {formatDate(session?.completedAt)} · {sourceSummary}
                {blockContext?.weekLabel ? ` · ${blockContext.weekLabel}` : ""}
              </p>
            ) : null}
            {!isCompleted && session ? (
              <LoggerLiveStrip
                startedAt={session.startedAt || session.performedAt}
                setsLogged={totalSetsLogged}
                reopened={session.reopenedAt != null}
                source={isFromTemplate ? session.workoutTemplate.name : null}
              />
            ) : null}
          </div>
          <div className="session-detail-head__actions">
            {session && !isCompleted && session.reopenedAt == null ? (
              <button
                ref={discardBtnRef}
                type="button"
                className="session-discard-x"
                aria-label="Discard workout"
                disabled={discardBusy}
                aria-busy={discardBusy || undefined}
                onClick={() => requestDiscard()}
              >
                <GlyphIcon name="close" />
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={goBackFromSession}
            >
              Back
            </button>
          </div>
        </div>
      )}

      {!isCompleted && !isFromBlock && !arenaLive ? (
        <TrainingPrefsStrip effortSignal={liveEffortSignal} effortNote={liveEffortNote} />
      ) : null}

      {confirmLeave ? (
        <div className="stack session-leave-confirm">
          <p className="muted small session-leave-confirm__title">
            Saves still finishing - leave anyway?
          </p>
          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className="btn"
              onClick={leaveSessionNow}
            >
              Leave anyway
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmLeave(false)}
            >
              Keep logging
            </button>
          </div>
        </div>
      ) : null}

      {confirmDiscard ? (
        <div className="stack session-discard-confirm">
          <p className="muted small session-discard-confirm__title">
            Discard this workout?
          </p>
          <p className="muted small session-discard-confirm__body">
            {(() => {
              const n = isFromBlock ? blockProgress.logged : totalSetsLogged;
              return `Your ${n} logged ${n === 1 ? "set" : "sets"} will be deleted. This can't be undone.`;
            })()}
          </p>
          <div className="row session-discard-confirm__actions">
            <button
              type="button"
              className="session-discard-confirm__discard"
              onClick={() => void onDiscard()}
              disabled={discardBusy}
              aria-busy={discardBusy || undefined}
            >
              Discard workout
            </button>
            <button
              ref={keepLoggingBtnRef}
              type="button"
              className="btn btn-secondary"
              onClick={cancelDiscardConfirm}
              disabled={discardBusy}
            >
              Keep logging
            </button>
          </div>
        </div>
      ) : null}

      {discardMessage ? (
        <p className="session-discard-message" role="status">
          {discardMessage}
        </p>
      ) : null}

      {isCompleted && isQuickLog ? (
        <p className="muted small session-summary-footnote" style={{ margin: 0 }}>
          One-time session. It goes in your history, not into your saved workouts.
        </p>
      ) : null}

      <ErrorMessage error={error} />

      {!isCompleted && (unsavedCount > 0 || createFailed) ? (
        <div className="session-unsaved" role="alert">
          <span>{unsavedCount > 1 ? `${unsavedCount} sets` : "A set"} didn't save.</span>
          <button type="button" className="btn btn-secondary btn--compact" onClick={retryUnsaved}>
            Try again
          </button>
        </div>
      ) : null}

      {!isCompleted ? (
        isFromBlock ? (
          <div className="stack bk-log-block-stack session-log-workout-form">
            {!arenaLive ? (
              <BlockSessionHeader
                weekOrder={blockContext.weekOrder}
                dayName={blockContext.dayName}
                weekLabel={blockContext.weekLabel}
                blockName={blockContext.blockName}
                loggedSets={blockProgress.logged}
                totalSets={blockProgress.total}
              />
            ) : null}

            {!arenaLive ? (
              <TrainingPrefsStrip effortSignal={liveEffortSignal} effortNote={liveEffortNote} />
            ) : null}


            {sessionExercises.length === 0 ? (
              <div className="muted small session-empty-card" style={{ margin: 0 }}>
                No exercises in this block day.
              </div>
            ) : (
              <div className="stack bk-log-block-stack">
                {sessionExercises.map((se) => {
                  const sets = setsByExercise.get(se.id) || [];
                  return (
                    <div
                      key={se.id}
                      ref={(el) => setExerciseAnchorRef(se.id, el)}
                      className="bk"
                    >
                      <BlockExerciseCard
                        se={se}
                        sets={sets}
                        sessionId={sessionId}
                        isCompleted={false}
                        effortSignal={liveEffortSignal}
                        weightUnit={weightUnit}
                        onPromoteDraftSet={promoteDraftSetTracked}
                        onUpdateSet={onUpdateSet}
                        onDeleteSet={onDeleteSet}
                        onActivateExercise={() => activateExercise(se.id)}
                        onExerciseNotesSaved={mergeSessionExerciseRow}
                        lastPerformance={
                          mirrorLast ? lastPerformanceById.get(se.id) ?? null : null
                        }
                        writesFrozen={discardBusy}
                        writesFrozenRef={writesFrozenRef}
                        onStatsChange={onBlockSlotStatsChange}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <section className="bk-card bk-log-session-note bk">
              <label>
                <span className="bk-log-session-note__label">How the session went</span>
                <textarea
                  ref={sessionNoteRef}
                  value={sessionNotesDraft}
                  onChange={(e) => setSessionNotesDraft(e.target.value)}
                  onFocus={(e) => {
                    const el = e.currentTarget;
                    requestAnimationFrame(() => {
                      el.scrollIntoView?.({ block: "center", behavior: "smooth" });
                    });
                  }}
                  onBlur={() => void commitSessionNotes()}
                  placeholder="Energy, soreness, anything worth remembering"
                  disabled={discardBusy}
                />
              </label>
            </section>
          </div>
        ) : (
        <div className="card stack session-log-workout-form">
          {!arenaLive ? (
            <label className="logger-name">
              <span className="logger-name__label">Workout name</span>
              {isFromTemplate ? (
                <input readOnly value={readonlyWorkoutName} className="session-readonly-input" />
              ) : (
                <input
                  className="logger-name__input"
                  placeholder="Untitled - named for you at finish"
                  value={quickTitleDraft}
                  onChange={(e) => setQuickTitleDraft(e.target.value)}
                  onBlur={() => void commitQuickTitle()}
                  disabled={discardBusy}
                />
              )}
            </label>
          ) : null}
          {!arenaLive &&
          (String(sessionNotesDraft ?? "").trim() ||
            String(session?.notes ?? "").trim() ||
            workoutNoteOpen) ? (
            <label>
              Workout note
              <textarea
                ref={quickNoteRef}
                value={sessionNotesDraft}
                onChange={(e) => setSessionNotesDraft(e.target.value)}
                onBlur={() => void commitSessionNotes()}
                placeholder="e.g. upper day, how you felt, equipment notes"
                disabled={discardBusy}
              />
            </label>
          ) : !arenaLive ? (
            <button
              type="button"
              className="training-prefs-note-reveal"
              onClick={() => {
                flushSync(() => setWorkoutNoteOpen(true));
                quickNoteRef.current?.focus();
              }}
            >
              Add a workout note
            </button>
          ) : null}

          {!arenaLive ? (
            <ViewModeToggle
              value={liveViewMode}
              onChange={setLiveViewMode}
              ariaGroupLabel="Workout view mode"
            />
          ) : null}

          {inLiveTable ? (
            tableExercises.length === 0 ? (
              <div className="muted small session-empty-card" style={{ margin: 0 }}>
                No exercises yet—switch to Builder view and use + Add exercise.
              </div>
            ) : (
              <WorkoutTemplateTableView
                exercises={tableExercises}
                useRIR={liveUseRIR}
                useRPE={liveUseRPE}
                useExerciseNotes={
                  trainingPrefs.useExerciseNotes ||
                  tableExercises.some((e) => String(e.notes ?? "").trim() !== "")
                }
                useSetNotes={
                  trainingPrefs.useSetNotes ||
                  tableExercises.some((e) =>
                    (e.sets || []).some((s) => String(s.notes ?? "").trim() !== "")
                  )
                }
              />
            )
          ) : null}

          {inLiveBuilder && sessionExercises.length === 0 ? (
            <div className="muted small session-empty-card" style={{ margin: 0 }}>
              Add an exercise below, then use the Sets control or + Add set on each lift.
            </div>
          ) : null}

          {inLiveBuilder ? (
            <div className="stack workout-builder session-live-builder">
              {sessionExercises.map((se) => {
                const sets = setsByExercise.get(se.id) || [];
                const allSetsLogged = sessionExerciseAllSetsCoreLogged(sets);
                const lastLoggedSummary = sessionExerciseLastLoggedSummary(sets);
                return (
                  <div
                    key={se.id}
                    ref={(el) => setExerciseAnchorRef(se.id, el)}
                    className="workout-builder-exercise-block stack"
                  >
                    <SessionExerciseBlock
                      se={se}
                      sets={sets}
                      sessionOrders={sessionOrders}
                      sessionId={sessionId}
                      isCompleted={false}
                      showPlannedTargets={isFromTemplate}
                      useRIR={liveUseRIR}
                      useRPE={liveUseRPE}
                      useExerciseNotes={
                        trainingPrefs.useExerciseNotes ||
                        String(se.notes ?? "").trim() !== ""
                      }
                      useSetNotes={trainingPrefs.useSetNotes}
                      isQuickLog={isQuickLog}
                      weightUnit={undefined}
                      trackedStatus={trackedStatusByExerciseId.get(se.id) ?? null}
                      onOpenAddToLibrary={() => openAddToLibrarySheet(se.exerciseName, se.id)}
                      onExerciseCommitted={mergeSessionExerciseRow}
                      onSaved={load}
                      onCreateSet={onCreateSetForExercise}
                      onPromoteDraftSet={promoteDraftSetTracked}
                      onUpdateSet={onUpdateSet}
                      onDeleteSet={onDeleteSet}
                      onDeleteExercise={onDeleteExercise}
                      onAdjustSetCount={onAdjustSetCountForExercise}
                      setCountBusy={
                        adjustingSetCountExerciseId === se.id || setCountConfirm != null
                      }
                      collapsible
                      isCollapsed={collapsedExerciseIds.has(se.id)}
                      onToggleCollapsed={() => toggleExerciseCollapsed(se.id)}
                      isActiveExercise={activeExerciseId === se.id}
                      allSetsLogged={allSetsLogged}
                      lastLoggedSummary={lastLoggedSummary}
                      onActivateExercise={() => activateExercise(se.id)}
                      nextIncompleteSetId={nextIncompleteSetId}
                      highlightMissingEffort={highlightMissingEffort}
                      writesFrozen={discardBusy}
                      writesFrozenRef={writesFrozenRef}
                      lastPerformance={
                        mirrorLast ? lastPerformanceById.get(se.id) ?? null : null
                      }
                      dropSets={trainingPrefs.dropSets}
                      lastDropSet={(lastPerformanceById.get(se.id)?.sets ?? []).findLast(isDropSet) ?? null}
                      onDropSet={onDropSet}
                    />
                  </div>
                );
              })}
              <div className="workout-builder-append session-append-exercise">
                <button
                  type="button"
                  className="btn btn-secondary workout-append-row-btn"
                  onClick={() => void onAppendExercise()}
                  disabled={addingExercise || discardBusy}
                >
                  {addingExercise ? "Adding…" : "+ Add exercise"}
                </button>
              </div>
              {arenaLive ? (
                String(sessionNotesDraft ?? "").trim() ||
                String(session?.notes ?? "").trim() ||
                workoutNoteOpen ? (
                  <label>
                    Workout note
                    <textarea
                      ref={quickNoteRef}
                      value={sessionNotesDraft}
                      onChange={(e) => setSessionNotesDraft(e.target.value)}
                      onBlur={() => void commitSessionNotes()}
                      placeholder="e.g. upper day, how you felt, equipment notes"
                      disabled={discardBusy}
                    />
                  </label>
                ) : (
                  <button
                    type="button"
                    className="training-prefs-note-reveal"
                    onClick={() => {
                      flushSync(() => setWorkoutNoteOpen(true));
                      quickNoteRef.current?.focus();
                    }}
                  >
                    Add a workout note
                  </button>
                )
              ) : null}
            </div>
          ) : null}
        </div>
        )
      ) : (
        <div className="stack session-completed">
          <div className={`stack mx-cascade${holdHead ? " mx-flip-reveal" : ""}`}>
          <CompletedSessionSummary
            session={session}
            exercises={sessionExercises}
            setsByExercise={setsByExercise}
            weightUnit={weightUnit}
            setHasPR={setHasPR}
            renderTracked={(se) => {
              const status = trackedStatusByExerciseId.get(se.id) ?? null;
              if (status !== "unresolved") return null;
              return (
                <button
                  type="button"
                  className="session-summary__track-link"
                  onClick={() => openAddToLibrarySheet(se.exerciseName, se.id)}
                >
                  Track this exercise
                </button>
              );
            }}
          />
          </div>

          {confirmReopen ? (
            <div className="stack" style={{ gap: 8 }}>
              <p className="muted small" style={{ margin: 0, fontWeight: 600 }}>
                Reopen this workout? It goes back to in-progress so you can add sets and
                exercises or fix anything. It leaves your history and analytics until you
                finish it again, and nothing already logged is lost.
              </p>
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void onReopen()}
                  disabled={reopenBusy}
                  aria-busy={reopenBusy}
                  style={{ padding: "6px 10px" }}
                >
                  {reopenBusy ? "Reopening…" : "Yes, reopen"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setConfirmReopen(false)}
                  disabled={reopenBusy}
                  style={{ padding: "6px 10px" }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="row" style={{ justifyContent: "flex-start" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmReopen(true)}
              >
                Reopen workout
              </button>
            </div>
          )}
        </div>
      )}

      {!isCompleted ? (
        <div
          ref={finishDockRef}
          className={`session-finish-dock${totalSetsLogged >= 1 ? " session-finish-dock--logged" : ""}`}
          role="region"
          aria-label="Finish workout"
        >
          <RestTimerBar
            sessionId={sessionId}
            enabled={Boolean(trainingPrefs.restTimer?.enabled)}
            onStrip={arenaLive}
          />
          <div className="session-finish-dock__inner stack">
            {arenaLive && totalSetsLogged >= 1 ? (
              <p className="arena-finish-tally" aria-hidden="true">
                {`${sessionExercises.length} ${sessionExercises.length === 1 ? "exercise" : "exercises"} \u00b7 ${totalSetsLogged} ${
                  totalSetsLogged === 1 ? "set" : "sets"
                } logged`}
              </p>
            ) : null}
            {!arenaLive && totalSetsLogged < 1 ? (
              <>
                <p className="muted small session-finish-dock__hint" style={{ margin: 0 }}>
                  Autosaves as you go. Finishing saves it to your history.
                </p>
                <p className="muted small session-finish-dock__hint" style={{ margin: 0 }}>
                  Log at least one set anywhere to enable <strong>Finish workout</strong>.
                </p>
              </>
            ) : null}
            <button
              type="button"
              className="btn session-finish-btn session-finish-dock__btn"
              onClick={() => requestFinishWorkout()}
              disabled={!canFinishWorkout || completeBusy || discardBusy}
              aria-busy={completeBusy}
            >
              {completeBusy
                ? "Saving…"
                : arenaLive && totalSetsLogged < 1
                  ? "Log a set to finish"
                  : "Finish workout"}
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmPanel
        open={confirmFinish}
        title={finishTitle}
        body={finishBody}
        confirmLabel="Finish anyway"
        cancelLabel={finishCancelLabel}
        busy={completeBusy}
        onConfirm={() => void onComplete()}
        onCancel={cancelFinishConfirm}
      />
      <ConfirmPanel
        open={deleteSetId != null}
        tone="danger"
        title="Delete this set?"
        body="Logged values in it will be deleted."
        confirmLabel="Delete set"
        cancelLabel="Keep set"
        busy={deleteSetBusy}
        onConfirm={() => {
          if (deleteSetId == null) return;
          void onDeleteSet(deleteSetId, { skipConfirm: true });
        }}
        onCancel={() => {
          if (!deleteSetBusy) setDeleteSetId(null);
        }}
      />
      <ConfirmPanel
        open={setCountConfirm != null}
        tone="danger"
        title={setCountTitle}
        body={setCountBody}
        confirmLabel="Remove sets"
        cancelLabel="Keep sets"
        busy={setCountConfirmBusy}
        onConfirm={() => void confirmSetCountRemoval()}
        onCancel={cancelSetCountRemoval}
      />

      <AddExerciseToLibrarySheet
        open={Boolean(addToLibrarySheet)}
        initialName={addToLibrarySheet?.exerciseName ?? ""}
        sessionExerciseId={addToLibrarySheet?.sessionExerciseId ?? null}
        context={isCompleted ? "completed" : "live"}
        onClose={closeAddToLibrarySheet}
        onLink={handleAddToLibraryLink}
        onCreateCommitted={handleAddToLibraryCreateCommitted}
      />
    </div>
  );
}


