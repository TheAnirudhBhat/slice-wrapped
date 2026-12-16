// The year in slice as the Rive file the app ships (hand-off 5, public/recap/rive/year-in-slice.riv), picked in the
// debug panel as Version: Rive. The page does what the app does: binds the exported Recap instance, feeds the phone's
// tilt into tiltX / tiltY (gyro only, no hover), and its close button puts an open card back first (putBack).
// Sound is the one place it differs: the web player mixes audio on the page's main thread, so a heavy frame on a phone
// broke it (his note, 16 Dec). Here the file is kept silent and the page plays the same two sounds on the browser's
// own audio thread, on the file's events. The app plays the file's own sound (its audio has its own thread).
import React, { useEffect, useRef, useState } from 'react';
import { Rive, RuntimeLoader, Layout, Fit, Alignment } from '@rive-app/webgl2';
import wasmUrl from '@rive-app/webgl2/rive.wasm?url';
import { CloseGlyph, leanFrom } from './PackGame.jsx';
import MuteButton from './MuteButton.jsx';
import { isMuted, subscribeMuted } from './sound.js';

RuntimeLoader.setWasmUrl(wasmUrl); // the engine from this build, not a CDN

// the file's Sound script, on the browser's audio thread: the 8 s loop fades in 1.2 s from the start, out 0.8 s on the
// last page, from the top again on Replay; one whoosh per card change; the speaker mutes both in 30 ms
function webSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const out = ctx.createGain(); out.gain.value = isMuted() ? 0 : 1; out.connect(ctx.destination);
  const fade = ctx.createGain(); fade.gain.value = 0; fade.connect(out);
  const load = (u) => fetch(u).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
  let music = null; let whoosh = null; let src = null; let want = true;
  const start = () => {
    want = true; if (!music) return;
    try { src?.stop(); } catch { /* already stopped */ }
    src = ctx.createBufferSource(); src.buffer = music; src.loop = true; src.connect(fade);
    const t = ctx.currentTime; fade.gain.cancelScheduledValues(t); fade.gain.setValueAtTime(0, t); fade.gain.linearRampToValueAtTime(1, t + 1.2);
    src.start(t);
  };
  const end = () => {
    want = false; if (!src) return;
    const t = ctx.currentTime; fade.gain.cancelScheduledValues(t); fade.gain.setValueAtTime(fade.gain.value, t); fade.gain.linearRampToValueAtTime(0, t + 0.8);
    src.stop(t + 0.85); src = null;
  };
  Promise.all([load('/recap/rive/music-loop.wav'), load('/recap/rive/whoosh.wav')]).then(([m, w]) => { music = m; whoosh = w; if (want) start(); }).catch(() => {});
  return {
    start, end,
    whoosh: () => { if (!whoosh || isMuted()) return; const s = ctx.createBufferSource(); s.buffer = whoosh; s.connect(out); s.start(); },
    mute: (m) => out.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.01),
    unlock: () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); },
    close: () => { try { ctx.close(); } catch { /* closed */ } },
  };
}

const DPR = () => Math.min(window.devicePixelRatio || 1, 2); // a phone's 3x is 2.25x the pixels for no visible gain: 2x keeps swipes smooth
const clamp = (v) => Math.max(-1, Math.min(1, v));
const gravity = (beta, gamma) => { const b = beta * Math.PI / 180; const c = gamma * Math.PI / 180; return [Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)]; };

// ?fps in the address: a frame meter on the phone itself (frames a second, the worst frame of the last 5 s, and frames
// over 20 ms since the recap opened), since this Mac cannot run Safari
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

export default function RiveGame({ onClose }) {
  const canvas = useRef(null);
  const vm = useRef(null);
  useEffect(() => {
    const r = new Rive({
      src: '/recap/rive/year-in-slice.riv', canvas: canvas.current, artboard: 'Experience', stateMachines: 'Experience', autoplay: true, autoBind: false,
      layout: new Layout({ fit: Fit.Cover, alignment: Alignment.Center }),
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas(DPR());
        const vmi = r.viewModelByName('Recap')?.instanceByName('Recap');
        if (!vmi) return;
        r.bindViewModelInstance(vmi); vm.current = vmi;
        // the file stays silent here (see the top); the page follows its events
        const m = vmi.boolean('muted'); if (m) m.value = true;
        const sm = vmi.boolean('scriptMusic'); if (sm) sm.value = false;
        vmi.trigger('cardChanged')?.on(() => sound?.whoosh());
        let was = vmi.enum('stage')?.value;
        vmi.enum('stage')?.on(() => {
          const now = vmi.enum('stage').value;
          if (now === 'lastPage' && (was === 'cards' || was === 'box' || was === 'intro')) sound?.end();
          if (now === 'intro' && was !== 'intro') sound?.start(); // Replay
          was = now;
        });
      },
    });
    const fit = () => r.resizeDrawingSurfaceToCanvas(DPR());
    // the speaker at the top right (the card pack's, same saved choice) mutes the page's sound
    const sound = webSound();
    sound?.unlock();
    const offMute = subscribeMuted((m) => sound?.mute(m));
    const unlock = () => sound?.unlock(); // a phone's browser lets sound start only from a touch
    window.addEventListener('pointerdown', unlock, true);
    // tilt as the card pack reads it (PackGame): the pose at the start is flat; full lean at 18 degrees sideways, 12 forward
    let zero = null; let settle = 0;
    const tilt = (x, y) => { const v = vm.current; if (!v) return; const a = v.number('tiltX'); const b = v.number('tiltY'); if (a) a.value = clamp(x); if (b) b.value = clamp(y); };
    const reset = () => { zero = null; tilt(0, 0); };
    const on = (e) => {
      if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma) || document.hidden) return;
      const g = gravity(e.beta, e.gamma); const now = performance.now();
      if (!zero) settle = now + 300;
      if (!zero || now < settle) { zero = g; tilt(0, 0); return; }
      const [side, fore] = leanFrom(zero, g);
      tilt(side * 55 / 18, -fore * 21 / 12);
    };
    const visible = () => { if (!document.hidden) reset(); };
    window.addEventListener('resize', fit);
    window.addEventListener('deviceorientation', on);
    document.addEventListener('visibilitychange', visible);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('deviceorientation', on);
      document.removeEventListener('visibilitychange', visible);
      offMute();
      window.removeEventListener('pointerdown', unlock, true);
      sound?.close();
      vm.current = null;
      r.cleanup();
    };
  }, []);
  // the app's back button: an open card goes back to the grid first, otherwise the recap closes
  const back = () => { const v = vm.current; if (v && v.enum('stage')?.value === 'picked') v.trigger('putBack')?.trigger(); else onClose(); };
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#090B0C', overflow: 'hidden' }}>
      <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />
      <button type="button" aria-label="Close" onClick={back} style={{ position: 'absolute', left: 12, top: 'calc(var(--status-reserve, 54px) + 8px)', width: 48, height: 48, display: 'grid', placeItems: 'center', border: 'none', background: 'none', color: '#FFFFFF', cursor: 'pointer', padding: 0 }}><CloseGlyph /></button>
      {SHOW_FPS ? <FrameMeter /> : null}
      <MuteButton style={{ position: 'absolute', right: 12, top: 'calc(var(--status-reserve, 54px) + 8px)', color: '#FFFFFF' }} />
    </div>
  );
}
