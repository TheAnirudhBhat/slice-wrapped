// The card pack's last page as one card (debug panel, Card pack: last page, 'Summary card'): the year in three numbers and a
// pile of the cards' own objects. The pack's cards lie in a row under it; a tap on one brings it up, as on the grid.
// Why: in the 'Object in the corner' set a card carries its line and its stat, and three to a row a card is 91px wide, so
// that line is 6px tall. His note, 8 Dec: "the text will not be legible, and then there is sort of no point"; of the five ways
// out he was shown, he picked this one ("Summary card"). The grid is kept: Card pack: last page, 'Grid'.
// ponytail: no film on this card, it is flat. Give it the cards' film (IRIS in PackGame.jsx) if it stays.
import React from 'react';
import { motion } from 'framer-motion';
import { WHITE, V_500 } from '../../tokens.js';
import { rowLook, rowRise } from './rowLooks.js';

const W = 246; const H = 344; // the card's own units, as every card in the pack
const FONT = 'Rubik, sans-serif';
const small = { margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', color: WHITE }; // the cut-out set's small line
// Which three numbers a user gets: the first three of these that are in their pack. mine: the order needs the PM's call.
const TOP = ['busy', 'interest', 'streak', 'bestie', 'lucky', 'regular', 'glowup', 'catch', 'quick', 'slab', 'milestone', 'vibe'];
// The pile, back to front: where each object's middle goes (% of the card) and its size against a card's own picture.
// A thin pack fills it from the front.
const PILE = [[61, 73, 0.5], [84, 66, 0.5], [41, 85, 0.5], [87, 86, 0.56], [65, 89, 0.62]];

export const topOf = (hand) => TOP.map((id) => hand.find((c) => c.id === id)).filter(Boolean).slice(0, 3);
// The row of cards under it, px from the screen's centre: face up, small, a slight fan, resting on the bottom margin.
// focus: a card has been picked, so the row steps back. top: the card last picked, kept over the others on its way home.
export const ROW = 0.26;
export function rowOf(i, n, h, foot, wide, focus, top, kind = 'fan') {
  if (kind !== 'fan') { const r = rowLook(kind, i, n, wide, ROW); return { x: r.x, y: h / 2 - Math.max(32, foot - 18) - (H * ROW) / 2 - 6 + r.dy, scale: r.scale, rotate: r.rotate, rotateY: 180, opacity: focus == null ? 1 : 0, zIndex: i === top ? 39 : i }; } // another look from the debug panel (rowLooks.js), standing on the same line
  const gap = Math.min(40, (wide - 48 - W * ROW) / Math.max(1, n - 1)); const at = i - (n - 1) / 2;
  return { x: at * gap, y: h / 2 - Math.max(32, foot - 18) - (H * ROW) / 2 - 6 + Math.abs(at) * 1.2, scale: ROW, rotate: at * 1.6, rotateY: 180, opacity: focus == null ? 1 : 0, zIndex: i === top ? 39 : i };
}
// The card's size and where it starts. It and the line under it (40px: 20 of gap, 20 of text) sit in the middle of the room
// between the app bar and the row. The card is as wide as the screen less 24 each side, smaller where that room is short:
// then 24 stays clear over it and under its line.
export const fitSummary = (h, foot, wide, under, rise = 0) => { // rise: how much taller than one card the row is in its look (rowRise)
  const room = h - Math.max(32, foot - 18) - 6 - H * ROW - rise - under; const size = Math.min((wide - 48) / W, (room - 88) / H);
  return { top: under + (room - H * size - 40) / 2, size };
};

// art: the cut-out set (CARD_SETS.cut) and box: its picture placer (cutBox), both handed in by PackGame, which imports this file.
export default function SummaryCard({ hand, art, box, high, foot, wide, under, calm, row = 'fan' }) {
  const { top, size } = fitSummary(high, foot, wide, under, rowRise(row, hand.length, ROW));
  const tops = topOf(hand); const pile = [...hand.filter((c) => !tops.includes(c)).slice(0, PILE.length - tops.length), ...[...tops].reverse()]; // the three cards whose numbers are on it stand in front, the first of them foremost
  const places = PILE.slice(PILE.length - pile.length);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: 0.45, ease: 'easeOut', delay: calm ? 0 : 0.15 }} style={{ position: 'absolute', left: 0, right: 0, top, pointerEvents: 'none' }}>
      <motion.div initial={calm ? false : { scale: 0.94 }} animate={{ scale: 1 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.15 }} style={{ width: W * size, height: H * size, margin: '0 auto' }}>
        <div style={{ position: 'relative', width: W, height: H, transform: `scale(${size})`, transformOrigin: '0 0', borderRadius: 16, overflow: 'hidden', background: V_500, boxShadow: 'var(--pk-shadow)' }}>
          {pile.map((c, k) => <img key={c.id} src={`${art.dir}/${c.id}.webp`} alt="" draggable={false} style={{ position: 'absolute', ...box({ at: places[k], zoom: places[k][2] }, art.nudge[c.id]), maxWidth: 'none', objectFit: 'cover' }} />)}
          <span style={{ ...small, position: 'absolute', left: 25.2, top: 22 }}>Your 2026 on slice</span>
          {tops.map((c, k) => (
            <p key={c.id} style={{ position: 'absolute', left: 25.2, top: 52 + k * 50, margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 22, lineHeight: '28px', letterSpacing: '0.44px', color: WHITE }}>
              {c.short[0]}<span style={{ ...small, display: 'block' }}>{c.short[1]}</span>
            </p>
          ))}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 16, boxShadow: 'inset 0 0 0 5px rgba(255,255,255,0.28), inset 0 0 0 6px rgba(0,0,0,0.25)' }} />
        </div>
      </motion.div>
      <p style={{ margin: '20px 24px 0', textAlign: 'center', fontFamily: FONT, fontWeight: 400, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px', color: 'var(--text-secondary)' }}>Tap any of your {hand.length} cards for a closer look</p>
    </motion.div>
  );
}

if (import.meta.env.DEV) { // the check: three numbers in TOP's order, fewer from a thinner pack; the row is centred and steps back for a picked card
  const ids = (h) => topOf(h.map((id) => ({ id }))).map((c) => c.id).join();
  const a = rowOf(0, 12, 874, 50, 402, null, null); const b = rowOf(11, 12, 874, 50, 402, 3, null); const f = fitSummary(874, 50, 402, 118); const g = fitSummary(640, 50, 360, 118);
  console.assert(ids(['vibe', 'lucky', 'busy']) === 'busy,lucky,vibe' && ids(['streak', 'busy', 'interest', 'bestie']) === 'busy,interest,streak' && ids(['vibe']) === 'vibe' && Math.abs(a.x + b.x) < 0.01 && a.opacity === 1 && b.opacity === 0
    && Math.abs(f.size - 354 / W) < 0.001 && f.top - 118 > 24 && g.size < 312 / W && Math.abs(g.top - 118 - 24) < 0.01, 'SummaryCard'); // a tall phone: full width, centred; a short one: smaller, 24 under the bar
}
