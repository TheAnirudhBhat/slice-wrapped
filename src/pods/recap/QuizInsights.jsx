// The quiz's insight pages: the four approved slice wrapped cards, from Figma (file slice-wrapped,
// Explorations › "These versions are good"): Bloom 53:2883, Big number 53:2933, Gem 53:3002, Every visit 53:3028,
// plus their approved colour variants (Midnight blue 55:3239, Ember 55:3446 / 55:3761, Forest 55:3661).
// All Rubik: a Medium label, a Rubik Black number, a Regular line. Art and glows are the Figma exports in
// public/recap/quiz/cards. Each of the eight insights is given one card, so no two pages in a row look alike.
// Motion is the only thing added to the approved frames, and each piece plays once as the page opens.
import '@fontsource/rubik/900.css'; // Rubik Black, for the numbers
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const ART = '/recap/quiz/cards/';
const OUT = [0.22, 1, 0.36, 1]; const POP = [0.34, 1.56, 0.64, 1]; // slice's default ease, and spring-soft for a one-shot pop
const rubik = (weight, size, line, color) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: line, color });
const INK = { dark: ['#FFFFFF', 'rgba(255,255,255,0.7)'], light: ['#090B0C', 'rgba(0,0,0,0.62)'] };
const fade = (delay) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: OUT, delay } });

// The cards are drawn on Figma's 360-wide frame. Stage scales that frame to the screen's width. What is pinned
// to the top keeps its distance from the status bar (44 high in the frame); what is pinned to the bottom, from the bottom edge.
function Stage({ children }) {
  const ref = useRef(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const read = () => setS(ref.current.offsetWidth / 360);
    read();
    const ro = new ResizeObserver(read); ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const top = `(var(--status-reserve, 54px) - ${44 * s}px)`;
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {s > 0 && <div style={{ position: 'absolute', left: 0, top: `calc${top}`, width: 360, height: `calc((100% - ${top}) / ${s})`, transform: `scale(${s})`, transformOrigin: '0 0' }}>{children}</div>}
    </div>
  );
}

// A number that counts up to its value ("₹6,940", "214"). It starts at the same number of digits, so it never changes width much.
function useCount(value, on) {
  const reduce = useReducedMotion();
  const m = on && !reduce ? value.match(/^(\D*)([\d,]+)(.*)$/) : null;
  const [k, setK] = useState(m ? 0 : 1);
  useEffect(() => {
    if (!m) return undefined;
    let raf; const t0 = performance.now() + 250;
    const tick = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 1100)); setK(1 - (1 - p) ** 3); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the page opens
  }, []);
  if (!m || k === 1) return value;
  const end = Number(m[2].replace(/,/g, '')); const start = 10 ** (String(end).length - 1);
  return `${m[1]}${Math.round(start + (end - start) * k).toLocaleString('en-IN')}${m[3]}`;
}

// label, number, line: the same three lines on every card
function Copy({ card, value, sub, top, align = 'center', light }) {
  const [ink, soft] = INK[light ? 'light' : 'dark'];
  const giant = card.size >= 200; // the two-digit giants land with a pop; the rest count up
  const shown = useCount(value, !giant);
  return (
    <div style={{ position: 'absolute', left: 24, top, width: 312, display: 'flex', flexDirection: 'column', gap: 8, alignItems: align === 'left' ? 'flex-start' : 'center', textAlign: align }}>
      <motion.p {...fade(0.05)} style={{ ...rubik(500, 16, 1.3, soft), whiteSpace: 'nowrap' }}>{card.label}</motion.p>
      <motion.p initial={giant ? { opacity: 0, scale: 0.8 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: giant ? 0.6 : 0.4, ease: giant ? POP : OUT, delay: 0.2 }} style={{ ...rubik(900, card.size, 0.88, ink), letterSpacing: '-0.04em', whiteSpace: 'pre' }}>{shown}</motion.p>
      <motion.p {...fade(1)} style={{ ...rubik(400, 15, 1.35, soft), width: 312, textWrap: 'balance' }}>{sub}</motion.p>
    </div>
  );
}

// Bloom: the copy top-left, the slice card in a blossom tree rising from the bottom
function Bloom(p) {
  return (
    <>
      <motion.img src={`${ART}glow-bloom.svg`} alt="" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, ease: OUT }} style={{ position: 'absolute', left: -10, bottom: -40, width: 520, height: 520 }} />
      <motion.img src={`${ART}cardbranch.png`} alt="" initial={{ opacity: 0, y: 56 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: OUT, delay: 0.15 }} style={{ position: 'absolute', left: 70, bottom: 20, width: 300, height: 440, objectFit: 'contain' }} />
      <Copy {...p} top={112} align="left" />
    </>
  );
}

// Gem: a stone from the slice S site turning into place over its glow, the copy centred under it
function Gem(p) {
  const { glow, art, w, h } = p.card;
  return (
    <>
      <motion.img src={`${ART}${glow}`} alt="" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, ease: OUT }} style={{ position: 'absolute', left: -100, top: -20, width: 560, height: 560 }} />
      <motion.img src={`${ART}${art}`} alt="" initial={{ opacity: 0, scale: 0.86, rotate: -8, y: 16 }} animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }} transition={{ duration: 1.1, ease: OUT, delay: 0.1 }} style={{ position: 'absolute', left: (360 - w) / 2, top: 130, width: w, height: h, objectFit: 'contain' }} />
      <Copy {...p} top={400} />
    </>
  );
}

// Big number: 40px pixels flicker in above and below a giant number. [column, row] on the 9-wide grid; 1 = light accent, 2 = bold accent.
const PIXELS_TOP = [[0, 0], [1, 0], [3, 0], [6, 0], [8, 0], [0, 1], [7, 1], [8, 1], [2, 1, 1], [5, 2], [8, 2, 2]];
const PIXELS_END = [[0, 0], [2, 0], [3, 0], [7, 0], [1, 1], [4, 1], [8, 1, 2], [0, 2], [5, 2], [6, 2, 1]];
function BigNumber(p) {
  const [, , , lightHue, boldHue] = p.card.hue;
  const pixel = ([col, row, accent], i, y) => (
    <motion.span key={`${y}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: accent ? 0.9 + i * 0.05 : 0.1 + ((i * 7) % 11) * 0.06 }} style={{ position: 'absolute', left: col * 40, ...y(row), width: 40, height: 40, background: accent === 1 ? lightHue : accent === 2 ? boldHue : 'rgba(255,255,255,0.12)' }} />
  );
  return (
    <>
      {PIXELS_TOP.map((px, i) => pixel(px, i, (row) => ({ top: 100 + row * 40 })))}
      {PIXELS_END.map((px, i) => pixel(px, i, (row) => ({ bottom: 180 - row * 40 })))}
      <Copy {...p} top={259} />
    </>
  );
}

// Every visit: one dot a visit, filling in row by row, over a skyline that rises from the footer band
const SKYLINE = [40, 0, 80, 0, 40, 0, 0, 40, 0]; // how far each 40px column stands above the band
function EveryVisit(p) {
  return (
    <>
      <motion.img src={`${ART}dots.svg`} alt="" initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} transition={{ duration: 1.2, ease: 'linear', delay: 0.5 }} style={{ position: 'absolute', left: 30, top: 360, width: 300, height: 149 }} />
      {SKYLINE.map((rise, i) => rise > 0 && <motion.span key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, ease: OUT, delay: 0.2 + i * 0.05 }} style={{ position: 'absolute', left: i * 40, bottom: 84, width: 40, height: rise, background: '#D30AD7', transformOrigin: '50% 100%' }} />)}
      <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 84, background: '#D30AD7' }} />
      <Copy {...p} top={116} light />
    </>
  );
}

// Big number's three hues: gradient top, middle (at 55%), bottom, then the light and bold accent pixels
const VIOLET = ['#97009C', '#070A30', '#020102', '#FFC5F7', '#D30AD7'];
const BLUE = ['#2B6ACF', '#081325', '#020408', '#C9DBF7', '#5E8EDB'];
const EMBER = ['#C26200', '#2E1700', '#060301', '#FFD9B0', '#FF9F3D'];
const big = (hue) => `linear-gradient(to bottom, ${hue[0]}, ${hue[1]} 55%, ${hue[2]})`;

// Which card each stop gets (by its `look` in data.js). value: what to show when it is not the stop's own number.
const CARDS = {
  guide: { Card: BigNumber, bg: big(BLUE), hue: BLUE, label: 'Payments you made', size: 108, sub: 'On 318 days. Your thumb might want a day off.' },
  arcade: { Card: Gem, bg: '#0A0502', glow: 'glow-ember.svg', art: 'gem2.png', w: 240, h: 240, label: 'Your biggest fire win', size: 132, sub: 'monies in one go. 14 March owes you an explanation.' },
  bank: { Card: Bloom, bg: '#000000', label: 'Your savings bloomed into', size: 70, sub: 'Worth 17 Rapido rides.' },
  cafe: { Card: EveryVisit, bg: 'linear-gradient(to bottom, #FFFFFF, #E4E4E4)', light: true, label: 'Visits to Third Wave Coffee', size: 132, sub: 'About four a week, all year.' },
  shop: { Card: BigNumber, bg: big(VIOLET), hue: VIOLET, label: 'Sparks you caught', size: 220, sub: '₹1,120 back. Full price might be scared of you.' },
  traveller: { Card: Gem, bg: '#020805', glow: 'glow-forest.svg', art: 'toprock.png', w: 250, h: 283, label: 'Your mood for 2026', size: 56, value: 'Out of\noffice', sub: 'Your auto-reply might deserve a promotion.' },
  runner: { Card: BigNumber, bg: big(EMBER), hue: EMBER, label: 'Your longest payment streak', size: 220, value: '41', sub: 'days in a row. 9 Sep to 19 Oct.' },
  rahul: { Card: Gem, bg: '#000000', glow: 'glow-gem.svg', art: 'gem1.png', w: 240, h: 240, label: 'Times you paid Rahul', size: 132, sub: 'Your #1 person. He might owe you a thank-you card.' },
};
const SCORE = { Card: BigNumber, bg: big(VIOLET), hue: VIOLET, label: 'You called', size: 220 };
export const isLight = (stop) => !!CARDS[stop.look].light; // so the page's chrome knows which ink to use

// The row every card ends on: the slice wordmark, and one small white pill.
function Footer({ pill, icon, onPill }) {
  return (
    <>
      <img src={`${ART}slice-logo.svg`} alt="slice" style={{ position: 'absolute', left: 24, bottom: 34, width: 60, height: 24 }} />
      <motion.button type="button" className="quiz-press" onClick={(e) => { e.stopPropagation(); onPill(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 1.2 }} style={{ ...rubik(500, 14, '20px', '#D30AD7'), position: 'absolute', right: 24, bottom: 28, height: 36, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8, border: 'none', borderRadius: 100, background: '#F6F9FC', letterSpacing: '0.28px', cursor: 'pointer' }}>
        {icon && <img src={`${ART}share.svg`} alt="" style={{ width: 20, height: 20 }} />}
        {pill}
      </motion.button>
    </>
  );
}

// One insight's page. A tap anywhere moves on, and so does its pill.
export function InsightCard({ stop, lang, pill, onNext }) {
  const card = CARDS[stop.look];
  const sub = lang === 'hinglish' ? stop.wink.hinglish : card.sub;
  return (
    <div onClick={onNext} style={{ position: 'absolute', inset: 0, background: card.bg, cursor: 'pointer' }}>
      <Stage>
        <card.Card card={card} value={card.value || stop.number} sub={sub} />
        <Footer pill={pill} onPill={onNext} />
      </Stage>
    </div>
  );
}

// The score, as a Big number card: how many you called, with Share in the footer and one button to the ending.
export function ScoreCard({ right, n, line, shareLabel, onShare, onMore }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: SCORE.bg }}>
      <Stage>
        <SCORE.Card card={SCORE} value={String(right)} sub={`of ${n}. ${line}`} />
        <motion.button type="button" className="quiz-press" onClick={onMore} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 1.2 }} style={{ ...rubik(500, 16, '24px', 'rgba(0,0,0,0.9)'), position: 'absolute', left: 24, right: 24, bottom: 84, height: 48, border: 'none', borderRadius: 100, background: '#FFFFFF', letterSpacing: '0.32px', cursor: 'pointer' }}>See what slice paid you</motion.button>
        <Footer pill={shareLabel} icon onPill={onShare} />
      </Stage>
    </div>
  );
}
