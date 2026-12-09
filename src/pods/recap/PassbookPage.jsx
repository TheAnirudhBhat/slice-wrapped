// What is printed on the passbook's pages (PassbookGame.jsx turns them): an entry of the year, and the ledger at the end.
// A page is 246 x 344, the card's own units, so the cut-out set's layouts (CUT_LOOKS, cutBox in PackGame.jsx) fit it as they are.
// Edge to edge: a page is its colour right to its edges, with no outline, frame or rounding of its own (the Leaf clips the corners).
// His note, 8 Dec: "in the book, it doesn't really apply. The pages should look edge-to-edge and silky smooth."
import { copyFor } from './copy.js';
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

export function Entry({ card, lean, wide, lead }) {
  return wide ? <StreakHeading card={card} lean={lean} lead={lead} /> : <EntryArt card={card} lean={lean} lead={lead} />;
}

// Only the regular passbook's two-page streak: the words get the whole upper page.
function StreakHeading({ card, lean, lead }) {
  const copy = copyFor(card, lead);
  return (
    <div data-passbook-streak="heading" style={{ ...fill, background: CARD_SETS.cut.ground[card.id], color: WHITE, fontFamily: FONT }}>
      <Foil lean={lean} />
      <span style={{ position: 'absolute', left: 32, top: 32, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px' }}>{card.name}</span>
      <div style={{ position: 'absolute', inset: '72px 32px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
        <p style={{ margin: 0, fontWeight: 500, fontSize: 26, lineHeight: '33px', letterSpacing: '0.35px' }}>{copy.heading.replace(/\s+/g, ' ')}</p>
        <p style={{ margin: 0, fontSize: 14, lineHeight: '20px', letterSpacing: '0.22px' }}>{copy.subtext}</p>
      </div>
    </div>
  );
}

function EntryArt({ card, lean, lead }) {
  const copy = copyFor(card, lead);
  const set = CARD_SETS.cut; const look = { ...(CUT_LOOKS[set.look[card.id]] || CUT_LOOKS.corner), ...set.spot?.[card.id] }; // the card's own rule (Card in PackGame.jsx): its layout, then its own place for the object. His note, 8 Dec: "Position of the object in the card game has improved. Let's use the same positioning for our passbook"
  const face = `${set.dir}/${card.id}.webp`; const pic = cutBox(look, set.nudge[card.id]);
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
      <div style={{ position: 'absolute', left: 25.2, ...(look.words === 'foot' ? { bottom: 20 } : { top: look.name === 'tl' ? 46 : 28.4 }), width: 192.5, display: 'flex', flexDirection: 'column', gap: 3.15 }}>
        <p style={{ margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px', color: WHITE }}>{copy.heading}</p>
        <p style={small}>{copy.subtext}</p>
      </div>
      <span style={{ ...small, position: 'absolute', ...(look.name === 'tl' ? { left: 25.2, top: 22 } : look.name === 'br' ? { right: 23.25, bottom: 15.8 } : { left: 23.25, bottom: 15.8 }) }}>{card.name}</span>
    </div>
  );
}

// The two-page spreads. With the book turned sideways its two open pages lie one above the other, 344 x 246 each, the spine
// between them, and one thing is laid across both: the upper half on the left-hand page (the back of the leaf before), the
// lower half on the right-hand one. His notes, 9 Dec: "For the summary page the book can be made horizontal so we can use
// both sides for that", and of the hot streak, "it's only taking one page, even in the vertical. It can actually be on both
// pages". Nothing is put across the spine itself, where the fold would cut it.

// A dot per day, spread across the lower page with the same 32px inset as the heading.
export function StreakDays({ card, lean }) {
  const days = Math.max(1, parseInt(card.short[0], 10) || 1);
  const cols = Math.min(days, Math.max(7, Math.ceil(days / 6))); const rows = Math.ceil(days / cols);
  const dot = Math.min(24, 280 / (cols * 1.5), 182 / (rows * 1.4));
  return (
    <div data-passbook-streak="days" style={{ ...fill, background: CARD_SETS.cut.ground[card.id] }}>
      <Foil lean={lean} />
      <div role="img" aria-label={`${days} consecutive days · ${card.more}`} style={{ position: 'absolute', inset: 32, display: 'grid', gridTemplateColumns: `repeat(${cols}, ${dot}px)`, gridTemplateRows: `repeat(${rows}, ${dot}px)`, justifyContent: 'space-between', alignContent: 'space-between' }}>
        {Array.from({ length: days }, (_, k) => <i key={k} style={{ width: dot, height: dot, borderRadius: '50%', background: WHITE, opacity: 0.92 }} />)}
      </div>
    </div>
  );
}

// The summary: every entry's object as a sticker (public/recap/stickers, a white die-cut edge and a soft shadow on each),
// stuck round the reader's own picture, with one line under it. His note, 9 Dec: "summary page can have all the stickers
// together with the user's profile pic in the center maybe with a caption \"Anirudh's year in slice\" or \"Anirudh's 2026\"".
// No tally: the ledger of every entry that was here is gone. Each sticker: where its middle is on its own page (x, y), its
// long side, how it is turned, and whether it is wider than tall. The picture and the line are on the lower page, just
// under the spine, so the stickers of both pages are round them.
const STUCK = {
  upper: { busy: [62, 66, 86, -8], milestone: [172, 56, 80, 5], regular: [282, 70, 84, 9], bestie: [70, 176, 96, 6, 1], quick: [172, 156, 84, -5], streak: [270, 182, 100, -9, 1] },
  lower: { interest: [52, 62, 76, -10], catch: [292, 58, 84, 8], lucky: [48, 178, 80, 7], slab: [128, 196, 72, -6], glowup: [214, 194, 78, 10, 1], vibe: [300, 174, 80, -7] },
};
export function Summary({ hand, name, lower }) {
  const at = STUCK[lower ? 'lower' : 'upper'];
  return (
    <div style={{ ...fill, background: PAPER, color: INK, fontFamily: FONT }}>
      {hand.filter((c) => at[c.id]).map((c) => { const [x, y, long, turn, across] = at[c.id]; return <img key={c.id} src={`/recap/stickers/${c.id}.webp`} alt="" draggable={false} style={{ position: 'absolute', left: x, top: y, [across ? 'width' : 'height']: long, maxWidth: 'none', transform: `translate(-50%, -50%) rotate(${turn}deg)` }} />; })}
      {lower && (
        <>
          <img src="/assets/avatar_only.webp" alt="" draggable={false} style={{ position: 'absolute', left: 130, top: 26, width: 84, height: 84, borderRadius: 42, objectFit: 'cover', border: `3px solid ${WHITE}`, boxSizing: 'border-box', boxShadow: '0 2px 6px rgba(26,11,51,0.18)' }} />
          <p style={{ position: 'absolute', left: 60, right: 60, top: 118, margin: 0, textAlign: 'center', fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px' }}>{name}&rsquo;s 2026</p>
        </>
      )}
    </div>
  );
}
