import { JUMPS } from "./demoState.js";

const PALETTES = ["champ", "iron", "forest", "crimson", "chill"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function Pick({ label, value, options, onPick }) {
  return (
    <div className="ls-row" role="group" aria-label={label}>
      <span className="ls-row__label">{label}</span>
      <div className="ls-pick">
        {options.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, hint, on, onChange }) {
  return (
    <label className="ls-toggle">
      <span>
        {label}
        {hint ? <small>{hint}</small> : null}
      </span>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function Controls({ state, dispatch }) {
  const set = (values) => dispatch({ type: "set", values });
  const pref = (prefs) => dispatch({ type: "pref", prefs });
  const block = state.kind === "block";
  return (
    <div className="ls-controls">
      <Pick
        label="Workout"
        value={state.kind}
        options={[["block", "Block day"], ["quick", "Quick"]]}
        onPick={(kind) => dispatch({ type: "start", kind })}
      />
      <Pick label="Phone" value={state.phone} options={[["iphone", "iPhone"], ["android", "Android"]]} onPick={(phone) => set({ phone, peek: false })} />
      {state.phone === "android" ? (
        <Pick
          label="Card"
          value={state.androidLook}
          options={[["pinned", "Pinned"], ["full", "Full color"]]}
          onPick={(androidLook) => set({ androidLook, peek: false })}
        />
      ) : null}
      <Pick
        label="Screen"
        value={state.screen}
        options={[["lock", "Locked"], ["home", "Unlocked"], ["off", "Off"]]}
        onPick={(screen) => set({ screen, peek: false, buzzedOff: false })}
      />
      <Pick
        label="In rest, left is"
        value={state.restLeft}
        options={[["undo", "Undo"], ["minus", "-15s"]]}
        onPick={(restLeft) => set({ restLeft })}
      />

      <h3>Colors</h3>
      <div className="ls-swatches" role="group" aria-label="Palette">
        {PALETTES.map((p) => (
          <button key={p} type="button" aria-pressed={state.palette === p} onClick={() => set({ palette: p })}>
            <span style={{ background: `var(--palette-swatch-${p})` }} />
            {cap(p)}
          </button>
        ))}
      </div>
      <Pick label="Mode" value={state.mode} options={[["dark", "Dark"], ["light", "Light"]]} onPick={(mode) => set({ mode })} />

      <h3>Time</h3>
      <Pick
        label="Speed"
        value={state.clock.rate}
        options={[[1, "1x"], [10, "10x"], [60, "60x"]]}
        onPick={(rate) => dispatch({ type: "speed", rate })}
      />
      <div className="ls-jumps">
        {JUMPS.map((jump) => (
          <button
            key={jump.label}
            type="button"
            disabled={jump.by === "restEnd" && !state.restRun}
            onClick={() => dispatch({ type: "jump", by: jump.by })}
          >
            {jump.label}
          </button>
        ))}
      </div>

      <h3>What if</h3>
      <Toggle label="No signal" hint="Log a few sets, then turn it back on" on={!state.signal} onChange={(on) => dispatch({ type: "signal", on: !on })} />
      <Toggle label="Login expired" hint="Shows on the next save" on={!state.tokenOk} onChange={(on) => dispatch({ type: "token", on: !on })} />
      <Toggle
        label="Rest timer"
        on={state.prefs.restTimer.enabled}
        onChange={(enabled) => pref({ restTimer: { ...state.prefs.restTimer, enabled } })}
      />
      {block ? null : (
        <Toggle label="Repeat last" hint="Off: no planned sets" on={state.prefs.mirrorLast} onChange={(mirrorLast) => pref({ mirrorLast })} />
      )}
      <button type="button" className="btn btn-secondary ls-wide-btn" onClick={() => dispatch({ type: "start", kind: state.kind })}>
        Start over
      </button>
    </div>
  );
}
