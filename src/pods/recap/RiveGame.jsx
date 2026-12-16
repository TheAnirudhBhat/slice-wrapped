// The year in slice as the Rive file the app ships (hand-off 5, public/recap/rive/year-in-slice.riv), picked in the
// debug panel as Version: Rive. The page does what the app does: binds the exported Recap instance, feeds the phone's
// tilt into tiltX / tiltY (gyro only, no hover), and its close button puts an open card back first (putBack).
import React, { useEffect, useRef } from 'react';
import { Rive, RuntimeLoader, Layout, Fit, Alignment } from '@rive-app/webgl2';
import wasmUrl from '@rive-app/webgl2/rive.wasm?url';
import { CloseGlyph, leanFrom } from './PackGame.jsx';
import MuteButton from './MuteButton.jsx';
import { isMuted, subscribeMuted } from './sound.js';

RuntimeLoader.setWasmUrl(wasmUrl); // the engine from this build, not a CDN

const DPR = () => Math.min(window.devicePixelRatio || 1, 2); // a phone's 3x is 2.25x the pixels for no visible gain: 2x keeps swipes smooth
const clamp = (v) => Math.max(-1, Math.min(1, v));
const gravity = (beta, gamma) => { const b = beta * Math.PI / 180; const c = gamma * Math.PI / 180; return [Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)]; };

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
        if (vmi) { r.bindViewModelInstance(vmi); vm.current = vmi; mute(isMuted()); }
      },
    });
    const fit = () => r.resizeDrawingSurfaceToCanvas(DPR());
    // the speaker at the top right (the card pack's, same saved choice) drives the file's muted, as the app's will
    const mute = (m) => { const b = vm.current?.boolean('muted'); if (b) b.value = m; };
    const offMute = subscribeMuted(mute);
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
      <MuteButton style={{ position: 'absolute', right: 12, top: 'calc(var(--status-reserve, 54px) + 8px)', color: '#FFFFFF' }} />
    </div>
  );
}
