// The card pack's last page as one card (debug panel, Card pack: last page, 'Summary card'), over a row of every card in the
// pack, face up; a tap on one brings it up, as on the grid.
// His frame of 9 Dec (wrapped file, node 178:1358: "udpat ehe wsumamry page of the cards one"): a Valentino card, full width
// and 38 under the app bar, that thanks the person by name and says how long you have been with slice (the vertical passbook
// summary's line, copy.js togetherCopy), with two of slice's characters waving at its foot (public/recap/summary-characters.svg,
// the same picture as on that summary, mirrored as he placed it). Under it the cards in a straight row across the screen,
// 24 in from each side, each a little over the one before it. (Before: the year in three numbers and a pile of the cards'
// objects, and a line under the card saying the cards could be tapped.)
// As the deck's big card it wears the cards' film (SummaryFace's ground / film / ink, from PackGame.jsx); this page's own card stays flat.
import React from 'react';
import { motion } from 'framer-motion';
import { WHITE, V_500 } from '../../tokens.js';
import { rowLook, rowRise } from './rowLooks.js';
import { tie } from './wrap.js';

const W = 246; const H = 344; // the card's own units, as every card in the pack
const FONT = 'Rubik, sans-serif';
const K = 354 / W; // his frame's px for the card's own units: the card is 354 wide there
const type = (size, line, weight, spacing) => ({ margin: 0, fontFamily: FONT, fontWeight: weight, fontSize: size / K, lineHeight: `${line / K}px`, letterSpacing: `${spacing / K}px` }); // his sizes, drawn at his size once the card is scaled up to 354
const BODY_L = type(18, 28, 400, 0.36); // DLS Paragraph/Body Large
const H1 = type(32, 40, 500, 0); // DLS Header/H1

// The row of cards under it, px from the screen's centre: face up, small, standing on the bottom margin. His frame (178:1358):
// a straight row from 24 in on one side to 24 in on the other, each card a little over the one before it (eleven cards 64 wide,
// 29 apart on a 402 screen); a thin pack keeps 40 between cards and sits in the middle. That is this page's own row: the
// straight row under the big card (rowLooks 'shelf') is a tighter one. A hand or two rows, if one is picked (Card pack: cards
// below), stay as they are. focus: a card has been picked, so the row steps back. top: the card last picked, kept over the
// others on its way home.
export const ROW = 0.26;
// The straight row ('shelf', the default) is now the same tight row as the one under the big card while you flip, not this
// page's own end-to-end one (his note, 9 Dec: "the straight row at the end should match the stack while the cards are leaving,
// it's too wide on the last page"). 'line' is left for the fan only.
const lookOf = (kind) => (kind === 'arc' || kind === 'rows' || kind === 'shelf' ? kind : 'line');
export function rowOf(i, n, h, foot, wide, focus, top, kind = 'fan') {
  const look = lookOf(kind); const pitch = Math.min(W * ROW * 0.62, (wide - 48 - W * ROW) / Math.max(1, n - 1));
  const r = look === 'line' ? { x: (i - (n - 1) / 2) * pitch, dy: 0, rotate: 0, scale: ROW } : rowLook(look, i, n, wide, ROW);
  return { x: r.x, y: h / 2 - Math.max(32, foot - 18) - (H * ROW) / 2 - 6 + r.dy, scale: r.scale, rotate: r.rotate, rotateY: 180, opacity: focus == null ? 1 : 0, zIndex: i === top ? 39 : i };
}
// The card's size and where it starts: 38 under the app bar, as wide as the screen less 24 each side, smaller where the room
// down to the row is short, so that 24 stays clear over the row.
export const fitSummary = (h, foot, wide, under, rise = 0) => { // rise: how much taller than one card the row is in its look (rowRise)
  const room = h - Math.max(32, foot - 18) - 6 - H * ROW - rise - under;
  return { top: under + 38, size: Math.min((wide - 48) / W, (room - 38 - 24) / H) };
};

// The card's face, in the card's own 246 x 344 units, on a Valentino ground (the caller's). Also the face of the summary when it
// is the last card of the deck (PackGame's strip, his note of 10 Dec: "The last card should also appear the same way as the
// others. It should be a part of the deck.").
// The film, when this is the deck's big card (his note, 10 Dec: "Also, that holographic effect is missing on the last summary
// page."): ground, the faint whole-card film under the picture; film(box), the object's film masked by the picture (PIC, its
// place and its mirror); ink, the words' film style. PackGame's Card passes them; anywhere else the face stays flat.
// The picture is a mirrored copy of his SVG, drawn as it is: mirroring it on the page (scaleX -1) mirrored its film too, and the
// light ran the other way from the card's (his note, 10 Dec: "The shimmer, the shine, is in the opposite direction on the summary
// page of the object and the card").
export const PIC = { src: '/recap/summary-characters-mirrored.svg', left: 34.76 / K, top: 205.96 / K, width: 369.21 / K, height: 369.21 / K };
const inked = (ink, text) => (ink ? <>{text}<motion.span aria-hidden="true" style={ink}>{text}</motion.span></> : text);
export const SummaryFace = ({ name, line, ground = null, film = null, ink = null }) => (
  <>
    {ground}
    <img src={PIC.src} alt="" draggable={false} style={{ position: 'absolute', left: PIC.left, top: PIC.top, width: PIC.width, height: PIC.height, maxWidth: 'none' }} />
    {film && film({ inset: 'auto', left: PIC.left, top: PIC.top, width: PIC.width, height: PIC.height, WebkitMaskImage: `url(${PIC.src})`, maskImage: `url(${PIC.src})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' })}
    <div style={{ position: 'absolute', left: 40.26 / K, top: 39.66 / K, width: 276 / K, display: 'flex', flexDirection: 'column', gap: 8 / K, color: WHITE }}>
      <p style={{ ...BODY_L, position: 'relative' }}>{inked(ink, `Thank you, ${name}`)}</p>
      <p style={{ ...H1, width: 253.68 / K, position: 'relative' }}>{inked(ink, tie(line.heading))}</p>
      <p style={{ ...BODY_L, width: 233.31 / K, color: 'rgba(255,255,255,0.7)', position: 'relative' }}>{inked(ink, tie(line.subtext))}</p>
    </div>
    <div style={{ position: 'absolute', inset: 0, borderRadius: 16, boxShadow: 'inset 0 0 0 5px rgba(255,255,255,0.28), inset 0 0 0 6px rgba(0,0,0,0.25)' }} /> {/* the cards' own edge: his Border, light and Border, line */}
  </>
);
// name: the person's first name. line: { heading, subtext }, how long they have been with slice.
export default function SummaryCard({ hand, high, foot, wide, under, calm, row = 'fan', name, line }) {
  const look = lookOf(row); const { top, size } = fitSummary(high, foot, wide, under, look === 'line' ? 0 : rowRise(look, hand.length, ROW));
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: 0.45, ease: 'easeOut', delay: calm ? 0 : 0.15 }} style={{ position: 'absolute', left: 0, right: 0, top, pointerEvents: 'none' }}>
      <motion.div initial={calm ? false : { scale: 0.94 }} animate={{ scale: 1 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.15 }} style={{ width: W * size, height: H * size, margin: '0 auto' }}>
        <div style={{ position: 'relative', width: W, height: H, transform: `scale(${size})`, transformOrigin: '0 0', borderRadius: 16, overflow: 'hidden', background: V_500, boxShadow: 'var(--pk-shadow)' }}>
          <SummaryFace name={name} line={line} />
        </div>
      </motion.div>
    </motion.div>
  );
}

if (import.meta.env.DEV) { // the check: the row is centred and steps back for a picked card; a tall phone gets the card full width, a short one a smaller card, both 38 under the bar
  const a = rowOf(0, 12, 874, 50, 402, null, null); const b = rowOf(11, 12, 874, 50, 402, 3, null); const e = rowOf(0, 11, 874, 50, 402, null, null); /* his frame: eleven cards, the first 24 in */ const f = fitSummary(874, 50, 402, 118); const g = fitSummary(640, 50, 360, 118);
  console.assert(Math.abs(e.x - W * ROW / 2 + 201 - 24) < 0.01 && Math.abs(a.x + b.x) < 0.01 && a.opacity === 1 && b.opacity === 0 && Math.abs(f.size - 354 / W) < 0.001 && f.top === 156 && g.size < 312 / W && g.top === 156, 'SummaryCard');
}
