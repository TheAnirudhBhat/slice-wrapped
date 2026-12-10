// The card pack's intro music, made with the Web Audio API (no files): a soft pad on a four-chord loop, under a slow, sparse
// pentatonic bell line that never repeats exactly. Notes are scheduled ahead on the AudioContext clock from a 200ms timer, so
// there is no per-frame JS. startMusic() has to run inside a tap: iOS Safari only lets a context start in a user gesture.

const PEAK = 0.15; // master gain at full
const FADE_IN = 1.5;
const FADE_OUT = 0.8;
const STEP = 0.5; // s; 16 steps to a chord, 8s
const AHEAD = 1; // s scheduled ahead of the clock
const KEY = 'recap-muted';

const CHORDS = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]]; // C, Am, F, G (MIDI), open voicings
const BELLS = [72, 74, 76, 79, 81, 84, 86, 88]; // C major pentatonic, two octaves up: sits on every chord

export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);
if (import.meta.env.DEV) console.assert(midiToFreq(69) === 440 && midiToFreq(81) === 880 && Math.abs(midiToFreq(60) - 261.63) < 0.01, 'midiToFreq');

let ctx = null, master = null, padBus = null, bellBus = null;
let wanted = false; // startMusic() called and stopMusic() not since
let timer = 0, suspendTimer = 0;
let nextAt = 0, step = 0, bell = 3;
let muted = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const listeners = new Set();

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // pad: through a lowpass whose cutoff drifts slowly, so the pad breathes
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.5;
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  lfo.frequency.value = 0.05; depth.gain.value = 350;
  lfo.connect(depth).connect(lp.frequency); lfo.start();
  padBus = ctx.createGain(); padBus.gain.value = 0.6;
  padBus.connect(lp).connect(master);

  // bells: dry, plus a soft echo
  bellBus = ctx.createGain(); bellBus.gain.value = 0.5;
  const delay = ctx.createDelay(2), fb = ctx.createGain(), wet = ctx.createGain();
  delay.delayTime.value = STEP * 1.5; fb.gain.value = 0.35; wet.gain.value = 0.35;
  bellBus.connect(master);
  bellBus.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(master);
}

function pad(notes, t) {
  const len = STEP * 16;
  for (const m of notes) {
    for (const [type, cents] of [['sine', -6], ['triangle', 6]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = midiToFreq(m); o.detune.value = cents;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.13, t + 2.5); // slow swell
      g.gain.setValueAtTime(0.13, t + len - 0.5);
      g.gain.linearRampToValueAtTime(0, t + len + 2.5); // overlaps the next chord's swell: no gap at the change
      o.connect(g).connect(padBus);
      o.start(t); o.stop(t + len + 2.6);
    }
  }
}

function ring(m, t, vel) {
  for (const [mult, amp, decay] of [[1, 1, 2.6], [2, 0.2, 0.9]]) { // a sine and a faint octave that dies first: a soft bell
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = midiToFreq(m) * mult;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.3 * amp * vel, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(bellBus);
    o.start(t); o.stop(t + decay + 0.05);
  }
}

function schedule() {
  while (nextAt < ctx.currentTime + AHEAD) {
    const s = step % 16;
    if (s === 0) pad(CHORDS[Math.floor(step / 16) % CHORDS.length], nextAt);
    const odds = s % 4 === 0 ? 0.5 : s % 2 === 0 ? 0.2 : 0.06; // mostly on the beat, now and then off it
    if (Math.random() < odds) {
      bell = Math.max(0, Math.min(BELLS.length - 1, bell + Math.floor(Math.random() * 5) - 2)); // a small step from the last note
      ring(BELLS[bell], nextAt, 0.6 + Math.random() * 0.4);
    }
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
