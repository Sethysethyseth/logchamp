/**
 * Quick-logger set slots.
 *
 * Choice: a promoted draft KEEPS its slot until focus leaves the exercise's
 * set stack. Canonical order (saved sets by their array order, then the
 * remaining last-time ghosts) applies only after that. While held, the
 * created set binds to the slot key that promoted it, so the same row
 * component stays mounted and the row does not move.
 */

function draftSingle(seId, ghostIndex, { firstEmpty = false } = {}) {
  if (firstEmpty) {
    return {
      type: "single",
      key: `qslot-${seId}-0`,
      setId: null,
      isDraft: true,
      draftSlot: null,
      side: null,
      ghostIndex: null,
      ordinal: 1,
      pairOrdinal: null,
      labelOverride: null,
    };
  }
  return {
    type: "single",
    key: `qslot-${seId}-g-${ghostIndex}`,
    setId: null,
    isDraft: true,
    draftSlot: ghostIndex === 0 ? null : ghostIndex,
    side: null,
    ghostIndex,
    ordinal: ghostIndex + 1,
    pairOrdinal: null,
    labelOverride: ghostIndex === 0 ? null : `Set ${ghostIndex + 1}`,
  };
}

function savedSingle(seId, set, index, { ghostIndex = null, key = null, labelOverride = null } = {}) {
  return {
    type: "single",
    key: key || (index === 0 && ghostIndex == null ? `qslot-${seId}-0` : `qset-${set.id}`),
    setId: set.id,
    isDraft: false,
    draftSlot: null,
    side: set.side === "L" || set.side === "R" ? set.side : null,
    ghostIndex,
    ordinal: index + 1,
    pairOrdinal: null,
    labelOverride,
  };
}

function sideSlot(seId, side, index, set) {
  const label = side === "L" ? `Set ${index + 1} - Left` : `Set ${index + 1} - Right`;
  return {
    type: "single",
    key: `qslot-${seId}-${side}-${index}`,
    setId: set ? set.id : null,
    isDraft: !set,
    draftSlot: set ? null : `${side}-${index}`,
    side,
    ghostIndex: index,
    ordinal: index + 1,
    pairOrdinal: index + 1,
    labelOverride: label,
  };
}

function pairRow(seId, index, leftSet, rightSet) {
  return {
    type: "pair",
    key: `qpair-${seId}-${index}`,
    sides: [sideSlot(seId, "L", index, leftSet), sideSlot(seId, "R", index, rightSet)],
  };
}

const isSided = (set) => set?.side === "L" || set?.side === "R";

/**
 * Left/right sets as the pairs they were logged in. Never pairs two of the
 * same side: whatever has lost its partner stands alone under its own side.
 *
 * A right sits at the order right after its left (orderForSide), and deleting a
 * set leaves a gap in `order` that never closes, so each unbroken run is paired
 * first: "L R _ R" keeps the last right alone. What is left over (all lefts
 * logged before the rights, with other lifts in between) is then paired 1st
 * left with 1st right, and so on, unless each still has its own partner's place
 * standing empty: "L _ _ R" is two half sets, not one whole one.
 *
 * @param {{id: number, side?: string|null, order?: number}[]} sortedSets by order
 * @param {Iterable<number>|null} [sessionOrders] every order used in the workout,
 *   other exercises included. Without it no place is known to be empty.
 * @returns {{ left: object|null, right: object|null, plain: object|null }[]}
 */
export function pairBySide(sortedSets, sessionOrders = null) {
  const sets = Array.isArray(sortedSets) ? sortedSets : [];
  const used = sessionOrders ? new Set(sessionOrders) : null;
  const isFree = (order) => used != null && order >= 1 && !used.has(order);
  /** Two halves of different sets: both partners' places are empty, and not the same place. */
  const apart = (left, right) =>
    isFree(left.order + 1) && isFree(right.order - 1) && left.order + 1 !== right.order - 1;
  const partner = new Map();
  const join = (left, right) => {
    partner.set(left, right);
    partner.set(right, left);
  };
  const match = (list) => {
    const rights = list.filter((s) => s.side === "R");
    for (const left of list.filter((s) => s.side === "L")) {
      const i = rights.findIndex((right) => !apart(left, right));
      if (i >= 0) join(left, rights.splice(i, 1)[0]);
    }
  };
  const matchRun = (list) => {
    if (list.length === 0) return;
    const lefts = list.filter((s) => s.side === "L").length;
    const [first, last] = [list[0], list[list.length - 1]];
    // "R L R L" with a place empty at both ends lost its first left and last right.
    const cutAtBothEnds = first.side === "R" && last.side === "L" && apart(last, first);
    if (lefts * 2 === list.length && !cutAtBothEnds) return match(list);
    // Uneven: a side is missing. A right only belongs to a left before it.
    const waiting = [];
    for (const set of list) {
      if (set.side === "L") waiting.push(set);
      else if (waiting.length) join(waiting.shift(), set);
    }
  };

  let run = [];
  sets.forEach((set, i) => {
    const prev = sets[i - 1];
    if (!isSided(set) || (prev && set.order - prev.order > 1)) {
      matchRun(run);
      run = [];
    }
    if (isSided(set)) run.push(set);
  });
  matchRun(run);
  match(sets.filter((s) => isSided(s) && !partner.has(s)));

  const units = [];
  const placed = new Set();
  for (const set of sets) {
    if (placed.has(set)) continue;
    const other = partner.get(set) ?? null;
    placed.add(set);
    if (other) placed.add(other);
    if (!isSided(set)) units.push({ left: null, right: null, plain: set });
    else if (set.side === "L") units.push({ left: set, right: other, plain: null });
    else units.push({ left: other, right: set, plain: null });
  }
  return units;
}

/**
 * The order a new left/right pair starts at. After a side that lost its partner
 * the pair leaves a gap, or its right would be read as that side's (pairBySide).
 *
 * @param {{side?: string|null, order: number}[]} sortedSets this exercise's sets, by order
 * @param {number} nextOrder the first free order in the workout
 * @param {Iterable<number>|null} [sessionOrders]
 */
export function pairStartOrder(sortedSets, nextOrder, sessionOrders = null) {
  const last = pairBySide(sortedSets, sessionOrders).find(
    ({ left, right }) => Boolean(left) !== Boolean(right) && (left ?? right).order === nextOrder - 1
  );
  return last ? nextOrder + 1 : nextOrder;
}

/**
 * The order one side is saved at when it is typed into a row. Next to the side
 * already in that row, so the two stay a pair whatever was logged since. A side
 * that comes first keeps its partner's place free.
 *
 * @param {"L"|"R"} side
 * @param {{order: number}|null} partner the other side of the same row, if saved
 * @param {object[]} sortedSets this exercise's sets, by order
 * @param {number[]} sessionOrders every order used in the workout
 */
export function orderForSide(side, partner, sortedSets, sessionOrders) {
  const used = new Set(sessionOrders);
  const next = Math.max(0, ...used) + 1;
  if (partner) {
    const beside = partner.order + (side === "R" ? 1 : -1);
    return beside >= 1 && !used.has(beside) ? beside : next;
  }
  const start = pairStartOrder(sortedSets, next, sessionOrders);
  return side === "R" ? start + 1 : start;
}

/**
 * What the last-time rows should do after sets were removed. A removed side
 * stays gone (its partner is remembered), and a removed row is not replaced by
 * an empty one at the bottom.
 *
 * @param {object} input
 * @param {{left: object|null, right: object|null, plain: object|null}[]} input.before rows before
 * @param {object[]} input.sets the sets that are left
 * @param {number} input.rowCount rows on screen before, empty ones included
 * @returns {{ cap: number|null, closed: number[] }} cap: rows to show, null = unchanged
 */
export function afterRemoval({ before, sets, rowCount }) {
  const ids = new Set(sets.map((s) => s.id));
  const closed = [];
  let rowsGone = 0;
  for (const { left, right, plain } of before) {
    const had = [left, right, plain].filter(Boolean);
    const kept = had.filter((s) => ids.has(s.id));
    if (kept.length === 0) rowsGone += 1;
    else if (kept.length < had.length) closed.push(kept[0].id);
  }
  return { cap: rowsGone > 0 ? Math.max(1, rowCount - rowsGone) : null, closed };
}

/**
 * What picking a number in the Sets / Pairs list means while last-time rows are
 * on screen. Empty rows are only shown or hidden; sets are saved or deleted
 * just for the part the empty rows cannot cover.
 *
 * @returns {boolean} true when saved sets have to be added or removed
 */
export function countNeedsSets(target, loggedRows, lastTimeRows) {
  return target < loggedRows || (target > loggedRows && target > lastTimeRows);
}

/**
 * @param {object} input
 * @param {number|string} input.seId
 * @param {{id: number, side?: string}[]} input.sortedSets already ordered
 * @param {boolean} input.perSideMode
 * @param {number[]} input.plainGhostIndexes last-time indexes that ghost
 * @param {number} input.sideGhostPairs max(L, R) last-time rows
 * @param {Iterable<number>|null} [input.sessionOrders] see pairBySide
 * @param {Record<string, "open"|"closed">} [input.sideChoices] by the id of the side that is
 *   there: whether the side missing next to it has an empty row
 */
export function buildCanonicalQuickSlots(input) {
  const seId = input.seId;
  const sortedSets = Array.isArray(input.sortedSets) ? input.sortedSets : [];
  const perSideMode = Boolean(input.perSideMode);
  const plainGhostIndexes = Array.isArray(input.plainGhostIndexes) ? input.plainGhostIndexes : [];
  const sideGhostPairs = Number.isInteger(input.sideGhostPairs) ? input.sideGhostPairs : 0;
  const sideChoices = input.sideChoices ?? {};

  if (perSideMode) {
    if (sortedSets.length === 0 && sideGhostPairs === 0) {
      return { kind: "message", rows: [] };
    }
    if (sortedSets.length === 0) {
      const rows = [];
      for (let i = 0; i < sideGhostPairs; i += 1) rows.push(pairRow(seId, i, null, null));
      return { kind: "rows", rows };
    }
    const rows = pairBySide(sortedSets, input.sessionOrders).map(({ left, right, plain }, i) => {
      const set = plain ?? left ?? right;
      // A side still to log keeps its last-time row next to the one that is in,
      // unless it was removed. One asked back for has a row either way.
      const choice = sideChoices[set.id];
      const showMissing = choice ? choice === "open" : i < sideGhostPairs;
      if ((left && right) || (!plain && showMissing)) return pairRow(seId, i, left, right);
      return savedSingle(seId, set, i, {
        key: `qset-${set.id}`,
        ghostIndex: i,
        labelOverride: plain ? `Set ${i + 1}` : `Set ${i + 1} - ${left ? "Left" : "Right"}`,
      });
    });
    for (let i = rows.length; i < sideGhostPairs; i += 1) {
      rows.push(pairRow(seId, i, null, null));
    }
    return { kind: "rows", rows };
  }

  if (sortedSets.length === 0 && plainGhostIndexes.length === 0) {
    return { kind: "rows", rows: [draftSingle(seId, 0, { firstEmpty: true })] };
  }
  if (sortedSets.length === 0) {
    return { kind: "rows", rows: plainGhostIndexes.map((i) => draftSingle(seId, i)) };
  }

  if (plainGhostIndexes.length === 0) {
    return {
      kind: "rows",
      rows: sortedSets.map((set, i) => savedSingle(seId, set, i)),
    };
  }

  const rows = sortedSets.map((set, i) => {
    const ghostIndex = i < plainGhostIndexes.length ? plainGhostIndexes[i] : null;
    return savedSingle(seId, set, i, {
      ghostIndex,
      key: ghostIndex != null ? `qslot-${seId}-g-${ghostIndex}` : `qset-${set.id}`,
      labelOverride: null,
    });
  });
  const usedGhost = new Set(rows.map((r) => r.ghostIndex).filter((n) => n != null));
  for (const ghostIndex of plainGhostIndexes) {
    if (usedGhost.has(ghostIndex)) continue;
    if (ghostIndex < sortedSets.length) continue;
    rows.push(draftSingle(seId, ghostIndex));
  }
  return { kind: "rows", rows };
}

function reviveSlot(slot, sortedSets, bindings, used) {
  const bound = bindings && typeof bindings.get === "function" ? bindings.get(slot.key) : null;
  const setId = bound != null ? bound : slot.setId;
  const set = setId != null ? sortedSets.find((s) => s.id === setId) : null;
  if (!set) {
    return { ...slot, setId: null, isDraft: true };
  }
  used.add(set.id);
  return { ...slot, setId: set.id, isDraft: false };
}

/**
 * Held shape wins. Bindings fill the slot that promoted. Sets that belong
 * to none of those slots append after them, so a row never jumps upward
 * while the hold is active.
 */
export function applyQuickHold(heldRows, sortedSets, bindings, sessionOrders = null) {
  const sets = Array.isArray(sortedSets) ? sortedSets : [];
  const held = Array.isArray(heldRows) ? heldRows : [];
  const used = new Set();
  const rows = held.map((row) => {
    if (row.type === "pair") {
      return { ...row, sides: row.sides.map((side) => reviveSlot(side, sets, bindings, used)) };
    }
    return reviveSlot(row, sets, bindings, used);
  });
  for (const { left, right, plain } of pairBySide(
    sets.filter((s) => !used.has(s.id)),
    sessionOrders
  )) {
    const i = rows.length;
    if (left && right) {
      rows.push(pairRow(`x${left.id}`, i, left, right));
      continue;
    }
    const set = plain ?? left ?? right;
    rows.push(
      savedSingle(null, set, i, {
        key: `qset-${set.id}`,
        labelOverride: plain ? null : `Set ${i + 1} - ${left ? "Left" : "Right"}`,
      })
    );
  }
  return { kind: rows.length === 0 ? "message" : "rows", rows };
}

export function cloneQuickRows(rows) {
  return (rows || []).map((row) =>
    row.type === "pair" ? { ...row, sides: row.sides.map((side) => ({ ...side })) } : { ...row }
  );
}
