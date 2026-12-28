import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as analyticsApi from "../api/analyticsApi.js";
import * as exerciseApi from "../api/exerciseApi.js";
import * as sessionApi from "../api/sessionApi.js";
import * as templateApi from "../api/templateApi.js";
import { pickLatestActiveSession } from "./activeSession.js";
import { readCurrentProgram, writeCurrentProgram } from "./currentProgramStorage.js";
import { localDayRange } from "./dateRange.js";
import { historyOwner, peekHistorySessions, putHistorySessions } from "./historySessionCache.js";
import { sessionDisplayTitle } from "./sessionDisplay.js";
import { useActing } from "./useActing.js";

/** Every workout you logged. What this session already loaded shows at once. `still`: only that, no asking. */
export function useHistory({ still = false } = {}) {
  const [sessions, setSessions] = useState(peekHistorySessions);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const owner = historyOwner();
    try {
      const list = (await sessionApi.getMySessions()).sessions ?? [];
      putHistorySessions(list, owner);
      setSessions(list);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const skip = still && sessions != null;
  useEffect(() => {
    if (!skip) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  return { sessions: sessions ?? [], loaded: sessions != null, loading: loading && !skip, error, load };
}

/** The workouts you saved to do again, your own exercises, and everything you can do to them. */
export function useSaved() {
  const navigate = useNavigate();
  const acting = useActing();
  const { act, say, setError } = acting;
  const [workouts, setWorkouts] = useState(null);
  const [exercises, setExercises] = useState(null);
  const [execution, setExecution] = useState([]); // plan against log, last 8 weeks
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(readCurrentProgram);

  const load = useCallback(
    async (here = () => true) => {
      const get = (ask, take) =>
        ask
          .then((data) => here() && take(data))
          .catch((err) => {
            if (!here()) return;
            setError(err);
            setFailed(true);
          });
      setFailed(false);
      await Promise.all([
        get(templateApi.getMyTemplates(), (d) => setWorkouts(d.templates ?? [])),
        get(exerciseApi.listCustomExercises(), (d) => setExercises(d.userExercises ?? [])),
        analyticsApi
          .getSummary({ ...localDayRange(56), scope: "regular" })
          .then((d) => here() && setExecution(d.execution ?? []))
          .catch(() => {}), // the workouts are fine without it
      ]);
    },
    [setError]
  );
  useEffect(() => {
    let on = true;
    void load(() => on);
    return () => {
      on = false;
    };
  }, [load]);

  const start = (id) =>
    act(`workout:${id}`, "start", async () => {
      const active = pickLatestActiveSession((await sessionApi.getMySessions()).sessions ?? []);
      if (active) {
        throw new Error(
          `You already have “${sessionDisplayTitle(active)}” in progress. Open it from Home or Workouts and finish or delete it before starting another workout.`
        );
      }
      const data = await sessionApi.startSession(id);
      navigate(`/sessions/${data.session.id}`);
    });

  const makeCurrent = (w) => {
    const next = { kind: "workout", id: w.id, name: w.name || "" };
    writeCurrentProgram(next);
    setCurrent(next);
    say("This workout now comes first when you start one from Home.");
  };

  const togglePublic = (w) =>
    act(`workout:${w.id}`, "toggle", async () => {
      await templateApi.updateTemplate(w.id, { isPublic: !w.isPublic });
      say(w.isPublic ? "Workout is now private." : "Workout is now public.");
      await load();
    });

  const remove = (w) =>
    act(`workout:${w.id}`, "delete", async () => {
      await templateApi.deleteTemplate(w.id);
      if (current?.kind === "workout" && current.id === w.id) {
        writeCurrentProgram(null);
        setCurrent(null);
      }
      say("Workout deleted.");
      await load();
    });

  const removeExercise = (x) =>
    act(`exercise:${x.id}`, "delete", async () => {
      await exerciseApi.deleteCustomExercise(x.id);
      setExercises((was) => was.filter((e) => e.id !== x.id));
      say("Exercise deleted.");
    });
  const updatedExercise = (x) => {
    if (x?.id != null) setExercises((was) => was.map((e) => (e.id === x.id ? x : e)));
  };

  return { ...acting, workouts, exercises, execution, failed, current, load, start, makeCurrent, togglePublic, remove, removeExercise, updatedExercise };
}
