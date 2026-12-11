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
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, motionValue, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import AppBar from '../../components/AppBar.jsx';
import { V_500, WHITE } from '../../tokens.js';
import { tick } from '../../utils/haptics.js';
import { USERS, deal } from './wrap.js';
import { CARD_SETS, CloseGlyph, ShareAction, WASH, wash, leanFrom } from './PackGame.jsx';
import { Entry, Foil, Stock, StreakDays, Summary, PAPER } from './PassbookPage.jsx';
import { TEXTURES } from './PassbookPage.jsx';
import { copyFor } from './copy.js';
import PassbookFlip from './PassbookFlip.jsx';

const W = 246; const H = 344; // a page, in the card's own units: the cut-out layouts are written for this size
const FONT = 'Rubik, sans-serif';
// The covers (debug panel, Passbook: cover). His note, 8 Dec: "let's explore more covers for the passbook. Right now, it looks
// really funky"; of the five made for that he picked pearl ("this one looks good"), so it is the default. Each of the five is a
// flat picture of the front and one of the back (public/recap/covers, 960 x 1280, drawn to cover the board). ink: the colour
// of the words set on the back. board: the board's own colour, under the picture. edge: its cut edge.
// swirl is the first cover: one picture of a whole book (the book itself is x 153 to 813, y 81 to 1197 in it), cropped to the
// front, and for the back enlarged until only its foil shows and mirrored so the spine is on the other side.
const flatCover = (name, ink, board, edge) => ({ front: `/recap/covers/${name}-front.jpg`, back: `/recap/covers/${name}-back.jpg`, ink, board, edge });
export const COVERS = {
  pearl: flatCover('pearl', '#2A1466', '#F3F0FA', '#CFCADF'), leather: flatCover('leather', '#FFFFFF', '#3A2459', '#24153B'), band: flatCover('band', '#FFFFFF', '#D30AD7', '#8E0791'),
  guilloche: flatCover('guilloche', '#FFFFFF', '#1A1330', '#0F0A1F'), silver: flatCover('silver', '#2A1466', '#D5D7E2', '#AEB1C0'),
  // valentino: his pick from the passbook session's board (9 Dec: "the valentino one"): one solid slice colour, its lettering set in
  // code, white, debossed, over a text-free board (public/recap/covers/valentino.webp, from that session): the slice wordmark top
  // left, "Passbook" and under it the reader's name at the foot. The back is the same board mirrored, so its spine is on the right.
  valentino: { front: '/recap/covers/valentino.webp', back: '/recap/covers/valentino.webp', words: true, mirror: true, ink: '#FFFFFF', board: '#D30AD7', edge: '#8E0791' },
  swirl: { front: '/recap/cards/passbook.jpg', back: '/recap/cards/passbook.jpg', crop: [{ width: 357.8, left: -57, top: -90 }, { width: 1100, left: -679, top: -103, transform: 'scaleX(-1)' }], ink: '#FFFFFF', board: '#1B0B4B', edge: '#2A1573' },
};
const DEBOSS = 'drop-shadow(0 0.6px 0 rgba(255,255,255,0.18)) drop-shadow(0 -0.5px 0 rgba(0,0,0,0.35))'; // foil pressed into the board: a lit lower lip, a dark upper one
const coverArt = (cover, side, name) => ( // name: whose passbook it is, set at the foot of the front cover as a bank's passbook carries its holder's (his note, 9 Dec: "the cover of the passbook should say name instead of 'A year in slice 2026'")
  <>
    <img src={side ? cover.back : cover.front} alt="" decoding="sync" draggable={false} style={cover.crop ? { position: 'absolute', maxWidth: 'none', ...cover.crop[side] } : { ...fill, width: '100%', height: '100%', objectFit: 'cover', transform: side && cover.mirror ? 'scaleX(-1)' : undefined }} />
    {cover.words && !side && (
      <div style={{ ...fill, color: '#FFFFFF', filter: DEBOSS }}>
        <img src="/assets/splash_logo.svg" alt="slice" draggable={false} style={{ position: 'absolute', left: 26, top: 28, width: 58, height: 23.2 }} />
        <p style={{ position: 'absolute', left: 26, bottom: 52, margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 32, lineHeight: '40px' }}>Passbook</p>
        <p style={{ position: 'absolute', left: 26, bottom: 32, margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', opacity: 0.9 }}>{name}</p>
      </div>
    )}
  </>
);
const CTA = { flex: 1, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 48, padding: '0 24px', borderRadius: 100, fontFamily: FONT, fontWeight: 500, fontSize: 16, lineHeight: '24px', letterSpacing: '0.32px', whiteSpace: 'nowrap', cursor: 'pointer' }; // DLS Button, Regular: what the two at the end of the book share
const GREY = 'rgba(20,20,28,0.14)'; // the grey behind the book: a veil over the app's background, so it is a light grey in the light theme and next to nothing in the dark one, where a pale cover stands out anyway
const UNTURN = 0.38; // leaving a sideways page, a leaf waits this long for the book to come back upright
const LAG = 0.22; // with no summary the last page and the back board go over on one tap, the board this long after the page; opening again, the page this long after the board
const TURN = { duration: 0.85, ease: [0.4, 0, 0.2, 1] }; const BOARD = { duration: 1.05, ease: [0.4, 0, 0.15, 1] }; // a page; a cover, which is heavier
const RIGHT = '0 14px 14px 0'; const LEFT = '14px 0 0 14px'; // a page's corners, right of the spine and left of it: round at the fore-edge, square at the spine, so the two open pages meet all along it. They were a little round at the spine too, which left a notch at each end of the fold, plain to see on a spread laid across both pages (his note, 9 Dec, of the summary page: "The corners are glitching a bit")
const fill = { position: 'absolute', inset: 0 };

// The covers' shine: one soft band of light that slides across the board as the book leans, and nothing else. A cover is a
// board, not the pages' foil (his note, 9 Dec: "We want a very subtle shine on the cover and the back because they will not
// have the same texture as the pages"; before that the front cover wore the cards' colour film and the back had no shine).
// It is only moved, never painted again. back: the back board, whose spine is on its right, so the band leans the other way.
const SHINE = 'linear-gradient(90deg, rgba(42,20,102,0), rgba(42,20,102,0.02) 22%, rgba(255,255,255,0.16) 50%, rgba(42,20,102,0.02) 78%, rgba(42,20,102,0))'; const SHINE_W = 300; // light with a breath of shade either side of it (on a pale cover white alone cannot be seen), wider than the cover itself. His note, 9 Dec, on a band half as wide and twice as strong: "it is still loud. It has to be very faint, and it has to be wider"
function Shine({ lean, back }) {
  const x = useTransform([lean.y, lean.x], ([a, b]) => W * (back ? 0.4 : 0.6) - SHINE_W / 2 + a * 11 + b * 3);
  return <motion.div style={{ ...BAND, width: SHINE_W, skewX: back ? 10 : -10, x, background: SHINE }} />;
}

// One leaf of the book: a front (what you read, on the right) and a back (what it shows once turned, on the left).
// angle: how far it has gone over, 0 flat on the right to -180 flat on the left. above, below: the same for the leaves
// either side of it. pull: the finger's drag, which only the leaf on top takes. full: it is by the open leaf, so it can be
// seen. lift: it may be the next to move, so it is given layers of its own beforehand.
// A turned leaf stays where it lands, so the turned pages pile up on the left, the last one turned on top.
// Each back takes the colour of the next leaf's front, which faces it across the spine once it turns.
// The two visible pages therefore share one colour, including the inside of the front cover and the first entry.
// The colour belongs to the face, so it stays consistent during forward and backward turns.
// A leaf can also carry the upper half of a two-page spread, or the back cover (reverse).
// stiff: a board, one of the two covers, which swings over in one piece (Board). Otherwise it is paper and folds over (Paper).
// What is over what: on the right-hand pile the first leaf is on top, on the left-hand pile the last one turned. A page in
// mid-turn is in both at once: the part of it still lying flat is in the right-hand pile's order, and the part that has
// folded over is above every page still lying, in the left-hand pile's order. So a page is two things to stack, not one
// (Paper). With one place per page, of two pages in the air the later one's flat part covered the fold of the one ahead of
// it near the spine (his note, 9 Dec: "When I rapidly go through multiple pages.. that feels glitchy too").
// A leaf that is neither by the open one nor next to a moving one is under other leaves on its pile, so nothing is drawn
// for it at all: four leaves are in the page at rest, whatever the length of the book (a weak phone has little room for
// layers). The leaf under a moving one is always drawn: while the right-hand page turns, the left-hand page is two leaves
// from the open one, and left out it went blank until the turning page landed on it (his note, 9 Dec: "When I am turning
// the right page, the left page loses the color and turns white again").
const mid = (a) => a < -0.5 && a > -179.5; // in mid-turn
// Keep a face's last lighting while it is hidden. Switching its input to a zero lean
// used to flash the foil to its neutral position between the tap and the first turn frame.
function useFaceLean(lean, live) {
  const x = useMotionValue(lean.x.get()); const y = useMotionValue(lean.y.get());
  useMotionValueEvent(lean.x, 'change', (value) => { if (live) x.set(value); });
  useMotionValueEvent(lean.y, 'change', (value) => { if (live) y.set(value); });
  useLayoutEffect(() => {
    if (live) { x.set(lean.x.get()); y.set(lean.y.get()); }
  }, [live, lean.x, lean.y, x, y]);
  return { x, y };
}
function Leaf({ j, count, top, prev, stiff, rear, under, angle, above, below, pull, side, slant, grip, lean, ground, backGround, edge, full, lift, film, reverse, children }) {
  const total = useTransform([angle, pull], ([a, p]) => Math.max(-180, top ? a + p : a));
  const t = useTransform(total, (a) => Math.min(1, Math.abs(a) / 180));
  const shade = useTransform(above, [0, -12, -90, -180], [0, 0.4, 0.18, 0]); // the board's shadow on the page under it, deepest at the spine as it starts to lift
  const [busy, setBusy] = useState(false); // in mid-turn, or a leaf next to it is: it stays drawn until they have landed, however fast the taps come
  const moving = () => setBusy(mid(total.get()) || mid(above.get()) || mid(below.get()));
  useMotionValueEvent(total, 'change', moving); useMotionValueEvent(above, 'change', moving); useMotionValueEvent(below, 'change', moving);
  const seenF = useFaceLean(lean, top || busy); const seenB = useFaceLean(lean, prev || busy);
  if (!full && !busy) return null;
  // Only the visible and turning faces follow the lean. Hidden faces retain their last
  // value without repainting, and every face keeps the same motion values across a tap.
  const front = (
    <>
      {children(seenF)}
      {film && <Shine lean={seenF} />}
      {under && <motion.div style={{ ...fill, opacity: shade, background: 'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.5) 30%, rgba(0,0,0,0) 80%)' }} />}
      <div style={{ ...fill, background: 'linear-gradient(90deg, rgba(0,0,0,0.22) 0, rgba(0,0,0,0.06) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the gutter: the page dips into the spine */}
    </>
  );
  const back = reverse?.(seenB) || (
    <>
      <Foil lean={seenB} quiet />
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(26,11,51,0.16) 0, rgba(26,11,51,0.04) 5%, rgba(26,11,51,0) 12%)' }} /> {/* its gutter is on its right */}
      {stiff && <div style={{ ...fill, borderRadius: LEFT, boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.14)' }} />}
    </>
  );
  const Kind = stiff ? Board : Paper;
  return <Kind total={total} t={t} j={j} count={count} lift={lift || busy} rear={rear} side={side} slant={slant} grip={grip} ground={ground} backGround={backGround} edge={edge} front={front} back={back} />;
}

// A cover is a board: it swings over on the spine in one piece. It is drawn as flat pieces, each one swung by itself and
// carrying its own perspective (SEEN: the eye in front of the middle of the page): the face that can be seen (the other is
// hidden), and while the board is in the air its cut fore-edge. The fore-edge is a straight wall between the two rounded corners and four
// short walls round each corner, so the edge follows the corners (his note, 9 Dec, on one straight strip that stood clear
// of them: "the corners of the book cover and back has some artifacting"). The head and the foot have no wall: from in front
// of the book they face away. Flat on, no edge can be seen at all, so the outside face has a board's bevel instead: a lit
// line along its head and spine side, a line of the edge's colour along its fore-edge and foot.
// The pieces share no 3D scene with each other or with the pages: no preserve-3d, no backface-visibility and no perspective
// on a parent anywhere in the book. The book was five such scenes one inside the other, which is the dearest thing for a
// weak phone to put together, and a browser that paints a page without its compositor (a snapshot, say) flattens them and
// shows the wrong face. A piece with its whole transform on itself is drawn the same either way.
// The light: one band crosses the face you can see while the board is in the air. It is moved and faded, never painted again.
// The outside face is THICK off the pages' plane: over them on the front cover, under them on the back board.
const THICK = 5; // a cover is a board this thick
const EYE = 1400; const EDGE_ON = (Math.atan2(EYE, W / 2) * 180) / Math.PI; // how far the eye is from the page; and how far over a board is when it is edge on to that eye, about 85 degrees
const SEEN = `translate(${W / 2}px,${H / 2}px) perspective(${EYE}px) translate(${-W / 2}px,${-H / 2}px) `; // the start of every piece's transform: seen from in front of the page's middle
const CORNER = 14; // a page's rounded corners (RIGHT, LEFT)
const WALLS = [[W, H / 2, H - 2 * CORNER, 0], ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((k) => { // each wall: the middle of it (x, y), its length, and how far it is turned from the fore-edge, degrees
  const f = ((k + 0.5) * Math.PI) / 8; const r = CORNER * Math.cos(Math.PI / 16); // a quarter circle in four chords
  return [W - CORNER + r * Math.cos(f), (s < 0 ? CORNER : H - CORNER) + s * r * Math.sin(f), 2 * CORNER * Math.sin(Math.PI / 16) + 0.6, (s * f * 180) / Math.PI];
}))];
function Wall({ total, at: [x, y, long, turn], z, edge }) {
  const transform = useTransform(total, (a) => `${SEEN}rotateY(${a.toFixed(2)}deg) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z}px) rotateZ(${turn.toFixed(2)}deg) rotateY(90deg) translate(-50%,-50%)`);
  const dim = (0.3 * (1 - Math.cos((turn * Math.PI) / 180))).toFixed(3); // round the corner it turns out of the light
  return <motion.div style={{ position: 'absolute', left: 0, top: 0, width: THICK, height: long, transformOrigin: '0 0', transform, background: `linear-gradient(rgba(10,4,40,${dim}), rgba(10,4,40,${dim})), ${edge}` }} />;
}
const BAND = { position: 'absolute', left: 0, top: -30, width: 150, height: H + 60, skewX: -10, background: 'linear-gradient(90deg, rgba(255,255,255,0), #fff 50%, rgba(255,255,255,0))', willChange: 'transform, opacity' };
function Board({ total, t, count, rear, ground, backGround, edge, front, back }) {
  const order = useTransform(t, (v) => (rear ? (v < 0.5 ? 1 : 3 * count) : v > 0.998 ? 1 : 3 * count)); // the back board is under every page until it is past upright, then over them all; the front cover is over them all until it lies turned, at the foot of the left-hand pile
  const [air, setAir] = useState(false); useMotionValueEvent(total, 'change', (a) => setAir(mid(a))); // swinging: the only time its edge can be seen
  // Lying on either pile a board has nothing 3D in its transform at all: it is a flat picture where it lies, ordered by
  // z-index like the pages. Only in the air is it a 3D piece, and its outside face comes up off the pages' plane over the
  // first degrees of the swing (lift), so nothing jumps as it leaves or lands. His phone recording, 9 Dec, iPhone Safari, the
  // book shut and the phone tilted: "on certain tilts, the cover and the back disappear". Safari orders layers that are
  // moved in depth by their depth, whatever their z-index, and a face resting 5px off the pages was such a layer. I cannot
  // run Safari here, so this is the likeliest cause removed, not a fix seen to work.
  const lift = (a) => Math.min(1, -a / 8, (180 + a) / 8);
  const swingF = useTransform(total, (a) => (mid(a) ? `${SEEN}rotateY(${a.toFixed(2)}deg) translateZ(${((rear ? 0 : THICK) * lift(a)).toFixed(2)}px)` : 'none'));
  const swingB = useTransform(total, (a) => (mid(a) ? `${SEEN}rotateY(${a.toFixed(2)}deg) translate3d(${W}px,0,${((rear ? -THICK : 0) * lift(a)).toFixed(2)}px) rotateY(180deg)` : a < -90 ? `translateX(${-W}px)` : 'none')); // the back is the front's place seen from behind: turned, it lies a page's width left of the spine
  const seeF = useTransform(total, (a) => (-a < EDGE_ON ? 1 : 0)); const seeB = useTransform(seeF, (v) => 1 - v);
  const sweep = (u) => W * (1.2 - 1.4 * u) - 75; // the band goes from past the fore-edge to past the spine
  const bandFx = useTransform(t, (v) => sweep(Math.min(1, v * 2))); const bandF = useTransform(t, (v) => Math.sin(Math.PI * Math.min(1, v * 2)) * 0.26); // over the front while the board lifts, gone as it stands edge on
  const bandBx = useTransform(t, (v) => sweep(Math.max(0, v * 2 - 1))); const bandB = useTransform(t, (v) => Math.sin(Math.PI * Math.max(0, v * 2 - 1)) * 0.22); // over the back as it comes down
  const face = { position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', transformOrigin: '0 0', willChange: 'transform, opacity' };
  const bevel = (round, sx) => <div style={{ ...fill, borderRadius: round, boxShadow: `inset ${sx}px 1px 0 rgba(255,255,255,0.3), inset ${-sx}px -1.5px 0 ${edge}` }} />;
  return (
    <motion.div style={{ ...fill, zIndex: order, pointerEvents: 'none' }}>
      {air && WALLS.map((w, k) => <Wall key={k} total={total} at={w} z={(rear ? -THICK : THICK) / 2} edge={edge} />)}
      <motion.div style={{ ...face, borderRadius: RIGHT, background: ground, transform: swingF, opacity: seeF }}>{front}{rear ? null : bevel(RIGHT, 1)}<motion.div style={{ ...BAND, x: bandFx, opacity: bandF }} /></motion.div>
      <motion.div style={{ ...face, borderRadius: LEFT, background: backGround, transform: swingB, opacity: seeB }}>{back}{rear ? bevel(LEFT, -1) : null}<motion.div style={{ ...BAND, x: bandBx, opacity: bandB }} /></motion.div>
    </motion.div>
  );
}

// Paper turns like paper: it comes up from its bottom-right corner, folds along a slanted crease, and the crease travels to
// the spine, standing up straight as it gets there, so the page ends flat on the other side (his note, 8 Dec: "It should
// come in from the corner, and the page should fold and go to the other side"). It is drawn flat, with transforms only: one
// clip whose right edge is the crease holds the front (kept where it is) and the back (the page mirrored in the crease);
// what is past the crease is cut off, and the next page shows there. Everything that shades the fold is drawn inside the
// page or inside the folded part, so none of it can run off the book.
// Turned back, a page does exactly that the other way round: it comes back over the spine folded, opens out across the page,
// and its corner is the last thing to lie down (his note, 8 Dec: "it should turn the same way it turned in the initial place,
// but just opposite"). Nothing is drawn outside the page and the folded part: no shadow around the fold, which showed over the
// top of the book (his note, 8 Dec: "There should be no artifacting or shadows when I turn pages").
// The light on a turning page: one wide, soft swell each side of the crease, mostly white with a breath of the foil's colour,
// and never bright. His note, 9 Dec: "the shine on the backside of the page is way too loud.. the shines that are used are
// very short. Maybe we can make them fatter or maybe add a little blur.. they have to look smoother". They were a hard
// white line (the back's at 0.95) with bands of colour after it; a gradient with many close stops is as soft as a blurred
// one and costs nothing to draw, where a blur filter is one of the dearest things on a weak phone.
const RISE = 'linear-gradient(270deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.03) 7%, rgba(255,255,255,0) 12%, rgba(255,255,255,0.05) 20%, rgba(255,255,255,0.13) 30%, rgba(255,255,255,0.2) 40%, rgba(255,252,255,0.22) 47%, rgba(255,240,252,0.19) 56%, rgba(240,246,255,0.12) 68%, rgba(230,248,255,0.05) 82%, rgba(255,255,255,0) 100%)'; // the front, coming up to the crease: dark where it goes over, then the light where it rises
const ROLL = 'linear-gradient(270deg, rgba(26,11,51,0.22) 0%, rgba(26,11,51,0.06) 7%, rgba(255,255,255,0) 12%, rgba(255,255,255,0.07) 20%, rgba(255,255,255,0.18) 30%, rgba(255,255,255,0.28) 40%, rgba(255,252,255,0.32) 47%, rgba(255,238,250,0.27) 56%, rgba(238,244,255,0.17) 68%, rgba(228,246,255,0.07) 82%, rgba(255,255,255,0) 100%)'; // the back, coming away from the crease: the underside of the roll, then the light where the roll faces it
const CAST = 'linear-gradient(90deg, rgba(0,0,0,0.12), rgba(0,0,0,0))'; // the page under the fold is a touch darker right beside it, inside the page only
const WW = 3 * W; const PAD = 2 * H; // the clip's box: far wider and taller than a page, so only its right edge (the crease) ever cuts
const OVER = 200; const FOOT = `${OVER + H}px`; // a strip along the crease runs this far past the page's head and foot, so that leaning 50 degrees it still covers the page; FOOT is the page's foot from the strip's top
// The crease is a line across the page: [where it meets the page's foot, px from the spine; its slant, degrees, its head
// leaning away from the spine]. Everything a turn draws is placed from those two numbers (Paper), so any fold can be drawn.
// A turn left to itself (a tap, or a page let go of) runs from the corner it began at, leaning 34 degrees, to the spine,
// upright: side 1 is the bottom corner, -1 the top, where the crease is counted from the page's head and leans the other way.
// lean: a slant on top of that, which is what is left of a finger's own fold when it lets go; it dies away as the turn goes on.
const TILT = 34; const FREE = 50; // the slant a turn starts with; the most a finger may give it
const crease = (v, side = 1, lean = 0) => { const f = side * TILT * (1 - v) ** 1.5 + lean; const x = W * (1 - v); return [side > 0 ? x : x - H * Math.tan((f * Math.PI) / 180), f]; };
// The fold a finger makes (his note, 9 Dec: "I notice there is only one way to turn it.. in other apps like iBooks, there was a
// whole spectrum you could move it. If you pull them down, the page will turn from the top, and basic page dynamics.. should
// all apply"). The page is held by the corner nearer the finger, corner = [W, 0] or [W, H], and that corner is carried to
// `to`; a sheet folded so that one point lands on another creases along the line half-way between them and square to it.
// The page is joined to the book all down the spine, so a crease may never cross the spine: it did, and the page came away
// from the book (his notes, 9 Dec: "When I pull down, it tears the page from the left.. It comes off from the spine", then "If
// I swipe from the bottom right corner and then pull down, the page pulls down, and it is not attached to the spine anymore").
// Three things keep it joined. The corner stays between the page's own head and foot: a finger cannot carry the bottom
// corner down past the foot, or the top one up past the head (that turned the crease the wrong way, across the spine).
// Paper does not stretch, so the corner stays as near the spine as it lies on the flat page. And a slanted crease keeps
// SPINE off the spine (less as it straightens, none upright, so a page can still be taken right over): a crease that
// starts at the very corner of the spine is still joined, but looks torn off.
// Returns the crease and how far over that is as a turn, 0 to 1, read where the crease meets the edge the page is held by.
const SPINE = 0.3 * W;
const fingerFold = (corner, to) => {
  let [px, py] = to; const [cx, cy] = corner;
  px = Math.min(cx, px); py = Math.max(0, Math.min(H, py)); // on the page's side of the fore-edge, between its head and foot
  const far = Math.hypot(px, py - cy); if (far > W) { px *= W / far; py = cy + (py - cy) * (W / far); } // in reach of the spine, at the corner's own height
  const dx = cx - px; const dy = cy - py; if (dx < 0.5) return [null, 0];
  const f = Math.max(-FREE, Math.min(FREE, (Math.atan2(dy, dx) * 180) / Math.PI)); const tan = Math.tan((f * Math.PI) / 180);
  const mx = (cx + px) / 2; const my = (cy + py) / 2; let b = mx + (my - H) * tan; // the crease goes through the middle of corner and finger
  const short = (SPINE * Math.abs(f)) / FREE - (cy ? b : b + H * tan); if (short > 0) b += short; // and no nearer the spine than that, at the edge it is held by
  return [[b, f], Math.max(0, Math.min(1, 1 - (cy ? b : b + H * tan) / W))];
};
const NONE = motionValue(null); // no finger on this leaf
function Paper({ t, j, count, lift, side, slant, grip, ground, backGround, front, back }) {
  const fold = useTransform([t, side, slant, grip], ([v, s, k, g]) => g || crease(v, s, k));
  const place = (sx, turn) => ([b, f]) => (turn ? `rotate(${(sx * f).toFixed(3)}deg) translateX(${(sx * b).toFixed(2)}px)` : `translateX(${(sx * b).toFixed(2)}px) rotate(${(sx * f).toFixed(3)}deg)`);
  const edgeF = useTransform(fold, place(1, false)); const edgeB = useTransform(fold, place(-1, false)); // put a strip's edge on the crease, as the front sees it (which is also the clip itself) and as the back does
  const keepF = useTransform(fold, place(-1, true)); const keepB = useTransform(fold, place(1, true)); // where the front and the back are in the clip: the front stays put, the back is the page mirrored in the crease
  const curl = useTransform(t, (x) => { const up = Math.min(1, x * 8); const down = Math.min(1, (1 - x) * 3.5); return up * down * down * (3 - 2 * down); }); // the fold's light and shade: there only while there is a fold, and let go slowly over the last third as the page lies down, so it settles into the page's own sheen and is not switched off ("the shines.. feel like, 'Go away,' once you flip the page")
  const strip = (wide) => ({ position: 'absolute', top: -OVER, width: wide, height: H + 2 * OVER, opacity: curl });
  const layer = lift ? 'transform' : undefined; const fade = lift ? 'opacity' : undefined; // everything a turn moves or fades is a layer of its own (the clips, both faces, the light on each, the shade), so a turn only moves layers about: nothing on a page is painted again. Measured, 9 Dec, CPU slowed 4x: with the back and its light left in one layer the back, foil and all, was drawn again on every frame of a turn
  const clip = { position: 'absolute', left: -WW, top: -PAD, width: WW, height: H + 2 * PAD, overflow: 'hidden', pointerEvents: 'none', transformOrigin: `${WW}px ${PAD + H}px`, transform: edgeF, willChange: layer };
  return (
    <>
      {/* what still lies on the right */}
      <div style={{ ...fill, zIndex: count - j, pointerEvents: 'none' }}>
        <div style={{ ...fill, overflow: 'hidden', borderRadius: RIGHT }}>
          <motion.div style={{ ...strip(40), left: 0, transformOrigin: `0px ${FOOT}`, transform: edgeF, background: CAST, willChange: layer }} />
        </div>
        <motion.div style={clip}>
          <motion.div style={{ position: 'absolute', left: WW, top: PAD, width: W, height: H, transformOrigin: `0px ${H}px`, transform: keepF, borderRadius: RIGHT, overflow: 'hidden', background: ground, willChange: layer }}>
            {front}
            <motion.div style={{ ...strip(150), left: -150, transformOrigin: `150px ${FOOT}`, transform: edgeF, background: RISE, willChange: layer }} /> {/* the light of a turn on the front: it rides with the fold */}
          </motion.div>
        </motion.div>
      </div>
      {/* what has folded over */}
      <motion.div style={{ ...clip, zIndex: count + 2 + j }}>
        <motion.div style={{ position: 'absolute', left: WW - W, top: PAD, width: W, height: H, transformOrigin: `${W}px ${H}px`, transform: keepB, borderRadius: LEFT, overflow: 'hidden', background: backGround, willChange: layer }}>
          {back}
          <motion.div style={{ ...fill, opacity: curl, background: 'rgba(52,30,110,0.09)', willChange: fade }} /> {/* off the book the back is out of the light, a shade darker, so the light on its roll shows */}
          <motion.div style={{ ...strip(230), left: W - 230, transformOrigin: `230px ${FOOT}`, transform: edgeB, background: ROLL, willChange: layer }} />
        </motion.div>
      </motion.div>
    </>
  );
}

// Which leaves are read sideways: the streak's page, and the ledger (inside the back board, the last leaf). Leaf 0 is the cover, so a card is at its place + 1.
export const wideLeaves = (hand, summary = true) => new Set([hand.findIndex((c) => c.id === 'streak') + 1, summary && hand.length + 1].filter(Boolean));
// A page laid sideways: its matter is drawn 344 x 246 and turned a quarter turn against the book's, so it reads upright once the book has turned.
const Sideways = ({ children }) => <div style={{ position: 'absolute', left: (W - H) / 2, top: (H - W) / 2, width: H, height: W, transform: 'rotate(-90deg)' }}>{children}</div>;

// The outside of the back board, which is what you are left with once the book has shut: the cover's own board (mirrored,
// so the spine is on the other side) and the slice wordmark in the middle of it, nothing else. His note, 9 Dec: "In the
// vertical Passbook.. on the last page, we just have a slice written in the center. I think that is the approach we should
// take in the normal Passbook as well" (it had said "That's all, folks" and a line under it, in a serif that is not ours).
// The wordmark is cut out of the cover's ink (the file is white), so it shows on a pale cover as on a dark one.
const MARK = { WebkitMaskImage: 'url(/assets/splash_logo.svg)', maskImage: 'url(/assets/splash_logo.svg)', WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' };
function BackCover({ cover, lean }) {
  return (
    <div style={{ ...fill, background: cover.board }}>
      {coverArt(cover, 1)}
      {cover.crop && <div style={{ ...fill, background: 'linear-gradient(180deg, rgba(27,11,75,0.15) 0%, rgba(27,11,75,0.55) 55%, rgba(27,11,75,0.8) 100%)' }} />} {/* the first cover's foil is busy: it is dimmed under the wordmark */}
      <Shine lean={lean} back /> {/* under the wordmark */}
      <div role="img" aria-label="slice" style={{ position: 'absolute', left: '50%', top: '50%', width: 70, height: 28, margin: '-14px 0 0 -35px', background: cover.ink, filter: cover.words ? DEBOSS : undefined, ...MARK }} />
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(0,0,0,0.3) 0, rgba(0,0,0,0.08) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the spine is on the right of a back cover */}
    </div>
  );
}

export default function PassbookGame({ onClose, opts }) {
  const calm = useReducedMotion();
  const hand = useMemo(() => deal(USERS[opts.user] || USERS.heavy), [opts.user]); const name = (USERS[opts.user] || USERS.heavy).first_name;
  // The leaves: 0 the front cover, 1 to N the entries, and last the back board, with the back cover outside it.
  // at: the leaf on top. end: every leaf over, which is the book shut on its back.
  // summary: on by default, the year's summary is printed inside the back board and the book stops there before it shuts.
  // It can be disabled in the debug panel. Off, the board's inside is bare and the book never rests on it: one tap on the last
  // entry turns that page and brings the back board over after it, and one tap back from the shut book undoes both (step).
  const summary = opts.bookSummary === 'on'; const cover = COVERS[opts.bookCover] || COVERS.valentino;
  const N = hand.length; const last = N + 1; const end = last + 1;
  const [at, setAt] = useState(0); const shut = at === end;
  const step = (a, d) => { if (summary && a === last && d > 0) return a; const n = Math.max(0, Math.min(end, a + d)); return !summary && n === last ? (d > 0 ? end : last - 1) : n; }; // with the summary, the book stops on it: only Close passbook takes it further (closeBook)
  useEffect(() => { if (!summary) setAt((a) => (a === last ? last - 1 : a)); }, [summary, last]); // the summary switched off while it was open
  const wide = useMemo(() => wideLeaves(hand, summary), [hand, summary]); const turned = wide.has(at); // the open page is read sideways: the book is turned
  useEffect(() => { setAt(0); }, [opts.user]);
  useEffect(() => { if (import.meta.env.DEV) window.__book = { at, last, end, hold: (j, a) => angles[j].set(a), pose: (a) => { setFlipping(a !== 0); spin.set(a); } }; }); // hold: put leaf j at angle a, to look at a turn standing still; pose: the whole book turned a degrees, as in the turn back to the cover
  // Every leaf's angle. A leaf under the open one is flat (0); one that has been turned is right over (-180). They are eased to
  // where they belong whenever the open leaf changes. Shut, the book lies left of its spine, so it slides to the middle as the
  // back board comes over (the slide is on the book itself, below; his note, 8 Dec: "then it should come in the center, like
  // how a real book would behave").
  const angles = useMemo(() => Array.from({ length: 24 }, () => motionValue(0)), []); const flat = useMotionValue(0);
  const sides = useMemo(() => Array.from({ length: 24 }, () => motionValue(1)), []); const slants = useMemo(() => Array.from({ length: 24 }, () => motionValue(0)), []); const grip = useMotionValue(null); // which corner each leaf turns from; what is left of a finger's slant on it; and the fold under the finger now (Paper)
  // A cover finishes its swing before it takes another step: one asked for while a cover is in the air waits (queued) and is
  // taken as the cover lands, so a board never turns round in mid-air (his note, 8 Dec: "when I flip back from the end of the
  // book, there is some glitchy behaviour.. it's not clean").
  const queued = useRef(0);
  // The end, with the summary (his note, 9 Dec, of the vertical passbook, then "Yes, same ending" for this one): the book ends
  // at the summary page, "where the bottom CTA becomes Share (primary one), and Close Passbook is the secondary one. Where the
  // user closes the Passbook, the last page flips, the back of the Passbook is visible, and then the Passbook flips to the
  // front". closing: that sequence is running, and taps are let lie until it is over: the back board comes over (after the
  // book has come upright), its landing starts a short rest on the back cover, and the rest ends in the turn to the front.
  const closing = useRef(false); const toCoverRef = useRef(null);
  const swinging = () => [angles[0], angles[last]].some((m) => { const v = m.get(); return v < -0.5 && v > -179.5; });
  const landed = () => {
    if (closing.current === true && !swinging() && angles[last].get() <= -179.5) { closing.current = 'rest'; setTimeout(() => { closing.current = false; if (stage.current) toCoverRef.current(); }, 450); return; }
    const d = queued.current; if (!d || swinging()) return; queued.current = 0; setAt((a) => step(a, d));
  };
  // runs: each leaf's turn in hand and where it is headed, so one that is still waiting to start can be called off.
  // With no summary the last page and the back board move on one step, one right behind the other (LAG): the page leads as the
  // book shuts and the board leads as it opens, each the way round they lie on the pile. They used to be kept right apart (the
  // board waited for the page to land, and the page for the board), which left the bare inside of the back cover on show for
  // the best part of a second; boards and pages are now drawn in one order (Leaf), so they can be in the air together.
  // One motion at a time around a sideways page, too. The book's quarter turn and a leaf's turn used to overlap, so a page
  // folded while the whole book swung round under it (his note, 9 Dec: "When we turn on the summary page, the flip after the
  // last page is still glitchy"). Now the leaf comes over first and the book turns once it is nearly down (the wait is on the
  // quarter turn itself, below), and on the way out the book comes back upright first and the leaf waits for it (UNTURN).
  // was: the leaf that was open before this one. quarter: how far round the book is at this moment, degrees.
  const runs = useRef([]); const was = useRef(0); const quarter = useRef(0);
  useEffect(() => {
    const unturn = Math.abs(quarter.current) > 20 && !wide.has(at) ? UNTURN : 0; // only if the book really is turned: passed through quickly, it never is
    const pageOver = angles[last - 1].get() < -90; const boardOver = angles[last].get() < -90;
    for (let j = 0; j <= last; j++) {
      const to = j < at ? -180 : 0; const board = j === 0 || j === last;
      if (calm) { angles[j].set(to); continue; }
      const r = runs.current[j]; if (r && r.to === to) continue; // already on its way there, or there
      r?.run.stop(); runs.current[j] = null;
      if (angles[j].get() === to) continue;
      const wait = summary ? 0 : j === last && to && !pageOver ? LAG : j === last - 1 && !to && boardOver ? LAG : 0;
      const run = animate(angles[j], to, { ...(board ? BOARD : TURN), delay: wait + unturn }); runs.current[j] = { to, run }; if (board) run.then(landed);
    }
  }, [at, last, calm, angles, summary]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { was.current = at; }, [at]);
  // What goes with a cover follows the cover itself. The book's slide to the middle, the two shadows under it and the shut
  // book's page edges are read off the boards' own angles, not timed beside them, so they cannot fall out of step with a board
  // however the taps come (his note, 9 Dec: "If you keep going back and forth between the back side and the last page, you
  // will notice that artifacting": timed, they came late whenever the board had not waited for the page, and the shadow left
  // behind with no book over it showed as a blank white page, with the book sliding in after it).
  const rearAt = angles[last]; const slide = useTransform(rearAt, (a) => (-a / 180) * W); // shut on its back the book lies left of its spine: it comes to the middle as the back board comes over
  const shadeR = useTransform(rearAt, [0, -60], [1, 0]); const shadeL = useTransform(angles[0], [-120, -180], [0, 1]); const edgesL = useTransform(rearAt, [-170, -180], [0, 1]);
  // every cover, front and back, decoded once the book is on screen: switched in the debug panel, a cover that had not loaded yet
  // showed its bare board colour first and then its picture (his note, 9 Dec: "There is an image that appears, and then the cover appears")
  useEffect(() => { const load = (list) => new Set(list.flatMap((c) => [c.front, c.back])).forEach((src) => { const im = new Image(); im.src = src; im.decode?.().catch(() => {}); }); load([cover]); const later = setTimeout(() => load(Object.values(COVERS)), 4000); return () => clearTimeout(later); }, [cover]); // the cover in use at once; the others a few seconds on, out of the way of the book opening (a dozen big pictures decoded in the first second is a lot to ask of a weak phone, and they are only wanted from the debug panel)
  useEffect(() => { hand.forEach((c) => { const im = new Image(); im.src = `${CARD_SETS.cut.dir}/${c.id}.webp`; im.decode?.().catch(() => {}); }); }, [hand]); // every page's picture is decoded before its page is turned to

  const stage = useRef(null); const head = useRef(null); const [box, setBox] = useState({ wide: 402, high: 874, under: 118 });
  useEffect(() => { const el = stage.current; const ro = new ResizeObserver(() => setBox({ wide: el.offsetWidth, high: el.offsetHeight, under: head.current?.offsetHeight || 118 })); ro.observe(el); return () => ro.disconnect(); }, []);
  const size = Math.min((box.wide - 56) / W, (box.high - box.under - 104) / H); // the book: 28px in from each side, or as tall as the room under the app bar allows
  const top = box.under + Math.max(16, (box.high - box.under - 72 - H * size) / 2); // in the middle of that room, a little high to leave the hint its line
  const fitK = Math.min(1, (box.wide - 32) / (H * size)); // turned, the book's long side lies across the screen: it is made this much smaller to leave 16px each side

  // How the book leans: towards the pointer on a desktop, with the phone on a phone (from how it was held at the first reading).
  const rawX = useMotionValue(0); const rawY = useMotionValue(0);
  const lean = { x: useSpring(rawX, { stiffness: 90, damping: 16 }), y: useSpring(rawY, { stiffness: 90, damping: 16 }) };
  const gyro = useRef(false);
  useEffect(() => {
    let zero = null; let settleUntil = 0;
    const reset = () => { zero = null; settleUntil = 0; rawX.set(0); rawY.set(0); lean.x.jump(0); lean.y.jump(0); };
    const on = (e) => {
      if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma) || document.hidden) return;
      gyro.current = true;
      // Gravity stays continuous when the sensor's Euler angles wrap at upright.
      const b = e.beta * Math.PI / 180; const c = e.gamma * Math.PI / 180;
      const g = [Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)];
      const now = performance.now();
      if (!zero) settleUntil = now + 300;
      // Ignore the opening tap's movement and a stale first sensor reading. The latest
      // pose during the entrance becomes neutral, with no spring left over from it.
      if (!zero || now < settleUntil) { zero = g; rawX.set(0); rawY.set(0); lean.x.jump(0); lean.y.jump(0); return; }
      const [side, fore] = leanFrom(zero, g);
      const x = Math.max(-8, Math.min(8, -fore * 28)); const y = Math.max(-10, Math.min(10, side * 34));
      if (Math.abs(x - rawX.get()) > 0.4) rawX.set(x);
      if (Math.abs(y - rawY.get()) > 0.4) rawY.set(y);
    };
    const visible = () => { if (!document.hidden) reset(); };
    reset();
    window.addEventListener('deviceorientation', on);
    window.addEventListener('pageshow', reset);
    document.addEventListener('visibilitychange', visible);
    window.screen.orientation?.addEventListener('change', reset);
    return () => { window.removeEventListener('deviceorientation', on); window.removeEventListener('pageshow', reset); document.removeEventListener('visibilitychange', visible); window.screen.orientation?.removeEventListener('change', reset); };
  }, [rawX, rawY, lean.x, lean.y]);
  const point = (e) => { if (e.pointerType !== 'mouse' || gyro.current) return; const r = stage.current.getBoundingClientRect(); rawY.set(((e.clientX - r.left) / r.width - 0.5) * 16); rawX.set(-((e.clientY - r.top) / r.height - 0.5) * 10); };

  const go = (d, air = swinging()) => { if (flipLock.current || closing.current) return; if (air) { queued.current = d; return; } const next = step(at, d); if (next === at) return; tick(d > 0 ? 12 : 8); setAt(next); };
  // A tap turns the page (the left third turns back, as in the card pack). A swipe does too: the leaf on top comes over with the
  // finger as it goes left, and past 48px it turns; a swipe to the right turns back. His note, 8 Dec: "that same swiping
  // behavior should also follow in the book".
  const press = useRef(null); const pull = useMotionValue(0); // pull: how far over the top leaf has been dragged, degrees
  // On a page the finger folds the paper itself: the page is held by the corner nearer the finger and that corner goes
  // where the finger goes, twice as far, so a drag across the page turns it right over (hold: the corner held, or null on a
  // cover, on a sideways page and with reduced motion, where a drag only swings the leaf as before).
  const down = (e) => { if (flipLock.current || closing.current) return; const r = stage.current.getBoundingClientRect(); const paper = at >= 1 && at <= N && !turned && !calm; press.current = { x: e.clientX, y: e.clientY, far: 0, hold: paper ? [W, e.clientY - r.top - top < (H * size) / 2 ? 0 : H] : null }; };
  const along = (dx, dy) => (turned && Math.abs(dy) > Math.abs(dx) ? dy : dx); // with the book turned its pages go over the top, so a finger going up turns one too; across still does
  const move = (e) => { point(e); const q = press.current; if (!q) return; const dx = e.clientX - q.x; const dy = e.clientY - q.y; q.far = Math.max(q.far, Math.hypot(dx, dy)); if (q.hold && q.far >= 8 && !swinging()) { const [fold, v] = fingerFold(q.hold, [W + (2 * dx) / size, q.hold[1] + (2 * dy) / size]); sides[at].set(q.hold[1] ? 1 : -1); slants[at].set(0); grip.set(fold); pull.set(-180 * v); } else if (at <= last && !q.hold && !(summary && at === last)) pull.set(Math.max(-110, Math.min(0, (along(dx, dy) / (W * size * (turned ? fitK : 1))) * 120))); };
  const up = (e) => {
    const q = press.current; press.current = null; if (!q) return;
    const dx = e.clientX - q.x; const dy = e.clientY - q.y; const r = stage.current.getBoundingClientRect();
    const d = along(dx, dy); const off = d === dx ? dy : dx;
    const swipe = q.far >= 8 && Math.abs(d) > 48 && Math.abs(d) > Math.abs(off) * 1.2 ? (d < 0 ? 1 : -1) : 0;
    const air = swinging(); // read before the leaf is handed its angle below: a cover carried by the finger is not one in mid-swing
    const held = grip.get();
    if (held) { // the finger lets go of a fold: the leaf takes over from exactly there (its own turn at the same place, plus whatever slant the finger had given it, which eases away), and either goes on over or lies back down
      const v = -pull.get() / 180; slants[at].set(held[1] - crease(v, sides[at].get())[1]); animate(slants[at], 0, { duration: 0.35, ease: 'easeOut' });
      angles[at].set(pull.get()); pull.set(0); grip.set(null); runs.current[at]?.run.stop(); runs.current[at] = null;
      if (dx < -48 || v > 0.4) go(1, air); else runs.current[at] = { to: 0, run: animate(angles[at], 0, { duration: 0.2 + 0.5 * v, ease: [0.3, 0, 0.2, 1] }) };
      return;
    }
    if (swipe > 0 && at <= last && !air && !(summary && at === last)) { angles[at].set(pull.get()); runs.current[at] = null; pull.set(0); } else animate(pull, 0, { type: 'spring', stiffness: 260, damping: 28 }); // a turn carries on from where the finger left the leaf; anything else lets it settle back
    if (q.far < 8 && q.hold) { sides[at].set(q.hold[1] ? 1 : -1); slants[at].set(0); } // a tap turns the page from the corner nearer to it, too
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
  // Share, in the app bar on every page (his note, 9 Dec: "we should constantly have the share button on all pages so I can share
  // those pages"): the open entry's line, else the year's. The phone's share sheet where there is one, else the line is copied.
  const [copied, setCopied] = useState(false);
  const share = async () => {
    tick();
    const one = at >= 1 && at <= N ? hand[at - 1] : null;
    const copy = one && copyFor(one, opts.lead);
    const line = copy ? `${copy.heading} — ${copy.subtext} · My 2026 on slice` : `My 2026 on slice · ${hand.slice(0, 3).map((c) => c.award).join(' · ')}`;
    try {
      if (navigator.share) await navigator.share({ text: line });
      else { await navigator.clipboard.writeText(line); setCopied(true); setTimeout(() => setCopied(false), 1600); }
    } catch { /* the share sheet was closed */ }
  };
  // Turn the closed book as one block. Keep the page stack hidden until the entire
  // half-turn finishes, so no leaf, offset paper corner or shadow swaps at 90°.
  const spin = useMotionValue(0); const [flipping, setFlipping] = useState(false);
  const flipLock = useRef(false); const flipRun = useRef(null);
  useEffect(() => () => flipRun.current?.stop(), []);
  const toCover = async () => {
    if (flipLock.current || swinging()) return;
    flipLock.current = true; press.current = null; pull.set(0); grip.set(null);
    tick(); spin.set(0); setFlipping(true);
    if (!calm) {
      flipRun.current = animate(spin, 180, { duration: 0.84, ease: [0.4, 0, 0.2, 1] });
      await flipRun.current;
    }
    if (!stage.current) return;
    runs.current.forEach((r) => r?.run.stop()); runs.current = []; queued.current = 0; angles.forEach((m) => m.set(0));
    setAt(0); setFlipping(false); spin.set(0); flipLock.current = false;
  };
  toCoverRef.current = toCover;
  const closeBook = () => {
    if (flipLock.current || closing.current || swinging()) return;
    tick(12); queued.current = 0; setAt(end);
    if (calm) setTimeout(() => { if (stage.current) toCoverRef.current(); }, 600); else closing.current = true; // with motion reduced nothing swings, so nothing lands: the back cover is shown for a moment and then the front
  };
  const closed = at === 0 || shut; const mode = opts.bookGround || 'mix';
  const behind = mode === 'plain' ? '' : mode === 'mix' && closed ? '' : mode === 'grey' ? GREY : wash(closed ? ['#C9B8FF', '#FFB3C7'] : at === last ? ['#FFE0B0', '#FFC9DC'] : WASH[hand[at - 1].id] || WASH.busy); // the wash for the covers: violet into pink; for the ledger: its paper, warmer
  const hint = at === 0 ? 'Tap or swipe to open the passbook' : at === 1 ? 'Tap or swipe to turn the page' : ''; // said on the cover and the first page; after that the reader knows

  return (
    <Stock.Provider value={opts.bookStock || 'laid'}>
    <div ref={stage} data-texture={opts.pageTexture} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--page-bg)', fontFamily: FONT, userSelect: 'none', WebkitUserSelect: 'none' }}>
      <style>{TEXTURES}</style> {/* the pages' texture (PassbookPage.jsx, TEXTURES) */}
      <AnimatePresence initial={false}>
        {behind && <motion.div key={behind} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.7 }} style={{ ...fill, pointerEvents: 'none', background: behind }} />}
      </AnimatePresence>
      <div role="button" tabIndex={0} aria-label={at === 0 ? 'Open the passbook' : at === end ? 'The back of the passbook' : 'Turn the page'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; pull.set(0); grip.set(null); }} onKeyDown={key} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !gyro.current) { rawX.set(0); rawY.set(0); } }} style={{ ...fill, outline: 'none', cursor: 'pointer', touchAction: 'none' }}>
        {flipping && <div style={{ position: 'absolute', left: '50%', top, width: W * size, height: H * size, marginLeft: -(W * size) / 2, pointerEvents: 'none' }}>
          <PassbookFlip spin={spin} lean={lean} size={size} edge={cover.edge} board={cover.board}
            back={<BackCover cover={cover} lean={lean} />} front={<>{coverArt(cover, 0, name)}<Shine lean={lean} /></>} />
        </div>}
        {/* closed, the book is a touch smaller; it comes up to full size as it opens and settles back as it shuts */}
        <motion.div data-passbook-body initial={false} animate={{ scale: closed ? 0.94 : 1 }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 110, damping: 20 }} style={{ position: 'absolute', left: '50%', top, width: W * size, height: H * size, marginLeft: -(W * size) / 2, visibility: flipping ? 'hidden' : 'visible', transformPerspective: EYE, rotateX: lean.x, rotateY: lean.y }}>
          {/* the quarter turn, for a sideways page: the spine goes to the top and the open page comes down half its height, so the two pages, one above the other, sit where the upright page did. It starts as the leaf that brings it on is nearly down (a page, or the back board on the way back from the shut book, which takes longer) */}
          <motion.div initial={false} animate={{ rotate: turned ? 90 : 0, scale: turned ? fitK : 1, y: turned ? (W * size * fitK) / 2 : 0 }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 20, delay: turned ? (was.current === end ? 0.85 : 0.6) : 0 }} onUpdate={(v) => { if (typeof v.rotate === 'number') quarter.current = v.rotate; }} style={fill}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${size})`, transformOrigin: '0 0' }}>
            {/* The book. Open, its right-hand page is in the middle of the screen and the turned pages are off to the left. Shut on
                its back it lies left of its spine, so it slides a page's width to the right as the back board comes over: the
                board ends where it began, in the middle. */}
            <motion.div style={{ ...fill, x: slide }}>
              {/* the book's shadow on the table, under what is there: the pages still to come on the right (gone as the back board lifts), the turned ones on the left (there as the front cover lands) */}
              <motion.div style={{ ...fill, zIndex: -2, borderRadius: RIGHT, boxShadow: '0 10px 22px rgba(0,0,0,0.18)', opacity: shadeR }} />
              <motion.div style={{ ...fill, left: -W, right: W, zIndex: -2, borderRadius: LEFT, boxShadow: '0 10px 22px rgba(0,0,0,0.18)', opacity: shadeL }} />
              {/* the edges of the pages still to come, at the right and the foot: one fewer as the last ones are turned. Shut, the
                  whole block shows at the left and the foot instead, once the back board is down on it. Neither while the
                  whole book is turned over: its fore-edge is drawn in the round then (BookEdge), and these flat ones stood out past it. */}
              {[3, 2, 1].map((k) => <div key={k} style={{ ...fill, zIndex: -1, borderRadius: RIGHT, background: PAPER, boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.18)', transform: `translate(${k * 1.6 + 1.5}px, ${k * 1.6 + 1.5}px)`, opacity: !flipping && k < last - at ? 1 : 0 }} />)}
              {!flipping && [3, 2, 1].map((k) => <motion.div key={-k} style={{ ...fill, zIndex: -1, borderRadius: LEFT, background: PAPER, boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.18)', x: -W - k * 1.6 - 1.5, y: k * 1.6 + 1.5, opacity: edgesL }} />)}
              {Array.from({ length: last + 1 }, (_, j) => {
                const board = j === last; const near = j - at <= 1 && at - j <= 2; // drawn: the open leaf, the one under it (shown as soon as a turn starts), the one just turned (the left-hand page) and the one under that (the left-hand page while the last one is turned back, or forward again)
                return (
                  // The back faces the following entry, or the inside back cover after the final entry.
                  // reverse supplies the content for the sideways spreads and the outside back cover.
                  <Leaf key={j} j={j} count={last + 1} top={j === at} prev={j === at - 1} stiff={j === 0 || board} rear={board} under={j === 1} angle={angles[j]} above={j ? angles[j - 1] : flat} below={angles[j + 1]} pull={pull} side={sides[j]} slant={slants[j]} grip={j === at ? grip : NONE} lean={lean} full={near} lift={Math.abs(j - at) <= 1} film={j === 0}
                    ground={j === 0 ? cover.board : board ? PAPER : CARD_SETS.cut.ground[hand[j - 1].id]} edge={cover.edge}
                    backGround={board ? cover.board : hand[j] ? CARD_SETS.cut.ground[hand[j].id] : PAPER}
                    reverse={board ? (near ? (tilt) => <BackCover cover={cover} lean={tilt} /> : null) : wide.has(j + 1) ? (tilt) => <Sideways>{j + 1 === last ? <Summary hand={hand} name={name} lean={tilt} /> : <StreakDays card={hand[j]} lean={tilt} />}</Sideways> : null}>
                    {(tilt) => (j === 0 ? coverArt(cover, 0, name) : board ? summary && <Sideways><Summary hand={hand} name={name} lean={tilt} lower /></Sideways> : wide.has(j) ? <Sideways><Entry card={hand[j - 1]} lean={tilt} wide lead={opts.lead} /></Sideways> : <Entry card={hand[j - 1]} lean={tilt} lead={opts.lead} />)}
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
        <AppBar variant="standard" title="Year in slice" leading={<CloseGlyph />} onBack={onClose} actions={[<ShareAction key="share" onShare={share} copied={copied} />]} />
      </div>
      {/* DLS Button, Secondary, Regular: 48 tall, pill, a hairline border, Valentino label. It comes up once the back cover has landed.
          Its words, his notes, 9 Dec: first "Back to the cover", then "should just say 'Flip'", then "can be 'Flip Passbook.' 'Flip' also looks weird there".
          The label is centred by the box itself (flex), not by padding that has to add up to its height. */}
      <AnimatePresence>
        {/* The end of the book, on the summary: DLS button group, Secondary and Primary side by side, 16 apart, Regular (48 tall,
            pill). They come up once the book has turned sideways. */}
        {summary && at === last && (
          <motion.div key="end" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: calm ? 0 : 0.35, ease: [0.22, 1, 0.36, 1], delay: calm ? 0 : 1.3 }} style={{ position: 'absolute', left: 24, right: 24, bottom: 'max(40px, calc(env(safe-area-inset-bottom, 0px) + 16px))', zIndex: 10, display: 'flex', gap: 16 }}>
            <button type="button" onClick={closeBook} style={{ ...CTA, border: '1px solid var(--outline-bold)', background: 'transparent', color: V_500 }}>Flip</button>
            <button type="button" onClick={share} style={{ ...CTA, border: 0, background: V_500, color: WHITE }}>{copied ? 'Copied' : 'Share'}</button>
          </motion.div>
        )}
        {shut && !summary && (
          <motion.button key="cover" type="button" onClick={toCover} disabled={flipping} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: calm ? 0 : 0.35, ease: [0.22, 1, 0.36, 1], delay: calm ? 0 : BOARD.duration + (summary ? 0 : LAG) }} style={{ position: 'absolute', left: '50%', x: '-50%', bottom: 'max(40px, calc(env(safe-area-inset-bottom, 0px) + 16px))', zIndex: 10, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 48, padding: '0 24px', borderRadius: 100, border: '1px solid var(--outline-bold)', background: 'transparent', color: '#D30AD7', fontFamily: FONT, fontWeight: 500, fontSize: 16, lineHeight: '24px', letterSpacing: '0.32px', whiteSpace: 'nowrap', cursor: 'pointer' }}>
            Flip passbook
          </motion.button>
        )}
      </AnimatePresence>
      {hint && <p key={hint} style={{ position: 'absolute', left: 24, right: 24, bottom: 'max(60px, calc(env(safe-area-inset-bottom, 0px) + 26px))', margin: 0, textAlign: 'center', fontFamily: FONT, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px', color: 'var(--text-tertiary)', pointerEvents: 'none' }}>{hint}</p>}
    </div>
    </Stock.Provider>
  );
}

if (import.meta.env.DEV) { // the check: the streak's page and the ledger are sideways; a pack with no streak turns for the ledger alone
  const of = (u) => [...wideLeaves(deal(USERS[u]))].join(); const heavy = deal(USERS.heavy);
  console.assert(of('heavy') === [heavy.findIndex((c) => c.id === 'streak') + 1, heavy.length + 1].filter(Boolean).join() && of('kritin') === `${deal(USERS.kritin).length + 1}`, 'PassbookGame wideLeaves', of('heavy'), of('kritin'));
  // the fold: pulled straight across, the crease stands upright half-way to the finger; let go, a turn takes over where the finger's fold was; a board's edge keeps to the rounded corner
  const [[fb, ff], fv] = fingerFold([W, H], [W - 100, H]); const [tb, tf] = fingerFold([W, 0], [W - 60, 60])[0];
  console.assert(Math.abs(fb - (W - 50)) < 1e-6 && ff === 0 && Math.abs(fv - 50 / W) < 1e-6 && tf === -45 && Math.abs(tb - H * Math.tan((tf * Math.PI) / 180) * -1 - (W - 60)) < 1e-6, 'PassbookGame fingerFold', fb, ff, fv, tb, tf);
  const joined = ([fold]) => !fold || Math.min(fold[0], fold[0] + H * Math.tan((fold[1] * Math.PI) / 180)) >= (SPINE * Math.abs(fold[1])) / FREE - 1e-6; // the crease meets the head and the foot on the page, clear of the spine
  console.assert([[[W, H], [W - 60, H + 150]], [[W, 0], [W, 2000]], [[W, H], [92, 865]], [[W, 0], [W - 60, -300]], [[W, H], [-W, H]]].every(([c, to]) => joined(fingerFold(c, to))) && fingerFold([W, H], [-W, H])[1] === 1, 'PassbookGame fingerFold leaves the spine');
  console.assert(crease(0)[0] === W && crease(1).join() === '0,0' && Math.abs(crease(0.3, -1)[0] + H * Math.tan((crease(0.3, -1)[1] * Math.PI) / 180) - W * 0.7) < 1e-6, 'PassbookGame crease');
  console.assert(WALLS.slice(1).every(([x, y]) => Math.abs(Math.hypot(x - (W - CORNER), Math.min(y, H - y) - CORNER) - CORNER * Math.cos(Math.PI / 16)) < 1e-6), 'PassbookGame WALLS');
}
