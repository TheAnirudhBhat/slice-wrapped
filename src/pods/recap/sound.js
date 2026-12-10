// The card pack's music, made with the Web Audio API (no files): a bright, bouncy pop loop, 112 beats a minute, on C, G, Am, F
// (a bar each). A plucked marimba-like hook that repeats, offbeat chord stabs, a bouncing bass, and kick, clap and hats that
// come in after two bars. His notes, 10 Dec: "put some music which is appropriate", "the music should be more fun". Notes are
// scheduled ahead on the AudioContext clock from a 200ms timer, so there is no per-frame JS. startMusic() has to run inside a
// tap: iOS Safari only lets a context start in a user gesture.

const PEAK = 0.2; // master gain at full
const FADE_IN = 1.2;
const FADE_OUT = 0.8;
const STEP = 60 / 112 / 4; // s; a sixteenth note, 16 to a bar
const AHEAD = 1; // s scheduled ahead of the clock
const KEY = 'recap-muted';

const CHORDS = [[60, 64, 67], [59, 62, 67], [60, 64, 69], [60, 65, 69]]; // C, G, Am, F (MIDI), close voicings round middle C
const ROOTS = [36, 43, 45, 41]; // the bass: C, G, A, F
const HOOK = [ // the melody, [sixteenth, MIDI] for each bar: chord tones, mostly C major pentatonic, the same every time round
  [[0, 76], [3, 79], [6, 84], [10, 81], [12, 79]],
  [[0, 79], [3, 74], [6, 79], [8, 83], [10, 81], [12, 79]],
  [[0, 81], [3, 76], [6, 84], [10, 83], [12, 81], [14, 79]],
  [[0, 77], [3, 81], [6, 84], [8, 81], [10, 79], [12, 77], [14, 76]],
];
const BASS = [[0, 0], [3, 0], [6, 12], [8, 0], [10, 7], [12, 12], [14, 7]]; // [sixteenth, semitones over the root]: bouncy

export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);
if (import.meta.env.DEV) console.assert(midiToFreq(69) === 440 && midiToFreq(81) === 880 && Math.abs(midiToFreq(60) - 261.63) < 0.01, 'midiToFreq');

let ctx = null, master = null, keys = null, drums = null, noise = null;
let wanted = false; // startMusic() called and stopMusic() not since
let timer = 0, suspendTimer = 0;
let nextAt = 0, step = 0;
let muted = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const listeners = new Set();

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  const glue = ctx.createDynamicsCompressor(); // keeps the drums from poking out
  glue.threshold.value = -18; glue.ratio.value = 4; glue.attack.value = 0.005; glue.release.value = 0.15;
  master.connect(glue).connect(ctx.destination);
  keys = ctx.createGain(); keys.gain.value = 1; keys.connect(master); // stabs and hook: ducked a little on each kick
  drums = ctx.createGain(); drums.gain.value = 0.9; drums.connect(master);
  const echo = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); // a dotted-eighth echo on the keys
  echo.delayTime.value = STEP * 3; fb.gain.value = 0.25; wet.gain.value = 0.18;
  keys.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); // one second of white noise, for the clap and hats
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function tone(type, freq, t, peak, decay, out, attack = 0.005) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g).connect(out); o.start(t); o.stop(t + decay + 0.05);
}

function pluck(m, t, vel) { // the hook: a sine and a quick bright overtone, like a marimba
  tone('sine', midiToFreq(m), t, 0.22 * vel, 0.5, keys);
  tone('sine', midiToFreq(m) * 4, t, 0.05 * vel, 0.08, keys);
}

function stab(notes, t) { // a short chord on the offbeat
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(keys);
  for (const m of notes) tone('triangle', midiToFreq(m), t, 0.07, 0.18, lp);
}

function bass(m, t) {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.connect(master);
  tone('square', midiToFreq(m), t, 0.07, 0.22, lp);
  tone('sine', midiToFreq(m), t, 0.16, 0.25, master);
}

function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g).connect(drums); o.start(t); o.stop(t + 0.32);
  keys.gain.setValueAtTime(0.6, t); keys.gain.linearRampToValueAtTime(1, t + 0.18); // the bounce
}

function hiss(t, type, freq, peak, decay) { // clap and hats: filtered noise bursts
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(f).connect(g).connect(drums); src.start(t, Math.random() * 0.5); src.stop(t + decay + 0.02);
}

function schedule() {
  while (nextAt < ctx.currentTime + AHEAD) {
    const s = step % 16, bar = Math.floor(step / 16), c = bar % 4, full = bar >= 2;
    for (const [at, m] of HOOK[c]) if (at === s) pluck(m, nextAt, 0.8 + Math.random() * 0.2);
    if (s % 4 === 2) stab(CHORDS[c], nextAt);
    for (const [at, up] of BASS) if (at === s && (full || at % 8 === 0)) bass(ROOTS[c] + up, nextAt);
    if (full) {
      if (s === 0 || s === 8 || s === 11) kick(nextAt);
      if (s === 4 || s === 12) hiss(nextAt, 'bandpass', 1500, 0.5, 0.16);
      if (s % 2 === 0) hiss(nextAt, 'highpass', 8000, s === 14 ? 0.14 : 0.08, s === 14 ? 0.12 : 0.04);
    } else if (s % 4 === 0) hiss(nextAt, 'highpass', 8000, 0.06, 0.04); // the first two bars: just a light tick
    nextAt += STEP; step += 1;
  }
}

function fadeTo(v, secs) {
  const now = ctx.currentTime, g = master.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(v, now + secs);
}

// Play when started, not muted and the page is visible; otherwise fade out and suspend.
// Never throws: a phone with no Web Audio, or one that refuses to start it, just has no music.
function sync() {
  try { run(); } catch { /* no sound rather than a crash */ }
}
function run() {
  const play = wanted && !muted && !document.hidden;
  if (play) {
    if (!ctx) build();
    clearTimeout(suspendTimer);
    ctx.resume().catch(() => {}); // refused outside a tap: it starts on the next one
    if (!timer) {
      nextAt = Math.max(nextAt, ctx.currentTime + 0.05);
      schedule();
      timer = setInterval(schedule, 200);
    }
    fadeTo(PEAK, FADE_IN);
  } else if (ctx) {
    clearInterval(timer); timer = 0;
    fadeTo(0, FADE_OUT);
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => { ctx.suspend().catch(() => {}); }, FADE_OUT * 1000 + 50);
  }
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sync);

export function startMusic() { wanted = true; sync(); }
export function stopMusic() { wanted = false; sync(); }
export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* private mode: lasts the session */ }
  sync();
  listeners.forEach((fn) => fn(muted));
}
export function subscribeMuted(fn) { listeners.add(fn); return () => listeners.delete(fn); }
