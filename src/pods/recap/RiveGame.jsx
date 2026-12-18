// The year in slice as the Rive file the app ships (hand-off 6 all-in-one, public/recap/rive/year-in-slice.riv), picked
// in the debug panel as Version: Rive. The page does what the app does: binds the exported Recap instance, feeds the phone's
// tilt into tiltX / tiltY (gyro only, no hover), and its close button puts an open card back first (putBack).
// Hand-off 6 (HANDOFF-6.md): Fit.layout at screen width / 402, the status bar and home indicator written as topInset /
// bottomInset (the app bar here is 64, the file's default), and Replay drawn by the page at ctaOpacity.
// Sound is the one place it differs: the web player mixes audio on the page's main thread, so a heavy frame on a phone
// broke it (his note, 16 Dec). Here the file is kept silent and the page plays the same two sounds on the browser's
// own audio thread, on the file's events. The app plays the file's own sound (its audio has its own thread).
//
// One player for the page's life (his bar, 16 Dec: the worst frame at 60 fps). Building a player on the tap cost about
// 300 ms right after it (the GPU programs compiled, the renderer and the artboard made). So the home starts it a moment
// after it shows (preloadRive, from L0_valentinoHome): the file is parsed, a few hidden frames compile the GPU programs,
// then it pauses. Each opening hangs its canvas in the screen and restarts it from the intro, as the Replay button does.
import React, { useEffect, useRef, useState } from 'react';
import { Rive, RuntimeLoader, Layout, Fit } from '@rive-app/webgl2';
import wasmUrl from '@rive-app/webgl2/rive.wasm?url';
import { CloseGlyph, leanFrom } from './PackGame.jsx';
import MuteButton from './MuteButton.jsx';
import { isMuted, subscribeMuted } from './sound.js';
import { MAGENTA } from './art.js';

RuntimeLoader.setWasmUrl(wasmUrl); // the engine from this build, not a CDN

const W = 402, H = 874; // the artboard
const DPR = () => Math.min(window.devicePixelRatio || 1, 2); // a phone's 3x is 2.25x the pixels for no visible gain: 2x keeps swipes smooth
const clamp = (v) => Math.max(-1, Math.min(1, v));
const gravity = (beta, gamma) => { const b = beta * Math.PI / 180; const c = gamma * Math.PI / 180; return [Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)]; };

// the file's Sound script, on the browser's audio thread: the 8 s loop fades in 1.2 s, out 0.8 s on the last page,
// from the top again on Replay; one whoosh per card change; the speaker mutes both in 30 ms. One context for the page.
function webSound(musicBytes, whooshBytes) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const out = ctx.createGain(); out.gain.value = isMuted() ? 0 : 1; out.connect(ctx.destination);
  const fade = ctx.createGain(); fade.gain.value = 0; fade.connect(out);
  const load = (bytes) => bytes.then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
  let music = null; let whoosh = null; let src = null; let want = false;
  const start = () => {
    want = true; if (!music) return;
    try { src?.stop(); } catch { /* already stopped */ }
    src = ctx.createBufferSource(); src.buffer = music; src.loop = true; src.connect(fade);
    const t = ctx.currentTime; fade.gain.cancelScheduledValues(t); fade.gain.setValueAtTime(0, t); fade.gain.linearRampToValueAtTime(1, t + 1.2);
    src.start(t);
  };
  const end = (fast) => {
    want = false; if (!src) return;
    const t = ctx.currentTime; const d = fast ? 0.15 : 0.8;
    fade.gain.cancelScheduledValues(t); fade.gain.setValueAtTime(fade.gain.value, t); fade.gain.linearRampToValueAtTime(0, t + d);
    src.stop(t + d + 0.05); src = null;
  };
  Promise.all([load(musicBytes), load(whooshBytes)]).then(([m, w]) => { music = m; whoosh = w; if (want) start(); }).catch(() => {});
  subscribeMuted((m) => out.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.01));
  return {
    start, end,
    whoosh: () => { if (!whoosh || isMuted() || !src) return; const s = ctx.createBufferSource(); s.buffer = whoosh; s.connect(out); s.start(); },
    unlock: () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); },
  };
}

// one warm player per version: Rive, and Rive Parallax (the experiment: Rive-drawn backgrounds, objects as their own pictures
// drifting against them as the cards scroll, year-in-slice-rive/parallax-exp), and Rive Portal (the experiment: an opened summary
// card's colour opens out from behind it like a portal, year-in-slice-rive/portal-exp), and Rive Pack (Rive with the Figma pack: its cover, background and objects, the box unfolding
// as in his reference video, year-in-slice-rive/pack-exp)
const FILES = { rive: '/recap/rive/year-in-slice.riv', riveparallax: '/recap/rive/year-in-slice-parallax.riv', riveportal: '/recap/rive/year-in-slice-portal.riv', rivepack: '/recap/rive/year-in-slice-pack.riv' };
const warms = {};
export function preloadRive(game = 'rive') {
  if (warms[game]) return warms[game];
  let warm = null;
  const get = (u) => fetch(u).then((r) => r.arrayBuffer());
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * DPR()); canvas.height = Math.round(H * DPR()); // drawn at this size until it hangs in the screen
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'none' });
  // until it is opened it sits in the page, full size and unseen: a canvas outside the page is not composited, and its
  // first shown frame then paid for that on the tap
  const rest = document.createElement('div');
  Object.assign(rest.style, { position: 'fixed', inset: '0', opacity: '0', pointerEvents: 'none', zIndex: '-1' });
  rest.setAttribute('aria-hidden', 'true');
  rest.append(canvas); document.body.append(rest);
  const sound = webSound(get('/recap/rive/music-loop.wav'), get('/recap/rive/whoosh.wav'));
  const ready = get(FILES[game] || FILES.rive).then((bytes) => new Promise((ok) => {
    // a fresh Recap instance, as the app binds one: on loading, and again after each rewind
    const bind = () => {
      const vmi = r.viewModelByName('Recap')?.instanceByName('Recap');
      warm.vmi = vmi;
      if (!vmi) return;
      r.bindViewModelInstance(vmi);
      const m = vmi.boolean('muted'); if (m) m.value = true; // the file stays silent here (see the top)
      const sm = vmi.boolean('scriptMusic'); if (sm) sm.value = false;
      warm.setInsets();
      const cta = vmi.number('ctaOpacity'); // Replay is the page's: it shows at this opacity
      cta?.on(() => warm.onCta?.(cta.value)); warm.onCta?.(cta?.value ?? 0);
      vmi.trigger('cardChanged')?.on(() => sound?.whoosh());
      let was = vmi.enum('stage')?.value;
      vmi.enum('stage')?.on(() => {
        const now = vmi.enum('stage').value;
        if (now === 'lastPage' && (was === 'cards' || was === 'box' || was === 'intro')) sound?.end();
        if (now === 'intro' && was !== 'intro' && warm.open) sound?.start(); // Replay
        was = now;
      });
    };
    const r = new Rive({
      buffer: bytes, canvas, artboard: 'Experience', stateMachines: 'Experience', autoplay: true, autoBind: false,
      layout: new Layout({ fit: Fit.Layout, layoutScaleFactor: window.innerWidth / W }), // set to the screen on each opening
      onLoad: () => {
        bind();
        // 2.5 s of hidden frames compile the GPU programs here, not on the tap; then it goes back to the start and rests
        setTimeout(() => { if (!warm.open) warm.rewind(); }, 2500);
        ok(r);
      },
    });
    // back to the first frame of the intro, paused: a new artboard and state machine on the same file and GPU programs
    warm.rewind = () => { r.reset({ artboard: 'Experience', stateMachines: 'Experience', autoplay: false, autoBind: false }); bind(); warm.fresh = true; };
  }));
  // a phone's browser lets sound start only inside a touch, and the screen mounts just after the one that opens it
  window.addEventListener('pointerdown', () => sound?.unlock(), true);
  warm = { canvas, rest, sound, ready, open: false, fresh: false, vmi: null, rewind: null, onCta: null, insets: { topInset: 0, bottomInset: 0, footerHeight: 80 } };
  warm.setInsets = () => { for (const [k, v] of Object.entries(warm.insets)) { const p = warm.vmi?.number(k); if (p) p.value = v; } };
  warms[game] = warm;
  return warm;
}

// Debug panel, Rive: frame meter (or ?fps in the address): a frame meter on the phone itself (frames a second, the
// worst frame of the last 5 s, and frames over 20 ms since the recap opened), since this Mac cannot run Safari
function FrameMeter() {
  const [text, setText] = useState('');
  useEffect(() => {
    let raf = 0; let last = 0; let n = 0; let slow = 0; let t0 = performance.now(); const worst = [];
    const tick = (t) => {
      if (last) { const d = t - last; n += 1; if (d > 20) slow += 1; worst.push([t, d]); }
      last = t;
      while (worst.length && t - worst[0][0] > 5000) worst.shift();
      if (t - t0 >= 500) {
        const w = worst.reduce((m, x) => Math.max(m, x[1]), 0);
        setText(`${Math.round(n * 1000 / (t - t0))} fps  worst ${Math.round(w)} ms  slow ${slow}`);
        n = 0; t0 = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div style={{ position: 'absolute', left: 12, bottom: 12, padding: '4px 8px', borderRadius: 8, background: 'rgba(0,0,0,0.6)', color: '#FFFFFF', font: '500 12px Rubik, sans-serif', pointerEvents: 'none' }}>{text}</div>;
}
const SHOW_FPS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fps');

export default function RiveGame({ onClose, opts }) {
  // Debug panel, Rive: background. Still = backgroundMotion off: the file hides its bands, glow and streaks and keeps only the
  // ground colour, which still eases between cards (his low-power check, 16 Dec night)
  useEffect(() => { const w = preloadRive(opts?.game); w.bgStill = opts?.bg === 'still'; const b = w.vmi?.boolean('backgroundMotion'); if (b) b.value = !w.bgStill; }, [opts?.bg]);
  const box = useRef(null);
  const close = useRef(null);
  const foot = useRef(null);
  const bar = useRef(null);
  const [cta, setCta] = useState(0);
  useEffect(() => {
    const w = preloadRive(opts?.game);
    let gone = false;
    w.open = true;
    w.onCta = setCta;
    box.current.prepend(w.canvas);
    w.sound?.unlock();
    w.sound?.start();
    let player = null;
    const shown = performance.now(); // the screen slides up in 0.45 s (L1Stack, slideFrom bottom)
    // Fit.layout: the artboard stays 402 wide and takes the screen's height; the insets go in artboard units
    const fit = () => {
      if (!player) return;
      player.layout = new Layout({ fit: Fit.Layout, layoutScaleFactor: w.canvas.getBoundingClientRect().width / W });
      player.resizeDrawingSurfaceToCanvas(DPR());
      const k = W / box.current.clientWidth;
      w.insets.topInset = (close.current.offsetTop - 8) * k; // the close button sits 8 under the status bar
      const scale = box.current.getBoundingClientRect().width / box.current.clientWidth || 1; // a phone's screen is width-scaled
      w.insets.bottomInset = (foot.current.offsetHeight / scale) * k; // as --status-reserve, the inset ÷ that scale
      w.insets.footerHeight = (bar.current.offsetHeight - foot.current.offsetHeight) * k; // Replay's footer above the inset: the grid leaves this much room
      w.setInsets();
    };
    w.ready.then((r) => {
      if (gone) return;
      player = r;
      if (!w.fresh) w.rewind(); // rewound already, unless it is opened in its first 2.5 s
      w.fresh = false;
      const bg = w.vmi?.boolean('backgroundMotion'); if (bg) bg.value = !w.bgStill;
      fit(); // after the rewind: a new artboard starts at 402 x 874
      // play once the screen has landed: it slides up dark (#090B0C, the file's first frame), then the background fades in.
      // Playing at once spent the file's 0.45 s fade under the slide (his note, 16 Dec night: "I can't see the fade-in")
      setTimeout(() => { if (!gone) r.play(); }, Math.max(0, 450 - (performance.now() - shown)));
    });
    // tilt as the card pack reads it (PackGame): the pose at the start is flat; full lean at about 15 degrees sideways, 27 forward
    let zero = null; let settle = 0;
    const tilt = (x, y) => { const v = w.vmi; if (!v) return; const a = v.number('tiltX'); const b = v.number('tiltY'); if (a) a.value = clamp(x); if (b) b.value = clamp(y); };
    const reset = () => { zero = null; tilt(0, 0); };
    reset();
    // the box tap holds the lean flat; `opened` (the card has landed) takes the phone's pose then as the new zero,
    // so the card lands flat and leans from where it opened (the flying card has no lean: a lean built up since the
    // screen opened made the row card jump at the hand-over)
    let hold = false; let tapT = null; let openT = null;
    const onTap = () => { hold = true; tilt(0, 0); };
    const onOpened = () => { hold = false; zero = null; };
    w.ready.then(() => { if (gone) return; tapT = w.vmi?.trigger('boxTapped'); openT = w.vmi?.trigger('opened'); tapT?.on(onTap); openT?.on(onOpened); });
    const on = (e) => {
      // low power (Debug panel, Background: Images only) has no gyro: the card stays flat, so the shine rests on the card's
      // diagonal centre (his note, 16 Dec night). The app does the same by not writing tiltX / tiltY there
      if (w.bgStill) { if (zero) { zero = null; tilt(0, 0); } return; }
      if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma) || document.hidden || hold) return;
      const g = gravity(e.beta, e.gamma); const now = performance.now();
      if (!zero) settle = now + 300;
      // the zero keeps only the phone's forward angle from `opened` (everyone holds it at their own angle); sideways it is upright,
      // the one pose that is "straight" for everybody. So a phone held straight puts the shine in the middle across, whatever it was
      // doing when the cards landed (his note, 16 Dec night: "the shine is on the bottom-right edge, even when I'm holding my phone
      // straight"; a 2 s drift back to the middle was tried and was worse)
      if (!zero || now < settle) { const h = Math.hypot(g[1], g[2]) || 1; zero = [0, g[1] / h, g[2] / h]; tilt(0, 0); return; }
      const [side, fore] = leanFrom(zero, g);
      // the card pack's gains (55 / 18 sideways, 21 / 12 forward) up 1.25x, and forward as quick as sideways now that the card turns that way too: full lean at about 15 degrees either way
      // (his notes, 16 Dec night: forward as quick as sideways "felt weird"; then "the sensitivity needs to be increased")
      tilt(side * 69 / 18, -fore * 69 / 18);
    };
    const visible = () => { if (!document.hidden) reset(); };
    window.addEventListener('resize', fit);
    window.addEventListener('deviceorientation', on);
    document.addEventListener('visibilitychange', visible);
    return () => {
      gone = true;
      w.open = false;
      w.onCta = null;
      window.removeEventListener('resize', fit);
      window.removeEventListener('deviceorientation', on);
      document.removeEventListener('visibilitychange', visible);
      tapT?.off(onTap); openT?.off(onOpened);
      tilt(0, 0);
      w.sound?.end(true);
      player?.pause();
      w.rest.append(w.canvas);
      setTimeout(() => { if (!w.open && player) w.rewind(); }, 700); // after the close slides away
    };
  }, []);
  // the app's back button: an open card goes back to the grid first, otherwise the recap closes
  const back = () => { const v = preloadRive(opts?.game).vmi; if (v && v.enum('stage')?.value === 'picked') v.trigger('putBack')?.trigger(); else onClose(); };
  return (
    <div ref={box} style={{ position: 'absolute', inset: 0, background: '#090B0C', overflow: 'hidden' }}>
      <div ref={foot} aria-hidden="true" style={{ position: 'absolute', width: 0, height: 'env(safe-area-inset-bottom, 0px)', visibility: 'hidden' }} />
      {/* Replay, as the app draws it (HANDOFF-6 §2): the DLS Primary of the card pack's last page, at ctaOpacity, taps at 1 */}
      <div ref={bar} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '16px 16px calc(env(safe-area-inset-bottom, 0px) + 16px)', background: '#090B0C', opacity: cta, pointerEvents: cta >= 1 ? 'auto' : 'none' }}>
        <button type="button" onClick={() => preloadRive(opts?.game).vmi?.trigger('replay')?.trigger()} style={{ width: '100%', height: 48, padding: '12px 24px', border: 'none', borderRadius: 100, background: MAGENTA, color: '#FFFFFF', font: '500 16px/24px Rubik, sans-serif', letterSpacing: '0.32px', cursor: 'pointer' }}>Replay</button>
      </div>
      <button ref={close} type="button" aria-label="Close" onClick={back} style={{ position: 'absolute', left: 12, top: 'calc(var(--status-reserve, 54px) + 8px)', width: 48, height: 48, display: 'grid', placeItems: 'center', border: 'none', background: 'none', color: '#FFFFFF', cursor: 'pointer', padding: 0 }}><CloseGlyph /></button>
      {SHOW_FPS || opts?.fps === 'on' ? <FrameMeter /> : null}
      <MuteButton style={{ position: 'absolute', right: 12, top: 'calc(var(--status-reserve, 54px) + 8px)', color: '#FFFFFF' }} />
    </div>
  );
}
