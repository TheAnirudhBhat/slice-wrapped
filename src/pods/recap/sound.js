// The card pack's music, made with the Web Audio API (no files). Four loops, picked in the debug panel (music, data.js).
// His note, 10 Dec: "let's have 3-4 music options, and reactive to my tap.. the one right now feels too childish" (it was a
// bright 112bpm pop loop with a marimba hook). So: grown-up, low-key loops, and every tap plays a note in key, on the beat:
//   lofi   Late night: 78bpm, swung, Rhodes on a ii-V-I-vi (Dm9 G13 Cmaj9 Am9), soft kick, rim and hats
//   glass  Glass: 72bpm, no drums: a slow pad, a quiet bell arpeggio through an echo, a sub
//   house  After hours: 120bpm deep house, soft four-on-the-floor, offbeat bass, organ stabs (Am9 Fmaj9 Cmaj7 Em7)
//   neon   Neon: 96bpm synthwave, a filtered sixteenth arpeggio over a warm pad (Am F C G)
// A tap (anywhere, while the music plays) lands on the next sixteenth: taps close together walk a scale, so a few in a row
// make a small melody, and each one opens the tone filter a little and lets it close again.
// Notes are scheduled ahead on the AudioContext clock from a 200ms timer, so there is no per-frame JS. startMusic() has to
// run inside a tap: iOS Safari only lets a context start in a user gesture.
import { loadSettings, subscribeSettings } from './data.js';

const PEAK = 0.176; // master gain at full: 20% under the 0.22 it was (his note, 10 Dec: "the music needs to be 20% less loud")
const FADE_IN = 1.2;
const FADE_OUT = 0.8;
const AHEAD = 1; // s scheduled ahead of the clock
const KEY = 'recap-muted';
const TONE = 3200; // Hz: the tone filter at rest; a tap opens it towards TONE_OPEN
const TONE_OPEN = 9000;

export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);
if (import.meta.env.DEV) console.assert(midiToFreq(69) === 440 && midiToFreq(81) === 880 && Math.abs(midiToFreq(60) - 261.63) < 0.01, 'midiToFreq');

let ctx = null, master = null, keys = null, drums = null, tone = null, echo = null, noise = null;
let wanted = false; // startMusic() called and stopMusic() not since
let timer = 0, suspendTimer = 0;
let nextAt = 0, step = 0;
let muted = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const listeners = new Set();

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  const glue = ctx.createDynamicsCompressor(); // keeps the drums and the taps from poking out
  glue.threshold.value = -18; glue.ratio.value = 4; glue.attack.value = 0.005; glue.release.value = 0.15;
  master.connect(glue).connect(ctx.destination);
  tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = TONE; tone.Q.value = 0.7; tone.connect(master);
  keys = ctx.createGain(); keys.gain.value = 1; keys.connect(tone); // everything tonal; ducked a little on each kick
  drums = ctx.createGain(); drums.gain.value = 0.8; drums.connect(master);
  echo = ctx.createDelay(1.5); const fb = ctx.createGain(), wet = ctx.createGain(); // a soft echo on the keys, timed to the loop
  echo.delayTime.value = track.echo; fb.gain.value = 0.3; wet.gain.value = 0.2;
  keys.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(tone);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); // one second of white noise, for the drums
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// ── instruments ──────────────────────────────────────────────────────────────────────────────────────────────────────
// voice: one oscillator with an attack, a hold and a release
function voice(type, freq, t, peak, attack, hold, release, out, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.detune.value = detune;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack);
  if (hold > 0) g.gain.setValueAtTime(peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  o.connect(g).connect(out); o.start(t); o.stop(t + attack + hold + release + 0.05);
}
function rhodes(m, t, vel = 1) { // a soft electric piano: two slightly detuned sines and a short bright tine
  const f = midiToFreq(m);
  voice('sine', f, t, 0.13 * vel, 0.006, 0, 1.8, keys);
  voice('sine', f, t, 0.05 * vel, 0.006, 0, 1.4, keys, 7);
  voice('sine', f * 3, t, 0.025 * vel, 0.003, 0, 0.18, keys);
}
function bell(m, t, vel = 1) { // glassy: a sine and two inharmonic partials
  const f = midiToFreq(m);
  voice('sine', f, t, 0.1 * vel, 0.004, 0, 2.4, keys);
  voice('sine', f * 2.76, t, 0.03 * vel, 0.002, 0, 0.7, keys);
  voice('sine', f * 5.4, t, 0.012 * vel, 0.002, 0, 0.25, keys);
}
function pad(notes, t, len, peak = 0.035) { // detuned saws through a dark filter, slow in, slow out
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(keys);
  for (const m of notes) for (const d of [-8, 8]) voice('sawtooth', midiToFreq(m), t, peak, 0.9, Math.max(0, len - 0.9), 1.2, lp, d);
}
function pluck(m, t, vel = 1, bright = 1, type = 'sawtooth') { // a synth pluck: the filter snaps shut
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
  lp.frequency.setValueAtTime(600 + 2800 * bright, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.25);
  lp.connect(keys);
  voice(type, midiToFreq(m), t, 0.07 * vel, 0.004, 0, 0.35, lp);
}
function organ(notes, t, vel = 1) { // a short house stab
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(keys);
  for (const m of notes) { voice('sine', midiToFreq(m), t, 0.06 * vel, 0.004, 0.06, 0.16, lp); voice('square', midiToFreq(m), t, 0.015 * vel, 0.004, 0.04, 0.12, lp); }
}
function sub(m, t, len, peak = 0.2) { voice('sine', midiToFreq(m), t, peak, 0.01, Math.max(0, len - 0.1), 0.1, master); }
function kick(t, peak = 0.7) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(g).connect(drums); o.start(t); o.stop(t + 0.34);
  keys.gain.setValueAtTime(0.75, t); keys.gain.linearRampToValueAtTime(1, t + 0.2); // a gentle pump
}
function hiss(t, type, freq, peak, decay) { // filtered noise bursts: snare, rim, hats
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(f).connect(g).connect(drums); src.start(t, Math.random() * 0.5); src.stop(t + decay + 0.02);
}
const snare = (t, peak = 0.3, decay = 0.18) => hiss(t, 'bandpass', 1800, peak, decay);
const rim = (t) => hiss(t, 'bandpass', 3400, 0.22, 0.035);
const hat = (t, peak = 0.05, decay = 0.04) => hiss(t, 'highpass', 8000, peak, decay);

// ── the four loops ───────────────────────────────────────────────────────────────────────────────────────────────────
// bpm, swing (how late the off sixteenths land, as a share of a sixteenth), echo (s), chords [bass root, voicing],
// bar(s, chord, t, len): what plays on sixteenth s of a bar; tap(m, t): the tap's note; scale: what taps walk along.
const TRACKS = {
  lofi: {
    bpm: 78, swing: 0.22, echo: 0.46,
    chords: [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [55, 59, 60, 64]]], // Dm9 G13 Cmaj9 Am9
    scale: [62, 64, 65, 67, 69, 72, 74, 76, 77, 79],
    bar(s, [root, v], t, len) {
      if (s === 0) v.forEach((m, i) => rhodes(m, t + i * 0.014, 0.75)); // a slow strum
      if (s === 10) v.forEach((m, i) => rhodes(m, t + i * 0.01, 0.4));
      if (s === 0) sub(root, t, len * 0.45);
      if (s === 8) sub(root, t, len * 0.2, 0.16);
      if (s === 14) sub(root + 12, t, len * 0.1, 0.12);
      if (s === 0 || s === 7 || s === 10) kick(t, 0.55);
      if (s === 4 || s === 12) snare(t, 0.16, 0.14);
      if (s === 12) rim(t);
      if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.05 : 0.03);
    },
    tap: (m, t) => rhodes(m, t, 0.9),
  },
  glass: {
    bpm: 72, swing: 0, echo: 0.62,
    chords: [[41, [53, 57, 60, 64]], [45, [52, 55, 57, 60]], [38, [53, 57, 60, 62]], [46, [53, 57, 58, 62]]], // Fmaj7 Am7 Dm9 Bbmaj7
    scale: [72, 74, 76, 77, 79, 81, 84, 86, 88],
    bar(s, [root, v], t, len) {
      if (s === 0) { pad(v, t, len); sub(root, t, len * 0.9, 0.12); }
      if (s % 2 === 0) { const arp = [0, 2, 1, 3, 2, 1, 3, 0][s / 2]; bell(v[arp] + 12, t, 0.35); }
    },
    tap: (m, t) => bell(m, t, 0.9),
  },
  house: {
    bpm: 120, swing: 0.08, echo: 0.375,
    chords: [[45, [55, 60, 64, 67]], [41, [55, 57, 60, 64]], [48, [55, 59, 60, 64]], [40, [55, 59, 62, 64]]], // Am9 Fmaj9 Cmaj7 Em7
    scale: [64, 67, 69, 72, 74, 76, 79, 81],
    bar(s, [root, v], t) {
      if (s % 4 === 0) kick(t, 0.6);
      if (s === 4 || s === 12) snare(t, 0.14, 0.12);
      if (s % 4 === 2) { hat(t, 0.08, 0.09); sub(root, t, 0.14, 0.18); }
      else hat(t, 0.015, 0.02);
      if (s === 3 || s === 6 || s === 11) organ(v, t, s === 6 ? 0.7 : 1);
    },
    tap: (m, t) => pluck(m, t, 1, 0.8, 'square'),
  },
  neon: {
    bpm: 96, swing: 0, echo: 0.47,
    chords: [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]], // Am F C G
    scale: [69, 72, 74, 76, 79, 81, 84, 86],
    bar(s, [root, v], t, len) {
      if (s === 0) pad(v, t, len, 0.045);
      pluck(v[[0, 1, 2, 1][s % 4]] + (s >= 8 ? 12 : 0), t, 0.9, 0.3 + 0.5 * Math.sin((s / 16) * Math.PI)); // the arp opens and closes over the bar
      if (s % 2 === 0) pluck(root + (s % 4 === 2 ? 12 : 0), t, 1.1, 0.2, 'square');
      if (s === 0 || s === 8) kick(t, 0.6);
      if (s === 4 || s === 12) snare(t, 0.22, 0.3);
      if (s % 2 === 0) hat(t, 0.035);
    },
    tap: (m, t) => pluck(m + 12, t, 1.2, 1),
  },
};
let track = TRACKS[loadSettings().music] || TRACKS.neon;
const sixteenth = () => 60 / track.bpm / 4;
subscribeSettings((s) => {
  const next = TRACKS[s.music] || TRACKS.neon;
  if (next === track) return;
  track = next;
  step = 0; // the new loop starts from its first bar
  lastTap = -Infinity; // and taps start again from the middle of its scale
  if (echo) echo.delayTime.setTargetAtTime(track.echo, ctx.currentTime, 0.2);
});

function schedule() {
  const len = sixteenth() * 16;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05; // notes missed while the timer was held back (a frozen page, a phone call) are dropped, not played all at once
  while (nextAt < ctx.currentTime + AHEAD) {
    const s = step % 16, bar = Math.floor(step / 16);
    const t = nextAt + (s % 2 ? track.swing * sixteenth() : 0);
    track.bar(s, track.chords[bar % track.chords.length], t, len);
    nextAt += sixteenth(); step += 1;
  }
}

// ── taps ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The note lands on the next sixteenth from now (nextAt is the next unscheduled one, up to AHEAD ahead, so step back to it).
// Taps within 2s of each other walk the scale, a step or two at a time, turning round at either end so a run of taps
// rises and falls instead of sticking on the top note; a pause (or a new loop) starts again from the middle.
let walk = 0, dir = 1, lastTap = -Infinity;
export function walkStep(i, d, len, jump) { // the next [index, direction] along a scale of len notes
  let n = i + d * jump;
  if (n > len - 1) { n = len - 1 - (n - (len - 1)); d = -1; }
  if (n < 0) { n = -n; d = 1; }
  return [n, d];
}
if (import.meta.env.DEV) console.assert(String(walkStep(7, 1, 8, 1)) === '6,-1' && String(walkStep(0, -1, 8, 2)) === '2,1' && String(walkStep(3, 1, 8, 2)) === '5,1', 'walkStep');
export function nextGrid(now, next, step16) { return next - Math.floor((next - now) / step16) * step16; }
if (import.meta.env.DEV) console.assert(Math.abs(nextGrid(10.01, 10.5, 0.1) - 10.1) < 1e-9 && nextGrid(10, 10, 0.1) === 10, 'nextGrid');
function onTap(e) {
  if (!ctx || !timer || muted) return;
  try {
    if (ctx.state !== 'running') ctx.resume().catch(() => {}); // iPhone leaves the context 'interrupted' after a call or the background, and only a tap starts it again
    const now = ctx.currentTime, sc = track.scale;
    if (now - lastTap > 2) { walk = Math.floor(sc.length / 2); dir = 1; } else [walk, dir] = walkStep(walk, dir, sc.length, Math.random() < 0.25 ? 2 : 1);
    lastTap = now;
    if (!e.target?.closest?.('[data-swoosh]')) track.tap(sc[walk], nextGrid(now + 0.02, nextAt, sixteenth())); // a tap that moves a card plays its whoosh, not a note
    const f = tone.frequency; // the tone opens and closes again
    f.cancelScheduledValues(now); f.setValueAtTime(f.value, now);
    f.linearRampToValueAtTime(TONE_OPEN, now + 0.08); f.exponentialRampToValueAtTime(TONE, now + 1.2);
  } catch { /* no sound rather than a crash */ }
}
if (typeof document !== 'undefined') document.addEventListener('pointerdown', onTap, { capture: true, passive: true });

// A card moving: a short soft whoosh, noise through a band that sweeps up and back down. His note, 10 Dec: "can the card
// change sound be more like a whoosh because the cards move really quickly". Right away, not on the beat, so it goes with
// the card; a little random pitch so a run of quick swipes does not sound like one sample repeated.
export function whoosh() {
  if (!ctx || !timer || muted) return;
  try {
    const t = ctx.currentTime, k = 0.9 + Math.random() * 0.2;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(450 * k, t); bp.frequency.exponentialRampToValueAtTime(1600 * k, t + 0.09); bp.frequency.exponentialRampToValueAtTime(800 * k, t + 0.26);
    // softer and less hissy (his note, 10 Dec: "swish sounds when the cards change can be more subtle"; it peaked at 0.5 and 2400 Hz).
    // The fade-out had slipped into this comment, so the swish held at full and was cut off hard, which made it louder, not softer
    // (his note: "I feel like you made it more prominent"). It fades out again, from a lower peak.
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    src.connect(bp).connect(g).connect(master); src.start(t, Math.random() * 0.5); src.stop(t + 0.3);
  } catch { /* no sound rather than a crash */ }
}

// ── play / stop ──────────────────────────────────────────────────────────────────────────────────────────────────────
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
      timer = setInterval(() => { try { schedule(); } catch { /* no sound rather than an error every 200ms */ } }, 200);
    }
    fadeTo(PEAK, FADE_IN);
  } else if (ctx) {
    clearInterval(timer); timer = 0;
    const out = muted ? 0.03 : FADE_OUT; // mute is at once, 30ms so it does not click (his note, 10 Dec: "Clicking on the mute button should instantly mute the music"); closing and leaving still fade
    fadeTo(0, out);
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => { ctx.suspend().catch(() => {}); }, out * 1000 + 50);
  }
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sync);
// Back from the iPhone's back-forward cache or a frozen tab, where visibilitychange may not come: play or stay quiet as asked.
if (typeof window !== 'undefined') { window.addEventListener('pageshow', sync); document.addEventListener('resume', sync); }
// iPhone lets a context start only inside a tap. The pack's music now starts with its intro, before any tap in the pack (his
// note, 10 Dec: "music should start from the intro"), so the first tap anywhere in the app (the one that opens the recap)
// starts the context, silent, and hands it back; from then on startMusic() can start it without a tap.
function unlock() {
  try {
    if (!ctx && loadSettings().game.startsWith('rive')) return; // the Rive version plays its own sound (RiveGame): building this synth cost ~150 ms on the tap that opens it
    if (!ctx) build();
    ctx.resume().then(() => { document.removeEventListener('pointerdown', unlock, true); if (!timer) ctx.suspend().catch(() => {}); }).catch(() => {});
  } catch { /* no sound rather than a crash */ }
}
if (typeof document !== 'undefined') document.addEventListener('pointerdown', unlock, true);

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
