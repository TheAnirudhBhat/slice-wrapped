// The card pack as a tuck box (debug panel, Card pack: pack, Tuck box): a deck box in the Passbook cover's own board, one
// solid slice colour with white lettering pressed into it. His note, 9 Dec: "You notice the new Passbook cover: it's simple,
// clean, Valentino. We wanted a tuck box like that for the card one at the start, where I tap, the box opens, and the cards
// come out.. It should actually feel like the cards are coming out of the box. The box opening should make sense".
//
// So it is a real box, not a picture of one: six boards in 3D, seen from a little above (the eye is over the box, so the top
// shows as a sliver and, once it is open, you look down into the mouth). The flap is hinged on the back edge and its tongue
// is tucked behind the front board; a tap pulls the tongue out, the flap swings up and back on a spring, and the cards slide
// up out of the mouth while the box goes down off them.
//
// The cards are PackGame's own cards, on their own layer. The box is drawn in two halves with that layer between them:
// TuckBack (the back board, the inside, the flap) under the cards and TuckFront (the front board, the sides) over them. Both
// halves are the same scene moved by the same values (useTuck), so they stay one box. The cards lie flat to the screen, so
// the box squares up to the screen as it opens (face); until then it sways and leans like the packs do.
//
// Boards: public/recap/covers/valentino.webp (the Passbook cover's board) outside, public/recap/box/inside.webp inside (a
// dyed plum board, generated in Figma on 9 Dec: wrapped file, Card pack page, section "Tuck box, Valentino").
import React, { useEffect, useRef } from 'react';
import { animate, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

const W = 180; const H = 250; const D = 30; // the box: a card in the pack is 167 x 234, so it has 6 either side and 8 over and under it
const TONGUE = 24; // the tuck tongue, px long
const NOTCH = [22, 15]; // the thumb notch in the front board: half its width, and its depth
const FAR = 900; const EYE = 300; // the eye: this far from the screen, and this far above the box's top edge
const NEAR = FAR / (FAR - D / 2); // how much bigger the front board is drawn than the cards' own plane
export const TUCK_DY = 4; // the box's middle, px below the screen's: the cards inside (PackGame's DECK_DY, 8) sit 4 low in it, clear of the mouth
export const TUCK_NOTCH = [0, TUCK_DY - EYE - H / 2 + EYE * NEAR + 7]; // where the notch is, px from the middle of the screen: the tap hint goes there
export const TUCK_TOP = TUCK_DY - H / 2; // the box's top edge, px from the middle of the screen
const OPEN = 112; // degrees the flap swings to: past upright, leaning back
// The outside is the slice wrapped 2026 theme (his note, 10 Dec: "Can we make a Tuck box with the slice wrapped 2026 theming"):
// its front carries art made for it in Figma (ART, public/recap/box/front-wrapped.webp, 960 x 1280), after the foil pack he liked
// (public/recap/cards/pack-wrapped-2026.jpg: "That visual was good. Maybe you can use that in the tuck box"), and every other
// outside board is that art's violet, plain. (For an hour the front reused the cards' back: "You should generate the assets for the tuck box and not reuse.") (Before: the Passbook cover's Valentino board all round, with a wordmark and
// "Wrapped / Year in slice 2026" set on the front.)
const OUT = '#4A12C4'; const ART = '/recap/box/front-wrapped.webp'; const IN = '/recap/box/inside.webp';
const FONT = 'Rubik, sans-serif';
const fill = { position: 'absolute', inset: 0 };
const board = (src, y = 0) => (src === OUT ? { backgroundColor: OUT } : { backgroundImage: `url(${src})`, backgroundSize: `${W}px ${(W * 4) / 3}px`, backgroundPosition: `50% ${y}px` }); // one grain size on every board, whatever its shape
const ONE = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }; // a board's face is seen from its own side only
const DEBOSS = 'drop-shadow(0 0.6px 0 rgba(255,255,255,0.18)) drop-shadow(0 -0.5px 0 rgba(0,0,0,0.35))'; // foil pressed into the board, as on the Passbook cover
// the notch is cut out of the front board; the thin light line round it is the board's cut edge
const CUT = `radial-gradient(${NOTCH[0]}px ${NOTCH[1]}px at 50% 0, transparent calc(100% - 0.6px), #000 100%)`;
const RIM = `radial-gradient(${NOTCH[0] + 1.5}px ${NOTCH[1] + 1.5}px at 50% 0, rgba(255,255,255,0) calc(100% - 2px), rgba(255,255,255,0.34) calc(100% - 1px), rgba(255,255,255,0) 100%)`;
const SHINE = 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.14) 50%, rgba(255,255,255,0))'; const SHINE_W = 240; // one wide soft band, as on the Passbook's covers
if (typeof window !== 'undefined') (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(() => { [OUT, IN].forEach((src) => { new Image().src = src; }); });

// What moves the box. lid: degrees the flap has opened. drop: px the box has gone down. face: 1 while it is free to sway
// and lean, 0 once it is square to the screen. press: its size under the thumb.
// open(): the tap. In order, each beat starting before the last has ended:
//   0s     the thumb presses: the box gives a little and squares up; the tongue starts out of its slot (slow: it is held by friction)
//   0.16s  the tongue is free and the flap springs up and back, a little past where it will rest, and settles
//   0.26s  the box starts down, slowly, then faster: it is being drawn off the cards
//   0.3s   `rise`: the cards slide up out of the mouth (PackGame moves them)
//   0.9s   `grow`: the box's mouth has passed the cards' foot; they come forward to full size
//   1.31s  `gone`: the box is off the screen
// idle: the box is sealed and may sway. slow: the review multiplier (PackGame's SLOW).
export function useTuck(tilt, { idle, slow = 1 }) {
  const lid = useMotionValue(0); const drop = useMotionValue(0); const face = useMotionValue(1); const press = useMotionValue(1);
  const sway = useMotionValue(0);
  useEffect(() => {
    if (!idle) { animate(sway, 0, { duration: 0.2 }); return undefined; }
    let raf; const t0 = performance.now();
    const loop = (t) => { sway.set(Math.sin((t - t0) / 900) * (tilt.live.current ? 2 : 5)); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [idle, sway]); // eslint-disable-line react-hooks/exhaustive-deps
  const turnY = useTransform([sway, tilt.y, face], ([a, b, f]) => (a + b * 0.7) * f);
  const turnX = useTransform([tilt.x, face], ([b, f]) => Math.max(-10, Math.min(10, b * 1.4)) * f);
  const slideX = useTransform(turnY, (v) => v * 0.5);
  // The tongue's fold. Tucked, it is square to the flap (-90). It stays near that while it is still in its slot, then opens
  // out as the flap comes up, and never quite flattens: board keeps its crease. On a spring of its own, so it lags the flap
  // and shakes a little after the flap has stopped.
  const fold = useSpring(useTransform(lid, [0, 40, OPEN, 150], [-90, -70, -30, -22]), { stiffness: 260 / slow ** 2, damping: 13 / slow });
  const running = useRef([]); const timers = useRef([]); const turn = useRef(0); // turn: which opening this is, so a beat left over from one that was stopped does nothing
  const stop = () => { turn.current += 1; running.current.forEach((a) => a.stop()); running.current = []; timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps
  const play = (value, to, how) => { const a = animate(value, to, how); running.current.push(a); return a; };
  const open = ({ rise, grow, gone }) => {
    stop();
    const now = turn.current; const live = (fn) => () => { if (turn.current === now) fn(); };
    const later = (sec, fn) => timers.current.push(setTimeout(live(fn), sec * 1000 * slow));
    play(face, 0, { duration: 0.28 * slow, ease: 'easeOut' });
    play(press, [1, 0.972, 1], { duration: 0.32 * slow, times: [0, 0.35, 1], ease: 'easeOut' });
    play(lid, 18, { duration: 0.16 * slow, ease: [0.45, 0, 0.9, 0.55] }).then(live(() => play(lid, OPEN, { type: 'spring', stiffness: 150 / slow ** 2, damping: 13 / slow }))); // the spring starts at the speed the tongue left the slot with
    later(0.26, () => play(drop, 780, { duration: 1.05 * slow, ease: [0.55, 0, 0.9, 0.45] }).then(live(gone)));
    later(0.3, rise);
    later(0.78, () => play(lid, 134, { duration: 0.4 * slow, ease: 'easeIn' })); // falling, the air takes the flap further back
    later(0.9, grow);
  };
  const reset = () => { stop(); lid.set(0); drop.set(0); face.set(1); press.set(1); };
  return { lid, drop, face, press, turnY, turnX, slideX, fold, tilt, open, reset };
}

// One half of the box. Both halves are this same scene, so every board in either lines up with every board in the other.
// The box moves inside the scene, not with it: the eye stays where it is, so as the box goes down you see further into it.
// dy: px the box sits lower, to clear the words over it on a short screen. away: where it waits, unseen, while PackGame's opening
// words are up; rise: how it comes in from there. Without them it fades up 16px on its own, a moment after the screen opens.
function Scene({ m, z, calm, under, children, dy = 0, away, rise }) {
  return (
    <motion.div initial={calm ? false : away || { opacity: 0, y: 16 }} animate={away || { opacity: 1, y: 0, scale: 1 }} transition={rise || { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.28 }} style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 + TUCK_DY + dy, zIndex: z, willChange: 'transform, opacity', perspective: FAR, perspectiveOrigin: `50% ${-EYE}px`, pointerEvents: 'none' }}>
      {under}
      <motion.div style={{ ...fill, transformStyle: 'preserve-3d', x: m.slideX, y: m.drop, scale: m.press, rotateX: m.turnX, rotateY: m.turnY }}>{children}</motion.div>
    </motion.div>
  );
}

// A board with two faces: the printed one outside, the dyed one inside. shade: a wash over each, for the light it is in.
// dark: how far the inside face is still in the box's own shade, 0 to 1.
function Leaf({ style, at = 0, shade = [], dark, children }) {
  return (
    <motion.div style={{ position: 'absolute', transformStyle: 'preserve-3d', ...style }}>
      <div style={{ ...fill, ...ONE, ...board(OUT, at), borderRadius: 'inherit' }}><div style={{ ...fill, borderRadius: 'inherit', background: shade[0] }} /></div>
      <div style={{ ...fill, ...ONE, ...board(IN, at), borderRadius: 'inherit', transform: 'rotateY(180deg)' }}>
        <div style={{ ...fill, borderRadius: 'inherit', background: shade[1] }} />
        {dark && <motion.div style={{ ...fill, borderRadius: 'inherit', background: '#14001A', opacity: dark }} />}
      </div>
      {children}
    </motion.div>
  );
}

// Under the cards: the inside of the box, and the flap with its tongue.
export function TuckBack({ m, calm, ...place }) { // place: Scene's dy, away and rise
  const swing = useTransform(m.lid, (a) => 90 + a); // lying shut the flap points at you (90); open, it stands up and leans back
  const shadowX = useTransform(m.turnY, (v) => -v * 1.2);
  const lit = useTransform(m.lid, [40, OPEN], [0.5, 0]); // the flap's inside comes out of the box's own shade as it stands up
  return (
    <Scene m={m} calm={calm} {...place} under={<motion.div style={{ position: 'absolute', left: -26, right: -26, bottom: -40, height: 44, x: shadowX, y: m.drop, background: 'radial-gradient(closest-side, var(--pk-ground), transparent)' }} />}> {/* its shadow on the ground: a painted gradient, as under the packs */}
      {/* the back board's inside, and the two sides' insides: all you see of them is the strip in the mouth, and it is dark in there */}
      <div style={{ ...fill, ...board(IN), transform: `translateZ(${-D / 2}px)` }}><div style={{ ...fill, background: 'linear-gradient(180deg, rgba(20,0,26,0.3), rgba(20,0,26,0.62) 46px)' }} /></div>
      {[-1, 1].map((s) => <div key={s} style={{ position: 'absolute', top: 0, left: (s < 0 ? 0 : W) - D / 2, width: D, height: H, ...ONE, ...board(IN), transform: `rotateY(${-s * 90}deg)` }}><div style={{ ...fill, background: 'rgba(20,0,26,0.5)' }} /></div>)}
      {/* the flap: hinged on the back board's top edge. Outside it is in full light (it faces up); inside, the crease by the hinge stays dark */}
      <Leaf style={{ left: 0, top: 0, width: W, height: D, originY: 0, z: -D / 2, rotateX: swing }} at={-8} dark={lit} shade={['linear-gradient(180deg, rgba(255,255,255,0.2), rgba(255,255,255,0.1))', 'linear-gradient(180deg, rgba(20,0,26,0.42), rgba(20,0,26,0.06) 70%)']}>
        <Leaf style={{ left: 4, top: D, width: W - 8, height: TONGUE, borderRadius: '0 0 12px 12px', originY: 0, rotateX: m.fold }} at={-38} dark={lit} shade={['linear-gradient(180deg, rgba(20,0,26,0.3), rgba(20,0,26,0.12))', 'linear-gradient(180deg, rgba(20,0,26,0.3), rgba(255,255,255,0.05) 40%)']} />
      </Leaf>
    </Scene>
  );
}

// Over the cards: the front board, with its lettering and the thumb notch, and the outsides of the two sides.
export function TuckFront({ m, count, calm, ...place }) {
  const shineX = useTransform([m.turnY, m.turnX], ([a, b]) => W / 2 - SHINE_W / 2 + a * 9 + b * 3);
  // The tongue, seen through the notch. The real one is under the cards' layer, so the piece of it that shows in the notch is
  // drawn here, over them: it goes up out of the slot as the flap opens, and then what is in the notch is the top card.
  const tongueY = useTransform(m.lid, (a) => -D * Math.sin((Math.min(a, 90) * Math.PI) / 180));
  return (
    <Scene m={m} z={5} calm={calm} {...place}>
      <div style={{ position: 'absolute', left: W / 2 - NOTCH[0] - 2, top: 0, width: NOTCH[0] * 2 + 4, height: NOTCH[1] + 2, overflow: 'hidden', transform: `translateZ(${D / 2 - 1}px)` }}>
        <motion.div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: TONGUE, y: tongueY, ...board(OUT, -38) }}><div style={{ ...fill, background: 'linear-gradient(180deg, rgba(20,0,26,0.5), rgba(20,0,26,0.24))' }} /></motion.div>
      </div>
      {[-1, 1].map((s) => <div key={s} style={{ position: 'absolute', top: 0, left: (s < 0 ? 0 : W) - D / 2, width: D, height: H, ...ONE, ...board(OUT), transform: `rotateY(${s * 90}deg)` }}><div style={{ ...fill, background: 'rgba(20,0,26,0.3)' }} /></div>)}
      <div style={{ ...fill, ...ONE, overflow: 'hidden', borderRadius: 2, ...board(OUT), transform: `translateZ(${D / 2}px)`, WebkitMaskImage: CUT, maskImage: CUT }}>
        <img src={ART} alt="slice wrapped 2026" draggable={false} style={{ ...fill, width: '100%', height: '100%', maxWidth: 'none', objectFit: 'cover' }} />
        <div style={{ ...fill, background: `${RIM}, linear-gradient(180deg, rgba(255,255,255,0.07), rgba(255,255,255,0) 34%, rgba(20,0,26,0.12))`, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(20,0,26,0.2), inset 1px 0 0 rgba(255,255,255,0.08), inset -1px 0 0 rgba(20,0,26,0.1)' }} />
        <motion.div style={{ position: 'absolute', top: -20, bottom: -20, left: 0, width: SHINE_W, skewX: -10, x: shineX, background: SHINE }} />
        {/* the lettering, as on the Passbook cover: the wordmark top left, what it is at the foot. Top right, what a deck box says: how many are inside */}
        <div style={{ ...fill, color: '#FFFFFF', fontFamily: FONT, filter: DEBOSS }}>
          <p style={{ position: 'absolute', right: 18, top: 34, margin: 0, fontWeight: 400, fontSize: 10, lineHeight: '12px', letterSpacing: '0.5px', textTransform: 'uppercase', opacity: 0.9 }}>{count} cards</p>
        </div>
      </div>
    </Scene>
  );
}
