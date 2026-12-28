import { formatRepsValue } from "./repsDisplay.js";
import { sessionActivityTimestamp, sessionDisplayTitle } from "./sessionDisplay.js";
import { formatTonnage, sessionTonnage, sessionTopSet } from "./sessionFacts.js";
import { formatWeight } from "./weightDisplay.js";

export function dateParts(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { day: "—", weekday: "", time: "" };
  return {
    day: String(d.getDate()),
    weekday: d.toLocaleDateString(undefined, { weekday: "short" }),
    time: d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
  };
}

/* What a finished workout's row says; its page grows out of the same words (mxRow). */
export function rowFacts(s, unit) {
  const when = dateParts(sessionActivityTimestamp(s));
  const top = sessionTopSet(s);
  const exercises = s._count?.sessionExercises;
  const sets = s._count?.sets;
  const facts = {
    title: sessionDisplayTitle(s),
    weekday: when.weekday,
    day: when.day,
    top: top ? `${formatWeight(top.weight, unit)}${top.reps != null ? ` × ${formatRepsValue(top.reps)}` : ""}` : null,
    volume: formatTonnage(sessionTonnage(s), unit),
    meta: [
      exercises != null ? `${exercises} ${exercises === 1 ? "exercise" : "exercises"}` : null,
      sets != null ? `${sets} ${sets === 1 ? "set" : "sets"}` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  };
  return {
    ...facts,
    state: {
      id: s.id,
      title: facts.title,
      when: `${when.weekday} ${when.day}`.trim(),
      time: when.time,
      top: facts.top,
      volume: facts.volume || null,
    },
  };
}
