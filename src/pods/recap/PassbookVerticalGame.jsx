// slice wrapped 2026 as a vertical passbook: a game of its own beside the upright passbook (debug panel, Recap: game).
// His brief, 9 Dec: "explore a fully vertical Passbook so that we can always use most of the screen real estate.. It's a vertical
// Passbook which opens in a vertical fashion, like the traditional Passbooks have, and then there is content inside. We can
// have content on both pages, top and bottom. Right now, we're hiding the left page", and "add it as a new game, which is
// Passbook vertical".
// So the book opens upward: the spine lies across the middle of the screen, one page above it and one below, both in view. One
// entry takes the whole opening: the top page is the back of the leaf just turned, the bottom page the front of the next.
// The leaves: 0 the front board (its inside is the holder's page), 1 to N + 1 paper, N + 2 the back board. Leaf 1's front opens
// the statement; leaf k's back is entry k's top page and leaf k + 1's front its bottom page.
// The turn is the upright passbook's own (his note, 9 Dec: "the page turning needs to be smooth, like the other Passbook"): the
// book is drawn in its own frame, spine at the left, exactly as PassbookGame.jsx draws it, and the whole of it is laid a quarter
// turn round, so its fold, its shading and its boards are the same code; what is on a page is turned back the other way (Side).
// What is on a page is in PassbookVerticalPage.jsx; this file is the book: its leaves, how they turn, the screen round it.
// ponytail: Leaf below is PassbookGame.jsx's, copied with a wider page; fold the two into one file once a direction is picked.
// The look, after two notes of 9 Dec ("too generic.. the visuals are not gelling.. the stamps also look very traditional.. we
// need these things, but we need it in a more modern way", then "too chunky.. doesn't feel as modern"): a passbook's things
// without its materials. No paper, no ink, no rubber stamp: the security print is a fine line pattern round the object, the
// bank's stamp is a small hologram patch that moves with the tilt (on the holder's page), the page number is punched through
// the page. Pages are a slim 370 x 272. Which pages carry the entry's colour is a choice (debug panel, Passbook vertical:
// pages): the top one (the default), both, or neither.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, motionValue, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import AppBar from '../../components/AppBar.jsx';
import { tick } from '../../utils/haptics.js';
import { USERS, deal } from './wrap.js';
import { CARD_SETS, CloseGlyph, WASH, wash } from './PackGame.jsx';
import { Back, Bottom, COVER, Cover, FONT, H, Holder, Intro, Last, Side, Terms, Top, W, fill } from './PassbookVerticalPage.jsx';

const TURN = { duration: 0.85, ease: [0.4, 0, 0.2, 1] }; const BOARD = { duration: 1.05, ease: [0.4, 0, 0.15, 1] }; // a page; a cover, which is heavier
const RIGHT = '4px 14px 14px 4px'; const LEFT = '14px 4px 4px 14px'; // a page's corners, right of the spine and left of it (in the book's frame)

// ---- One leaf: PassbookGame.jsx's, which explains it, brought up to its fixes of 9 Dec. A board swings over on the spine in one
// piece (Board); paper comes up from its corner, folds along a slanted crease and the crease travels to the spine (Paper). Here
// every leaf carries its own back (reverse).
// A leaf in mid-turn is two things to stack, not one: its flat part in the lower pile's order, its folded part over every page
// still lying, in the upper pile's order. With one place per leaf, of two pages in the air after quick taps the later one's
// flat part covered the fold of the one ahead of it near the spine.
// A leaf neither by the open one nor next to a moving one is under other leaves, so nothing is drawn for it at all. The leaf
// under a moving one is always drawn, both faces: while the lower page turns, the upper page is two leaves from the open one,
// and its back was left out until the turning page landed on it, so the upper page went blank white for the whole turn.
const mid = (a) => a < -0.5 && a > -179.5; // in mid-turn
function Leaf({ j, count, top, stiff, rear, under, angle, above, below, pull, ground, edge, full, lift, reverse, children }) {
  const total = useTransform([angle, pull], ([a, p]) => Math.max(-180, top ? a + p : a));
  const t = useTransform(total, (a) => Math.min(1, Math.abs(a) / 180));
  const shade = useTransform(above, [0, -12, -90, -180], [0, 0.4, 0.18, 0]);
  const [busy, setBusy] = useState(false); // in mid-turn, or a leaf next to it is (below too, not only above): it stays drawn until they have landed, however fast the taps come
  const moving = () => setBusy(mid(total.get()) || mid(above.get()) || mid(below.get()));
  useMotionValueEvent(total, 'change', moving); useMotionValueEvent(above, 'change', moving); useMotionValueEvent(below, 'change', moving);
  if (!full && !busy) return null;
  const front = (
    <>
      {children}
      {under && <motion.div style={{ ...fill, opacity: shade, background: 'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.5) 30%, rgba(0,0,0,0) 80%)' }} />}
      <div style={{ ...fill, background: 'linear-gradient(90deg, rgba(0,0,0,0.2) 0, rgba(0,0,0,0.05) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the gutter: the page dips into the spine */}
    </>
  );
  const back = (
    <>
      {reverse}
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(26,11,51,0.16) 0, rgba(26,11,51,0.04) 5%, rgba(26,11,51,0) 12%)' }} /> {/* its gutter is on its right */}
      <div style={{ ...fill, borderRadius: LEFT, boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.12)' }} /> {/* a hairline, so a white page has an edge on a pale screen */}
    </>
  );
  const Kind = stiff ? Board : Paper;
  return <Kind total={total} t={t} j={j} count={count} lift={lift || busy} rear={rear} ground={ground} edge={edge} front={front} back={back} />;
}

// A cover: PassbookGame.jsx's Board. Flat pieces, each swung by itself with its own perspective (SEEN), sharing no 3D scene with
// each other or with the pages (no preserve-3d, backface-visibility or perspective on any parent): nested 3D scenes are dear on a
// weak phone and get the faces wrong when flattened. The face you can see, and while it is in the air its cut fore-edge, walls
// that follow the rounded corners (one straight strip stood clear of them, and lying flat showed as a stray line over the book).
// Its light is a band that is moved and faded, never painted again (it was a gradient drawn afresh on every frame).
const THICK = 5; // a cover is a board this thick
const EYE = 1400; const EDGE_ON = (Math.atan2(EYE, W / 2) * 180) / Math.PI; // how far the eye is from the page; and how far over a board is when it is edge on to that eye
const SEEN = `translate(${W / 2}px,${H / 2}px) perspective(${EYE}px) translate(${-W / 2}px,${-H / 2}px) `; // the start of every piece's transform: seen from in front of the page's middle
const CORNER = 14; // a page's rounded corners (RIGHT, LEFT)
const WALLS = [[W, H / 2, H - 2 * CORNER, 0], ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((k) => { // each wall: its middle (x, y), its length, and how far it is turned from the fore-edge, degrees
  const f = ((k + 0.5) * Math.PI) / 8; const r = CORNER * Math.cos(Math.PI / 16); // a quarter circle in four chords
  return [W - CORNER + r * Math.cos(f), (s < 0 ? CORNER : H - CORNER) + s * r * Math.sin(f), 2 * CORNER * Math.sin(Math.PI / 16) + 0.6, (s * f * 180) / Math.PI];
}))];
function Wall({ total, at: [x, y, long, turn], z, edge }) {
  const transform = useTransform(total, (a) => `${SEEN}rotateY(${a.toFixed(2)}deg) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z}px) rotateZ(${turn.toFixed(2)}deg) rotateY(90deg) translate(-50%,-50%)`);
  const dim = (0.3 * (1 - Math.cos((turn * Math.PI) / 180))).toFixed(3); // round the corner it turns out of the light
  return <motion.div style={{ position: 'absolute', left: 0, top: 0, width: THICK, height: long, transformOrigin: '0 0', transform, background: `linear-gradient(rgba(10,4,40,${dim}), rgba(10,4,40,${dim})), ${edge}` }} />;
}
const BAND = { position: 'absolute', left: 0, top: -30, width: 150, height: H + 60, skewX: -10, background: 'linear-gradient(90deg, rgba(255,255,255,0), #fff 50%, rgba(255,255,255,0))', willChange: 'transform, opacity' };
function Board({ total, t, count, rear, ground, edge, front, back }) {
  const order = useTransform(t, (v) => (rear ? (v < 0.5 ? 1 : 3 * count) : v > 0.998 ? 1 : 3 * count)); // the back board is under every page until it is past upright, then over them all; the front cover is over them all until it lies turned
  const [air, setAir] = useState(false); useMotionValueEvent(total, 'change', (a) => setAir(mid(a))); // swinging: the only time its edge can be seen
  const swingF = useTransform(total, (a) => `${SEEN}rotateY(${a.toFixed(2)}deg) translateZ(${rear ? 0 : THICK}px)`);
  const swingB = useTransform(total, (a) => `${SEEN}rotateY(${a.toFixed(2)}deg) translate3d(${W}px,0,${rear ? -THICK : 0}px) rotateY(180deg)`); // the back is the front's place seen from behind
  const seeF = useTransform(total, (a) => (-a < EDGE_ON ? 1 : 0)); const seeB = useTransform(seeF, (v) => 1 - v);
  const sweep = (u) => W * (1.2 - 1.4 * u) - 75; // the band goes from past the fore-edge to past the spine
  const bandFx = useTransform(t, (v) => sweep(Math.min(1, v * 2))); const bandF = useTransform(t, (v) => Math.sin(Math.PI * Math.min(1, v * 2)) * 0.26); // over the front while the board lifts, gone as it stands edge on
  const bandBx = useTransform(t, (v) => sweep(Math.max(0, v * 2 - 1))); const bandB = useTransform(t, (v) => Math.sin(Math.PI * Math.max(0, v * 2 - 1)) * 0.22); // over the back as it comes down
  const face = { position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', transformOrigin: '0 0', willChange: 'transform, opacity' };
  const bevel = (round, sx) => <div style={{ ...fill, borderRadius: round, boxShadow: `inset ${sx}px 1px 0 rgba(255,255,255,0.3), inset ${-1.5 * sx}px -2px 0 rgba(10,4,40,0.4)` }} />;
  return (
    <motion.div style={{ ...fill, zIndex: order, pointerEvents: 'none' }}>
      {air && WALLS.map((w, k) => <Wall key={k} total={total} at={w} z={(rear ? -THICK : THICK) / 2} edge={edge} />)}
      <motion.div style={{ ...face, borderRadius: RIGHT, background: ground, transform: swingF, opacity: seeF }}>{front}{rear ? null : bevel(RIGHT, 1)}<motion.div style={{ ...BAND, x: bandFx, opacity: bandF }} /></motion.div>
      <motion.div style={{ ...face, borderRadius: LEFT, background: '#FFFFFF', transform: swingB, opacity: seeB }}>{back}{rear ? bevel(LEFT, -1) : null}<motion.div style={{ ...BAND, x: bandBx, opacity: bandB }} /></motion.div>
    </motion.div>
  );
}

// Paper: PassbookGame.jsx's. Its light is one wide, soft swell each side of the crease, never bright (a hard white line with
// bands of colour after it read as a flicker), and it is let go slowly over the last third of a turn instead of switched off.
const RISE = 'linear-gradient(270deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.03) 7%, rgba(255,255,255,0) 12%, rgba(255,255,255,0.05) 20%, rgba(255,255,255,0.13) 30%, rgba(255,255,255,0.2) 40%, rgba(255,252,255,0.22) 47%, rgba(255,240,252,0.19) 56%, rgba(240,246,255,0.12) 68%, rgba(230,248,255,0.05) 82%, rgba(255,255,255,0) 100%)';
const ROLL = 'linear-gradient(270deg, rgba(26,11,51,0.22) 0%, rgba(26,11,51,0.06) 7%, rgba(255,255,255,0) 12%, rgba(255,255,255,0.07) 20%, rgba(255,255,255,0.18) 30%, rgba(255,255,255,0.28) 40%, rgba(255,252,255,0.32) 47%, rgba(255,238,250,0.27) 56%, rgba(238,244,255,0.17) 68%, rgba(228,246,255,0.07) 82%, rgba(255,255,255,0) 100%)';
const CAST = 'linear-gradient(90deg, rgba(0,0,0,0.12), rgba(0,0,0,0))';
const WW = 3 * W; const PAD = 2 * H;
const OVER = 110; const FOOT = `${OVER + H}px`;
const crease = (v) => [W * (1 - v), 34 * (1 - v) ** 1.5];
const place = (sx, turn) => (x) => { const [b, f] = crease(x); return turn ? `rotate(${(sx * f).toFixed(3)}deg) translateX(${(sx * b).toFixed(2)}px)` : `translateX(${(sx * b).toFixed(2)}px) rotate(${(sx * f).toFixed(3)}deg)`; };
function Paper({ t, j, count, lift, ground, front, back }) {
  const edgeF = useTransform(t, place(1, false)); const edgeB = useTransform(t, place(-1, false));
  const keepF = useTransform(t, place(-1, true)); const keepB = useTransform(t, place(1, true));
  const curl = useTransform(t, (x) => { const up = Math.min(1, x * 8); const down = Math.min(1, (1 - x) * 3.5); return up * down * down * (3 - 2 * down); }); // the fold's light and shade, let go slowly as the page lies down
  const strip = (wide) => ({ position: 'absolute', top: -OVER, width: wide, height: H + 2 * OVER, opacity: curl });
  const layer = lift ? 'transform' : undefined; const fade = lift ? 'opacity' : undefined; // everything a turn moves or fades is a layer of its own, set up before the leaf moves (lift), so a turn only moves layers: nothing on a page is painted again
  const clip = { position: 'absolute', left: -WW, top: -PAD, width: WW, height: H + 2 * PAD, overflow: 'hidden', pointerEvents: 'none', transformOrigin: `${WW}px ${PAD + H}px`, transform: edgeF, willChange: layer };
  return (
    <>
      {/* what still lies on the lower pile */}
      <div style={{ ...fill, zIndex: count - j, pointerEvents: 'none' }}>
        <div style={{ ...fill, overflow: 'hidden', borderRadius: RIGHT }}>
          <motion.div style={{ ...strip(40), left: 0, transformOrigin: `0px ${FOOT}`, transform: edgeF, background: CAST, willChange: layer }} />
        </div>
        <motion.div style={clip}>
          <motion.div style={{ position: 'absolute', left: WW, top: PAD, width: W, height: H, transformOrigin: `0px ${H}px`, transform: keepF, borderRadius: RIGHT, overflow: 'hidden', background: ground, willChange: layer }}>
            {front}
            <motion.div style={{ ...strip(150), left: -150, transformOrigin: `150px ${FOOT}`, transform: edgeF, background: RISE, willChange: layer }} />
          </motion.div>
        </motion.div>
      </div>
      {/* what has folded over */}
      <motion.div style={{ ...clip, zIndex: count + 2 + j }}>
        <motion.div style={{ position: 'absolute', left: WW - W, top: PAD, width: W, height: H, transformOrigin: `${W}px ${H}px`, transform: keepB, borderRadius: LEFT, overflow: 'hidden', background: '#FFFFFF', willChange: layer }}>
          {back}
          <motion.div style={{ ...fill, opacity: curl, background: 'rgba(52,30,110,0.09)', willChange: fade }} />
          <motion.div style={{ ...strip(230), left: W - 230, transformOrigin: `230px ${FOOT}`, transform: edgeB, background: ROLL, willChange: layer }} />
        </motion.div>
      </motion.div>
    </>
  );
}

// The shut book's fore-edge while it turns over to its cover (toCover): PassbookGame.jsx's BookEdge, in the book's own frame. A
// straight wall and four short ones round each rounded corner (WALLS), BOOK_T deep, each a flat piece with the whole turn on
// itself, about the shut book's middle (x 0, halfway down the page). side: -1 the back cover up, fore-edge at the left; 1 the front.
const BOOK_T = 16; // the shut book, both boards and the pages between them
function FlipEdge({ spin, side }) {
  const lip = 3; // a board's edge at each face of the block
  return <div style={{ position: 'absolute', left: 0, top: H / 2, pointerEvents: 'none' }}>{WALLS.map(([x, y, long, turnBy], k) => {
    const dim = (0.3 * (1 - Math.cos((turnBy * Math.PI) / 180))).toFixed(3);
    return <EdgePiece key={k} spin={spin} at={`translate3d(${(side * (x - W / 2)).toFixed(2)}px,${(y - H / 2).toFixed(2)}px,0) rotateZ(${(side * turnBy).toFixed(2)}deg) rotateY(90deg)`}
      style={{ width: BOOK_T, height: long, marginLeft: -BOOK_T / 2, marginTop: -long / 2, background: `linear-gradient(rgba(10,4,40,${dim}), rgba(10,4,40,${dim})), linear-gradient(90deg, ${COVER.edge} 0 ${lip}px, transparent ${lip}px calc(100% - ${lip}px), ${COVER.edge} calc(100% - ${lip}px)), repeating-linear-gradient(90deg, #F4F1FA 0 1.4px, rgba(26,11,51,0.16) 1.4px 1.9px)` }} />;
  })}</div>;
}
function EdgePiece({ spin, at, style }) {
  const transform = useTransform(spin, (a) => `perspective(${EYE}px) rotateY(${a.toFixed(2)}deg) ${at}`);
  return <motion.div style={{ position: 'absolute', left: 0, top: 0, ...style, transform }} />;
}

export default function PassbookVerticalGame({ onClose, opts }) {
  const calm = useReducedMotion();
  const user = USERS[opts.user] || USERS.heavy;
  const hand = useMemo(() => deal(user), [user]);
  const pages = opts.vbookPages || 'split'; // which pages carry the entry's colour: 'split' the top one, 'colour' both, 'white' neither
  // at: the leaf on top of the lower pile. end: every leaf over, which is the book shut on its back.
  const N = hand.length; const last = N + 2; const end = last + 1;
  const [at, setAt] = useState(0); const shut = at === end;
  const step = (a, d) => Math.max(0, Math.min(end, a + d));
  useEffect(() => { setAt(0); }, [opts.user]);
  useEffect(() => { if (import.meta.env.DEV) window.__vbook = { at, last, end, hold: (j, a) => angles[j].set(a), flip: () => toCover() }; }); // hold: put leaf j at angle a, to look at a turn standing still
  // Every leaf's angle, eased to where it belongs whenever the open leaf changes (0 flat on the lower pile, -180 over on the upper).
  // A step asked for while a board is swinging waits and is taken as the board lands (PassbookGame.jsx says why).
  const angles = useMemo(() => Array.from({ length: 28 }, () => motionValue(0)), []); const flat = useMotionValue(0);
  const queued = useRef(0);
  const swinging = () => [angles[0], angles[last]].some((m) => { const v = m.get(); return v < -0.5 && v > -179.5; });
  const landed = () => { const d = queued.current; if (!d || swinging()) return; queued.current = 0; setAt((a) => step(a, d)); };
  const runs = useRef([]);
  useEffect(() => {
    for (let j = 0; j <= last; j++) {
      const to = j < at ? -180 : 0; const board = j === 0 || j === last;
      if (calm) { angles[j].set(to); continue; }
      const r = runs.current[j]; if (r && r.to === to) continue; // already on its way there, or there
      r?.run.stop(); runs.current[j] = null;
      if (angles[j].get() === to) continue;
      const run = animate(angles[j], to, board ? BOARD : TURN); runs.current[j] = { to, run }; if (board) run.then(landed);
    }
  }, [at, last, calm, angles]); // eslint-disable-line react-hooks/exhaustive-deps
  // What goes with a cover follows the cover's own angle, not a timer beside it (PassbookGame.jsx, 9 Dec): the book's half-page
  // slide as it opens and shuts, the two shadows under it and the shut book's page edges. Timed, they fell out of step with a
  // board whenever a tap was queued or a board turned back, and a shadow left with no book over it showed as a blank page.
  const slide = useTransform([angles[0], angles[last]], ([a, b]) => (W / 2) * (-1 - a / 180 - b / 180)); // shut on its front the book sits half a page up, open the spine is in the middle, shut on its back it comes half a page down
  const shadeR = useTransform(angles[last], [0, -60], [1, 0]); const shadeL = useTransform(angles[0], [-120, -180], [0, 1]); const edgesL = useTransform(angles[last], [-170, -180], [0, 1]);
  useEffect(() => { [COVER.art, ...hand.map((c) => `${CARD_SETS.cut.dir}/${c.id}.webp`)].forEach((src) => { const im = new Image(); im.src = src; im.decode?.().catch(() => {}); }); }, [hand]); // every picture decoded before it is turned to, the cover's too, so none comes in late

  const stage = useRef(null); const head = useRef(null); const [box, setBox] = useState({ wide: 402, high: 874, under: 118 });
  useEffect(() => { const el = stage.current; const ro = new ResizeObserver(() => setBox({ wide: el.offsetWidth, high: el.offsetHeight, under: head.current?.offsetHeight || 118 })); ro.observe(el); return () => ro.disconnect(); }, []);
  const room = box.high - box.under - 72; // under the app bar, less the hint's line
  const size = Math.min((box.wide - 32) / H, (room - 16) / (2 * W)); // 16px in from each side, or as tall as the room allows for two pages
  const spine = box.under + room / 2; // the spine lies across the middle of the room

  // The lean: towards the pointer on a desktop, with the phone on a phone. The whole book leans with it, a little (it fills the
  // screen, so it has little room to), and the lean moves the light on every page and board, the film on the objects and the
  // hologram patch (his note, 9 Dec: "There is no tilt motion action going on").
  const rawX = useMotionValue(0); const rawY = useMotionValue(0);
  const lean = { x: useSpring(rawX, { stiffness: 90, damping: 16 }), y: useSpring(rawY, { stiffness: 90, damping: 16 }) };
  useEffect(() => {
    let zero = null;
    const on = (e) => { if (e.beta == null) return; zero ||= [e.beta, e.gamma]; const x = Math.max(-8, Math.min(8, -(e.beta - zero[0]) * 0.5)); const y = Math.max(-10, Math.min(10, (e.gamma - zero[1]) * 0.6)); if (Math.abs(x - rawX.get()) > 0.4) rawX.set(x); if (Math.abs(y - rawY.get()) > 0.4) rawY.set(y); }; // under 0.4 of a degree is the sensor's jitter in a still hand: ignored, or the films would be painted again on every reading
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, [rawX, rawY]);
  const point = (e) => { if (e.pointerType !== 'mouse') return; const r = stage.current.getBoundingClientRect(); rawY.set(((e.clientX - r.left) / r.width - 0.5) * 16); rawX.set(-((e.clientY - r.top) / r.height - 0.5) * 10); };

  const go = (d, air = swinging()) => { if (air) { queued.current = d; return; } const next = step(at, d); if (next === at) return; tick(d > 0 ? 12 : 8); setAt(next); };
  // A tap on the lower page turns it; a tap on the upper page turns back. A swipe up turns too, the leaf coming over with the
  // finger; a swipe down turns back.
  const press = useRef(null); const pull = useMotionValue(0); // pull: how far over the top leaf has been dragged, degrees
  const down = (e) => { press.current = { x: e.clientX, y: e.clientY, far: 0 }; };
  const move = (e) => { point(e); const q = press.current; if (!q) return; const dx = e.clientX - q.x; const dy = e.clientY - q.y; q.far = Math.max(q.far, Math.hypot(dx, dy)); if (at <= last) pull.set(Math.max(-110, Math.min(0, (dy / (W * size)) * 120))); };
  const up = (e) => {
    const q = press.current; press.current = null; if (!q) return;
    const dx = e.clientX - q.x; const dy = e.clientY - q.y;
    const swipe = q.far >= 8 && Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy < 0 ? 1 : -1) : 0;
    const air = swinging();
    if (swipe > 0 && at <= last && !air) { angles[at].set(pull.get()); runs.current[at] = null; pull.set(0); } else animate(pull, 0, { type: 'spring', stiffness: 260, damping: 28 });
    if (q.far < 8) go((at > 0 || air) && q.y < stage.current.getBoundingClientRect().top + spine - 24 && !shut ? -1 : shut ? -1 : 1, air); // on the shut front cover any tap opens it; on the shut back, any tap opens it again
    else if (swipe) go(swipe, air);
  };
  // Flip passbook, once the book has shut, as in PassbookGame.jsx: the whole book is turned over like a real one. It turns edge
  // on, every leaf is put back flat at once while it cannot be seen, and it comes round to its front cover. Here the spine lies
  // across the screen, so the book turns over on it (a turn about the book frame's upright axis, which the quarter turn lays
  // across the screen). It turns about its own middle, half its depth behind the face you see (off), and while it turns its
  // fore-edge shows beside it (FlipEdge), so edge on it keeps its thickness. flipping: -1 back cover up, 1 front cover up, 0 still.
  const spin = useMotionValue(0); const [flipping, setFlipping] = useState(0);
  const offX = useTransform(spin, (a) => Math.sin((a * Math.PI) / 180) * (BOOK_T / 2)); const offZ = useTransform(spin, (a) => (Math.cos((a * Math.PI) / 180) - 1) * (BOOK_T / 2));
  const toCover = async () => {
    tick(); setFlipping(-1);
    if (!calm) await animate(spin, 90, { duration: 0.34, ease: [0.4, 0, 1, 1] });
    runs.current.forEach((r) => r?.run.stop()); runs.current = []; queued.current = 0; angles.forEach((m) => m.set(0));
    setAt(0); setFlipping(1);
    if (!calm) { spin.set(-90); await animate(spin, 0, { duration: 0.5, ease: [0, 0, 0.2, 1] }); }
    setFlipping(0);
  };
  const tiltX = useTransform(lean.x, (a) => a * 0.6); const tiltY = useTransform(lean.y, (a) => a * 0.6); // the book's own lean: about 5 degrees at most
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };

  // The screen behind the book: nothing while it is shut on either board (his note, 9 Dec: "Don't need any background color on
  // the cover and the backside of the passbook"; before that it was the cover's own colour); the cover's colour, thinly, on
  // its first and last openings; behind an entry, that entry's wash, as in the card pack.
  const entry = at >= 2 && at <= N + 1 ? hand[at - 2] : null;
  const behind = at === 0 || shut ? '' : wash(entry ? WASH[entry.id] || WASH.busy : COVER.wash);
  const hint = at === 0 ? 'Tap or swipe up to open the passbook' : at === 1 ? 'Tap or swipe up to turn the page' : at === last ? 'Tap or swipe up to close the book' : '';
  const no = (k) => String(k + 1).padStart(2, '0');
  const rich = opts.vbookText === 'personal'; // the bottom page: a heading and a subheading (the default, his pick of the two on 9 Dec), or the line and a large personal thing
  const front = (j) => (j === 0 ? <Cover lean={lean} /> : j === last ? <Last count={N} lean={lean} /> : j === 1 ? <Intro count={N} lean={lean} /> : <Bottom c={hand[j - 2]} lean={lean} white={pages !== 'colour'} rich={rich} lead={opts.lead} />);
  const back = (j) => (j === 0 ? <Holder lean={lean} /> : j === last ? <Back lean={lean} /> : j === N + 1 ? <Terms lean={lean} /> : <Top c={hand[j - 1]} no={no(j - 1)} lean={lean} white={pages === 'white'} />);

  return (
    <div ref={stage} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--page-bg)', fontFamily: FONT, userSelect: 'none', WebkitUserSelect: 'none' }}>
      <AnimatePresence initial={false}>
        {behind && <motion.div key={behind} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.7 }} style={{ ...fill, pointerEvents: 'none', background: behind }} />}
      </AnimatePresence>
      <div role="button" tabIndex={0} aria-label={at === 0 ? 'Open the passbook' : at === end ? 'The back of the passbook' : 'Turn the page'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; pull.set(0); }} onKeyDown={key} onPointerLeave={() => { rawX.set(0); rawY.set(0); }} style={{ ...fill, outline: 'none', cursor: 'pointer', touchAction: 'none' }}>
        {/* the lower page's place: the spine along its top. Shut, the book is a touch smaller */}
        <motion.div initial={false} animate={{ scale: at === 0 || shut ? 0.94 : 1 }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 110, damping: 20 }} style={{ position: 'absolute', left: (box.wide - H * size) / 2, top: spine, width: H * size, height: W * size, transformOrigin: '50% 0%', transformPerspective: 1400, rotateX: tiltX, rotateY: tiltY }}>
          {/* the book in its own frame, spine at the left, laid a quarter turn round: its right-hand page is the lower one, its left-hand pile the upper */}
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translateX(${H * size}px) rotate(90deg) scale(${size})` }}>
            {flipping !== 0 && <FlipEdge spin={spin} side={flipping} />}
            {/* the turn over to the cover (toCover), about the shut book's middle: x 0, halfway down the page */}
            <motion.div style={{ ...fill, transformOrigin: '0px 50%', transformPerspective: EYE, x: offX, z: offZ, rotateY: spin }}>
            {/* Shut on its front the book is one page high, so it sits half a page up, in the middle of the screen; open, the spine is
                in the middle; shut on its back it lies above the spine, and comes half a page down. It follows the boards (slide). */}
            <motion.div style={{ ...fill, x: slide }}>
              <motion.div style={{ ...fill, zIndex: -2, borderRadius: RIGHT, boxShadow: '0 0 22px rgba(0,0,0,0.16)', opacity: shadeR }} />
              <motion.div style={{ ...fill, left: -W, right: W, zIndex: -2, borderRadius: LEFT, boxShadow: '0 0 22px rgba(0,0,0,0.16)', opacity: shadeL }} />
              {/* the edges of the pages still to come: one fewer as the last ones are turned; shut on its back, the whole block shows on the other side, once the back board is down on it */}
              {[2, 1].map((k) => <div key={k} style={{ ...fill, zIndex: -1, borderRadius: RIGHT, background: '#F4F1FA', boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.18)', transform: `translateX(${k * 1.6 + 1}px)`, opacity: k < last - at ? 1 : 0 }} />)}
              {[2, 1].map((k) => <motion.div key={-k} style={{ ...fill, zIndex: -1, borderRadius: LEFT, background: '#F4F1FA', boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.18)', x: -W - k * 1.6 - 1, opacity: edgesL }} />)}
              {Array.from({ length: last + 1 }, (_, j) => {
                const board = j === 0 || j === last; const near = j - at <= 1 && at - j <= 2; // drawn: the open leaf, the one under it, the one just turned (the upper page) and the one under that (the upper page while a page turns, forward or back)
                return (
                  <Leaf key={j} j={j} count={last + 1} top={j === at} stiff={board} rear={j === last} under={j === 1} angle={angles[j]} above={j ? angles[j - 1] : flat} below={angles[j + 1]} pull={pull} full={near} lift={Math.abs(j - at) <= 1}
                    ground={board ? COVER.board : '#FFFFFF'} edge={COVER.edge} reverse={<Side>{back(j)}</Side>}>
                    <Side>{front(j)}</Side>
                  </Leaf>
                );
              })}
            </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>
      <div ref={head} style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9 }}>
        <div style={{ height: 'var(--status-reserve, 54px)' }} />
        <AppBar variant="standard" title="Year in slice" leading={<CloseGlyph />} onBack={onClose} actions={[]} />
      </div>
      {/* Flip passbook: PassbookGame.jsx's button (DLS Button, Secondary, Regular), up once the back board has landed */}
      <AnimatePresence>
        {shut && (
          <motion.button key="cover" type="button" onClick={toCover} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: calm ? 0 : 0.35, ease: [0.22, 1, 0.36, 1], delay: calm ? 0 : BOARD.duration }} style={{ position: 'absolute', left: '50%', x: '-50%', bottom: 'max(40px, calc(env(safe-area-inset-bottom, 0px) + 16px))', zIndex: 10, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 48, padding: '0 24px', borderRadius: 100, border: '1px solid var(--outline-bold)', background: 'transparent', color: '#D30AD7', fontFamily: FONT, fontWeight: 500, fontSize: 16, lineHeight: '24px', letterSpacing: '0.32px', whiteSpace: 'nowrap', cursor: 'pointer' }}>
            Flip passbook
          </motion.button>
        )}
      </AnimatePresence>
      {hint && !flipping && <p key={hint} style={{ position: 'absolute', left: 24, right: 24, bottom: 'max(60px, calc(env(safe-area-inset-bottom, 0px) + 26px))', margin: 0, textAlign: 'center', fontFamily: FONT, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px', color: 'var(--text-tertiary)', pointerEvents: 'none' }}>{hint}</p>}
    </div>
  );
}
