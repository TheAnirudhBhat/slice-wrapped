// What is printed on the passbook's pages (PassbookGame.jsx turns them): an entry of the year, and the ledger at the end.
// A page is 246 x 344, the card's own units, so the cut-out set's layouts (CUT_LOOKS, cutBox in PackGame.jsx) fit it as they are.
// Edge to edge: a page is its colour right to its edges, with no outline, frame or rounding of its own (the Leaf clips the corners).
// His note, 8 Dec: "in the book, it doesn't really apply. The pages should look edge-to-edge and silky smooth."
import React from 'react';
import { motion, useTransform } from 'framer-motion';
import { WHITE } from '../../tokens.js';
import { CARD_SETS, CUT_LOOKS, IRIS, IRIS_LIGHT, cutBox } from './PackGame.jsx';

const FONT = 'Rubik, sans-serif';
export const PAPER = '#F5EFE3'; export const INK = '#1A0B33';
const fill = { position: 'absolute', inset: 0 };
const within = (v) => Math.round(Math.max(0, Math.min(100, v)) * 2) / 2; // a slanted gradient does not tile: past 0 to 100% a hard edge would show. To the nearest half a percent, so a lean that has all but settled changes nothing and nothing is painted again

// One entry: the cut-out card as a page. Sizes and places are the cut-out set's (his Figma frame, wrapped file node 140:4925).
// lean: how the book is leaning, { x, y } motion values in degrees (rotateX about -8 to 8, rotateY about -10 to 10).
// As on the card (Card in PackGame.jsx): the object floats a little above the page and slides with the lean, and the film is on
// the object only, each layer masked by the picture, so the flat colour behind the words stays flat (his note on the cards:
// "The shine seems to be reducing the legibility of text"). Nothing moves by itself: every value is read off the lean.
// wide: the page read sideways (the hot streak, PassbookGame.jsx turns the book for it), drawn 344 x 246: the entry's own words
// and object, and along the foot the run itself, a dot a day from its first date to its last, the two dates at the ends.
// A page's foil, right across it: the film, thin, and its ribbon of light, each placed by the lean. It is under the words on
// a page's front, so they stay white on a ground that only changes its colour a little (his note, 8 Dec: "these are really
// cool, shiny pages, they should give off that vibe"), and it is all there is on a page's back, where it is quieter still
// (quiet): with nothing printed over it, it was the loudest thing on the spread.
// The ribbon is the passbook's own: the card's (IRIS_LIGHT) made nearly twice as wide, with long soft ends and about half
// the strength, so a page lying still keeps a sheen you can only just see (his note, 9 Dec: "they have to look smoother..
// There should be a subtle vibe that it's still there").
const RIBBON = { ...fill, background: 'linear-gradient(55deg, transparent 22%, rgba(255,122,217,0.07) 29%, rgba(255,150,205,0.18) 37%, rgba(255,210,170,0.26) 44%, rgba(255,245,154,0.3) 50%, rgba(170,238,190,0.26) 56%, rgba(94,230,224,0.18) 63%, rgba(94,230,224,0.07) 71%, transparent 78%)', backgroundSize: '300% 300%', mixBlendMode: 'overlay' };
export function Foil({ lean, quiet }) {
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 2.2)}% ${within(50 + b * 3)}%`);
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 2)}% ${within(50 - b * 3)}%`);
  return (
    <>
      <motion.div style={{ ...IRIS, opacity: quiet ? 0.16 : 0.2, backgroundPosition: at }} />
      <motion.div style={{ ...RIBBON, opacity: quiet ? 0.55 : 0.9, backgroundPosition: back }} />
    </>
  );
}

export function Entry({ card, lean, wide }) {
  const set = CARD_SETS.cut; const look = wide ? { name: 'tl' } : { ...(CUT_LOOKS[set.look[card.id]] || CUT_LOOKS.corner), ...set.spot?.[card.id] }; // the card's own rule (Card in PackGame.jsx): its layout, then its own place for the object. His note, 8 Dec: "Position of the object in the card game has improved. Let's use the same positioning for our passbook"
  const face = `${set.dir}/${card.id}.webp`; const pic = wide ? { left: 146.5, top: -71.5, width: 221.4, height: 309.6 } : cutBox(look, set.nudge[card.id]); // sideways, the picture at 85%, its object's middle 255 across and 105 down
  const x = useTransform(lean.y, (a) => a * 0.12); const y = useTransform(lean.x, (b) => -b * 0.12); // the card's 0.12px a degree (it was 0.45: "way too much.. make it very subtle")
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 2.2)}% ${within(50 + b * 3)}%`); // the film: a few degrees is a new colour
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 2)}% ${within(50 - b * 3)}%`); // its ribbon of light, the other way
  const up = useTransform([lean.y, lean.x], ([a, b]) => Math.min(0.62, 0.39 + (Math.abs(a) + Math.abs(b)) * 0.013)); // the card's irisUp: always there, stronger leaning
  const glare = useTransform([lean.y, lean.x], ([a, b]) => { const k = Math.min(0.5, 0.1 + (Math.abs(a) + Math.abs(b)) * 0.022); return `radial-gradient(75% 55% at ${50 - a * 2.4}% ${40 - b * 2.6}%, rgba(255,255,255,${k.toFixed(3)}) 0%, rgba(255,255,255,${(k * 0.3).toFixed(3)}) 40%, rgba(255,255,255,0) 72%)`; });
  const onObject = { position: 'absolute', inset: 'auto', ...pic, x, y, WebkitMaskImage: `url(${face})`, maskImage: `url(${face})`, WebkitMaskSize: 'cover', maskSize: 'cover', WebkitMaskPosition: 'center', maskPosition: 'center', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' };
  const small = { margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', color: WHITE };
  return (
    <div style={{ ...fill, background: set.ground[card.id] }}>
      <Foil lean={lean} />
      <motion.img src={face} alt="" draggable={false} style={{ position: 'absolute', ...pic, x, y, maxWidth: 'none' /* wider than the page */, objectFit: 'cover' }} />
      <motion.div style={{ ...IRIS, ...onObject, opacity: up, backgroundPosition: at }} />
      <motion.div style={{ ...IRIS_LIGHT, ...onObject, backgroundPosition: back }} />
      <motion.div style={{ ...onObject, background: glare }} /> {/* white, so no blend is needed: screened white is white */}
      <div style={{ position: 'absolute', left: 25.2, ...(look.words === 'foot' ? { bottom: 20 } : { top: look.name === 'tl' ? 46 : 28.4 }), width: wide ? 180 : 192.5, display: 'flex', flexDirection: 'column', gap: 3.15 }}>
        <p style={{ margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px', color: WHITE }}>{card.say}</p>
        <p style={small}>{card.stat}</p>
      </div>
      <span style={{ ...small, position: 'absolute', ...(look.name === 'tl' ? { left: 25.2, top: 22 } : look.name === 'br' ? { right: 23.25, bottom: 15.8 } : { left: 23.25, bottom: 15.8 }) }}>{card.name}</span>
      {wide && <Run days={parseInt(card.stat, 10)} span={card.more.split(' to ')} small={small} />}
    </div>
  );
}

// The run along a sideways streak's foot: a dot a day, and its first and last dates under the two ends.
const Run = ({ days, span, small }) => (
  <>
    <div style={{ position: 'absolute', left: 25.2, right: 23.25, bottom: 42, height: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      {days <= 50 ? Array.from({ length: days }, (_, k) => <i key={k} style={{ width: 4, height: 4, borderRadius: 2, background: WHITE, opacity: 0.9 }} />) : <i style={{ flex: 1, height: 2, borderRadius: 1, background: WHITE, opacity: 0.9 }} />} {/* past 50 days the dots would touch: one line */}
    </div>
    <div style={{ position: 'absolute', left: 25.2, right: 23.25, bottom: 18, display: 'flex', justifyContent: 'space-between' }}><span style={small}>{span[0]}</span><span style={small}>{span[1]}</span></div>
  </>
);

// The last page, the inside of the back board, read sideways (344 x 246): the book's own ledger, every entry on a ruled line,
// its stat in full (upright, a line had 198px and the longer stats were cut off). The lines share the room under the heading, 21 apart at most.
export function Ledger({ hand }) {
  const row = Math.min(21, 178 / hand.length);
  return (
    <div style={{ ...fill, background: PAPER, color: INK, fontFamily: FONT, padding: '20px 23px 0 25px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 4, marginBottom: 8, whiteSpace: 'nowrap' }}> {/* the heading and the count on one line */}
        <p style={{ margin: 0, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px' }}>That&apos;s a wrap on 2026</p>
        <p style={{ margin: 0, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', opacity: 0.6 }}>{hand.length} entries, all yours</p>
      </div>
      {hand.map((c) => (
        <div key={c.id} style={{ display: 'flex', alignItems: 'baseline', gap: 8, height: row, borderTop: '1px solid rgba(26,11,51,0.14)' }}>
          <span style={{ flex: 'none', fontWeight: 500, fontSize: 11, lineHeight: `${row}px`, letterSpacing: '0.22px' }}>{c.name}</span>
          <span style={{ flex: 1, minWidth: 0, textAlign: 'right', fontSize: 10.5, lineHeight: `${row}px`, opacity: 0.62, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.stat}</span>
        </div>
      ))}
    </div>
  );
}
