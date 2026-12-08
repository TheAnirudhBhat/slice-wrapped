// slice wrapped 2026 as a passbook: a game of its own beside the card pack, the town and the quiz (debug panel, Recap: game).
// You open the book and turn its pages, one entry of your year to a page. Inside the back cover is a ledger of all of them,
// and from there the book just closes: no page is turned, the back cover comes over (his note, 8 Dec: "After the last summary
// page, it should not flip pages. It should just close the book").
// His brief, 8 Dec: "Passbook was supposed to be another game type where we go through each and every one of the pages of the
// book. The book pages should have the same holographic effect as the cards we have made. The art on each page should be an
// object in the corner." What is printed on a page is in PassbookPage.jsx; this file is the book: its boards, its paper,
// how a page turns and how the book shuts.
// The light, after his note of 8 Dec ("Shine when turning pages is all over the place. Doesn't look realistic"): nothing
// sweeps across a page that is lying flat, because a flat page has not moved in the light. A board (the covers) does swing,
// so one band of light crosses the face you can see. A page of paper catches light in one place only, where it bends: a
// highlight that rides with the fold, and the white back of the folded part, which is pearly and shaded where it rolls.
// ponytail: a turning page is a flat fold with painted shading, not a bent sheet. A real roll needs a mesh or a shader.
// The sideways pages: on a page whose matter is wider than it is tall, the whole book turns a quarter turn, spine to the top,
// the way a real passbook is read, and turns back upright for the next page. Then the two open pages are one above the other
// and the page is 344 x 246. His note, 8 Dec: "We can also have it so that the passbook rotates on certain pages. That's just a
// new quirk.. we'll have to rotate the book to show it horizontally"; of the pages put to him he picked two ("Streak + ledger"):
// the streak, a run of days from one date to another, and the ledger, whose lines no longer run out of room. (wideLeaves)
// The cost: a page turned sideways has to fit the screen's width, so it is about three quarters of its upright size.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, motionValue, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import AppBar from '../../components/AppBar.jsx';
import { tick } from '../../utils/haptics.js';
import { USERS, deal } from './wrap.js';
import { CARD_SETS, CloseGlyph, IRIS, IRIS_LIGHT, WASH, wash } from './PackGame.jsx';
import { Entry, Ledger, PAPER } from './PassbookPage.jsx';

const W = 246; const H = 344; // a page, in the card's own units: the cut-out layouts are written for this size
const FONT = 'Rubik, sans-serif';
// The covers (debug panel, Passbook: cover). His note, 8 Dec: "let's explore more covers for the passbook. Right now, it looks
// really funky"; of the five made for that he picked pearl ("this one looks good"), so it is the default. Each of the five is a
// flat picture of the front and one of the back (public/recap/covers, 960 x 1280, drawn to cover the board). ink: the colour
// of the words set on the back. board: the board's own colour, under the picture. edge: its cut edge.
// swirl is the first cover: one picture of a whole book (the book itself is x 153 to 813, y 81 to 1197 in it), cropped to the
// front, and for the back enlarged until only its foil shows and mirrored so the spine is on the other side.
const flatCover = (name, ink, board, edge) => ({ front: `/recap/covers/${name}-front.jpg`, back: `/recap/covers/${name}-back.jpg`, ink, board, edge });
const COVERS = {
  pearl: flatCover('pearl', '#2A1466', '#F3F0FA', '#CFCADF'), leather: flatCover('leather', '#FFFFFF', '#3A2459', '#24153B'), band: flatCover('band', '#FFFFFF', '#D30AD7', '#8E0791'),
  guilloche: flatCover('guilloche', '#FFFFFF', '#1A1330', '#0F0A1F'), silver: flatCover('silver', '#2A1466', '#D5D7E2', '#AEB1C0'),
  swirl: { front: '/recap/cards/passbook.jpg', back: '/recap/cards/passbook.jpg', crop: [{ width: 357.8, left: -57, top: -90 }, { width: 1100, left: -679, top: -103, transform: 'scaleX(-1)' }], ink: '#FFFFFF', board: '#1B0B4B', edge: 'linear-gradient(180deg, #3A1F9A, #1B0B4B)' },
};
const coverArt = (cover, side) => <img src={side ? cover.back : cover.front} alt="" draggable={false} style={cover.crop ? { position: 'absolute', maxWidth: 'none', ...cover.crop[side] } : { ...fill, width: '100%', height: '100%', objectFit: 'cover' }} />;
const GREY = 'rgba(20,20,28,0.14)'; // the grey behind the book: a veil over the app's background, so it is a light grey in the light theme and next to nothing in the dark one, where a pale cover stands out anyway
const LAG = 0.55; // with no summary the last page and the back board go over on one tap: the board starts this long after the page, once the page is nearly down
const TURN = { duration: 0.85, ease: [0.4, 0, 0.2, 1] }; const BOARD = { duration: 1.05, ease: [0.4, 0, 0.15, 1] }; // a page; a cover, which is heavier
const RIGHT = '4px 14px 14px 4px'; const LEFT = '14px 4px 4px 14px'; // a page's corners, right of the spine and left of it
const fill = { position: 'absolute', inset: 0 };
const within = (v) => Math.max(0, Math.min(100, v));

// The cards' film on the front cover: the colour film, its ribbon of light and a soft glare, each placed by how the book leans.
function Film({ lean }) {
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 4)}% ${within(50 + b * 5)}%`);
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 4)}% ${within(50 - b * 5)}%`);
  const up = useTransform([lean.y, lean.x], ([a, b]) => Math.min(0.6, 0.3 + (Math.abs(a) + Math.abs(b)) * 0.03));
  const glare = useTransform([lean.y, lean.x], ([a, b]) => `radial-gradient(75% 55% at ${50 - a * 5}% ${40 - b * 5}%, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.08) 40%, rgba(255,255,255,0) 72%)`);
  return (
    <>
      <motion.div style={{ ...IRIS, opacity: up, backgroundPosition: at }} />
      <motion.div style={{ ...IRIS_LIGHT, backgroundPosition: back }} />
      <motion.div style={{ ...fill, mixBlendMode: 'screen', background: glare }} />
    </>
  );
}

// A band of light across a board, at x% of its width and of strength k.
const band = (x, k) => `linear-gradient(100deg, rgba(255,255,255,0) ${x - 24}%, rgba(255,255,255,${k.toFixed(3)}) ${x}%, rgba(255,255,255,0) ${x + 24}%)`;

// One leaf of the book: a front (what you read, on the right) and a back (what it shows once turned, on the left).
// angle: how far it has gone over, 0 flat on the right to -180 flat on the left. above: the same for the leaf over it.
// pull: the finger's drag, which only the leaf on top takes. full: draw what is on it (the leaves near the open one).
// A turned leaf stays where it lands, so the turned pages pile up on the left, the last one turned on top.
// Every page's back is white with a pearly film that answers the book's lean (his note, 8 Dec: "All the left pages in the
// book should be white, but they should still have that shiny feel"); a board can carry its own back (reverse).
//
// stiff: a board (the two covers). It swings over on the spine in one piece, in 3D.
// Otherwise it is paper, and turns like paper: it comes up from its bottom-right corner, folds along a slanted crease, and the
// crease travels to the spine, standing up straight as it gets there, so the page ends flat on the other side (his note,
// 8 Dec: "It should come in from the corner, and the page should fold and go to the other side"). It is drawn flat, with
// transforms only: one clip whose right edge is the crease holds the front (kept where it is) and the back (the page mirrored
// in the crease); what is past the crease is cut off, and the next page shows there. Everything that shades the fold is
// drawn inside the page or inside the folded part, so none of it can run off the book.
// Turned back, a page does exactly that the other way round: it comes back over the spine folded, opens out across the page,
// and its corner is the last thing to lie down (his note, 8 Dec: "it should turn the same way it turned in the initial place,
// but just opposite"). Nothing is drawn outside the page and the folded part: no shadow around the fold, which showed over the
// top of the book (his note, 8 Dec: "There should be no artifacting or shadows when I turn pages").
const PEARL = 'linear-gradient(125deg, rgba(217,79,196,0.26), rgba(138,92,240,0.2) 22%, rgba(74,134,240,0.2) 42%, rgba(53,194,207,0.2) 60%, rgba(216,194,74,0.18) 78%, rgba(232,136,79,0.26))';
const RISE = 'linear-gradient(270deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.04) 12%, rgba(255,255,255,0) 18%, rgba(255,255,255,0.42) 34%, rgba(255,170,235,0.2) 48%, rgba(140,225,255,0.16) 62%, rgba(255,255,255,0) 100%)'; // the front, coming up to the crease: dark where it goes over, then the foil's glare where it rises, with a little of its colour after it
const ROLL = 'linear-gradient(270deg, rgba(26,11,51,0.26) 0%, rgba(26,11,51,0.07) 11%, rgba(255,255,255,0) 16%, rgba(255,255,255,0.95) 30%, rgba(255,160,232,0.42) 42%, rgba(150,190,255,0.42) 54%, rgba(130,240,222,0.3) 66%, rgba(255,255,255,0) 100%)'; // the back, coming away from the crease: the underside of the roll, then a glare where the roll faces the light, and the foil's colours after it
const CAST = 'linear-gradient(90deg, rgba(0,0,0,0.12), rgba(0,0,0,0))'; // the page under the fold is a touch darker right beside it, inside the page only
const THICK = 5; // a cover is a board this thick
const WW = 3 * W; const PAD = 2 * H; // the clip's box: far wider and taller than a page, so only its right edge (the crease) ever cuts
const OVER = 90; const FOOT = `${OVER + H}px`; // a strip along the crease runs this far past the page's head and foot, so that leaning 34 degrees it still covers the page; FOOT is the page's foot from the strip's top
const crease = (v) => [W * (1 - v), 34 * (1 - v) ** 1.5]; // where the crease meets the page's foot, px from the spine, and its slant, degrees: from the corner, leaning, to the spine, upright
function Leaf({ j, count, top, stiff, rear, under, angle, above, pull, lean, ground, edge, full, film, reverse, children }) {
  const total = useTransform([angle, pull], ([a, p]) => Math.max(-180, top ? a + p : a));
  const t = useTransform(total, (a) => Math.min(1, Math.abs(a) / 180));
  const order = useTransform(t, (v) => (v < 0.002 ? count - j : v > 0.998 ? j + 1 : count + 2 + (v < 0.5 ? count - j : j + 1))); // on the right the first leaf is on top; on the left, the last one turned; a leaf in mid-turn is over both, and of two in mid-turn the one nearer its pile is on top (quick taps back)
  const sheen = useTransform(t, (v) => { const u = Math.min(1, v * 2); return band(118 - u * 136, Math.sin(Math.PI * u) * 0.4); }); // a board's front: the light crosses it while it lifts, and is gone as it stands edge on
  const land = useTransform(t, (v) => { const u = Math.max(0, v * 2 - 1); return band(118 - u * 136, Math.sin(Math.PI * u) * 0.34); }); // a board's back: the same light, as it comes down
  const shade = useTransform(above, [0, -12, -90, -180], [0, 0.4, 0.18, 0]); // the board's shadow on the page under it, deepest at the spine as it starts to lift
  const pearlAt = useTransform([t, lean.y], ([v, l]) => `${within(50 + (1 - v) * 46 + l * 4)}% 50%`); // the back's film moves a little as the page comes over, and with the book's lean once it lies flat
  const mid = (a) => a < -0.5 && a > -179.5; const [busy, setBusy] = useState(false); // in mid-turn, or the leaf over it is: what is on it stays drawn until both have landed, however fast the taps come
  useMotionValueEvent(total, 'change', (a) => setBusy(mid(a) || mid(above.get()))); useMotionValueEvent(above, 'change', (a) => setBusy(mid(a) || mid(total.get())));
  const show = full || busy;
  const place = (sx, turn) => (x) => { const [b, f] = crease(x); return turn ? `rotate(${(sx * f).toFixed(3)}deg) translateX(${(sx * b).toFixed(2)}px)` : `translateX(${(sx * b).toFixed(2)}px) rotate(${(sx * f).toFixed(3)}deg)`; };
  const edgeF = useTransform(t, place(1, false)); const edgeB = useTransform(t, place(-1, false)); // put a strip's edge on the crease, as the front sees it (which is also the clip itself) and as the back does
  const keepF = useTransform(t, place(-1, true)); const keepB = useTransform(t, place(1, true)); // where the front and the back are in the clip: the front stays put, the back is the page mirrored in the crease
  const curl = useTransform(t, (x) => Math.min(1, x * 10) * Math.min(1, (1 - x) * 10)); // the fold's shading: there only while there is a fold
  const swung = useTransform(t, (x) => (x > 0.002 && x < 0.998 ? 1 : 0)); // a board's cut edge, only while it swings: lying flat it cannot be seen, and with the book turned sideways it showed as a line over the top
  const front = (
    <>
      {show && children}
      {show && film && <Film lean={lean} />}
      {show && stiff && <motion.div style={{ ...fill, mixBlendMode: 'screen', background: sheen }} />}
      {show && under && <motion.div style={{ ...fill, opacity: shade, background: 'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.5) 30%, rgba(0,0,0,0) 80%)' }} />}
      <div style={{ ...fill, background: 'linear-gradient(90deg, rgba(0,0,0,0.22) 0, rgba(0,0,0,0.06) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the gutter: the page dips into the spine */}
    </>
  );
  const back = reverse || (
    <>
      {show && <motion.div style={{ ...fill, background: PEARL, backgroundSize: '260% 100%', backgroundPosition: pearlAt }} />}
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(26,11,51,0.16) 0, rgba(26,11,51,0.04) 5%, rgba(26,11,51,0) 12%)' }} /> {/* its gutter is on its right */}
      <div style={{ ...fill, borderRadius: LEFT, boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.14)' }} /> {/* a hairline, so a white page has an edge on a white screen */}
    </>
  );
  if (stiff) {
    // A board lies on the far side of the pages from the spine's point of view: the front cover's outside is THICK above them
    // while it is shut, the back board's outside THICK under them until it comes over. So each has its inside face in the
    // pages' own plane and its outside face THICK away, with its cut fore-edge between them: that is the edge you see as a
    // board swings. It runs the board's full height: stopped 12px short of the rounded corners, it left the top and bottom of an
    // edge-on cover empty (his note, 8 Dec: "the thickness of the book cover is odd on the top and bottom when the cover is 90°"). The head and the foot have no drawn edge: from in front of the
    // book you never see them, and drawn they showed as stray lines above and below the cover (his note, 8 Dec: "Something
    // wrong with the top and bottom part of the thick cover"). Flat on, no edge can be seen at all, so the outside face has
    // a board's bevel instead: a lit line along its head and spine side, a dark one along its fore-edge and foot.
    const face = { ...fill, overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
    const bevel = (round, sx) => <div style={{ ...fill, borderRadius: round, boxShadow: `inset ${sx}px 1px 0 rgba(255,255,255,0.3), inset ${-1.5 * sx}px -2px 0 rgba(10,4,40,0.55)` }} />;
    return (
      <motion.div style={{ ...fill, zIndex: order, transformOrigin: '0% 50%', rotateY: total, transformStyle: 'preserve-3d', pointerEvents: 'none', willChange: show ? 'transform' : undefined }}>
        <div style={{ ...face, borderRadius: RIGHT, background: ground, ...(rear ? null : { transform: `translateZ(${THICK}px)` }) }}>{front}{rear ? null : bevel(RIGHT, 1)}</div>
        <div style={{ ...face, borderRadius: LEFT, transform: `rotateY(180deg)${rear ? ` translateZ(${THICK}px)` : ''}`, background: '#FCFBFE' }}>
          {back}
          {show && <motion.div style={{ ...fill, mixBlendMode: 'screen', background: land }} />}
          {rear ? bevel(LEFT, -1) : null}
        </div>
        <motion.div style={{ position: 'absolute', left: W - THICK / 2, top: 0, width: THICK, height: H, borderRadius: THICK / 2, opacity: swung, background: edge, transform: `translateZ(${(rear ? -THICK : THICK) / 2}px) rotateY(90deg)` }} />
      </motion.div>
    );
  }
  const strip = (wide) => ({ position: 'absolute', top: -OVER, width: wide, height: H + 2 * OVER, opacity: curl });
  const layer = show ? 'transform' : undefined; // the clip, the front and its highlight are layers of their own, so a turn only moves them: nothing on a page is painted again
  return (
    <motion.div style={{ ...fill, zIndex: order, pointerEvents: 'none' }}>
      <div style={{ ...fill, overflow: 'hidden', borderRadius: RIGHT }}>
        <motion.div style={{ ...strip(40), left: 0, transformOrigin: `0px ${FOOT}`, transform: edgeF, background: CAST }} />
      </div>
      <motion.div style={{ position: 'absolute', left: -WW, top: -PAD, width: WW, height: H + 2 * PAD, overflow: 'hidden', transformOrigin: `${WW}px ${PAD + H}px`, transform: edgeF, willChange: layer }}>
        <motion.div style={{ position: 'absolute', left: WW, top: PAD, width: W, height: H, transformOrigin: `0px ${H}px`, transform: keepF, borderRadius: RIGHT, overflow: 'hidden', background: ground, willChange: layer }}>
          {front}
          <motion.div style={{ ...strip(72), left: -72, transformOrigin: `72px ${FOOT}`, transform: edgeF, background: RISE, willChange: layer }} /> {/* the one highlight of a turn: it rides with the fold */}
        </motion.div>
        <motion.div style={{ position: 'absolute', left: WW - W, top: PAD, width: W, height: H, transformOrigin: `${W}px ${H}px`, transform: keepB, borderRadius: LEFT, overflow: 'hidden', background: '#FCFBFE' }}>
          {back}
          <motion.div style={{ ...fill, opacity: curl, background: 'rgba(52,30,110,0.09)' }} /> {/* off the book the back is out of the light, a shade under white, so the glare on its roll shows */}
          <motion.div style={{ ...strip(170), left: W - 170, transformOrigin: `170px ${FOOT}`, transform: edgeB, background: ROLL }} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

// Which leaves are read sideways: the streak's page, and the ledger (inside the back board, the last leaf). Leaf 0 is the cover, so a card is at its place + 1.
export const wideLeaves = (hand, summary = true) => new Set([hand.findIndex((c) => c.id === 'streak') + 1, summary && hand.length + 1].filter(Boolean));
// A page laid sideways: its matter is drawn 344 x 246 and turned a quarter turn against the book's, so it reads upright once the book has turned.
const Sideways = ({ children }) => <div style={{ position: 'absolute', left: (W - H) / 2, top: (H - W) / 2, width: H, height: W, transform: 'rotate(-90deg)' }}>{children}</div>;

// The outside of the back board, which is what you are left with once the book has shut: the cover's own foil (the cover
// picture enlarged until only its foil shows, mirrored so the spine is on the other side) and a line to end on. His note, 8 Dec: "after that, the book should also close, and it should say something like,
// 'That's all, folks.' And maybe even something else which is delightful.. consistent with the cover and sort of leave you
// on a good note." The words are a first go; he said he was not sure of the copy.
function BackCover({ count, cover }) {
  return (
    <div style={{ ...fill, background: cover.board, color: cover.ink }}>
      {coverArt(cover, 1)}
      {cover.crop && <div style={{ ...fill, background: 'linear-gradient(180deg, rgba(27,11,75,0.15) 0%, rgba(27,11,75,0.55) 55%, rgba(27,11,75,0.8) 100%)' }} />} {/* the first cover's foil is busy: it is dimmed under the words */}
      <div style={{ position: 'absolute', left: 24, right: 24, top: 62, textAlign: 'center' }}>
        <p style={{ margin: 0, fontFamily: "'Instrument Serif', serif", fontStyle: 'italic', fontSize: 40, lineHeight: '40px', letterSpacing: '-0.6px' }}>That&apos;s all, folks</p>
        <p style={{ margin: '12px 0 0', fontFamily: FONT, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', opacity: 0.85 }}>{count} entries. One good year.<br />See you in 2027.</p>
      </div>
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(0,0,0,0.3) 0, rgba(0,0,0,0.08) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the spine is on the right of a back cover */}
    </div>
  );
}

export default function PassbookGame({ onClose, opts }) {
  const calm = useReducedMotion();
  const hand = useMemo(() => deal(USERS[opts.user] || USERS.heavy), [opts.user]);
  // The leaves: 0 the front cover, 1 to N the entries, and last the back board, with the back cover outside it.
  // at: the leaf on top. end: every leaf over, which is the book shut on its back.
  // summary: the year's ledger is printed inside the back board, and the book stops there before it shuts. It is a choice and
  // off unless picked (debug panel, Passbook: summary page; his note, 8 Dec: "lets remove the summary page from the last, have
  // it optional in the debug panel"). Off, the board's inside is bare and the book never rests on it: one tap on the last
  // entry turns that page and brings the back board over after it, and one tap back from the shut book undoes both (step).
  const summary = opts.bookSummary === 'on'; const cover = COVERS[opts.bookCover] || COVERS.pearl;
  const N = hand.length; const last = N + 1; const end = last + 1;
  const [at, setAt] = useState(0); const shut = at === end;
  const step = (a, d) => { const n = Math.max(0, Math.min(end, a + d)); return !summary && n === last ? (d > 0 ? end : last - 1) : n; };
  useEffect(() => { if (!summary) setAt((a) => (a === last ? last - 1 : a)); }, [summary, last]); // the summary switched off while it was open
  const wide = useMemo(() => wideLeaves(hand, summary), [hand, summary]); const turned = wide.has(at); // the open page is read sideways: the book is turned
  useEffect(() => { setAt(0); }, [opts.user]);
  useEffect(() => { if (import.meta.env.DEV) window.__book = { at, last, end, hold: (j, a) => angles[j].set(a) }; }); // hold: put leaf j at angle a, to look at a turn standing still
  // Every leaf's angle. A leaf under the open one is flat (0); one that has been turned is right over (-180). They are eased to
  // where they belong whenever the open leaf changes. Shut, the book lies left of its spine, so it slides to the middle as the
  // back board comes over (the slide is on the book itself, below; his note, 8 Dec: "then it should come in the center, like
  // how a real book would behave").
  const angles = useMemo(() => Array.from({ length: 24 }, () => motionValue(0)), []); const flat = useMotionValue(0);
  // One thing at a time around a cover. A cover is a board swinging through the air in 3D; a page is drawn flat. Asked to move
  // together they cannot be put in the right order: turned back twice quickly from the shut book, the last page came back
  // over the spine underneath the back board while it was still swinging, with a blank page showing where it would land, and
  // jumped on top once the board was down (his note, 8 Dec: "when I flip back from the end of the book, there is some glitchy
  // behaviour.. it's not clean"). So a step asked for while a cover is swinging waits (queued) and is taken as the cover lands.
  const queued = useRef(0);
  const swinging = () => [angles[0], angles[last]].some((m) => { const v = m.get(); return v < -0.5 && v > -179.5; });
  const landed = () => { const d = queued.current; if (!d || swinging()) return; queued.current = 0; setAt((a) => step(a, d)); };
  // runs: each leaf's turn in hand and where it is headed, so one that is still waiting to start can be called off.
  // With no summary the last page and the back board move on one step, and are kept apart in time for the same reason: shutting,
  // the board starts LAG after the page (the page is nearly down by then); opening again, the page waits for the board to land.
  const runs = useRef([]);
  useEffect(() => {
    const pageOver = angles[last - 1].get() < -90; const boardOver = angles[last].get() < -90;
    for (let j = 0; j <= last; j++) {
      const to = j < at ? -180 : 0; const board = j === 0 || j === last;
      if (calm) { angles[j].set(to); continue; }
      const r = runs.current[j]; if (r && r.to === to) continue; // already on its way there, or there
      r?.run.stop(); runs.current[j] = null;
      if (angles[j].get() === to) continue;
      const wait = summary ? 0 : j === last && to && !pageOver ? LAG : j === last - 1 && !to && boardOver ? BOARD.duration - 0.15 : 0;
      const run = animate(angles[j], to, { ...(board ? BOARD : TURN), delay: wait }); runs.current[j] = { to, run }; if (board) run.then(landed);
    }
  }, [at, last, calm, angles, summary]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { hand.forEach((c) => { const im = new Image(); im.src = `${CARD_SETS.cut.dir}/${c.id}.webp`; im.decode?.().catch(() => {}); }); }, [hand]); // every page's picture is decoded before its page is turned to

  const stage = useRef(null); const head = useRef(null); const [box, setBox] = useState({ wide: 402, high: 874, under: 118 });
  useEffect(() => { const el = stage.current; const ro = new ResizeObserver(() => setBox({ wide: el.offsetWidth, high: el.offsetHeight, under: head.current?.offsetHeight || 118 })); ro.observe(el); return () => ro.disconnect(); }, []);
  const size = Math.min((box.wide - 56) / W, (box.high - box.under - 104) / H); // the book: 28px in from each side, or as tall as the room under the app bar allows
  const top = box.under + Math.max(16, (box.high - box.under - 72 - H * size) / 2); // in the middle of that room, a little high to leave the hint its line
  const fitK = Math.min(1, (box.wide - 32) / (H * size)); // turned, the book's long side lies across the screen: it is made this much smaller to leave 16px each side

  // How the book leans: towards the pointer on a desktop, with the phone on a phone (from how it was held at the first reading).
  const rawX = useMotionValue(0); const rawY = useMotionValue(0);
  const lean = { x: useSpring(rawX, { stiffness: 90, damping: 16 }), y: useSpring(rawY, { stiffness: 90, damping: 16 }) };
  useEffect(() => {
    let zero = null;
    const on = (e) => { if (e.beta == null) return; zero ||= [e.beta, e.gamma]; rawX.set(Math.max(-8, Math.min(8, -(e.beta - zero[0]) * 0.5))); rawY.set(Math.max(-10, Math.min(10, (e.gamma - zero[1]) * 0.6))); };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, [rawX, rawY]);
  const point = (e) => { if (e.pointerType !== 'mouse') return; const r = stage.current.getBoundingClientRect(); rawY.set(((e.clientX - r.left) / r.width - 0.5) * 16); rawX.set(-((e.clientY - r.top) / r.height - 0.5) * 10); };

  const go = (d, air = swinging()) => { if (air) { queued.current = d; return; } const next = step(at, d); if (next === at) return; tick(d > 0 ? 12 : 8); setAt(next); };
  // A tap turns the page (the left third turns back, as in the card pack). A swipe does too: the leaf on top comes over with the
  // finger as it goes left, and past 48px it turns; a swipe to the right turns back. His note, 8 Dec: "that same swiping
  // behavior should also follow in the book".
  const press = useRef(null); const pull = useMotionValue(0); // pull: how far over the top leaf has been dragged, degrees
  const down = (e) => { press.current = { x: e.clientX, y: e.clientY, far: 0 }; };
  const along = (dx, dy) => (turned && Math.abs(dy) > Math.abs(dx) ? dy : dx); // with the book turned its pages go over the top, so a finger going up turns one too; across still does
  const move = (e) => { point(e); const q = press.current; if (!q) return; const dx = e.clientX - q.x; const dy = e.clientY - q.y; q.far = Math.max(q.far, Math.hypot(dx, dy)); if (at <= last) pull.set(Math.max(-110, Math.min(0, (along(dx, dy) / (W * size * (turned ? fitK : 1))) * 120))); };
  const up = (e) => {
    const q = press.current; press.current = null; if (!q) return;
    const dx = e.clientX - q.x; const dy = e.clientY - q.y; const r = stage.current.getBoundingClientRect();
    const d = along(dx, dy); const off = d === dx ? dy : dx;
    const swipe = q.far >= 8 && Math.abs(d) > 48 && Math.abs(d) > Math.abs(off) * 1.2 ? (d < 0 ? 1 : -1) : 0;
    const air = swinging(); // read before the leaf is handed its angle below: a cover carried by the finger is not one in mid-swing
    if (swipe > 0 && at <= last && !air) { angles[at].set(pull.get()); runs.current[at] = null; pull.set(0); } else animate(pull, 0, { type: 'spring', stiffness: 260, damping: 28 }); // a turn carries on from where the finger left the leaf; anything else lets it settle back
    if (q.far < 8) go((at > 0 || air) && (q.x - r.left) / r.width < 0.3 ? -1 : 1, air); // on the shut front cover any tap opens it; while that cover is still swinging shut, a tap on the left is one more "back", and is not kept to open the book again
    else if (swipe) go(swipe, air);
  };
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
  // The screen behind the book is the card pack's quiet wash for the page that is open: two neighbours of the page's colour,
  // corner to corner (WASH in PackGame.jsx). His notes, 8 Dec: "we should add subtle color in the background, just to
  // complement the page of the book which is open", then "Like in cards, we added that subtle background. Now we can
  // effectively put that in." One still layer per page, cross-faded, so only opacity moves.
  // Which ground is a choice (debug panel, Passbook: background): 'mix' (the default) is grey behind the shut book and the wash
  // behind an open page; 'grey' and 'wash' are one or the other throughout; 'plain' is the app's own background. His note,
  // 8 Dec, on the pearl cover: "if we keep this we might wanna go for a grey background, so it stays legible".
  const closed = at === 0 || shut; const mode = opts.bookGround || 'mix';
  const behind = mode === 'plain' ? '' : mode === 'grey' || (mode === 'mix' && closed) ? GREY : wash(closed ? ['#C9B8FF', '#FFB3C7'] : at === last ? ['#FFE0B0', '#FFC9DC'] : WASH[hand[at - 1].id] || WASH.busy); // the wash for the covers: violet into pink; for the ledger: its paper, warmer
  const hint = at === 0 ? 'Tap or swipe to open the passbook' : at === 1 ? 'Tap or swipe to turn the page' : at === last && summary ? 'Tap or swipe to close the book' : ''; // said on the cover and the first page; after that the reader knows

  return (
    <div ref={stage} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--page-bg)', fontFamily: FONT, userSelect: 'none', WebkitUserSelect: 'none' }}>
      <AnimatePresence initial={false}>
        {behind && <motion.div key={behind} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.7 }} style={{ ...fill, pointerEvents: 'none', background: behind }} />}
      </AnimatePresence>
      <div role="button" tabIndex={0} aria-label={at === 0 ? 'Open the passbook' : at === end ? 'The back of the passbook' : 'Turn the page'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; pull.set(0); }} onKeyDown={key} onPointerLeave={() => { rawX.set(0); rawY.set(0); }} style={{ ...fill, outline: 'none', cursor: 'pointer', perspective: 1400, touchAction: 'none' }}>
        {/* closed, the book is a touch smaller; it comes up to full size as it opens and settles back as it shuts */}
        <motion.div initial={false} animate={{ scale: closed ? 0.94 : 1 }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 110, damping: 20, delay: shut && !summary ? LAG : 0 }} style={{ position: 'absolute', left: '50%', top, width: W * size, height: H * size, marginLeft: -(W * size) / 2, rotateX: lean.x, rotateY: lean.y, transformStyle: 'preserve-3d' }}>
          {/* the quarter turn, for a sideways page: the spine goes to the top and the open page comes down half its height, so the two pages, one above the other, sit where the upright page did. It starts a beat after the page turn that brings it on */}
          <motion.div initial={false} animate={{ rotate: turned ? 90 : 0, scale: turned ? fitK : 1, y: turned ? (W * size * fitK) / 2 : 0 }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 20, delay: turned ? 0.25 : 0 }} style={{ ...fill, transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${size})`, transformOrigin: '0 0', transformStyle: 'preserve-3d' }}>
            {/* The book. Open, its right-hand page is in the middle of the screen and the turned pages are off to the left. Shut on
                its back it lies left of its spine, so it slides a page's width to the right as the back board comes over: the
                board ends where it began, in the middle. */}
            <motion.div initial={false} animate={{ x: shut ? W : 0 }} transition={calm ? { duration: 0 } : { ...BOARD, delay: shut && !summary ? LAG : 0 }} style={{ ...fill, transformStyle: 'preserve-3d' }}>
              {/* the book's shadow on the table, under what is there: the pages still to come on the right (gone as the back board lifts), the turned ones on the left (there once the cover has landed) */}
              <motion.div initial={false} animate={{ opacity: shut ? 0 : 1 }} transition={calm ? { duration: 0 } : shut ? { duration: 0.3, delay: summary ? 0 : LAG } : { delay: 0.7, duration: 0.3 }} style={{ ...fill, zIndex: -2, borderRadius: RIGHT, boxShadow: '0 10px 22px rgba(0,0,0,0.18)' }} />
              <motion.div initial={false} animate={{ opacity: at > 0 ? 1 : 0 }} transition={calm ? { duration: 0 } : at > 0 ? { delay: 0.8, duration: 0.3 } : { duration: 0.2 }} style={{ ...fill, left: -W, right: W, zIndex: -2, borderRadius: LEFT, boxShadow: '0 10px 22px rgba(0,0,0,0.18)' }} />
              {/* the edges of the pages still to come, at the right and the foot: one fewer as the last ones are turned. Shut, the
                  whole block shows at the left and the foot instead. */}
              {[3, 2, 1].map((k) => <motion.div key={k} initial={false} animate={{ x: shut ? -W - k * 1.6 - 1.5 : k * 1.6 + 1.5, y: k * 1.6 + 1.5, opacity: shut || k < last - at ? 1 : 0 }} transition={{ x: { duration: 0 }, y: { duration: 0 }, opacity: shut && !calm ? { delay: BOARD.duration - 0.1 + (summary ? 0 : LAG), duration: 0.2 } : { duration: 0 } }} style={{ ...fill, zIndex: -1, borderRadius: shut ? LEFT : RIGHT, background: PAPER, boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.18)' }} />)}
              {Array.from({ length: last + 1 }, (_, j) => {
                const board = j === last; const near = Math.abs(j - at) <= 1 || (!summary && shut && j === last - 1); // drawn in full: the open leaf, the one under it (shown as soon as a turn starts) and the one just turned (shown as soon as it is turned back); with no summary the last page too while the book is shut, since shutting takes it two leaves from the open one before it has begun to move
                return (
                  <Leaf key={j} j={j} count={last + 1} top={j === at} stiff={j === 0 || board} rear={board} under={j === 1} angle={angles[j]} above={j ? angles[j - 1] : flat} pull={pull} lean={lean} full={near} film={j === 0}
                    ground={j === 0 ? cover.board : board ? PAPER : CARD_SETS.cut.ground[hand[j - 1].id]} edge={cover.edge} reverse={board && near ? <BackCover count={N} cover={cover} /> : null}>
                    {j === 0 ? coverArt(cover, 0) : board ? summary && <Sideways><Ledger hand={hand} /></Sideways> : wide.has(j) ? <Sideways><Entry card={hand[j - 1]} lean={lean} wide /></Sideways> : <Entry card={hand[j - 1]} lean={lean} />}
                  </Leaf>
                );
              })}
            </motion.div>
          </div>
          </motion.div>
        </motion.div>
      </div>
      <div ref={head} style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9 }}>
        <div style={{ height: 'var(--status-reserve, 54px)' }} />
        <AppBar variant="standard" title="Year in slice" leading={<CloseGlyph />} onBack={onClose} actions={[]} />
      </div>
      {hint && <p key={hint} style={{ position: 'absolute', left: 24, right: 24, bottom: 'max(60px, calc(env(safe-area-inset-bottom, 0px) + 26px))', margin: 0, textAlign: 'center', fontFamily: FONT, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px', color: 'var(--text-tertiary)', pointerEvents: 'none' }}>{hint}</p>}
    </div>
  );
}

if (import.meta.env.DEV) { // the check: the streak's page and the ledger are sideways; a pack with no streak turns for the ledger alone
  const of = (u) => [...wideLeaves(deal(USERS[u]))].join(); const heavy = deal(USERS.heavy);
  console.assert(of('heavy') === `${heavy.findIndex((c) => c.id === 'streak') + 1},${heavy.length + 1}` && of('light') === `${deal(USERS.light).length + 1}`, 'PassbookGame wideLeaves', of('heavy'), of('light'));
}
