/* The little tune when the critique tab goes back into the sunshine: a soft
 * music-box waltz, written for this app (not an existing song). Synthesised,
 * so there is no file to load. */

const BEAT_S = 0.36;
const LEVEL = 0.05;

/* [note in semitones from middle C, beats] */
const TUNE = [
  [16, 1], [19, 1], [24, 1],
  [23, 1.5], [21, 0.5], [19, 1],
  [21, 1], [17, 1], [14, 1],
  [19, 3],
  [17, 1], [21, 1], [19, 1],
  [16, 1.5], [14, 0.5], [11, 1],
  [12, 3],
];
/* One low note under each bar. */
const BASS = [0, 4, 5, -5, 5, -5, 0];

const hz = (semitones) => 261.63 * 2 ** (semitones / 12);

let ctx = null;
let playing = null;

function pluck(out, at, semitones, seconds, level) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = hz(semitones);
  amp.gain.setValueAtTime(0, at);
  amp.gain.linearRampToValueAtTime(level, at + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(amp).connect(out);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
  return osc;
}

/** Call from a tap or the end of a swipe: a browser only allows sound then. */
export function playSunshineTune() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    // Play along with someone's workout music instead of stopping it (iOS).
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
    ctx ??= new Ctx();
    void ctx.resume();
    stopSunshineTune();
    const out = ctx.createGain();
    out.gain.value = LEVEL;
    out.connect(ctx.destination);
    playing = out;
    const start = ctx.currentTime + 0.08;
    let beat = 0;
    let last = null;
    for (const [note, beats] of TUNE) {
      last = pluck(out, start + beat * BEAT_S, note, beats * BEAT_S + 0.5, 1);
      beat += beats;
    }
    BASS.forEach((note, bar) => pluck(out, start + bar * 3 * BEAT_S, note - 12, 3 * BEAT_S, 0.6));
    // The last note is over: let the phone's audio sleep, unless it was started again.
    last.onended = () => {
      if (playing && playing !== out) return;
      playing = null;
      void ctx.suspend();
    };
  } catch {
    /* no sound here - fine */
  }
}

export function stopSunshineTune() {
  if (!playing || !ctx) return;
  playing.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  playing = null;
}
