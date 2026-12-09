// What is on the vertical passbook's pages and boards (PassbookVerticalGame.jsx turns them, and says what the game is).
// A page's matter is drawn 370 x 259, upright; Side turns it into the book's own frame, where the spine is at the left.
import React from 'react';
import { copyFor } from './copy.js';
import { motion, useTransform } from 'framer-motion';
import { USERS, deal } from './wrap.js';
import { CARD_SETS, IRIS, IRIS_LIGHT } from './PackGame.jsx';
import { Foil } from './PassbookPage.jsx';

// His frames (slice wrapped file, section "Passbook vertical", 155:4419) draw an entry's whole opening as one 246 x 344 frame
// with the fold across its middle at 172, so a page is 246 x 172 of his px. It was 370 x 272; it is now that shape, 370 wide
// (K of his px a px), so every place in his frames is a place on the page as it stands.
const H = 370; const K = H / 246; const W = 172 * K; // a page in the book's own frame: W out from the spine, H along it. On screen, turned, it is 370 wide and 259 tall
const FONT = 'Rubik, sans-serif';
const V500 = '#D30AD7';
// The cover: the one he picked of four on 9 Dec ("the valentino one"): one solid slice colour and white foil. The picture is
// the material alone (generated, no lettering); the wordmark and the words are set in code.
const COVER = { art: '/recap/covers/valentino.webp', board: V500, edge: '#8E0791', wash: ['#D30AD7', '#8A5CF0'] };
const fill = { position: 'absolute', inset: 0 };
const within = (v) => Math.max(0, Math.min(100, v));

// ---- What is on the pages. A page's matter is drawn 370 x 272 and turned a quarter turn against the book's (Side), so it reads upright.
const Side = ({ children }) => <div style={{ position: 'absolute', left: (W - H) / 2, top: (H - W) / 2, width: H, height: W, transform: 'rotate(-90deg)', fontFamily: FONT }}>{children}</div>;
// Type on the cover, from the DLS scale: Caption.
const T = { cap: { margin: 0, fontWeight: 400, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px' } };
const LOGO = 'url(/assets/splash_logo.svg) center / contain no-repeat';
const Mark = ({ width, style }) => <div style={{ width, aspectRatio: '140 / 56', background: 'currentColor', WebkitMask: LOGO, mask: LOGO, ...style }} />;

// The glass object, in the box his frame gives it (left, top, width, height, in his px; the picture fills it as Figma's image
// fill does, cover, centred). The box is the frame's, so the object runs on over the fold from the top page to the bottom one.
// Deal hunter's bolt is turned 7.46 degrees in his frame (155:4506) about the box's middle: the fifth number. As on the cards: it
// slides a little with the lean and the film is on the object only, masked by the picture.
const BOX = { busy: [90.97, 107.63, 211.63, 295.98], milestone: [92.09, 112.46, 208.67, 291.82], regular: [30.99, 61.2, 297.12, 415.5], quick: [50.54, 76.47, 271.64, 379.83], bestie: [74.94, -119.02, 252.22, 352.73], interest: [81.61, 105.25, 217.47, 304.13], catch: [30.17, -202.48, 303.58, 424.51, 7.46], lucky: [48.81, 80.97, 259.35, 362.7], slab: [37.71, 79.05, 265.13, 370.72], glowup: [67.32, 87.42, 239.36, 334.73], vibe: [84.76, 84.14, 233.23, 326.16] };
function Glass({ id, lean }) {
  const [left, top, width, height, turn = 0] = BOX[id] || BOX.busy; const pic = `${CARD_SETS.cut.dir}/${id}.webp`;
  const x = useTransform(lean.y, (a) => a * 0.25); const y = useTransform(lean.x, (b) => -b * 0.25);
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 2.2)}% ${within(50 + b * 3)}%`);
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 2)}% ${within(50 - b * 3)}%`);
  const up = useTransform([lean.y, lean.x], ([a, b]) => Math.min(0.62, 0.39 + (Math.abs(a) + Math.abs(b)) * 0.013));
  const mask = { WebkitMaskImage: `url(${pic})`, maskImage: `url(${pic})`, WebkitMaskSize: 'cover', maskSize: 'cover', WebkitMaskPosition: 'center', maskPosition: 'center', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' };
  return (
    <motion.div style={{ position: 'absolute', left, top, width, height, rotate: turn, x, y }}>
      <img src={pic} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%', objectFit: 'cover' }} />
      <motion.div style={{ ...IRIS, ...mask, opacity: up, backgroundPosition: at }} />
      <motion.div style={{ ...IRIS_LIGHT, ...mask, backgroundPosition: back }} />
    </motion.div>
  );
}
// A board is not foil: one soft band of light crosses it as the book leans, as on the upright passbook's covers.
function Sheen({ lean }) {
  const x = useTransform([lean.y, lean.x], ([a, b]) => `${(a * 3 + b * 1.2).toFixed(2)}%`);
  return <motion.div style={{ position: 'absolute', top: '-20%', bottom: '-20%', left: '10%', width: '80%', skewX: -12, x, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.16) 50%, rgba(255,255,255,0))', pointerEvents: 'none' }} />;
}

// An entry: his frame, the whole opening, drawn in his px and scaled up to the page (K). The top page shows its upper half, the
// bottom page its lower half (low). His note, 9 Dec, with the frames: "update these styles in passbook vertical". Both pages are
// the entry's colour, as in every frame, so the colour switch (debug panel, Passbook vertical: pages) and the bottom page switch
// no longer change an entry; the brand logos and the punched page number are not in his frames, so they are gone.
// The words, 32 in, 182 wide: Header/H3 for the line, Caption for the stat. The name, small, at the foot of the bottom page
// (304.43 down in frames 1 to 4, 296 in the rest), or at the head of the top page where the words sit low (Ride or die and
// Deal hunter, under the object that comes down from the top). Glow up's frame has no name; it keeps the place of the rest.
const H3 = { margin: 0, fontWeight: 500, fontSize: 20, lineHeight: '24px', letterSpacing: '0.4px' };
const CAPTION = { margin: 0, fontWeight: 400, fontSize: 12, lineHeight: '16px', letterSpacing: '0.24px' };
const SMALL = { margin: 0, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px' };
const LOW = { bestie: [192, 32], catch: [245.85, 32] }; // the words' top and the name's top, where they are not 32 and at the foot
const FOOT = { busy: 304.43, milestone: 304.43, regular: 304.43, quick: 304.43 }; // the name's top; 296 for the rest
const Half = ({ low, w = 246, h = 344, k = K, children }) => <div style={{ position: 'absolute', left: (H - w * k) / 2, top: low ? -(h / 2) * k : 0, width: w, height: h, transformOrigin: '0 0', transform: `scale(${k})` }}>{children}</div>;
// The name as the ground (debug panel: vbookName 'pattern'; his variant, section "name is the BG", 155:6060): the entry's name,
// in capitals, run across the bottom page behind the object, a row every 34, every other row a step of 85.49 to the right,
// the repeats 8.55 apart; and no small name. His rows are Rubik Bold; the brand's type is 400 and 500 only, so they are 500.
// His two frames both have the words on the top page. Where the words sit on the bottom page (Ride or die, Deal hunter: LOW),
// white words straight over the pattern were hard to read, so there the pattern runs across the top page instead, behind the
// object that comes down from the top, and ends as far above the fold as it starts below it elsewhere (high).
const ROW = { display: 'flex', gap: 8.55, whiteSpace: 'nowrap', margin: 0, fontWeight: 500, fontSize: 22.8, lineHeight: '30.8px', letterSpacing: '-0.68px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.15)' };
const Pattern = ({ name, high }) => (
  <div aria-hidden="true" style={{ position: 'absolute', left: -163, top: high ? 3 : 175, display: 'flex', flexDirection: 'column', gap: 3 }}>
    {[0, 1, 2, 3, 4].map((r) => <p key={r} style={{ ...ROW, paddingLeft: r % 2 ? 85.49 : 0 }}>{Array.from({ length: 8 }, (_, k) => <span key={k}>{name}</span>)}</p>)}
  </div>
);
const Entry = React.memo(({ c, low, lean, lead, pattern }) => { // memo: a step re-renders the game, and every page in view went with it; at 6x CPU the script run at a tap was 15 to 20ms, the odd frame dropped then, and this takes a little off it
  if (c.id === 'streak') return <Streak c={c} low={low} lean={lean} lead={lead} />;
  const copy = copyFor(c, lead); const [wordsAt, nameAt] = LOW[c.id] || [32, FOOT[c.id] || 296];
  return (
    <div style={{ ...fill, overflow: 'hidden', background: CARD_SETS.cut.ground[c.id], color: '#FFFFFF' }}>
      <Foil lean={lean} />
      <Half low={low}>
        {pattern && <Pattern name={c.name} high={!!LOW[c.id]} />}
        <Glass id={c.id} lean={lean} />
        <div style={{ position: 'absolute', left: 32, top: wordsAt, width: 182, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p style={H3}>{copy.heading}</p>
          <p style={CAPTION}>{copy.subtext}</p>
        </div>
        {!pattern && <p style={{ ...SMALL, position: 'absolute', left: 32, top: nameAt, whiteSpace: 'nowrap' }}>{c.name}</p>}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 171.5, height: 1, background: '#F5F5F5' }} /> {/* the fold, his Vector 1 */}
      </Half>
    </div>
  );
});
// The hot streak, his two sideways frames (155:5197), each a page of 344 x 246 of his px (they are drawn larger than the other
// frames' pages: each is fitted to its page as it stands, centred). Top page: the run's dates, a hairline 14 under them, then a
// dot a day, seven to a row across 280, rows 28 apart (closer, if a long run would go past the frame's 182). No dot is drawn
// where the last row runs out: his places there are empty. Bottom page: the name, and 8 under it the line. No object.
const Streak = ({ c, low, lean, lead }) => {
  const days = parseInt(c.short[0], 10) || 0; const rows = Math.ceil(days / 7); const pitch = Math.min(28, (182 - 58 - 12) / Math.max(1, rows - 1));
  return (
    <div style={{ ...fill, overflow: 'hidden', background: CARD_SETS.cut.ground.streak, color: '#FFFFFF' }}>
      <Foil lean={lean} />
      <Half w={344} h={246} k={Math.min(H / 344, W / 246)}>
        {low ? (
          <div style={{ position: 'absolute', left: 32, top: 32, width: 280, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p style={SMALL}>{c.name}</p>
            <p style={H3}>{copyFor(c, lead).heading}</p>
          </div>
        ) : (
          <div role="img" aria-label={`${days} days in a row, ${c.more}`} style={{ position: 'absolute', left: 32, top: 32, width: 280, height: 182 }}>
            <p style={{ margin: 0, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px' }}>{c.more}</p>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 37.5, height: 1, background: 'rgba(255,255,255,0.2)' }} />
            {Array.from({ length: days }, (_, d) => <i key={d} style={{ position: 'absolute', left: (d % 7) * (268 / 6), top: 58 + Math.floor(d / 7) * pitch, width: 12, height: 12, borderRadius: 6, background: '#FFFFFF' }} />)}
          </div>
        )}
      </Half>
    </div>
  );
};
// The summary, the book's last opening (his notes, 9 Dec: "summary page can have all the stickers together", then "lets make the
// summary spread cleaner, no profile picture, need sticker names, for each"): laid out as the upright passbook's Summary
// (PassbookPage.jsx), whose two halves are 344 x 246, the hot streak's page here, so each is fitted to its page as the streak's
// is: the line and half the stickers on the top page, the rest on the bottom one, nothing across the fold, a strict grid three
// to a row in the book's order. Here it is white, not that book's violet (his note, 9 Dec: "the summary screen on the passbook
// vertical background should be white"), so it is its own copy: no foil (it would grey the white), the type in ink, and each
// sticker a soft shadow of its own, as its white die-cut edge is white on white.
const INK = '#1A0B33';
const STICKER = 58; const ACROSS = 280 / 3; const DOWN = 88; const TURNS = [-4, 3, -3, 4, -3, 4]; // the upright book's grid: a sticker's box, a column, a row, each place's turn
const Recap = ({ hand, name, lower }) => {
  const half = Math.ceil(hand.length / 2); const mine = lower ? hand.slice(half) : hand.slice(0, half);
  const top = lower ? (246 - (Math.ceil(mine.length / 3) * DOWN - 8)) / 2 : 62; // under the line on the top page; in the middle of the bottom one
  return (
    <div style={{ ...fill, overflow: 'hidden', background: '#FFFFFF', color: INK }}>
      <Half w={344} h={246} k={Math.min(H / 344, W / 246)}>
        {!lower && <p style={{ ...H3, position: 'absolute', left: 32, top: 26 }}>{name}&rsquo;s 2026</p>}
        {mine.map((c, k) => {
          const row = Math.floor(k / 3); const inRow = Math.min(3, mine.length - row * 3); // a short last row sits in the middle
          return (
            <figure key={c.id} style={{ position: 'absolute', left: 172 + ((k % 3) - (inRow - 1) / 2) * ACROSS, top: top + row * DOWN, width: ACROSS, margin: 0, transform: 'translateX(-50%)', textAlign: 'center' }}>
              <img src={`/recap/stickers/${c.id}.webp`} alt="" draggable={false} style={{ display: 'block', width: STICKER, height: STICKER, margin: '0 auto', objectFit: 'contain', transform: `rotate(${TURNS[k % 6]}deg)`, filter: 'drop-shadow(0 1px 2.5px rgba(26,11,51,0.22))' }} />
              <figcaption style={{ ...SMALL, marginTop: 6 }}>{c.name}</figcaption>
            </figure>
          );
        })}
      </Half>
    </div>
  );
};
// The boards' outsides: the material, and white foil on it. The spine runs along the top of the front and the foot of the back.
const foil = { filter: 'drop-shadow(0 0.6px 0 rgba(255,255,255,0.18)) drop-shadow(0 -0.5px 0 rgba(0,0,0,0.35))' };
const Material = () => <img src={COVER.art} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%', objectFit: 'cover' }} />;
const Cover = ({ lean, name }) => (
  <div style={{ ...fill, background: COVER.board, color: '#FFFFFF' }}>
    <Material />
    <Sheen lean={lean} />
    <div style={{ ...fill, ...foil }}>
      <Mark width={64} style={{ position: 'absolute', left: 24, top: 30 }} />
      <p style={{ position: 'absolute', left: 24, bottom: 46, margin: 0, fontWeight: 500, fontSize: 40, lineHeight: '48px', letterSpacing: '-0.4px' }}>Passbook</p>
      <p style={{ position: 'absolute', left: 24, bottom: 24, ...T.cap, opacity: 0.9 }}>{name}</p>
    </div>
  </div>
);
const Back = ({ lean }) => <div style={{ ...fill, background: COVER.board, color: '#FFFFFF' }}><Material /><Sheen lean={lean} /><div style={{ ...fill, display: 'grid', placeItems: 'center', ...foil }}><Mark width={64} /></div></div>;

export { Back, COVER, Cover, Entry, FONT, H, Recap, Side, W, fill };

if (import.meta.env.DEV) { // the check: every card the game deals has its object's box from his frames (the streak has no object)
  const ids = Object.values(USERS).flatMap(deal).map((c) => c.id);
  console.assert(ids.every((id) => id === 'streak' || BOX[id]), 'PassbookVerticalPage: BOX', ids.filter((id) => id !== 'streak' && !BOX[id]));
}
