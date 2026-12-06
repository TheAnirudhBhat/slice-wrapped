// The quiz's insight pages: one small moving picture per insight, so no two pages are alike.
// Each is built from plain shapes, slice's own icons and art (public/assets), and two gradients from the
// DLS palette: warm (V-500 → Orange-400, like slice's sparkle) and cool (V-500 → Blue-500, the brand pair).
// Every picture plays once when its page opens and then rests. Reduced motion shows the finished picture.
import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SURFACE, TEXT_PRIMARY, TEXT_TERTIARY, OUTLINE_SUBTLE, V_500, V_50, WHITE } from '../../tokens.js';

const WARM = [V_500, '#FF9F3D']; const COOL = [V_500, '#2B6ACF'];
const mix = ([a, b], p) => `color-mix(in srgb, ${b} ${Math.round(p * 100)}%, ${a})`; // a colour p of the way along a pair
const grad = ([a, b], deg = 135) => `linear-gradient(${deg}deg, ${a}, ${b})`;
const OUT = [0.22, 1, 0.36, 1]; const POP = [0.34, 1.56, 0.64, 1]; // slice's default ease, and spring-soft for a one-shot pop
const type = (size, line, color = TEXT_PRIMARY) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: 500, fontSize: size, lineHeight: `${line}px`, color });
const CSS = '.qi-day{width:8px;height:8px;border-radius:4px;background:var(--v-50)}.qi-day.on{background:var(--c);animation:qi-day 0.4s both}@keyframes qi-day{from{background:var(--v-50)}}@media (prefers-reduced-motion:reduce){.qi-day.on{animation:none}}';

// a counter for the pictures that tick: n goes 1, 2, 3… every `ms` up to `last`
function useTicks(last, ms) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? last : 0);
  useEffect(() => {
    if (reduce) return undefined;
    let i = 0; const id = setInterval(() => { i += 1; setN(i); if (i >= last) clearInterval(id); }, ms);
    return () => clearInterval(id);
  }, [reduce, last, ms]);
  return n;
}

// 1,284 payments on 318 days: the year as 365 dots, and the days you paid on light up in a sweep
function Year() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(25, 8px)', gap: 4 }}>
      {Array.from({ length: 365 }, (_, i) => <span key={i} className={(i * 7919) % 365 >= 47 ? 'qi-day on' : 'qi-day'} style={{ '--c': mix(COOL, (i % 25) / 24), animationDelay: `${0.2 + i * 0.003}s` }} />)}
    </div>
  );
}

// 500 monies in one go: three reels spin and lock left to right, then a sparkle lands
function Reels({ value }) {
  const lock = (i) => 8 + 4 * i;
  const n = useTicks(lock(value.length - 1) + 1, 70);
  return (
    <div style={{ position: 'relative', display: 'flex', gap: 8 }}>
      {[...value].map((d, i) => <span key={i} style={{ ...type(56, 96, V_500), width: 72, height: 96, borderRadius: 16, background: SURFACE, border: `1px solid ${OUTLINE_SUBTLE}`, boxShadow: '0px 4px 24px 0px rgba(0,0,0,0.08)', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{n >= lock(i) ? d : (n + i * 3) % 10}</span>)}
      {n > lock(value.length - 1) && <motion.img src="/assets/fire_sparkle.png" alt="" initial={{ opacity: 0, scale: 0.6, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.5, ease: POP }} style={{ position: 'absolute', right: -30, top: -30, width: 56, height: 56 }} />}
    </div>
  );
}

// ₹6,940 in interest: coins drop onto five stacks
function Coins() {
  let i = 0;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 132 }}>
      {[3, 5, 8, 6, 4].map((tall, c) => (
        <div key={c} style={{ display: 'flex', flexDirection: 'column-reverse', gap: 2 }}>
          {Array.from({ length: tall }, (_, r) => { i += 1; return <motion.span key={r} initial={{ opacity: 0, y: -28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: OUT, delay: 0.1 + i * 0.04 }} style={{ width: 44, height: 14, borderRadius: 7, background: grad(WARM, 90), boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.12)' }} />; })}
        </div>
      ))}
    </div>
  );
}

// top 1% of Third Wave fans: a hundred dots, and the one that is you
function OneInHundred() {
  const me = 26;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 14px)', gap: 8 }}>
      {Array.from({ length: 100 }, (_, i) => (i === me ? (
        <span key={i} style={{ position: 'relative', width: 14, height: 14 }}>
          <motion.span initial={{ opacity: 0, scale: 1 }} animate={{ opacity: [0, 0.6, 0], scale: [1, 2.4, 3.6] }} transition={{ duration: 0.9, ease: OUT, delay: 1 }} style={{ position: 'absolute', inset: 0, borderRadius: 7, border: `2px solid ${V_500}` }} />
          <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1.5 }} transition={{ duration: 0.5, ease: POP, delay: 0.9 }} style={{ position: 'absolute', inset: 0, borderRadius: 7, background: grad(WARM) }} />
        </span>
      ) : <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.1 + ((i % 10) + Math.floor(i / 10)) * 0.03 }} style={{ width: 14, height: 14, borderRadius: 7, background: V_50 }} />))}
    </div>
  );
}

// 14 sparks caught: slice's spark bolt, fourteen times, one after the other
function Sparks() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 38px)', gap: '16px 8px' }}>
      {Array.from({ length: 14 }, (_, i) => <motion.span key={i} initial={{ opacity: 0, scale: 0.9, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.4, ease: POP, delay: 0.15 + i * 0.07 }} style={{ width: 38, height: 38, background: mix(WARM, i / 13), WebkitMask: 'url(/assets/icon_spark.svg) center / contain no-repeat', mask: 'url(/assets/icon_spark.svg) center / contain no-repeat' }} />)}
    </div>
  );
}

// "Out of office": a departures board. Each letter flips through the alphabet and settles, left to right.
function Flap({ value }) {
  const lock = (j) => 6 + j * 2;
  const n = useTicks(lock(value.length), 60);
  let j = -1;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      {value.split(' ').reduce((rows, word) => { const last = rows[rows.length - 1]; if (last && (last + word).length < 8) rows[rows.length - 1] = `${last} ${word}`; else rows.push(word); return rows; }, []).map((row) => (
        <div key={row} style={{ display: 'flex', gap: 4 }}>
          {[...row].map((ch, k) => {
            if (ch === ' ') return <span key={k} style={{ width: 12 }} />;
            j += 1; const set = n >= lock(j); const base = ch === ch.toUpperCase() ? 65 : 97;
            return <span key={k} style={{ ...type(28, 48, set ? TEXT_PRIMARY : TEXT_TERTIARY), width: 34, height: 48, borderRadius: 8, background: V_50, textAlign: 'center' }}>{set ? ch : String.fromCharCode(base + ((n * 7 + j * 13) % 26))}</span>;
          })}
        </div>
      ))}
    </div>
  );
}

// a 41-day streak: one bar a day, filling from the first day to the last
function Streak({ days, from, to }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 2 }}>
        {Array.from({ length: days }, (_, i) => (
          <span key={i} style={{ width: 5, height: 72, borderRadius: 3, background: V_50, overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
            <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.3, ease: OUT, delay: 0.15 + i * 0.03 }} style={{ width: '100%', height: '100%', background: mix(WARM, i / (days - 1)), transformOrigin: '50% 100%' }} />
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ ...type(12, 16, TEXT_TERTIARY), fontWeight: 400 }}>{from}</span>
        <span style={{ ...type(12, 16, TEXT_TERTIARY), fontWeight: 400 }}>{to}</span>
      </div>
    </div>
  );
}

// your #1 person: rupees fly to him, and he takes a small bow
function Person() {
  return (
    <div style={{ position: 'relative', width: 132, height: 150 }}>
      {[0, 1, 2, 3, 4].map((i) => <motion.span key={i} initial={{ opacity: 0, x: -130, y: (i % 2 ? -1 : 1) * 14 }} animate={{ opacity: [0, 1, 1, 0], x: 0, y: 0 }} transition={{ duration: 0.7, ease: OUT, delay: 0.2 + i * 0.22 }} style={{ ...type(14, 28, WHITE), position: 'absolute', left: 52, top: 50, width: 28, height: 28, borderRadius: 14, background: grad(WARM), textAlign: 'center' }}>₹</motion.span>)}
      <motion.img src="/assets/leaderboard_aman.png" alt="" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: [0.95, 1, 1, 1.06, 1] }} transition={{ opacity: { duration: 0.3 }, scale: { duration: 1.8, times: [0, 0.15, 0.75, 0.88, 1], ease: 'easeOut' } }} style={{ position: 'relative', display: 'block', width: 132 }} />
    </div>
  );
}

// which picture each stop gets (by its `look` in data.js), and whether the picture already shows the value
const PICTURES = {
  guide: () => <Year />,
  arcade: (stop) => <Reels value={stop.number} />,
  bank: () => <Coins />,
  cafe: () => <OneInHundred />,
  shop: () => <Sparks />,
  traveller: (stop) => <Flap value={stop.number} />,
  runner: () => <Streak days={41} from="9 Sep" to="19 Oct" />,
  rahul: () => <Person />,
};
export const SHOWS_VALUE = { arcade: true, traveller: true }; // their page does not repeat the number under the picture
export const UNIT = { cafe: ' visits', rahul: ' times' }; // a bare count that needs saying what it counts

// the picture for a stop, on a soft brand glow that blooms in behind it
export function InsightPicture({ stop }) {
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'grid', placeItems: 'center' }}>
      <style>{CSS}</style>
      <motion.span aria-hidden="true" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: OUT }} style={{ position: 'absolute', width: 300, height: 300, borderRadius: 150, background: `radial-gradient(closest-side, color-mix(in srgb, ${V_500} 14%, transparent), transparent)` }} />
      <div aria-hidden="true" style={{ position: 'relative' }}>{PICTURES[stop.look](stop)}</div>
    </div>
  );
}
