// What is printed on the passbook's pages (PassbookGame.jsx turns them): an entry of the year, and the ledger at the end.
// A page is 246 x 344, the card's own units, so the cut-out set's layouts (CUT_LOOKS, cutBox in PackGame.jsx) fit it as they are.
// Edge to edge: a page is its colour right to its edges, with no outline, frame or rounding of its own (the Leaf clips the corners).
// His note, 8 Dec: "in the book, it doesn't really apply. The pages should look edge-to-edge and silky smooth."
import { copyFor } from './copy.js';
import React, { createContext, useContext } from 'react';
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
// Or the page is paper, not foil (debug panel, Passbooks: page texture; his note, 9 Dec: "explore page texture like paper
// as well.., all these look trash"): then the film and its ribbon are left off and the page's colour takes a paper's tooth
// instead, one small grey tile repeated in overlay, so it lightens and darkens the colour evenly and the colour stays the
// page's own. grain: an uncoated sheet. fibre: handmade paper with hairs in it. laid: fine ribs and chain lines. The tiles
// are made by a script, not pictures of paper (public/recap/paper). Still: nothing here moves or is painted again.
// Stock: which, for every page under a game (both passbooks set it from the same option).
export const Stock = createContext('none');
const PAPERS = { grain: ['grain', 128, 0.62], fibre: ['fibre', 256, 0.75], laid: ['laid', 128, 0.6] }; // each: its tile, the tile's size on the page (half its pixels, so it is sharp on a phone) and its strength
// The pages' glass texture (debug panel, Passbooks: glass texture; a paper, Passbooks: page texture, takes the foil's place and so this layer's too). Each is one layer at the bottom of the foil, so it is on the page's
// colour and under the film, the words and the glass object, which stay clean. The game puts the choice on its root
// (data-texture) with these rules (TEXTURES), so a page draws nothing for it while it is 'none'. --tx and --ty: how far the
// lean moves a texture that catches light (reeded glass, caustics, glitter), px; grain and paper are part of the page and stay put.
//  frost:    sandblasted glass, a fine grain (public/recap/textures/frost.webp, generated in Figma, wrapped file section
//            "Passbook page textures"), tiled, in overlay: it frosts the colour without greying it.
//  reeded:   fluted glass: soft vertical ribs, 8px apart, drawn here; they slide a little with the lean, as ribs refract.
//  caustics: light through thick glass (textures/caustics.webp, generated), in screen, faint: a net of light that drifts with the lean.
//  paper:    paper fibre (textures/paper.webp, generated in mid grey: the summary page's own paper is near white, and over a
//            coloured page it only lightened it), tiled, in overlay: the page reads as stock, the objects as glass on it.
//  glitter:  holographic dust (textures/glitter.webp, generated), in screen: points of light that move against the lean.
export const TEXTURES = `.pb-tex{position:absolute;inset:0;pointer-events:none;display:none}
[data-texture="frost"] .pb-tex{display:block;background:url(/recap/textures/frost.webp) 0 0/256px 256px repeat;mix-blend-mode:overlay;opacity:.55}
[data-texture="reeded"] .pb-tex{display:block;background:repeating-linear-gradient(90deg,rgba(255,255,255,.16) 0,rgba(255,255,255,0) 2.5px,rgba(0,0,0,.14) 5px,rgba(255,255,255,0) 6.5px,rgba(255,255,255,.16) 8px);background-position:calc(var(--tx,0) * 1px) 0;mix-blend-mode:overlay;opacity:.8}
[data-texture="caustics"] .pb-tex{display:block;background:url(/recap/textures/caustics.webp) calc(50% + var(--tx,0) * 2px) calc(50% + var(--ty,0) * 2px)/cover;mix-blend-mode:screen;opacity:.2}
[data-texture="paper"] .pb-tex{display:block;background:url(/recap/textures/paper.webp) 0 0/384px 384px repeat;mix-blend-mode:overlay;opacity:.6}
[data-texture="glitter"] .pb-tex{display:block;background:url(/recap/textures/glitter.webp) calc(var(--tx,0) * -2px) calc(var(--ty,0) * -2px)/360px 360px repeat;mix-blend-mode:screen;opacity:.9}`;
export function Foil({ lean, quiet }) {
  const paper = PAPERS[useContext(Stock)];
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 2.2)}% ${within(50 + b * 3)}%`);
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 2)}% ${within(50 - b * 3)}%`);
  const tx = useTransform(lean.y, (a) => Math.round(a * 6) / 10); const ty = useTransform(lean.x, (b) => Math.round(-b * 6) / 10); // the texture's shift with the lean (TEXTURES), to a tenth of a px
  if (paper) return <div style={{ ...fill, backgroundImage: `url(/recap/paper/${paper[0]}.png)`, backgroundSize: `${paper[1]}px ${paper[1]}px`, mixBlendMode: 'overlay', opacity: paper[2] }} />;
  return (
    <>
      <motion.div className="pb-tex" style={{ '--tx': tx, '--ty': ty }} />
      <motion.div style={{ ...IRIS, opacity: quiet ? 0.16 : 0.2, backgroundPosition: at }} />
      <motion.div style={{ ...RIBBON, opacity: quiet ? 0.55 : 0.9, backgroundPosition: back }} />
    </>
  );
}

export function Entry({ card, lean, wide, lead }) {
  return wide ? <StreakHeading card={card} lean={lean} lead={lead} /> : <EntryArt card={card} lean={lean} lead={lead} />;
}

// The type on a page, his Figma frames of 9 Dec (wrapped file, section 151:1223: "Normal passbook and cards should become
// like this"): the line is DLS Header/H3, the number under it Paragraph/Caption, 8 apart; the entry's name keeps its size.
const H3 = { margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 20, lineHeight: '24px', letterSpacing: '0.4px', color: WHITE };
const CAPTION = { margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 12, lineHeight: '16px', letterSpacing: '0.24px', color: WHITE };
const NAME = { margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', color: WHITE };

// The glass object and the film on it, as on the card (Card in PackGame.jsx): the object floats a little above the page and
// slides with the lean, and each film layer is masked by the picture, so the flat colour behind the words stays flat (his
// note on the cards: "The shine seems to be reducing the legibility of text"). Nothing moves by itself: every value is read
// off the lean. box: where the picture is on the page. turn: a transform of the picture's own, if its frame turns it.
function Glass({ id, lean, box, turn }) {
  const face = `${CARD_SETS.cut.dir}/${id}.webp`;
  const x = useTransform(lean.y, (a) => a * 0.12); const y = useTransform(lean.x, (b) => -b * 0.12); // the card's 0.12px a degree (it was 0.45: "way too much.. make it very subtle")
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 2.2)}% ${within(50 + b * 3)}%`); // the film: a few degrees is a new colour
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 2)}% ${within(50 - b * 3)}%`); // its ribbon of light, the other way
  const up = useTransform([lean.y, lean.x], ([a, b]) => Math.min(0.62, 0.39 + (Math.abs(a) + Math.abs(b)) * 0.013)); // the card's irisUp: always there, stronger leaning
  const glare = useTransform([lean.y, lean.x], ([a, b]) => { const k = Math.min(0.5, 0.1 + (Math.abs(a) + Math.abs(b)) * 0.022); return `radial-gradient(75% 55% at ${50 - a * 2.4}% ${40 - b * 2.6}%, rgba(255,255,255,${k.toFixed(3)}) 0%, rgba(255,255,255,${(k * 0.3).toFixed(3)}) 40%, rgba(255,255,255,0) 72%)`; });
  const onObject = { ...fill, WebkitMaskImage: `url(${face})`, maskImage: `url(${face})`, WebkitMaskSize: 'cover', maskSize: 'cover', WebkitMaskPosition: 'center', maskPosition: 'center', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' };
  return (
    <motion.div style={{ position: 'absolute', ...box, x, y, isolation: 'isolate' /* the films blend with the picture alone, moved or not */ }}>
      <div style={{ ...fill, transform: turn }}>
        <img src={face} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%', maxWidth: 'none' /* wider than the page */, objectFit: 'cover' }} />
        <motion.div style={{ ...IRIS, ...onObject, opacity: up, backgroundPosition: at }} />
        <motion.div style={{ ...IRIS_LIGHT, ...onObject, backgroundPosition: back }} />
        <motion.div style={{ ...onObject, background: glare }} /> {/* white, so no blend is needed: screened white is white */}
      </div>
    </motion.div>
  );
}

// The hot streak's lower page (his Figma frame 155:6278; the upper page is its calendar, StreakDays): the entry's name, its
// line in Header/H3 across the page, and the beads laid along the foot, turned and flipped as he has them.
function StreakHeading({ card, lean, lead }) {
  const copy = copyFor(card, lead);
  return (
    <div data-passbook-streak="heading" style={{ ...fill, background: CARD_SETS.cut.ground[card.id] }}>
      <Foil lean={lean} />
      <Glass id={card.id} lean={lean} box={{ left: 94.04, top: 19.65, width: 285.72, height: 399.54 }} turn="rotate(-54.92deg) scaleY(-1)" />
      <div style={{ position: 'absolute', left: 32, top: 32, width: 280, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={NAME}>{card.name}</span>
        <p style={H3}>{copy.heading.replace(/\s+/g, ' ')}</p>
      </div>
    </div>
  );
}

function EntryArt({ card, lean, lead }) {
  const copy = copyFor(card, lead);
  const set = CARD_SETS.cut; const look = { ...(CUT_LOOKS[set.look[card.id]] || CUT_LOOKS.corner), ...set.spot?.[card.id] }; // the card's own rule (Card in PackGame.jsx): its layout, then its own place for the object. His note, 8 Dec: "Position of the object in the card game has improved. Let's use the same positioning for our passbook"
  const pic = cutBox(look, set.nudge[card.id]);
  return (
    <div style={{ ...fill, background: set.ground[card.id] }}>
      <Foil lean={lean} />
      <Glass id={card.id} lean={lean} box={pic} />
      <div style={{ position: 'absolute', left: 25.2, ...(look.words === 'foot' ? { bottom: 20 } : { top: look.name === 'tl' ? 46 : 28.4 }), width: 192.5, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={H3}>{copy.heading}</p>
        <p style={CAPTION}>{copy.subtext}</p>
      </div>
      <span style={{ ...NAME, position: 'absolute', ...(look.name === 'tl' ? { left: 25.2, top: 22 } : look.name === 'br' ? { right: 23.25, bottom: 15.8 } : { left: 23.25, bottom: 15.8 }) }}>{card.name}</span>
    </div>
  );
}

// The two-page spreads. With the book turned sideways its two open pages lie one above the other, 344 x 246 each, the spine
// between them, and one thing is laid across both: the upper half on the left-hand page (the back of the leaf before), the
// lower half on the right-hand one. His notes, 9 Dec: "For the summary page the book can be made horizontal so we can use
// both sides for that", and of the hot streak, "it's only taking one page, even in the vertical. It can actually be on both
// pages". Nothing is put across the spine itself, where the fold would cut it.

// The hot streak's upper page (his Figma frame 155:6232): the days it ran from and to, a rule under them, and a dot a day,
// seven to a row like weeks. The places left over in the last row are drawn faint. His rows are 28 apart for five of them;
// a longer run closes them up to stay on the page, and past six rows gets more dots to a row.
export function StreakDays({ card, lean }) {
  const days = Math.max(1, parseInt(card.short[0], 10) || 1);
  const cols = Math.max(7, Math.ceil(days / 6)); const rows = Math.ceil(days / cols); const dot = Math.min(12, 196 / cols); const pitch = rows > 1 ? Math.min(28, (124 - dot) / (rows - 1)) : 0;
  return (
    <div data-passbook-streak="days" style={{ ...fill, background: CARD_SETS.cut.ground[card.id] }}>
      <Foil lean={lean} />
      <p style={{ position: 'absolute', left: 32, top: 32, width: 280, margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px', color: WHITE }}>{card.more}</p>
      <div style={{ position: 'absolute', left: 32, top: 69.5, width: 280, height: 1, background: 'rgba(255,255,255,0.24)' }} />
      <div role="img" aria-label={`${days} consecutive days · ${card.more}`} style={{ position: 'absolute', left: 32, top: 90, width: 280, height: (rows - 1) * pitch + dot }}>
        {Array.from({ length: rows * cols }, (_, k) => <i key={k} style={{ position: 'absolute', left: (k % cols) * ((280 - dot) / (cols - 1)), top: Math.floor(k / cols) * pitch, width: dot, height: dot, borderRadius: '50%', background: WHITE, opacity: k < days ? 0.92 : 0.22 }} />)}
      </div>
    </div>
  );
}

// The summary: every entry's object as a sticker (public/recap/stickers, a white die-cut edge and a soft shadow on each)
// with the entry's name under it, in the book's own order, three to a row, two rows to a page, across both pages; and one
// line over them. His notes, 9 Dec: first "summary page can have all the stickers together with the user's profile pic in the
// center maybe with a caption", then "lets make the summary spread cleaner, no profile picture, need sticker names, for
// each". So it is a plain grid: every sticker the same size on the same lines, turned only a few degrees so it still reads
// as stuck on, and no picture. Half the entries go on each page, so a short year is spread over both.
// It is a page like the others, not a sheet of paper: one deep slice violet across both pages with the pages' own foil on
// it, the names in the entry-name style and the line in Header/H3, all white (his note, 9 Dec: "take the other pages as a
// sample space and the design language, and figure out how best we can use all that real estate for both these pages").
const SUMMARY_GROUND = '#2A1466';
const STICKER = 58; const ACROSS = 280 / 3; const DOWN = 88; // a sticker's box; a column's width inside the 32px margins; a row: the sticker, 6, its name, 8
const TURNS = [-4, 3, -3, 4, -3, 4]; // how each place's sticker is turned, degrees
export function Summary({ hand, name, lower, lean }) {
  const half = Math.ceil(hand.length / 2); const mine = lower ? hand.slice(half) : hand.slice(0, half);
  const top = lower ? (246 - (Math.ceil(mine.length / 3) * DOWN - 8)) / 2 : 62; // under the line on the upper page; in the middle of the lower one
  return (
    <div style={{ ...fill, background: SUMMARY_GROUND, color: WHITE, fontFamily: FONT }}>
      <Foil lean={lean} quiet />
      {!lower && <p style={{ ...H3, position: 'absolute', left: 32, top: 26 }}>{name}&rsquo;s 2026</p>}
      {mine.map((c, k) => {
        const row = Math.floor(k / 3); const inRow = Math.min(3, mine.length - row * 3); // a short last row sits in the middle
        return (
          <figure key={c.id} data-summary-sticker={c.id} style={{ position: 'absolute', left: 172 + ((k % 3) - (inRow - 1) / 2) * ACROSS, top: top + row * DOWN, width: ACROSS, margin: 0, transform: 'translateX(-50%)', textAlign: 'center' }}>
            <img src={`/recap/stickers/${c.id}.webp`} alt="" draggable={false} style={{ display: 'block', width: STICKER, height: STICKER, margin: '0 auto', objectFit: 'contain', transform: `rotate(${TURNS[k % 6]}deg)` }} />
            <figcaption style={{ ...NAME, marginTop: 6 }}>{c.name}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
