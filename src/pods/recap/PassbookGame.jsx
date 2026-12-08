// slice wrapped 2026 as a passbook: a game of its own beside the card pack, the town and the quiz (debug panel, Recap: game).
// You open the book and turn its pages, one entry of your year to a page, and it closes on a ledger of all of them.
// His brief, 8 Dec: "Passbook was supposed to be another game type where we go through each and every one of the pages of the
// book. The book pages should have the same holographic effect as the cards we have made. The art on each page should be an
// object in the corner."
// So a page is a card of the cut-out set laid as a page: its colour, its object in the corner, its words (the same layouts,
// CUT_LOOKS in PackGame.jsx), and over it the cards' own film, which answers the way the book is leaning (the pointer on a
// desktop, the phone's tilt on a phone). The entries are the same templates the card pack deals (wrap.js).
// The turn: a leaf swings right over on the spine (its angle is one value, eased, that everything else reads), and is gone only
// in its last few degrees. As it goes, a band of light crosses it; the page it uncovers comes out of its shadow at the spine
// and a band of light crosses that too; and both pages' film slides with the angle. So the shine comes in and goes with every
// opening and every page. His note, 8 Dec: "The opening and closing of the book should be super neat.. silky smooth.. Each page
// is holographic, so when the book is opening, it should also show a shine that reacts to the light. I should see that shine
// coming in and going when I open the book, when I flip between the pages".
// ponytail: the leaf is flat (no curl), and only the leaves next to the open one are drawn in full. Add a curl if the book stays.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, motionValue, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { WHITE } from '../../tokens.js';
import AppBar from '../../components/AppBar.jsx';
import { tick } from '../../utils/haptics.js';
import { USERS, deal } from './wrap.js';
import { CARD_SETS, CUT_LOOKS, CloseGlyph, IRIS, IRIS_LIGHT, cutBox } from './PackGame.jsx';

const W = 246; const H = 344; // a page, in the card's own units: the cut-out layouts are written for this size
const FONT = 'Rubik, sans-serif';
const PAPER = '#F5EFE3'; const INK = '#1A0B33';
const COVER = '/recap/cards/passbook.jpg'; // 960 x 1280; the book itself is x 153 to 813, y 81 to 1197 in it
const TURN = { duration: 0.85, ease: [0.4, 0, 0.2, 1] }; const OPEN = { duration: 1.05, ease: [0.4, 0, 0.15, 1] }; // a page; the cover, which is heavier
const EDGE = '4px 14px 14px 4px';
const fill = { position: 'absolute', inset: 0 };
const within = (v) => Math.max(0, Math.min(100, v));

// The cards' film on a page: the colour film, its ribbon of light and a soft glare, each placed by how the book leans, and
// by how far this leaf (turn) and the one over it (above) have swung, so the colours run across the page as it opens.
function Film({ lean, turn, above }) {
  const at = useTransform([lean.y, lean.x, turn, above], ([a, b, t, u]) => `${within(50 + a * 4 + t * 0.45 - u * 0.3)}% ${within(50 + b * 5)}%`);
  const back = useTransform([lean.y, lean.x, turn, above], ([a, b, t, u]) => `${within(50 - a * 4 - t * 0.5 + u * 0.35)}% ${within(50 - b * 5)}%`);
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

// A band of light across a page, at x% of its width and of strength k.
const band = (x, k, wide = 24) => `linear-gradient(100deg, rgba(255,255,255,0) ${x - wide}%, rgba(255,255,255,${k.toFixed(3)}) ${x}%, rgba(255,255,255,0) ${x + wide}%)`;

// One leaf of the book: a front (the page you read, on the right) and a back (what it shows once turned: the page on the left).
// Every back is white, with a pearly film and a streak of colour that crosses it as it turns, so the left pages shine too
// (his note, 8 Dec: "All the left pages in the book should be white, but they should still have that shiny feel").
// angle: how far the leaf has gone over, 0 flat on the right to -180 flat on the left. above: the same for the leaf over it.
// pull: the finger's drag, which only the leaf on top takes. full: draw what is on it (the leaves near the open one).
// A turned leaf stays where it lands, so the turned pages pile up on the left, the last one turned on top.
//
// A page turns like paper: it comes up from its bottom-right corner, folds along a slanted crease, and the crease travels to
// the spine, standing up straight as it gets there, so the page ends flat on the other side (his note, 8 Dec: "the pages in
// the book should have a paper-like feel when I turn it over. It should come in from the corner, and the page should fold and
// go to the other side"). It is drawn flat, with transforms only: one clip whose right edge is the crease holds the front
// (kept where it is) and the back (the page mirrored in the crease); what is past the crease is cut off, and the next page
// shows there. The cover is a board, not paper: it swings over on the spine in one piece (stiff).
// ponytail: the crease is straight, so the folded part is flat, not rolled. Its shading (a darker band along the crease, a
// shadow under the folded part) carries the curve. A real roll needs a mesh or a shader.
const PEARL = 'linear-gradient(125deg, rgba(217,79,196,0.16), rgba(138,92,240,0.12) 22%, rgba(74,134,240,0.12) 42%, rgba(53,194,207,0.12) 60%, rgba(216,194,74,0.12) 78%, rgba(232,136,79,0.16))';
const streak = (x, k) => `linear-gradient(100deg, rgba(255,255,255,0) ${x - 30}%, rgba(255,120,220,${(k * 0.55).toFixed(3)}) ${x - 12}%, rgba(120,170,255,${(k * 0.6).toFixed(3)}) ${x}%, rgba(110,230,220,${(k * 0.5).toFixed(3)}) ${x + 12}%, rgba(255,255,255,0) ${x + 30}%)`;
const WW = 3 * W; const PAD = 2 * H; // the clip's box: far wider and taller than a page, so only its right edge (the crease) ever cuts
const crease = (v) => [W * (1 - v), 34 * (1 - v) ** 1.5]; // where the crease meets the page's foot, px from the spine, and its slant, degrees: from the corner, leaning, to the spine, upright
function Leaf({ j, count, top, stiff, shut, calm, angle, above, pull, lean, ground, full, film, edge, children }) {
  const total = useTransform([angle, pull], ([a, p]) => Math.max(-180, top ? a + p : a));
  const t = useTransform(total, (a) => Math.min(1, Math.abs(a) / 180));
  const order = useTransform(t, (v) => (v < 0.002 ? count - j : v > 0.998 ? j + 1 : count + 2)); // on the right the first leaf is on top; on the left, the last one turned; a leaf in mid-turn is over both
  const sheen = useTransform(t, (v) => band(118 - Math.min(1, v * 1.6) * 136, Math.sin(Math.PI * Math.min(1, v * 1.6)) * 0.5)); // the light the front catches as it lifts
  const arrive = useTransform(above, (a) => { const v = Math.min(1, Math.abs(a) / 180); return band(-22 + v * 144, Math.sin(Math.PI * v) * 0.38, 28); }); // the light that comes onto it as the leaf over it lifts away
  const shade = useTransform(above, [0, -12, -90, -180], [0, 0.4, 0.18, 0]); // and that leaf's shadow, deepest at the spine as it starts to lift
  const pearlAt = useTransform([t, lean.y], ([v, l]) => `${within(v * 100 + l * 4)}% 50%`); // the back's film slides as it comes over, and with the book's lean once it lies flat
  const backGlint = useTransform(t, (v) => streak(120 - v * 140, 0.35 + Math.sin(Math.PI * v) * 0.65)); // a streak of colour crosses the back as it lands
  const clip = useTransform(t, (v) => { const [b, f] = crease(v); return `translateX(${b.toFixed(2)}px) rotate(${f.toFixed(3)}deg)`; });
  const keep = useTransform(t, (v) => { const [b, f] = crease(v); return `rotate(${(-f).toFixed(3)}deg) translateX(${(-b).toFixed(2)}px)`; });
  const over = useTransform(t, (v) => { const [b, f] = crease(v); return `rotate(${f.toFixed(3)}deg) translateX(${b.toFixed(2)}px)`; });
  const curl = useTransform(t, (v) => Math.min(1, v * 10) * Math.min(1, (1 - v) * 10)); // the fold's own shading: there only while there is a fold
  const front = (
    <>
      {full && children}
      {full && film && <Film lean={lean} turn={total} above={above} />}
      {full && <motion.div style={{ ...fill, mixBlendMode: 'screen', background: sheen }} />}
      {full && <motion.div style={{ ...fill, mixBlendMode: 'screen', background: arrive }} />}
      {full && <motion.div style={{ ...fill, opacity: shade, background: 'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.5) 30%, rgba(0,0,0,0) 80%)' }} />}
      <div style={{ ...fill, background: 'linear-gradient(90deg, rgba(0,0,0,0.3) 0, rgba(0,0,0,0.08) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the gutter: the page dips into the spine */}
      {edge && <div style={{ ...fill, borderRadius: EDGE, boxShadow: 'inset 0 0 0 4px rgba(255,255,255,0.2)' }} />}
    </>
  );
  const back = (
    <>
      {full && <motion.div style={{ ...fill, background: PEARL, backgroundSize: '260% 100%', backgroundPosition: pearlAt }} />}
      {full && <motion.div style={{ ...fill, background: backGlint }} />}
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(26,11,51,0.16) 0, rgba(26,11,51,0.04) 5%, rgba(26,11,51,0) 12%)' }} /> {/* its gutter is on its right */}
      <div style={{ ...fill, borderRadius: '14px 4px 4px 14px', boxShadow: 'inset 0 0 0 0.5px rgba(26,11,51,0.14)' }} />
    </>
  );
  const fade = { initial: false, animate: { opacity: shut ? 0 : 1 }, transition: calm ? { duration: 0 } : shut ? { delay: 0.75, duration: 0.3 } : { duration: 0.15 } }; // shut: the turned pages are inside a closed book, so they go once the last one has landed
  if (stiff) { // the cover: a board, swung over on the spine
    const face = { ...fill, overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
    return (
      <motion.div {...fade} style={{ ...fill, zIndex: order, transformOrigin: '0% 50%', rotateY: total, transformStyle: 'preserve-3d', pointerEvents: 'none', willChange: full ? 'transform' : undefined }}>
        <div style={{ ...face, borderRadius: EDGE, background: ground }}>{front}</div>
        <div style={{ ...face, borderRadius: '14px 4px 4px 14px', transform: 'rotateY(180deg)', background: '#FCFBFE' }}>{back}</div>
      </motion.div>
    );
  }
  return (
    <motion.div {...fade} style={{ ...fill, zIndex: order, pointerEvents: 'none' }}>
      {/* the shadow the lifted part throws on the page under it: a soft band on the far side of the crease */}
      <motion.div style={{ position: 'absolute', left: 0, top: -PAD, width: 54, height: H + 2 * PAD, transformOrigin: `0px ${PAD + H}px`, transform: clip, opacity: curl, background: 'linear-gradient(90deg, rgba(0,0,0,0.28), rgba(0,0,0,0))' }} />
      <motion.div style={{ position: 'absolute', left: -WW, top: -PAD, width: WW, height: H + 2 * PAD, overflow: 'hidden', transformOrigin: `${WW}px ${PAD + H}px`, transform: clip, willChange: full ? 'transform' : undefined }}>
        <motion.div style={{ position: 'absolute', left: WW, top: PAD, width: W, height: H, transformOrigin: `0px ${H}px`, transform: keep, borderRadius: EDGE, overflow: 'hidden', background: ground }}>{front}</motion.div>
        <motion.div style={{ position: 'absolute', left: WW - W, top: PAD, width: W, height: H, transformOrigin: `${W}px ${H}px`, transform: over, borderRadius: '14px 4px 4px 14px', overflow: 'hidden', background: '#FCFBFE', boxShadow: '0 0 30px rgba(0,0,0,0.3)' }}>{back}</motion.div>
        <motion.div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 40, opacity: curl, background: 'linear-gradient(270deg, rgba(0,0,0,0.22), rgba(0,0,0,0.06) 45%, rgba(0,0,0,0))' }} /> {/* the paper rounds into the crease */}
      </motion.div>
    </motion.div>
  );
}

// One entry: the cut-out card as a page. Sizes and places are the cut-out set's (his Figma frame, wrapped file node 140:4925).
function Entry({ card }) {
  const set = CARD_SETS.cut; const look = CUT_LOOKS[set.look[card.id]] || CUT_LOOKS.corner; const nudge = set.nudge[card.id];
  const fade = look.floor === false ? 'linear-gradient(to bottom, #000 60%, transparent 72%)' : nudge && nudge[1] < -5 ? 'linear-gradient(to bottom, #000 86%, transparent 99%)' : null;
  const small = { margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', color: WHITE };
  return (
    <div style={{ ...fill, background: set.ground[card.id] }}>
      <img src={`${set.dir}/${card.id}.png`} alt="" draggable={false} style={{ position: 'absolute', ...cutBox(look, nudge), maxWidth: 'none', objectFit: 'cover', ...(fade ? { WebkitMaskImage: fade, maskImage: fade } : null) }} />
      <div style={{ position: 'absolute', left: 25.2, ...(look.words === 'foot' ? { bottom: 20 } : { top: look.name === 'tl' ? 46 : 28.4 }), width: 192.5, display: 'flex', flexDirection: 'column', gap: 3.15 }}>
        <p style={{ margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px', color: WHITE }}>{card.say}</p>
        <p style={small}>{card.stat}</p>
      </div>
      <span style={{ ...small, position: 'absolute', ...(look.name === 'tl' ? { left: 25.2, top: 22 } : look.name === 'br' ? { right: 23.25, bottom: 15.8 } : { left: 23.25, bottom: 15.8 }) }}>{card.name}</span>
    </div>
  );
}

// The last page: the book's own ledger, every entry on a ruled line.
function Ledger({ hand }) {
  return (
    <div style={{ ...fill, background: PAPER, color: INK, fontFamily: FONT, padding: '26px 23px 0 25px' }}>
      <p style={{ margin: 0, fontWeight: 500, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px' }}>That&apos;s a wrap on 2026</p>
      <p style={{ margin: '3px 0 10px', fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', opacity: 0.6 }}>{hand.length} entries, all yours</p>
      {hand.map((c) => (
        <div key={c.id} style={{ display: 'flex', alignItems: 'baseline', gap: 8, height: 21, borderTop: '1px solid rgba(26,11,51,0.14)' }}>
          <span style={{ flex: 'none', fontWeight: 500, fontSize: 10, lineHeight: '21px', letterSpacing: '0.2px' }}>{c.name}</span>
          <span style={{ flex: 1, minWidth: 0, textAlign: 'right', fontSize: 9, lineHeight: '21px', opacity: 0.62, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.stat}</span>
        </div>
      ))}
    </div>
  );
}

// The back of the book, which is what you are left with once the last page is turned: the cover's own foil (the cover picture
// enlarged until only its foil shows, mirrored so the spine is on the other side), a line to end on, and a stamp that lands a
// beat after the book has shut. His note, 8 Dec: "after that, the book should also close, and it should say something like,
// 'That's all, folks.' And maybe even something else which is delightful.. consistent with the cover and sort of leave you
// on a good note." The words are a first go; he said he was not sure of the copy.
function BackCover({ count, shut, calm }) {
  return (
    <div style={{ ...fill, borderRadius: EDGE, overflow: 'hidden', background: '#1B0B4B', color: WHITE }}>
      <img src={COVER} alt="" draggable={false} style={{ position: 'absolute', maxWidth: 'none', width: 1100, left: -679, top: -103, transform: 'scaleX(-1)' }} /> {/* the cover's top-left corner, above its lettering, at 1.15x: foil and the stitched spine, no words */}
      <div style={{ ...fill, background: 'linear-gradient(180deg, rgba(27,11,75,0.15) 0%, rgba(27,11,75,0.55) 55%, rgba(27,11,75,0.8) 100%)' }} />
      <div style={{ position: 'absolute', left: 24, right: 24, top: 62, textAlign: 'center' }}>
        <p style={{ margin: 0, fontFamily: "'Instrument Serif', serif", fontStyle: 'italic', fontSize: 40, lineHeight: '40px', letterSpacing: '-0.6px' }}>That&apos;s all, folks</p>
        <p style={{ margin: '12px 0 0', fontFamily: FONT, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', opacity: 0.85 }}>{count} entries. One good year.<br />See you in 2027.</p>
      </div>
      <motion.div initial={false} animate={shut ? { opacity: 0.92, scale: 1, rotate: -12 } : { opacity: 0, scale: 1.7, rotate: -4 }} transition={calm || !shut ? { duration: 0 } : { delay: 1.15, duration: 0.16, ease: [0.3, 0, 0.6, 1] }}
        style={{ position: 'absolute', left: '50%', bottom: 40, width: 92, height: 92, marginLeft: -46, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.9)', boxShadow: 'inset 0 0 0 3px rgba(27,11,75,0), inset 0 0 0 4.5px rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, textTransform: 'uppercase' }}>
        <span style={{ fontSize: 7.5, lineHeight: '10px', letterSpacing: '1.4px' }}>slice wrapped</span>
        <span style={{ fontFamily: "'Bricolage Grotesque', Rubik, sans-serif", fontWeight: 800, fontSize: 25, lineHeight: '26px', letterSpacing: '-0.5px' }}>2026</span>
        <span style={{ fontSize: 7.5, lineHeight: '10px', letterSpacing: '1.4px' }}>closed happy</span>
      </motion.div>
      <div style={{ ...fill, background: 'linear-gradient(270deg, rgba(0,0,0,0.35) 0, rgba(0,0,0,0.1) 4%, rgba(0,0,0,0) 10%)' }} /> {/* the spine is on the right of a back cover */}
    </div>
  );
}

export default function PassbookGame({ onClose, opts }) {
  const calm = useReducedMotion();
  const hand = useMemo(() => deal(USERS[opts.user] || USERS.heavy), [opts.user]);
  const N = hand.length; const last = N + 1; const end = last + 1; // the leaves: 0 the cover, 1 to N the entries, N + 1 the ledger. end: every leaf turned, the book shut on its back
  const [at, setAt] = useState(0); // the leaf on top
  useEffect(() => { setAt(0); }, [opts.user]);
  useEffect(() => { if (import.meta.env.DEV) window.__book = { at, last, end }; }, [at, last, end]);
  // Every leaf's angle. A leaf under the open one is flat (0); one that has been turned is right over (-180). They are eased to
  // where they belong whenever the open leaf changes: the cover a little slower than a page.
  const angles = useMemo(() => Array.from({ length: 24 }, () => motionValue(0)), []); const flat = useMotionValue(0);
  useEffect(() => { for (let j = 0; j <= last; j++) { const to = j < at ? -180 : 0; if (calm) angles[j].set(to); else if (angles[j].get() !== to) animate(angles[j], to, j === 0 ? OPEN : TURN); } }, [at, last, calm, angles]);
  useEffect(() => { hand.forEach((c) => { const im = new Image(); im.src = `${CARD_SETS.cut.dir}/${c.id}.png`; im.decode?.().catch(() => {}); }); }, [hand]); // every page's picture is decoded before its page is turned to

  const stage = useRef(null); const head = useRef(null); const [box, setBox] = useState({ wide: 402, high: 874, under: 118 });
  useEffect(() => { const el = stage.current; const ro = new ResizeObserver(() => setBox({ wide: el.offsetWidth, high: el.offsetHeight, under: head.current?.offsetHeight || 118 })); ro.observe(el); return () => ro.disconnect(); }, []);
  const size = Math.min((box.wide - 56) / W, (box.high - box.under - 104) / H); // the book: 28px in from each side, or as tall as the room under the app bar allows
  const top = box.under + Math.max(16, (box.high - box.under - 72 - H * size) / 2); // in the middle of that room, a little high to leave the hint its line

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

  const go = (d) => { const next = Math.max(0, Math.min(end, at + d)); if (next === at) return; tick(d > 0 ? 12 : 8); setAt(next); };
  useEffect(() => { if (at !== end || calm) return undefined; const t = setTimeout(() => tick(22), 1150); return () => clearTimeout(t); }, [at, end, calm]); // the stamp lands: one firm tap
  // A tap turns the page (the left third turns back, as in the card pack). A swipe does too: the leaf on top comes over with the
  // finger as it goes left, and past 48px it turns; a swipe to the right turns back. His note, 8 Dec: "that same swiping
  // behavior should also follow in the book".
  const press = useRef(null); const pull = useMotionValue(0); // pull: how far over the top leaf has been dragged, degrees
  const down = (e) => { press.current = { x: e.clientX, y: e.clientY, far: 0 }; };
  const move = (e) => { point(e); const q = press.current; if (!q) return; const dx = e.clientX - q.x; q.far = Math.max(q.far, Math.hypot(dx, e.clientY - q.y)); if (at <= last) pull.set(Math.max(-110, Math.min(0, (dx / (W * size)) * 120))); };
  const up = (e) => {
    const q = press.current; press.current = null; if (!q) return;
    const dx = e.clientX - q.x; const dy = e.clientY - q.y; const r = stage.current.getBoundingClientRect();
    const swipe = q.far >= 8 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 1 : -1) : 0;
    if (swipe > 0 && at <= last) { angles[at].set(pull.get()); pull.set(0); } else animate(pull, 0, { type: 'spring', stiffness: 260, damping: 28 }); // a turn carries on from where the finger left the leaf; anything else lets it settle back
    if (q.far < 8) go(at > 0 && (q.x - r.left) / r.width < 0.3 ? -1 : 1);
    else if (swipe) go(swipe);
  };
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
  const hint = at === 0 ? 'Tap or swipe to open the passbook' : at === 1 ? 'Tap or swipe to turn the page' : at === last ? 'One more turn to close the book' : ''; // said on the cover and the first page; after that the reader knows

  return (
    <div ref={stage} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--page-bg)', fontFamily: FONT, userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div role="button" tabIndex={0} aria-label={at === 0 ? 'Open the passbook' : at === end ? 'The back of the passbook' : 'Turn the page'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; pull.set(0); }} onKeyDown={key} onPointerLeave={() => { rawX.set(0); rawY.set(0); }} style={{ ...fill, outline: 'none', cursor: 'pointer', perspective: 1400, touchAction: 'none' }}>
        {/* closed, the book is a touch smaller; it comes up to full size as it opens and settles back as it shuts */}
        <motion.div initial={false} animate={{ scale: at === 0 || at === end ? 0.94 : 1 }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 110, damping: 20 }} style={{ position: 'absolute', left: '50%', top, width: W * size, height: H * size, marginLeft: -(W * size) / 2, rotateX: lean.x, rotateY: lean.y, transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${size})`, transformOrigin: '0 0', transformStyle: 'preserve-3d' }}>
            {/* under every leaf, the back cover: what is left on the right once the last page has been turned */}
            <BackCover count={N} shut={at === end} calm={calm} />
            {/* the block of pages under the top leaf: three edges showing at the right and the foot */}
            {[3, 2, 1].map((k) => <div key={k} style={{ ...fill, zIndex: -1, transform: `translate(${k * 1.6}px, ${k * 1.6}px)`, borderRadius: EDGE, background: PAPER, boxShadow: k === 3 ? '0 10px 22px rgba(0,0,0,0.18)' : 'inset 0 0 0 0.5px rgba(26,11,51,0.18)' }} />)}
            {Array.from({ length: last + 1 }, (_, j) => (
              <Leaf key={j} j={j} count={last + 1} top={j === at} stiff={j === 0} shut={at === end} calm={calm} angle={angles[j]} above={j ? angles[j - 1] : flat} pull={pull} lean={lean} full={Math.abs(j - at) <= 2} film={j !== last && Math.abs(j - at) <= 1} edge={j > 0 && j < last}
                ground={j === 0 ? '#1B0B4B' : j === last ? PAPER : CARD_SETS.cut.ground[hand[j - 1].id]}>
                {j === 0 ? <img src={COVER} alt="" draggable={false} style={{ position: 'absolute', maxWidth: 'none', width: 357.8, left: -57, top: -90 }} /> : j === last ? <Ledger hand={hand} /> : <Entry card={hand[j - 1]} />}
              </Leaf>
            ))}
          </div>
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
