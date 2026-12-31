/* The lab's one page: pick lifts, start, say sets, mark each one right or wrong. The score is the point. */
const cap = window.Capacitor;
const Card = cap?.isNativePlatform?.() ? cap.Plugins.Card : null;
const page = document.getElementById("page");
let state = {};
let fixing = null; // the `at` of the one being corrected
let note = "";

/** A small element maker. Text is always text, never HTML. */
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  const { data, ...rest } = props;
  Object.assign(node, rest);
  Object.assign(node.dataset, data);
  node.append(...kids.filter((k) => k != null && k !== false));
  return node;
}
const button = (text, onclick, className = "") => el("button", { type: "button", onclick, className }, text);
const setText = (s) => `${s.weight} x ${s.reps}${s.rpe == null ? "" : ` @ ${s.rpe}`}`;
const run = (job) => async () => {
  try {
    state = await job();
  } catch (e) {
    note = String(e.message ?? e);
  }
  draw();
};
const tap = (what) => run(() => Card.tap({ what }));

function setup() {
  const lifts = state.lifts ?? [
    { name: "deadlift", last: 315, lastReps: 3 },
    { name: "bench press", last: 185, lastReps: 8 },
    { name: "barbell row", last: 155, lastReps: 10 },
  ];
  const rows = Array.from({ length: Math.max(5, lifts.length) }, (_, i) => {
    const l = lifts[i] ?? {};
    return el("div", { className: "lift" },
      el("input", { value: l.name ?? "", placeholder: "Lift", ariaLabel: `Lift ${i + 1}`, autocapitalize: "none" }),
      el("input", { value: l.last ?? "", placeholder: "lb", inputMode: "decimal", ariaLabel: `Lift ${i + 1} last weight` }),
      el("input", { value: l.lastReps ?? "", placeholder: "reps", inputMode: "numeric", ariaLabel: `Lift ${i + 1} last reps` }));
  });
  const hold = el("input", { type: "checkbox", checked: state.holdMic ?? true });
  const start = run(() => {
    const picked = rows.map((r) => [...r.children].map((c) => c.value.trim())).filter(([name]) => name)
      .map(([name, last, reps]) => ({ name: name.toLowerCase(), last: Number(last) || 45, lastReps: Number(reps) || 8 }));
    return Card.start({ lifts: picked, holdMic: hold.checked });
  });
  return el("section", {},
    el("h2", {}, "Today's lifts, and what you did last time"),
    ...rows,
    el("label", {}, hold, "Keep the mic ready for the whole workout"),
    button("Start workout", start, "go"));
}

function live() {
  const lift = state.lifts?.[state.on] ?? {};
  return el("section", {},
    el("h2", {}, lift.name ?? ""),
    el("p", { className: "set" }, setText(state)),
    el("p", {}, state.say || `Last: ${lift.last} x ${lift.lastReps}`),
    button("Say your set", tap("say"), "go say"),
    el("p", {}, `Like "${lift.last} ${lift.lastReps} 8", or "${lift.name} ${lift.last} for ${lift.lastReps}, RPE 8". Then lock your phone and try it from the card.`),
    el("div", { className: "row" }, button(`${state.weight}`, tap("weight"), state.pick === "reps" ? "" : "on"), button(`x ${state.reps}`, tap("reps"), state.pick === "reps" ? "on" : ""), button("−", tap("down")), button("+", tap("up"))),
    el("div", { className: "row" }, button("Log", tap("log")), button("Undo", tap("undo")), button("Next lift", tap("next"))),
    button("End workout", tap("stop")));
}

const mark = (h, right, meant = null) => run(() => {
  fixing = null;
  return Card.mark({ at: h.at, right, meant });
});

function correct(h) {
  const s = h.got ?? {};
  const lift = el("select", { ariaLabel: "Lift" }, ...(h.lifts ?? []).map((l) => el("option", { selected: l.name === (s.lift ?? h.on) }, l.name)));
  const [weight, reps, rpe] = [["Weight", s.weight], ["Reps", s.reps], ["RPE", s.rpe]].map(([p, v]) => el("input", { value: v ?? "", placeholder: p, ariaLabel: p, inputMode: "decimal" }));
  return el("div", { className: "heard" }, el("p", {}, "What did you say?"), lift, el("div", { className: "row" }, weight, reps, rpe),
    button("Save", () => mark(h, false, { lift: lift.value, weight: Number(weight.value), reps: Number(reps.value), rpe: rpe.value.trim() ? Number(rpe.value) : null })(), "go"));
}

function results() {
  const hears = [...(state.hears ?? [])].reverse();
  const marked = hears.filter((h) => h.right != null);
  const right = marked.filter((h) => h.right).length;
  const share = async () => {
    const text = JSON.stringify(state.hears);
    try {
      if (navigator.share) await navigator.share({ title: "LogChamp Lab results", text });
      else {
        await navigator.clipboard.writeText(text);
        note = "Copied";
      }
    } catch (e) {
      if (e.name !== "AbortError") note = "Could not share that";
    }
    draw();
  };
  return el("section", {},
    el("h2", {}, "How it's doing"),
    el("p", { className: "score" }, marked.length ? `${right} of ${marked.length} right (${Math.round((100 * right) / marked.length)}%)` : "Nothing marked yet"),
    hears.length > 0 && button("Send results", share),
    ...hears.map((h) => el("div", { className: "heard" },
      el("strong", {}, h.got ? `${h.got.lift} ${setText(h.got)}` : h.error ?? "Nothing"),
      el("p", {}, h.heard ? `Heard "${h.heard[0]}"` : `Mic: ${h.rawMic ?? "unknown"}`, h.locked ? ", phone locked" : "", h.got?.log ? ", logged by itself" : ""),
      h.right == null
        ? fixing === h.at ? correct(h) : el("div", { className: "row" }, h.got && button("Right", mark(h, true)), button("Wrong", () => { fixing = h.at; draw(); }))
        : el("p", { className: h.right ? "right" : "wrong" }, h.right ? "Right" : `Wrong${h.meant ? `, you said ${h.meant.lift} ${setText(h.meant)}` : ""}`))));
}

function draw() {
  page.replaceChildren(...[
    el("h1", {}, "LogChamp Lab"),
    note && el("p", { role: "status" }, note),
    Card ? null : el("p", {}, "This page only works inside the lab app."),
    state.open ? live() : setup(),
    results(),
  ].filter(Boolean));
  note = "";
}

const refresh = run(() => (Card ? Card.read() : Promise.resolve(state)));
Card?.addListener("changed", () => {
  if (fixing == null) refresh(); // do not wipe what is being typed
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && fixing == null) refresh();
});
refresh();
