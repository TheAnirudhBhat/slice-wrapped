// slice wrapped 2026 as a card pack: the year in eight cards. You slide a finger across
// the top of the foil pack and the top tears off under it; the cards rise out of the open
// pack, and you flip them one after the other. A flipped card sits bottom-right and takes
// most of the screen; its insight is a sentence top-left with the data point under it.
// Cards carry no text.
// The foil is not on a timer: its colours and glare follow how the card is turned (the
// flip, your finger, the phone's tilt).
// Art: public/recap/cards (generated: a foil pack and eight card illustrations).
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { MAGENTA } from './art.js';
import { WHITE } from '../../tokens.js';
import AppBar from '../../components/AppBar.jsx';

// One person's year. Every value is made up, and matches STOPS in data.js so the town, the
// quiz and the pack tell the same year. In the real thing this is the user's data.
const YEAR = {
  busy: { payments: '1,284', days: 318 },
  regular: { brand: 'Third Wave', count: 214 },
  bestie: { name: 'Rahul', count: 86 },
  streak: { days: 41, from: '9 Sep', to: '19 Oct' },
  interest: { amount: '₹6,940', rides: 17 },
  catch: { sparks: 14, cashback: '₹1,120', best: 'Myntra' },
  lucky: { monies: 500, day: '14 March' },
  vibe: { mood: 'Out of office', line: 'Your auto-reply worked harder than you did this year, and it shows.' }, // the line belongs to the mood
};
// The set. A card is a kind of insight, not a brand or a number, so the same eight cards
// work for anyone: the art says the kind (a crown for your top brand, whichever brand it
// is), and the words beside it carry the person's own brand, name and number.
// say: a full sentence about the person, teasing the habit. data: the stat under it.
// glow: the light behind the card.
const CARDS = [
  { id: 'busy', kind: 'how much you paid', say: (y) => `You paid ${y.payments} times this year. Your thumb might want a day off, maybe two.`, data: (y) => `On ${y.days} days of 2026`, glow: '#C13BE0' },
  { id: 'regular', kind: 'your top brand', say: (y) => `You went to ${y.brand} so often they might name something after you.`, data: (y) => `${y.count} visits. Top 1% of their fans on slice`, glow: '#D9418F' },
  { id: 'bestie', kind: 'your top person', say: (y) => `${y.name} might owe you a thank-you card, and honestly a dinner too.`, data: (y) => `${y.count} payments to ${y.name}, your #1 person`, glow: '#E0569B' },
  { id: 'streak', kind: 'your streak', say: (y) => `${y.days} days in a row without missing one. You might be more loyal than you think.`, data: (y) => `Longest streak: ${y.from} to ${y.to}`, glow: '#7A3BFF' },
  { id: 'interest', kind: 'interest earned', say: () => 'Your money kept working all year while you slept in on Sundays.', data: (y) => `${y.amount} in interest. That is ${y.rides} Rapido rides`, glow: '#3D5BFF' },
  { id: 'catch', kind: 'sparks and cashback', say: () => 'Full price might be a little scared of you by now.', data: (y) => `${y.sparks} sparks caught, ${y.cashback} back. Best one: ${y.best}`, glow: '#B03BFF' },
  { id: 'lucky', kind: 'monies won', say: (y) => `${y.day} owes you an explanation. Some days just go your way.`, data: (y) => `${y.monies} monies won in one go on fire`, glow: '#D30AD7' },
  { id: 'vibe', kind: 'your mood', say: (y) => y.line, data: (y) => `Your mood for 2026: ${y.mood}`, glow: '#6A7BFF' },
];
const N = CARDS.length;
const MID = (N - 1) / 2;
const CARD_W = 246; const CARD_H = 328; // 3:4, the art's shape
const PACK_W = 330; const PACK_H = 440; // the pack image's box; the pack itself is the middle of it
const PACK_L = 56; const PACK_R = 274; const SPAN = PACK_R - PACK_L; // the pack's left and right edge inside the box
const TEAR_Y = 70; // where the top comes off, px down the box: under the crimp, above the S guy
const PACK_DY = 10; // the box sits a little below the middle of the screen
const FONT = 'Rubik, sans-serif';
const text = (size, line, weight, color) => ({ margin: 0, fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const SOFT = 'rgba(255,255,255,0.7)';
const MOVE = { type: 'spring', stiffness: 170, damping: 20 }; // a little overshoot, so cards land rather than stop
const fill = { position: 'absolute', inset: 0 };
const MOUTH = { position: 'absolute', left: '50%', top: '50%', width: SPAN - 8, marginLeft: -(SPAN - 8) / 2, pointerEvents: 'none' }; // a band as wide as the pack's opening
const clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));

// Where card i sits once the pack is open, measured from the centre of the screen.
// step: the card in play. flipped: is it face up. step === N: the pack is done.
export function poseOf(i, step, flipped) {
  if (step === N) { const col = i % 4; const row = Math.floor(i / 4); return { x: (col - 1.5) * 88, y: -30 + row * 124, scale: 0.33, rotate: (col - 1.5) * 2, rotateY: 180, opacity: 1, zIndex: i }; } // the collection: two rows of four
  if (i < step) return { x: 440, y: 150, scale: 1.3, rotate: 20, rotateY: 180, opacity: 0, zIndex: 0 }; // seen: off to the right
  if (i === step && flipped) return { x: 52, y: 150, scale: 1.3, rotate: 5, rotateY: 180, opacity: 1, zIndex: 20 }; // face up, bottom-right
  const k = i - step; // place in the deck, 0 on top
  if (step === 0 && !flipped) return { x: k * 5, y: 30 - k * 3, scale: 1, rotate: k * 2.5, rotateY: 0, opacity: 1, zIndex: N - k }; // fresh out of the pack
  return { x: -150 + k * 2.5, y: 290, scale: 0.36, rotate: k * 1.5 - 4, rotateY: 0, opacity: 1, zIndex: N - k }; // the deck, bottom-left
}
// Leaving the pack. The cards stay one size (small enough to fit its mouth) and go straight
// up its axis: a short peek against the foil, a beat, then the pull. The top card leads and
// each one under it trails a little and sits a hair lower and to the side, so the stack has
// edges. They only grow and fan once the pack has slid off them (phase 'open').
const IN_PACK = { x: 0, y: -9, scale: 0.74, rotate: 0, opacity: 1 }; // top edge just under the cut
const emerge = (i) => ({ x: i * 1.5, y: [-9, -45, -45, -120 + i * 2.5], scale: 0.74, rotate: 0, rotateY: 0, opacity: 1, zIndex: N - i });
const PULL = (i) => ({ y: { duration: 0.8, times: [0, 0.3, 0.42, 1], ease: ['easeOut', 'linear', 'easeInOut'], delay: i * 0.035 }, default: { duration: 0.2 } });
const PACK_OFF = { duration: 0.42, ease: 'easeIn' }; // the pack sliding down off the cards

// The pack photo has a black background. Clear it (everything dark that is joined to the
// edge), so the pack is a real cut-out and cards can rise from behind it.
// ponytail: a plain flood fill at one threshold; swap for a PNG with alpha if the art is redrawn.
let packArt;
function loadPack() {
  packArt ||= new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const W = img.width; const H = img.height;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, W, H); const p = d.data;
      const seen = new Uint8Array(W * H); const stack = [];
      const push = (i) => { if (!seen[i] && p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] < 60) { seen[i] = 1; stack.push(i); } };
      for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
      while (stack.length) { const i = stack.pop(); const x = i % W; p[i * 4 + 3] = 0; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < W * (H - 1)) push(i + W); }
      ctx.putImageData(d, 0, 0); ok(c.toDataURL('image/png'));
    };
    img.onerror = () => fail(new Error('recap art missing: /recap/cards/pack.jpg'));
    img.src = '/recap/cards/pack.jpg';
  });
  return packArt;
}

// Foil. holo: bands of slice's own hues. glare: one bar of light. Neither moves by itself:
// each takes its position from a motion value.
const HOLO = { ...fill, background: 'repeating-linear-gradient(115deg,#ff2bea 0%,#8a5cff 10%,#27c8ff 20%,#ffd1fb 30%,#ff2bea 40%)', backgroundSize: '300% 300%', mixBlendMode: 'color-dodge' };
const GLARE = { ...fill, background: 'linear-gradient(105deg,transparent 38%,rgba(255,255,255,0.75) 50%,transparent 62%)', backgroundSize: '230% 100%', mixBlendMode: 'screen' };

// One card. turn: the flip (0 face down, 180 face up) on a spring. tilt: the lean from your
// finger or the phone, only for the card in play. The foil reads the sum of the two.
function Card({ card, pose, move, tilt, active }) {
  const { zIndex, rotateY, ...place } = pose;
  const turn = useSpring(rotateY, { stiffness: 120, damping: 15 });
  const on = useMotionValue(0);
  useEffect(() => { turn.set(rotateY); }, [turn, rotateY]);
  useEffect(() => { on.set(active ? 1 : 0); }, [on, active]);
  const rotY = useTransform([turn, tilt.y, on], ([t, lean, o]) => t + lean * o);
  const rotX = useTransform([tilt.x, on], ([lean, o]) => lean * o);
  const holoAt = useTransform([rotY, rotX], ([a, b]) => `${50 + (a - 180) * 2.2}% ${50 + b * 3}%`);
  const holoUp = useTransform([rotY, rotX], ([a, b]) => Math.min(0.5, 0.2 + (Math.abs(a - 180) + Math.abs(b)) * 0.015)); // brighter the more it is turned, never enough to wash the art out
  const glareFace = useTransform(rotY, (a) => `${100 + (a - 180) * 5}% 0`); // crosses the face as it lands, and when you lean it left
  const glareBack = useTransform(rotY, (a) => `${-a * 5}% 0`);
  const side = { ...fill, borderRadius: 16, overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
  return (
    <motion.div initial={IN_PACK} animate={place} transition={move} style={{ position: 'absolute', left: '50%', top: '50%', width: CARD_W, height: CARD_H, marginLeft: -CARD_W / 2, marginTop: -CARD_H / 2, zIndex, transformStyle: 'preserve-3d' }}>
      <motion.div style={{ ...fill, rotateY: rotY, rotateX: rotX, transformStyle: 'preserve-3d' }}>
        <div style={{ ...side, background: MAGENTA, display: 'grid', placeItems: 'center', boxShadow: '0 12px 28px rgba(0,0,0,0.45)' }}>
          <motion.div style={{ ...HOLO, opacity: 0.4, backgroundPosition: holoAt }} />
          <motion.div style={{ ...GLARE, backgroundPosition: glareBack }} />
          <div style={{ ...fill, margin: 10, borderRadius: 10, boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.4)' }} />
          <span style={{ ...text(28, 32, 500, WHITE), position: 'relative' }}>slice</span>
        </div>
        <div style={{ ...side, transform: 'rotateY(180deg)', background: '#1A0B33', boxShadow: '0 18px 44px rgba(0,0,0,0.55)' }}>
          <img src={`/recap/cards/${card.id}.jpg`} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%', objectFit: 'cover' }} />
          <motion.div style={{ ...HOLO, opacity: holoUp, backgroundPosition: holoAt }} />
          <motion.div style={{ ...GLARE, backgroundPosition: glareFace }} />
          <div style={{ ...fill, borderRadius: 16, boxShadow: 'inset 0 0 0 5px rgba(255,255,255,0.28), inset 0 0 0 6px rgba(0,0,0,0.25)' }} />
        </div>
      </motion.div>
    </motion.div>
  );
}

// The pack. tear: how far your finger has pulled the top across, px, signed by direction.
// The top hinges up from the side you started on, light comes out of the cut behind your
// finger, and once it is off (off) it flies the way you were going and falls.
// Left alone, the pack sways a little and its glare follows the sway.
function Pack({ art, calm, tear, dir, off }) {
  const sway = useMotionValue(0);
  useEffect(() => {
    if (calm || off || dir) return undefined;
    let raf; const t0 = performance.now();
    const tick = (t) => { sway.set(Math.sin((t - t0) / 900) * 6); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [calm, off, dir, sway]);
  const glareAt = useTransform([sway, tear], ([a, t]) => `${50 + a * 9 - (t / SPAN) * 70}% 0`);
  const lift = useTransform(tear, (t) => (t / SPAN) * 26); // degrees: the end you started from lifts
  const rise = useTransform(tear, (t) => -Math.abs(t / SPAN) * 8);
  const cutW = useTransform(tear, (t) => Math.abs(t));
  const cutX = useTransform(tear, (t) => (t >= 0 ? PACK_L : PACK_R + t));
  const cutOn = useTransform(tear, (t) => Math.min(1, Math.abs(t) / 24));
  const skin = { ...fill, backgroundImage: `url(${art})`, backgroundSize: '100% 100%' };
  const mask = { WebkitMaskImage: `url(${art})`, maskImage: `url(${art})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' };
  const top = `inset(0 0 ${PACK_H - TEAR_Y}px 0)`; const rest = `inset(${TEAR_Y}px 0 0 0)`;
  const d = dir || 1;
  return (
    <motion.div exit={{ y: 640, transition: calm ? { duration: 0 } : PACK_OFF }} style={{ position: 'absolute', left: '50%', top: '50%', width: PACK_W, height: PACK_H, marginLeft: -PACK_W / 2, marginTop: -PACK_H / 2 + PACK_DY, zIndex: 5, perspective: 900, pointerEvents: 'none' }}>
      <motion.div animate={off && !calm ? { scaleX: [1, 1.035, 1.01], scaleY: [1, 0.985, 1] } : {}} transition={{ duration: 0.8, times: [0, 0.35, 1] }} style={{ ...fill, rotateY: sway, filter: `drop-shadow(0 24px 40px rgba(0,0,0,0.6)) drop-shadow(0 0 40px ${MAGENTA}55)` }}>
        <div style={{ ...skin, clipPath: rest }} />
        <motion.div style={{ ...GLARE, ...mask, clipPath: rest, backgroundPosition: glareAt }} />
        <motion.div style={{ position: 'absolute', top: TEAR_Y - 2, height: 4, borderRadius: 2, left: cutX, width: cutW, opacity: off ? 0 : cutOn, background: WHITE, boxShadow: `0 0 14px 4px ${WHITE}, 0 0 40px 12px ${MAGENTA}` }} />
        <motion.div initial={false} animate={off ? { x: [0, d * 60, d * 150], y: [0, -40, 560], rotate: [0, d * 14, d * 50], opacity: [1, 1, 0] } : { x: 0, y: 0, rotate: 0, opacity: 1 }} transition={off ? { duration: 0.85, times: [0, 0.22, 1], ease: ['easeOut', 'easeIn'] } : { duration: 0 }} style={fill}>
          <motion.div style={{ ...fill, rotate: lift, y: rise, transformOrigin: `${d > 0 ? PACK_R : PACK_L}px ${TEAR_Y}px` }}>
            <div style={{ ...skin, clipPath: top }} />
            <motion.div style={{ ...GLARE, ...mask, clipPath: top, backgroundPosition: glareAt }} />
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

// The official close glyph, masked so it takes the bar's colour (same as the Profile screen's).
const CloseGlyph = () => (
  <div aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}>
    <div style={{ width: 14, height: 14, backgroundColor: 'currentColor', WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} />
  </div>
);

// Sparks from the cut as the top comes off.
function Sparks() {
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', marginTop: -PACK_H / 2 + PACK_DY + TEAR_Y, pointerEvents: 'none', zIndex: 6 }}>
      {Array.from({ length: 14 }, (_, k) => {
        const a = Math.PI + (k / 13) * Math.PI; const r = 90 + (k % 3) * 50; // a fan upwards
        return <motion.span key={k} initial={{ x: (k - 6.5) * 14, y: 0, opacity: 1, scale: 1 }} animate={{ x: (k - 6.5) * 14 + Math.cos(a) * r, y: Math.sin(a) * r, opacity: 0, scale: 0.3 }} transition={{ duration: 0.6 + (k % 4) * 0.1, ease: 'easeOut' }} style={{ position: 'absolute', left: -3, top: -3, width: 6, height: 6, borderRadius: '50%', background: k % 2 ? WHITE : '#FF9CF9', boxShadow: `0 0 10px ${MAGENTA}` }} />;
      })}
    </div>
  );
}

export default function PackGame({ onClose }) {
  const calm = useReducedMotion();
  const stage = useRef(null);
  const [art, setArt] = useState(null);
  const [phase, setPhase] = useState('sealed'); // sealed → cut (top off, cards pulled out) → clear (the pack slides off them) → open
  const [dir, setDir] = useState(0); // which way the top is being pulled: -1, 0 (not yet), 1
  const [step, setStep] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const press = useRef(null);
  const tear = useMotionValue(0);
  const rawX = useMotionValue(0); const rawY = useMotionValue(0);
  const tilt = { x: useSpring(rawX, { stiffness: 220, damping: 18 }), y: useSpring(rawY, { stiffness: 220, damping: 18 }) };
  useEffect(() => { loadPack().then(setArt, () => setArt('/recap/cards/pack.jpg')); }, []);
  // this screen is dark: ask the app for light status-bar icons while it is up (App.jsx listens)
  useEffect(() => {
    const ask = (detail) => window.dispatchEvent(new CustomEvent('status-surface', { detail }));
    ask('dark');
    return () => ask(null);
  }, []);

  const sealed = phase === 'sealed'; const open = phase === 'open';
  const done = open && step === N; const last = step === N - 1;
  const fresh = open && step === 0 && !flipped; // the cards have just come out
  const shown = open && !done && flipped ? CARDS[step] : null;
  const hint = !flipped ? 'Tap to flip' : last ? 'Tap to finish' : 'Tap for the next card';

  // a point on the screen → px inside the stage (the proto scales the phone to fit)
  const local = (e) => { const el = stage.current; const r = el.getBoundingClientRect(); const k = el.offsetWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };

  // the top is off: d is the way it was pulled
  const detach = (d) => {
    press.current = null;
    navigator.vibrate?.(30);
    // iOS only hands out tilt after a touch asks for it; this is that touch
    try { window.DeviceOrientationEvent?.requestPermission?.().catch(() => {}); } catch { /* not iOS */ }
    tear.set(d * SPAN);
    setPhase(calm ? 'open' : 'cut');
    if (!calm) { setTimeout(() => setPhase('clear'), 880); setTimeout(() => setPhase('open'), 1220); }
  };
  // one tap does the next thing: flip the top card, or put it away and flip the next
  const next = () => { navigator.vibrate?.(10); if (!flipped) setFlipped(true); else if (last) { setStep(N); setFlipped(false); } else setStep(step + 1); };
  const again = () => { tear.set(0); setDir(0); setPhase('sealed'); setStep(0); setFlipped(false); };

  const down = (e) => {
    if (!sealed && !open) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* no such pointer: the drag still works while it stays over the stage */ }
    press.current = { from: local(e), moved: false };
  };
  const drag = (e) => {
    if (!press.current) return;
    const p = local(e); const { from } = press.current; const dx = p[0] - from[0];
    if (Math.hypot(dx, p[1] - from[1]) > 8) press.current.moved = true;
    if (sealed) {
      let d = dir;
      if (!d && Math.abs(dx) > 8) { d = Math.sign(dx); setDir(d); }
      if (!d) return;
      const pulled = dx * d > 0 ? clamp(dx, SPAN) : 0; // only the way you started
      tear.set(pulled);
      if (Math.abs(pulled) >= SPAN * 0.85) detach(d);
    } else if (shown) { rawY.set(clamp(dx / 5, 22)); rawX.set(clamp(-(p[1] - from[1]) / 7, 14)); }
  };
  const up = () => {
    if (!press.current) return;
    const { moved } = press.current; press.current = null;
    rawX.set(0); rawY.set(0);
    if (sealed) {
      const pulled = tear.get();
      if (Math.abs(pulled) >= SPAN * 0.5) detach(Math.sign(pulled)); // far enough: it finishes tearing
      else animate(tear, 0, { type: 'spring', stiffness: 400, damping: 28 }).then(() => setDir(0)); // not far enough: it closes again
    } else if (open && !done && !moved) next();
  };
  // the phone's own tilt leans the card in play, when no finger is on it
  useEffect(() => {
    const lean = (e) => { if (press.current || e.gamma == null) return; rawY.set(clamp(e.gamma / 2, 18)); rawX.set(clamp(-(e.beta - 45) / 4, 12)); };
    window.addEventListener('deviceorientation', lean);
    return () => window.removeEventListener('deviceorientation', lean);
  }, [rawX, rawY]);
  useEffect(() => { if (import.meta.env.DEV) window.__pack = { phase, step, flipped }; }, [phase, step, flipped]);

  const tearByKey = () => { setDir(1); animate(tear, SPAN * 0.9, { duration: calm ? 0 : 0.4, ease: 'easeIn' }).then(() => detach(1)); };
  const onKey = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (sealed) tearByKey(); else if (open) next(); };

  return (
    <div ref={stage} style={{ ...NO_SELECT, position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'radial-gradient(80% 50% at 50% 55%, #2A0B3A 0%, #000 70%)', fontFamily: FONT }}>
      {/* light in the colour of the card that is face up */}
      <motion.div animate={{ backgroundColor: shown ? shown.glow : '#2A0B3A', opacity: shown ? 0.55 : 0 }} transition={{ duration: 0.5 }} style={{ position: 'absolute', right: -90, bottom: 40, width: 440, height: 440, borderRadius: '50%', filter: 'blur(70px)' }} />

      {/* the words: top-left */}
      <div style={{ position: 'absolute', top: 'calc(var(--status-reserve, 54px) + 64px)', left: 24, right: 24 }}>
        <AnimatePresence mode="wait">
          <motion.div key={!open ? 'sealed' : done ? 'done' : shown ? shown.id : 'deck'} initial={{ opacity: 0, y: calm ? 0 : 12, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(6px)' }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            {!open && <><h1 style={text(28, 36, 500, WHITE)}>Your 2026, in {N} cards</h1><p style={{ ...text(16, 24, 400, SOFT), marginTop: 8 }}>Your pack for the year is here.</p></>}
            {shown && <><h1 style={{ ...text(24, 32, 500, WHITE), letterSpacing: '0.48px' }}>{shown.say(YEAR[shown.id])}</h1><p style={{ ...text(16, 24, 400, SOFT), marginTop: 8 }}>{shown.data(YEAR[shown.id])}</p></>}
            {done && <><h1 style={text(28, 36, 500, WHITE)}>That&apos;s your 2026.</h1><p style={{ ...text(16, 24, 400, SOFT), marginTop: 8 }}>{N} cards in your collection.</p></>}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* inside the pack: the back foil's edge, seen just above the cut, behind the cards */}
      <AnimatePresence>
        {phase === 'cut' && <motion.div key="back" exit={{ y: 640, transition: PACK_OFF }} style={{ ...MOUTH, height: 8, marginTop: -PACK_H / 2 + PACK_DY + TEAR_Y - 7, borderRadius: '4px 4px 0 0', background: 'linear-gradient(#7A0A8E, #3A0546)' }} />}
      </AnimatePresence>

      {/* the cards: they are pulled up out of the open pack, then fan out */}
      {!sealed && (
        <div style={{ ...fill, perspective: 1100, pointerEvents: 'none' }}>
          {CARDS.map((card, i) => {
            const pose = open ? poseOf(i, step, flipped) : emerge(i);
            const move = calm ? { duration: 0 } : !open ? PULL(i) : { ...MOVE, delay: fresh || done ? (N - 1 - i) * 0.03 : 0 };
            return <Card key={card.id} card={card} pose={pose} move={move} tilt={tilt} active={open && i === step && flipped} />;
          })}
        </div>
      )}

      {/* the front lip's shadow on the cards: it stays at the mouth while they slide through it */}
      <AnimatePresence>
        {phase === 'cut' && <motion.div key="lip" exit={{ y: 640, transition: PACK_OFF }} style={{ ...MOUTH, zIndex: 4, height: 30, marginTop: -PACK_H / 2 + PACK_DY + TEAR_Y - 30, background: 'linear-gradient(transparent, rgba(0,0,0,0.6))' }} />}
      </AnimatePresence>
      <AnimatePresence>{(sealed || phase === 'cut') && art && <Pack key="pack" art={art} calm={calm} tear={tear} dir={dir} off={!sealed} />}</AnimatePresence>
      {phase === 'cut' && <Sparks />}

      {/* the whole stage takes the gesture: a slide to tear the top off, then taps to flip and a drag to lean the card */}
      {!done && <div role="button" tabIndex={0} aria-label={sealed ? 'Slide across the top of the pack to open it' : hint} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={onKey} style={{ ...NO_SELECT, ...fill, zIndex: 8, cursor: sealed ? 'grab' : 'pointer', touchAction: 'none' }} />}

      {/* what to do next */}
      <div style={{ position: 'absolute', left: 24, right: 24, bottom: 32, zIndex: 9, display: 'flex', flexDirection: 'column', alignItems: !open || fresh ? 'center' : 'flex-start', gap: 4, pointerEvents: done ? 'auto' : 'none' }}>
        {sealed && <p style={text(14, 20, 400, SOFT)}>Slide across the top to open</p>}
        {open && !done && <p style={text(14, 20, 400, SOFT)}>{hint}</p>}
        {done && (
          <>
            <button type="button" onClick={onClose} style={{ ...NO_SELECT, ...text(16, 24, 500, WHITE), width: '100%', padding: '12px 24px', border: 'none', borderRadius: 100, background: MAGENTA, letterSpacing: '0.32px', cursor: 'pointer' }}>Done</button>
            <button type="button" onClick={again} style={{ ...NO_SELECT, ...text(14, 20, 400, SOFT), width: '100%', height: 44, background: 'transparent', border: 'none', cursor: 'pointer' }}>Open it again</button>
          </>
        )}
      </div>

{/* the standard app bar, see-through, with close. --text-primary: its glyph reads white on this dark screen */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9, '--text-primary': WHITE }}>
        <div style={{ height: 'var(--status-reserve, 54px)' }} />
        <AppBar variant="standard" title={null} leading={<CloseGlyph />} onBack={onClose} actions={[]} />
      </div>
    </div>
  );
}
