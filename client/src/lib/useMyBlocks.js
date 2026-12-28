import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as blockRunApi from "../api/blockRunApi.js";
import * as blockTemplateApi from "../api/blockTemplateApi.js";
import * as sessionApi from "../api/sessionApi.js";
import { publishArenaFacts } from "./arenaFacts.js";
import { useActing } from "./useActing.js";

const HINT = "workoutdb-home-has-run";
/** Home writes it too: whether a block was running last time, to hold its place. */
export function readRunHint() {
  try {
    return sessionStorage.getItem(HINT) === "1";
  } catch {
    return false;
  }
}

/** Yours in the order they matter: the ones you stopped partway (latest first), then the rest as saved. */
function inOrder(blocks, runningId, left) {
  const ended = (b) => Date.parse(left[b.id]?.endedAt ?? "") || 0;
  const paused = (b) => (left[b.id] && !b.isDraft ? 1 : 0);
  return blocks
    .filter((b) => b.id !== runningId)
    .map((block, i) => ({ block, i }))
    .sort((a, b) => paused(b.block) - paused(a.block) || (paused(a.block) ? ended(b.block) - ended(a.block) : 0) || a.i - b.i)
    .map((row) => row.block);
}

const NO_RUNS = { ready: false, failed: false, active: null, left: {} };

/** Every block you have, the one that is running, and everything you can do to them. */
export function useMyBlocks() {
  const navigate = useNavigate();
  const acting = useActing();
  const { act, say, setError } = acting;
  const [blocks, setBlocks] = useState([]);
  const [status, setStatus] = useState("loading");
  const [runs, setRuns] = useState(NO_RUNS);
  const [targets, setTargets] = useState(null);
  const [confirm, setConfirm] = useState(null); // { block, leftOff } while a start needs a yes

  const load = useCallback(async (current = () => true) => {
    await Promise.all([
      blockTemplateApi
        .getMyBlockTemplates()
        .then((data) => {
          if (!current()) return;
          setBlocks(Array.isArray(data?.blockTemplates) ? data.blockTemplates : []);
          setStatus("ready");
        })
        .catch((err) => {
          if (!current()) return;
          setError(err);
          setStatus((was) => (was === "ready" ? was : "error"));
        }),
      Promise.all([
        blockRunApi.getActiveBlockRun().catch(() => null),
        blockRunApi.getLeftOffRuns().catch(() => null),
      ]).then(([run, leftOff]) => {
        if (!current()) return;
        if (run) {
          publishArenaFacts({ block: run.run ? { name: run.block?.name || "", progress: run.progress ?? null } : null });
        }
        setRuns({
          ready: true,
          failed: !run || !leftOff, // not the same as no block running
          active: run?.run ? run : null,
          left: Object.fromEntries((leftOff?.runs ?? []).filter((r) => r?.blockTemplateId != null).map((r) => [r.blockTemplateId, r])),
        });
      }),
      sessionApi
        .getNextTargets()
        .then((data) => current() && setTargets(data))
        .catch(() => {}),
    ]);
  }, [setError]);

  useEffect(() => {
    let here = true;
    void load(() => here);
    return () => {
      here = false;
    };
  }, [load]);

  const runningId = runs.active?.run?.blockTemplateId ?? null;
  const others = useMemo(() => inOrder(blocks, runningId, runs.left), [blocks, runningId, runs.left]);
  const keyOf = (id) => `block:${id}`;

  const doStart = (block, { resumeRunId } = {}) => {
    setConfirm(null);
    return act(keyOf(block.id), "start-block", async () => {
      await blockRunApi.startBlockRun(block.id, resumeRunId != null ? { resumeRunId } : {});
      navigate("/blocks/current");
    });
  };

  const start = (block) => {
    if (block.isDraft) return undefined;
    const leftOff = runs.left[block.id] ?? null;
    if (leftOff || (runningId != null && runningId !== block.id)) {
      setConfirm({ block, leftOff });
      return undefined;
    }
    return doStart(block);
  };

  const togglePublic = (block) => {
    // Making public is not implemented yet (community list not launched).
    if (!block.isPublic) {
      say("this hasnt been implemented yet bro stop prying");
      return undefined;
    }
    return act(keyOf(block.id), "toggle", async () => {
      await blockTemplateApi.updateBlockTemplate(block.id, { isPublic: false });
      say("Block is now private.");
      await load();
    });
  };

  const remove = (block) =>
    act(keyOf(block.id), "delete", async () => {
      await blockTemplateApi.deleteBlockTemplate(block.id);
      say("Block deleted.");
      await load();
    });

  return { ...acting, blocks, status, runs, targets, others, confirm, setConfirm, keyOf, load, start, doStart, togglePublic, remove };
}
