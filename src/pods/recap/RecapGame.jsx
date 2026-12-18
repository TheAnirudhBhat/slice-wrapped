// slice recap 2026, the pixel game. Opens from the "2026 Recap" pill on Pay home.
// Flow: the opening (the town under slice's colour) → how to play → the town → share card → what slice paid you.
// The town fills the whole screen. Drag to look around; tap a place or a person and
// the mascot walks there. Each of the eight stops plays its own short moment (a scene
// while the number counts up). A few things hide a secret.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { T, INK, MAGENTA, loadArt, loadStickers, renderGround } from './art.js';
import { PAGE_BG, TEXT_PRIMARY, TEXT_SECONDARY, V_100, WHITE } from '../../tokens.js';
import { buildTown, buildIsoTown } from './maps.js';
import PackGame, { packGround } from './PackGame.jsx';
import { recapReady } from './assets.js';
import Safe from './Safe.jsx';
import PassbookGame from './PassbookGame.jsx';
import PassbookVerticalGame from './PassbookVerticalGame.jsx';
const RiveGame = React.lazy(() => import('./RiveGame.jsx')); // the Rive player loads only when that version is picked
import { STOPS, SECRETS, NOTES, SHARE, MOOD, EARNED, VERDICT, QUIZ_PICK, loadRecap, saveRecap, resetRecap, loadSettings, subscribeSettings } from './data.js';

const TOWN = 'S City'; // the world's name
const STEP_MS = 120; // one tile
const DIRS = { down: [0, 1, 0], left: [-1, 0, 1], right: [1, 0, 2], up: [0, -1, 3] }; // third: the mascot sheet's row
const FACING = [[0, 1], [-1, 0], [1, 0], [0, -1]];
const KEYS = { ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up' };
const FONT = 'Rubik, sans-serif';
// UI over the game is slice DLS: its tokens, its type sizes, its V-500 primary button
const BLACK = TEXT_PRIMARY;
const GREY = TEXT_SECONDARY;
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const text = (size, line, weight = 400, color = BLACK) => ({ margin: 0, fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const label = { ...text(12, 16, 500, MAGENTA), letterSpacing: '0.24px' };
const card = { background: PAGE_BG, borderRadius: 24, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' };
// primary button: V-500 on a card, white on the brand colour (DLS: 16/24 Medium, 12/24 padding, full radius)
const pill = (onCard) => ({ ...NO_SELECT, ...text(16, 24, 500, onCard ? WHITE : 'rgba(0,0,0,0.9)'), width: '100%', padding: '12px 24px', flexShrink: 0, border: 'none', borderRadius: 100, background: onCard ? MAGENTA : WHITE, letterSpacing: '0.32px', cursor: 'pointer' });
// DLS Tertiary, on colour: text only, white, the same 48px height and 16/24 Medium as every button
const quiet = () => ({ ...NO_SELECT, ...text(16, 24, 500, WHITE), height: 48, padding: '12px 24px', flexShrink: 0, background: 'transparent', border: 'none', borderRadius: 100, letterSpacing: '0.32px', cursor: 'pointer' });
const h3 = { ...text(20, 24, 500), letterSpacing: '0.4px' }; // DLS H3: sheet titles
const body = text(16, 24, 400, GREY);
const link = { ...NO_SELECT, ...text(16, 24, 500, MAGENTA), height: 48, flexShrink: 0, background: 'transparent', border: 'none', letterSpacing: '0.32px', cursor: 'pointer' }; // the tertiary text link under a primary button
// how to play: a sprite from the town, a title, one line
const HOW = [['me', 'Tap a place', 'The S guy walks there.'], ['cafe', 'Find 8 places', 'Each one knows something about your year.'], ['fountain', 'Look around', 'Drag the town. A few things hide a secret.']];

// ── pixel bits ───────────────────────────────────────────────────────────────
const DIGITS = {
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
};
// small pixel signs the moments use
const GLYPHS = {
  rupee: ['.######.', '....##..', '.######.', '....##..', '...##...', '..##....', '...##...', '....##..'],
  cup: ['.#.#.#..', '..#.#...', '######..', '#....###', '#....#.#', '#....###', '.####...', '########'],
  flame: ['....#...', '...##...', '..###.#.', '.####.##', '.#######', '.##..###', '.##...#.', '..####..'],
  bolt: ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.###....', '.#......'],
  heart: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'],
};
function Bitmap({ rows, px, color, outline }) {
  const cells = rows.flatMap((row, y) => [...row].map((ch, x) => (ch === '#' ? [x, y] : null))).filter(Boolean);
  const pad = outline ? 1 : 0; const w = rows[0].length; const h = rows.length;
  return (
    <svg width={(w + pad * 2) * px} height={(h + pad * 2) * px} viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} shapeRendering="crispEdges" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      {outline && cells.map(([x, y]) => <rect key={`o${x}-${y}`} x={x - 1} y={y - 1} width="3" height="3" fill={outline} />)}
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color} />)}
    </svg>
  );
}
// `outline` draws a 1px rim in that colour, for digits that sit straight on the game
const PixelDigit = ({ d, px = 2, color = INK, outline }) => <Bitmap rows={DIGITS[d]} px={px} color={color} outline={outline} />;
function PixelRow({ digits, px = 4, color = BLACK }) {
  return <div role="img" aria-label={digits} style={{ display: 'flex', gap: px * 1.5 }}>{[...digits].map((d, i) => <PixelDigit key={i} d={d} px={px} color={color} />)}</div>;
}

// ── sprites in the UI ────────────────────────────────────────────────────────
function useArt(look = 'pixel') {
  const [art, setArt] = useState(null);
  useEffect(() => { let on = true; loadArt(look).then((a) => { if (on) setArt(a); }, (err) => console.error(err)); return () => { on = false; }; }, [look]);
  return art;
}
function useStickers() {
  const [set, setSet] = useState(null);
  useEffect(() => { let on = true; loadStickers().then((v) => { if (on) setSet(v); }, (err) => console.error(err)); return () => { on = false; }; }, []);
  return set;
}
// one sprite, fitted inside a square of `box` CSS px
function Art({ sprite, box }) {
  const ref = useRef(null);
  const k = Math.min(box / sprite.w, box / sprite.h);
  const w = Math.round(sprite.w * k); const h = Math.round(sprite.h * k);
  useEffect(() => { const c = ref.current; c.width = w * 2; c.height = h * 2; const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sprite.canvas, 0, 0, w * 2, h * 2); }, [sprite, w, h]);
  return <canvas ref={ref} aria-hidden="true" style={{ width: w, height: h, flexShrink: 0 }} />;
}

// ── the world on a canvas ────────────────────────────────────────────────────
// How tiles land on screen. flat: a square grid seen from above (the pixel look).
// iso: the grid turned 45° and squashed 2:1, so a tile is a 36 × 18 diamond (the toy look).
const U = 18;
const VIEWS = {
  flat: { at: (x, y) => [x * T, y * T], tile: (wx, wy) => [wx / T, wy / T], matrix: [1, 0, 0, 1] },
  iso: { iso: true, at: (x, y) => [(x - y) * U, ((x + y) * U) / 2], tile: (wx, wy) => [(wx / U + (2 * wy) / U) / 2, ((2 * wy) / U - wx / U) / 2], matrix: [U / T, U / (2 * T), -U / T, U / (2 * T)] },
};
// where a thing's sprite goes: tx = its centre, (dx, dy) = top-left, sort = draw order among things
function place(view, e, sprite) {
  if (!view.iso) return { tx: (e.x + e.cols / 2) * T, dx: (e.x + e.cols / 2) * T - sprite.w / 2, dy: (e.y + e.rows) * T - sprite.h - 2, sort: (e.y + e.rows) * T };
  const deep = e.rows;
  const [x, y] = view.at(e.x + e.cols / 2, e.y + e.rows - deep / 2);
  const foot = y + ((e.cols + deep) * U) / 4 - (e.cols + deep > 2 ? 2 : 6);
  return { tx: x, dx: x - sprite.w / 2, dy: foot - sprite.h, sort: e.x + e.cols + e.y + e.rows };
}
// where the S guy's feet are, for a (possibly between-tiles) position
const feet = (view, fx, fy) => { if (!view.iso) return [fx * T + T / 2, fy * T + T - 3]; const [x, y] = view.at(fx + 0.5, fy + 0.5); return [x, y + 4]; };
const spot = (s) => (s.from ? [s.from.x + (s.x - s.from.x) * s.t, s.from.y + (s.y - s.from.y) * s.t] : [s.x, s.y]);

// s: where the mascot is and what has been found. [vw, vh]: how much is in view.
// live: name tags and idle bobbing.
function drawWorld(ctx, world, s, cx, cy, [vw, vh], now, live = true) {
  const { map, art, ground, ents, view } = world;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  // which tiles are in view (in the iso view, the screen's corners reach further out)
  const corners = [[cx, cy], [cx + vw, cy], [cx, cy + vh], [cx + vw, cy + vh]].map(([x, y]) => view.tile(x, y));
  const x0 = Math.floor(Math.min(...corners.map((c) => c[0]))) - 2; const x1 = Math.ceil(Math.max(...corners.map((c) => c[0]))) + 3;
  const y0 = Math.floor(Math.min(...corners.map((c) => c[1]))) - 2; const y1 = Math.ceil(Math.max(...corners.map((c) => c[1]))) + 3;
  // the ground, through the view: forest floor wherever the map is not (so the camera can run past the town's edge), then the town
  world.wildFill ||= ctx.createPattern(art.wild, 'repeat');
  ctx.save(); ctx.translate(-cx, -cy); ctx.transform(...view.matrix, 0, 0);
  ctx.save(); ctx.scale(0.5, 0.5); ctx.fillStyle = world.wildFill; ctx.fillRect(x0 * T * 2, y0 * T * 2, (x1 - x0) * T * 2, (y1 - y0) * T * 2); ctx.restore();
  ctx.drawImage(ground, 0, 0, map.w * T, map.h * T);
  ctx.restore();
  // the forest's trees, past the edge and over the two top rows. Rebuilt only when the view moves a tile.
  const seen = `${x0},${y0},${x1},${y1}`;
  if (world.seen !== seen) {
    const wild = [];
    if (!view.iso) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { // the iso town keeps a calm, empty backdrop
      if (!(x < 0 || y < 2 || x >= map.w || y >= map.h) || ((x + y) & 1)) continue;
      const sprite = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 7 ? art.sprites.tree : art.sprites.bloom; // a blossom here and there, no pattern
      wild.push({ x, y, cols: 1, rows: 1, sprite, ...place(view, { x, y, cols: 1, rows: 1 }, sprite) });
    }
    world.seen = seen; world.standing = [...ents, ...wild].sort((a, b) => a.sort - b.sort);
  }
  const [fx, fy] = spot(s); const [mx, my] = feet(view, fx, fy);
  const beat = Math.floor(now / 500);
  if (live && s.ping && now - s.ping.at < 600) { // where you tapped
    const k = (now - s.ping.at) / 600; const [qx, qy] = feet(view, s.ping.x, s.ping.y);
    ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(qx - cx, qy - 6 - cy, 6 + k * 12, 3 + k * 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // back to front, so you can walk behind a tree or a roof: everything behind the S guy, then him, then everything in front
  const front = view.iso ? (e) => fx < e.x + e.cols - 0.01 && fy < e.y + e.rows - 0.01 : (e) => e.sort > fy * T + T;
  const stand = (e) => {
    const sp = e.sprite;
    // a building the S guy has walked behind goes see-through, so you never lose him
    const hides = view.iso && e.cols === 5 && front(e) && mx > e.dx && mx < e.dx + sp.w && my > e.dy && my < e.dy + sp.h + 8;
    if (hides) ctx.globalAlpha = 0.4;
    if (e.flip) { ctx.save(); ctx.translate(e.dx - cx + sp.w, e.dy - cy); ctx.scale(-1, 1); ctx.drawImage(sp.canvas, 0, 0, sp.w, sp.h); ctx.restore(); } // its door faces the other street
    else ctx.drawImage(sp.canvas, e.dx - cx, e.dy - cy + (live && e.person ? (beat + e.x) % 2 : 0), sp.w, sp.h);
    if (hides) ctx.globalAlpha = 1;
  };
  for (const e of world.standing) if (!front(e)) stand(e);
  const moving = !!s.from;
  if (art.hero) { // slice's own S guy, moved in code: he hops along, squashes as he lands, leans into a turn, breathes when he stands
    const f = art.facing ? art.facing[[0, 2, 1, 3][s.dir]] : art.hero; // which side of him you see: he turns to where he is going
    const hop = moving ? Math.abs(Math.sin(now / 105)) : 0; const breathe = moving ? 0 : Math.sin(now / 520) * 0.025;
    const squash = moving ? (1 - hop) * 0.09 : -breathe;
    const lean = !moving || art.facing ? 0 : [0, -0.1, 0.1, 0][s.dir];
    ctx.fillStyle = 'rgba(43,18,69,0.22)'; ctx.beginPath(); ctx.ellipse(mx - cx, my - 2 - cy, 14 - hop * 4, 4.5 - hop * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(mx - cx, my - cy - hop * 8); ctx.rotate(lean); ctx.scale(1 + squash, 1 - squash);
    ctx.drawImage(f.canvas, -f.w / 2, -f.h, f.w, f.h); ctx.restore();
  } else {
    const f = art.mascot[s.dir][moving ? Math.floor(now / 80) % 6 : 0]; // six frames a walk; the first one stands
    ctx.fillStyle = 'rgba(43,18,69,0.22)'; ctx.beginPath(); ctx.ellipse(mx - cx, my - 2 - cy, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(f.canvas, mx - f.w / 2 - cx, my - f.h - cy, f.w, f.h);
  }
  for (const e of world.standing) if (front(e)) stand(e);
  if (!live || s.opts?.tags === false || s.focus?.over) return; // no tags under a moment that plays over the town
  // name tags: magenta while a stop is still unseen, quiet once it is done
  ctx.font = `500 12px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  for (const e of ents) {
    if (e.act?.kind !== 'stop') continue;
    const open = !s.found[e.act.id];
    const name = e.tag;
    const w = Math.ceil(ctx.measureText(name).width) + 20;
    const x = e.tx - cx; const y = e.dy - cy - 14 + (open ? Math.round(Math.sin(now / 280 + e.x) * 2) : 0);
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 20, 10);
    ctx.fillStyle = open ? MAGENTA : '#FFFFFF'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = open ? '#FFFFFF' : 'rgba(43,18,69,0.18)'; ctx.stroke();
    ctx.fillStyle = open ? '#FFFFFF' : 'rgba(0,0,0,0.7)'; ctx.fillText(name, x, y + 1);
  }
}

// ── cards over the game ──────────────────────────────────────────────────────
const Styles = () => <style>{'@keyframes recap-in{from{opacity:0;transform:translateY(12px)}}.recap-in{animation:recap-in 0.35s cubic-bezier(0.25,0.1,0.25,1) both}@keyframes recap-fade{from{opacity:0}}.recap-fade{animation:recap-fade 0.25s both}@keyframes recap-pop{from{transform:scale(0)}60%{transform:scale(1.3)}}.recap-pop{display:block;animation:recap-pop 0.25s both}@keyframes recap-drop{from{transform:translateY(-140px);opacity:0}}.recap-drop{animation:recap-drop 0.25s ease-in both}@keyframes recap-pulse{50%{transform:scale(1.15)}}.recap-pulse{display:block;transform-origin:50% 100%;animation:recap-pulse 0.5s ease-in-out infinite}@keyframes recap-slide{from{transform:translateX(-80px);opacity:0}}.recap-slide{display:block;animation:recap-slide 0.6s cubic-bezier(0.25,0.1,0.25,1) both}@keyframes recap-send{from{transform:translateX(0);opacity:0}15%,85%{opacity:1}to{transform:translateX(104px);opacity:0}}.recap-send{opacity:0;animation:recap-send 1.4s linear infinite}@keyframes recap-rise{from{transform:translateY(0);opacity:1}to{transform:translateY(-36px);opacity:0}}.recap-rise{opacity:0;animation:recap-rise 1.5s ease-out infinite}@keyframes recap-float{from{transform:translateY(0) scale(0.6);opacity:0}20%{opacity:1}to{transform:translateY(-130px) scale(1);opacity:0}}.recap-float{opacity:0;animation:recap-float 1.1s ease-out both}@keyframes recap-sheet{from{transform:translateY(100%)}}.recap-sheet{animation:recap-sheet 280ms cubic-bezier(0.22,1,0.36,1) both}@media (prefers-reduced-motion:reduce){.recap-sheet,.recap-in,.recap-fade,.recap-pop,.recap-drop,.recap-pulse,.recap-slide,.recap-send,.recap-rise,.recap-float{animation:none}}'}</style>;

// The standard slice bottom sheet: fixed to the bottom edge, 16px top corners, 24px padding, a 30% scrim
// that dismisses on tap (when onScrim is given). One primary button; an escape, if any, is a text link under it.
function Sheet({ onScrim, children }) {
  return (
    <div onClick={onScrim} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} className="recap-sheet" style={{ width: '100%', background: PAGE_BG, borderRadius: '16px 16px 0 0', padding: '24px 24px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>{children}</div>
    </div>
  );
}

// A note from the town (a secret, a house): picture, title, one line, one button.
function Dialog({ page, art, onDone, advance }) {
  advance.current = onDone;
  useEffect(() => () => { advance.current = null; }, [advance]);
  return (
    <Sheet onScrim={onDone}>
      <span style={{ width: 48, height: 48, borderRadius: 24, display: 'grid', placeItems: 'center', background: V_100 }}><Art sprite={page.art === 'me' ? (art.hero || art.mascot[0][0]) : art.sprites[page.art]} box={36} /></span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={h3}>{page.label}</p>
        <p style={body}>{page.text}</p>
      </div>
      <button type="button" style={pill(true)} onClick={onDone}>Got it</button>
    </Sheet>
  );
}

// What slice paid you this year, and what slice S would have added. Both games end on it.
function EarnedSheet({ linkLabel, onNext }) {
  return (
    <Sheet>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={h3}>{EARNED.label}</p>
        <p style={{ ...text(56, 64, 700), letterSpacing: '-0.02em' }}>{EARNED.total}</p>
        <p style={body}>{EARNED.line}</p>
      </div>
      <div style={{ background: V_100, borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={label}>With slice S</p>
        <p style={text(20, 28, 500)}>{EARNED.more} more</p>
        <p style={text(14, 20, 400, GREY)}>{EARNED.moreLine}</p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <button type="button" style={pill(true)} onClick={onNext}>Check out slice S</button>
        <button type="button" style={link} onClick={onNext}>{linkLabel}</button>
      </div>
    </Sheet>
  );
}

// ── the eight moments ────────────────────────────────────────────────────────
// Each stop plays its own short scene above its number. k runs 0 → 1 while the
// number counts up, and a scene draws itself from k, so both land together.

// a grid of `total` cells on a canvas; paint(ctx, i, x, y, on) draws one
function Field({ cols, total, pitch, k, paint }) {
  const ref = useRef(null);
  const w = cols * pitch; const h = Math.ceil(total / cols) * pitch;
  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < total; i++) paint(ctx, i, (i % cols) * pitch, Math.floor(i / cols) * pitch, i < total * k);
  });
  return <canvas ref={ref} width={w * 2} height={h * 2} aria-hidden="true" style={{ width: w, height: h }} />;
}
const stamp = (ctx, rows, x, y, px) => rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') ctx.fillRect(x + c * px, y + r * px, px, px); }));
const GOLD = '#FFD84D';

const SCENES = {
  // the year as 365 days; the 318 you paid on light up
  guide: ({ k }) => <Field cols={25} total={365} pitch={12} k={k} paint={(ctx, i, x, y, on) => { ctx.fillStyle = on && (i * 7919) % 365 >= 47 ? '#FFFFFF' : 'rgba(255,255,255,0.22)'; ctx.fillRect(x, y, 9, 9); }} />,
  // flames over the slot reels (the reels are the number itself, see HEROES)
  arcade: () => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
      {[5, 8, 5].map((px, i) => <span key={i} className="recap-pulse" style={{ animationDelay: `${i * 0.15}s` }}><Bitmap rows={GLYPHS.flame} px={px} color={i === 1 ? GOLD : '#FFFFFF'} /></span>)}
    </div>
  ),
  // coins drop into stacks
  bank: ({ k }) => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
      {[2, 4, 6, 5, 9, 7, 5, 3].map((n, c) => (
        <div key={c} style={{ display: 'flex', flexDirection: 'column-reverse', gap: 1 }}>
          {Array.from({ length: Math.round(n * k) }, (_, i) => <span key={i} className="recap-drop" style={{ width: 28, height: 10, borderRadius: 5, background: GOLD, boxShadow: 'inset 0 -3px 0 #D9931F' }} />)}
        </div>
      ))}
    </div>
  ),
  // one cup for every visit
  cafe: ({ k }) => <Field cols={18} total={214} pitch={15} k={k} paint={(ctx, i, x, y, on) => { if (on) { ctx.fillStyle = '#FFFFFF'; stamp(ctx, GLYPHS.cup, x, y, 1.5); } }} />,
  // fourteen sparks strike one by one
  shop: ({ k }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 36px)', gap: 6 }}>
      {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ width: 36, height: 36, display: 'grid', placeItems: 'center' }}>{i < Math.round(14 * k) && <span className="recap-pop"><Bitmap rows={GLYPHS.bolt} px={4} color={GOLD} /></span>}</span>)}
    </div>
  ),
  // the traveller walks in; the mood flips into place like a departure board (see HEROES)
  traveller: ({ art }) => <span className="recap-slide"><Art sprite={art.sprites.traveller} box={132} /></span>,
  // the runner runs the streak, one bar a day
  runner: ({ k, art }) => (
    <div style={{ position: 'relative', width: 285, height: 96 }}>
      <span style={{ position: 'absolute', bottom: 24, left: Math.round(k * 250) - 2 }}><Art sprite={art.sprites.runner} box={60} /></span>
      <div style={{ position: 'absolute', bottom: 0, left: 0, display: 'flex', gap: 2 }}>
        {Array.from({ length: 41 }, (_, i) => <span key={i} style={{ width: 5, height: 16, borderRadius: 2, background: i < Math.round(41 * k) ? GOLD : 'rgba(255,255,255,0.25)' }} />)}
      </div>
    </div>
  ),
  // you keep sending Rahul money; he likes it
  rahul: ({ art }) => (
    <div style={{ position: 'relative', width: 260, height: 132, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <Art sprite={art.hero || art.mascot[2][0]} box={72} />
      {[0, 1, 2, 3].map((i) => <span key={i} className="recap-send" style={{ position: 'absolute', left: 64, bottom: 24, animationDelay: `${i * 0.35}s` }}><Bitmap rows={GLYPHS.rupee} px={2} color={GOLD} /></span>)}
      {[0, 1, 2].map((i) => <span key={i} className="recap-rise" style={{ position: 'absolute', right: 10 + i * 20, bottom: 100, animationDelay: `${0.4 + i * 0.5}s` }}><Bitmap rows={GLYPHS.heart} px={2} color="#FFFFFF" /></span>)}
      <Art sprite={art.sprites.rahul} box={96} />
    </div>
  ),
};
// The other way a moment shows (debug panel: place pages): over the town itself. The camera holds on
// the place (z: how far it pushes in, at: how far down the screen the place sits) and slice's colour
// rises from the bottom to hold the number. A scene is drawn from the place's middle: (0, 0) is a
// little below its centre, minus is up. A building's roof starts near -150, a person's head near -70.
const outlined = (rows, px, color = WHITE, rim = INK) => <Bitmap rows={rows} px={px} color={color} outline={rim} />;
const HOUSE = { z: 1.6, at: 0.34 }; const PERSON = { z: 2.2, at: 0.36 };
const OVER = {
  // the year as 365 days on a signboard; the 318 you paid on light up
  guide: { z: 2.2, at: 0.42, Scene: ({ k }) => (
    <div style={{ position: 'absolute', left: -108, bottom: 150, padding: 8, background: INK, lineHeight: 0 }}>
      <Field cols={25} total={365} pitch={8} k={k} paint={(ctx, i, x, y, on) => { ctx.fillStyle = on && (i * 7919) % 365 >= 47 ? '#FFFFFF' : 'rgba(255,255,255,0.22)'; ctx.fillRect(x, y, 6, 6); }} />
    </div>
  ) },
  // the roof catches fire, middle first. slice fire is its own colour
  arcade: { ...HOUSE, Scene: ({ k }) => (
    <div style={{ position: 'absolute', left: -130, bottom: 150, width: 260, display: 'flex', alignItems: 'flex-end' }}>
      {[4, 5, 7, 5, 4].map((px, i) => (
        <span key={i} style={{ width: px * 10, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
          {k > [0.6, 0.3, 0, 0.3, 0.6][i] && <span className="recap-pop"><span className="recap-pulse" style={{ animationDelay: `${i * 0.12}s` }}>{outlined(GLYPHS.flame, px, i === 2 ? MAGENTA : WHITE, i === 2 ? WHITE : INK)}</span></span>}
        </span>
      ))}
    </div>
  ) },
  // coins drop into stacks over the roof
  bank: { ...HOUSE, Scene: ({ k }) => (
    <div style={{ position: 'absolute', left: -102, bottom: 158, width: 204, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 6 }}>
      {[2, 4, 6, 7, 5, 4, 2].map((n, c) => (
        <div key={c} style={{ display: 'flex', flexDirection: 'column-reverse' }}>
          {Array.from({ length: Math.round(n * k) }, (_, i) => <span key={i} className="recap-drop" style={{ width: 24, height: 9, marginTop: -2, boxSizing: 'border-box', background: GOLD, border: `2px solid ${INK}` }} />)}
        </div>
      ))}
    </div>
  ) },
  // a cup for every visit streams off the roof while the number counts; a gold one lands when it is done
  cafe: { ...HOUSE, Scene: ({ stage }) => (
    <>
      {Array.from({ length: 16 }, (_, i) => <span key={i} className="recap-float" style={{ position: 'absolute', left: ((i * 53) % 180) - 105, top: -107, animationDelay: `${i * 0.1}s` }}>{outlined(GLYPHS.cup, 3)}</span>)}
      {stage >= 1 && <span className="recap-pop" style={{ position: 'absolute', left: -30, top: -233 }}>{outlined(GLYPHS.cup, 6, GOLD)}</span>}
    </>
  ) },
  // fourteen sparks strike over the shop, one by one
  shop: { ...HOUSE, Scene: ({ k }) => (
    <div style={{ position: 'absolute', left: -119, bottom: 156, display: 'grid', gridTemplateColumns: 'repeat(7, 34px)' }}>
      {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center' }}>{i < Math.round(14 * k) && <span className="recap-pop">{outlined(GLYPHS.bolt, 3, GOLD)}</span>}</span>)}
    </div>
  ) },
  // the auto-replies pop up over the traveller, in the town's own name-tag style
  traveller: { ...PERSON, Scene: () => [['On leave', -122, -112, 0.3], ['Back Monday', 8, -150, 0.9], ['Slow to reply', -64, -188, 1.5]].map(([words, x, y, delay]) => (
    <span key={words} className="recap-pop" style={{ ...text(12, 16, 500, INK), position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', padding: '4px 10px', borderRadius: 100, background: WHITE, border: `1.5px solid ${INK}`, animationDelay: `${delay}s` }}>{words}</span>
  )) },
  // the streak fills up over the runner, one bar a day
  runner: { ...PERSON, Scene: ({ k }) => (
    <div style={{ position: 'absolute', left: -126, bottom: 84, display: 'flex', gap: 2, padding: 4, background: INK }}>
      {Array.from({ length: 41 }, (_, i) => <span key={i} style={{ width: 4, height: 14, background: i < Math.round(41 * k) ? GOLD : 'rgba(255,255,255,0.3)' }} />)}
    </div>
  ) },
  // the S guy, standing just below Rahul, keeps sending him money; he likes it
  rahul: { ...PERSON, Scene: () => (
    <>
      {[0, 1, 2, 3].map((i) => <span key={i} className="recap-float" style={{ position: 'absolute', left: -10, top: 100, animationDelay: `${i * 0.28}s`, animationIterationCount: 'infinite' }}>{outlined(GLYPHS.rupee, 2, GOLD)}</span>)}
      {[0, 1, 2].map((i) => <span key={i} className="recap-rise" style={{ position: 'absolute', left: -34 + i * 24, top: -100, animationDelay: `${0.4 + i * 0.5}s` }}>{outlined(GLYPHS.heart, 2, MAGENTA, WHITE)}</span>)}
    </>
  ) },
};
// two stops show their number in their own way
const HEROES = {
  // three reels spin, then lock left to right
  arcade: ({ k, value, weight }) => (
    <span style={{ display: 'flex', gap: 8 }}>
      {[...value].map((d, i) => <span key={i} style={{ ...text(64, 96, weight, MAGENTA), width: 72, height: 96, borderRadius: 16, background: '#FFFFFF' }}>{k >= 0.5 + (0.5 * i) / (value.length - 1) ? d : Math.floor(Math.random() * 10)}</span>)}
    </span>
  ),
  // letters flip through the alphabet and settle left to right
  traveller: ({ k, value, weight }) => (
    <span style={{ ...text(40, 48, weight, '#FFFFFF'), display: 'flex' }}>
      {[...value].map((ch, i) => <span key={i} style={{ width: '0.62em', textAlign: 'center' }}>{ch === ' ' || k >= (i + 1) / value.length ? ch : String.fromCharCode(65 + Math.floor(Math.random() * 26))}</span>)}
    </span>
  ),
};

// A stop's five seconds: its scene plays while the number counts up, then how many places you have seen.
function Moment({ stop, art, found, last, flat, verdict, sticker, onDone, advance }) { // found: the town's stops so far; sticker: the quiz's reaction
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(reduce ? 2 : 0); // 0 counting · 1 the line · 2 tap to go on
  const [k, setK] = useState(reduce ? 1 : 0); // how far the count has got, 0..1
  useEffect(() => {
    if (reduce) return undefined;
    const t0 = performance.now();
    const tick = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / 1600); setK(1 - (1 - p) ** 3); if (p >= 1) clearInterval(tick); }, 33);
    const a = setTimeout(() => setStage((v) => Math.max(v, 1)), 1800);
    const b = setTimeout(() => setStage(2), 2800);
    return () => { clearInterval(tick); clearTimeout(a); clearTimeout(b); };
  }, [reduce]);
  const next = () => { if (stage < 2) { setStage(2); setK(1); } else onDone(); };
  advance.current = next;
  useEffect(() => () => { advance.current = null; }, [advance]);
  const Scene = SCENES[stop.look]; const Hero = HEROES[stop.look]; const Over = flat ? null : OVER[stop.look];
  const m = stop.number.match(/^(\D*)([\d,]+)(.*)$/);
  const counted = m ? `${m[1]}${Math.round(Number(m[2].replace(/,/g, '')) * k).toLocaleString('en-IN')}${m[3]}` : stop.number;
  const size = stop.number.length <= 3 ? (Over ? 120 : 144) : stop.number.length <= 6 ? 96 : 72;
  return (
    <button type="button" onClick={next} aria-label={`${stop.label}: ${stop.number}. ${stop.line}`} className="recap-fade" style={{ ...NO_SELECT, position: 'absolute', inset: 0, border: 'none', background: Over ? `linear-gradient(to bottom, rgba(211,10,215,0) 44%, ${MAGENTA} 64%)` : MAGENTA, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', cursor: 'pointer', textAlign: 'center' }}>
      {Over && <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: `${Over.at * 100}%`, width: 0, height: 0 }}><Over.Scene k={k} stage={stage} /></span>}
      <span style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: Over ? 'flex-end' : 'center', gap: 8, padding: Over ? '0 12px 24px' : '0 12px' }}>
        {!Over && <span aria-hidden="true" style={{ height: 184, marginBottom: 16, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}><Scene k={k} art={art} /></span>}
        {sticker ? (
          <>
            {verdict && <span style={{ ...text(12, 16, 500, WHITE), letterSpacing: '0.24px', padding: '6px 12px', borderRadius: 100, background: 'rgba(255,255,255,0.2)', marginBottom: 4 }}>{verdict}</span>}
            <span style={{ ...text(28, 36, 500, WHITE), opacity: 0.2 + 0.8 * k }}>{stop.wink}</span>
            <span style={{ ...text(16, 24, 400, 'rgba(255,255,255,0.8)'), opacity: stage >= 1 ? 1 : 0, transition: 'opacity 0.3s' }}>{stop.fact}</span>
          </>
        ) : (
          <>
            <span style={text(16, 24, 500, 'rgba(255,255,255,0.8)')}>{stop.label}</span>
            {Hero ? <Hero k={k} value={stop.number} weight={Over ? 500 : 700} /> : <span style={{ ...text(size, Math.round(size * 1.1), Over ? 500 : 700, '#FFFFFF'), letterSpacing: '-0.02em' }}>{counted}</span>}
            <span style={{ ...text(18, 26, 400, '#FFFFFF'), minHeight: 26, opacity: stage >= 1 ? 1 : 0, transition: 'opacity 0.3s' }}>{stop.line}</span>
          </>
        )}
      </span>
      {found ? (
        <span style={{ position: 'relative', paddingBottom: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, opacity: stage >= 2 ? 1 : 0, transition: 'opacity 0.25s' }}>
          <span role="img" aria-label={`${found.filter(Boolean).length} of ${found.length} places found`} style={{ display: 'flex', gap: 6 }}>
            {found.map((f, i) => <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: f ? WHITE : 'rgba(255,255,255,0.3)' }} />)}
          </span>
          <span style={text(12, 16, 400, 'rgba(255,255,255,0.7)')}>{last ? 'That is all 8. Tap to see your year' : 'Tap to keep going'}</span>
        </span>
      ) : (
        <span style={{ height: 220, paddingBottom: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 8, opacity: stage >= 2 ? 1 : 0, transform: stage >= 2 ? 'none' : 'translateY(24px) scale(0.9)', transition: 'opacity 0.25s, transform 0.3s cubic-bezier(0.22,1,0.36,1)' }}>
          {sticker}
          <span style={text(12, 16, 400, 'rgba(255,255,255,0.7)')}>Tap to keep going</span>
        </span>
      )}
    </button>
  );
}

// The quiz's question card: one question, three answers, one tap.
function Quiz({ stop, n, i, picked, sticker, onPick }) {
  return (
    <div className="recap-fade" style={{ position: 'absolute', inset: 0, background: MAGENTA, display: 'flex', flexDirection: 'column', padding: 'calc(var(--status-reserve, 54px) + 64px) 24px 40px' }}>
      <div role="img" aria-label={`Question ${i + 1} of ${n}`} style={{ display: 'flex', gap: 4 }}>
        {Array.from({ length: n }, (_, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 2, background: k <= i ? WHITE : 'rgba(255,255,255,0.3)' }} />)}
      </div>
      <div key={stop.id} className="recap-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 }}>
        {sticker}
        <p style={text(28, 36, 500, WHITE)}>{stop.ask}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {stop.options.map((option, k) => (
            <button key={option} type="button" disabled={picked != null} onClick={() => onPick(k)} style={{ ...NO_SELECT, ...text(16, 24, 500, picked === k ? 'rgba(0,0,0,0.9)' : WHITE), padding: '16px 24px', border: 'none', borderRadius: 100, background: picked === k ? WHITE : 'rgba(255,255,255,0.2)', letterSpacing: '0.32px', cursor: 'pointer', transition: 'background 0.15s' }}>{option}</button>
          ))}
        </div>
      </div>
      <button type="button" disabled={picked != null} onClick={() => onPick(-1)} style={quiet('rgba(255,255,255,0.7)')}>Just tell me</button>
    </div>
  );
}

// The end: a picture of your town with your three numbers, made to be shared.
function ShareCard({ world, state, secrets, onNext }) {
  const shot = useRef(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const c = shot.current; const ctx = c.getContext('2d');
    const [mx, my] = world.view.at(10.5, 15); // the middle of the square
    const vw = world.view.iso ? 560 : world.map.w * T; const vh = (vw * c.height) / c.width; const k = c.width / vw;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawWorld(ctx, world, state, mx - vw / 2, my - vh / 2, [vw, vh], 0, false);
  }, [world, state]);
  const share = () => {
    const words = `My 2026 in ${TOWN}: ${SHARE.map(([n, what]) => `${n} ${what}`).join(', ')}. slice recap 2026`;
    if (navigator.share) navigator.share({ text: words }).catch(() => {});
    else navigator.clipboard?.writeText(words).then(() => setCopied(true), () => {});
  };
  return (
    <Sheet>
      <canvas ref={shot} width={692} height={520} aria-label={`Your town, ${TOWN}`} style={{ width: '100%', display: 'block', borderRadius: 16 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={h3}>My year in {TOWN}</p>
        <p style={body}>Mood: {MOOD}. {secrets.length} of {Object.keys(SECRETS).length} secrets found.</p>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {SHARE.map(([n, what]) => (
          <div key={what} style={{ flex: 1, background: V_100, borderRadius: 16, padding: '12px 4px', textAlign: 'center' }}>
            <p style={text(18, 24, 500)}>{n}</p>
            <p style={text(12, 16, 400, GREY)}>{what}</p>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <button type="button" style={pill(true)} onClick={share}>{copied ? 'Copied' : 'Share'}</button>
        <button type="button" style={link} onClick={onNext}>Next</button>
      </div>
    </Sheet>
  );
}

function TownGame({ onClose, opts }) {
  const art = useArt(opts.style === 'toy' ? 'toy' : 'pixel');
  const [saved] = useState(loadRecap);
  const [found, setFound] = useState(saved.found);
  const [secrets, setSecrets] = useState(saved.secrets);
  const [phase, setPhase] = useState('menu'); // menu (the opening) → intro (how to play) → play → share → earned
  const [dialog, setDialog] = useState(null); // { page, then }
  const [moment, setMoment] = useState(null); // the reveal on screen: { stop, last: it was the eighth new one }
  const [hint, setHint] = useState(true);
  const [wide, setWide] = useState(false); // the map button: the whole town in view
  const canvasRef = useRef(null);
  const advance = useRef(null); // the open card's "next"
  const pressA = useRef(null);
  // everything the frame loop reads lives here, so the loop never restarts on a render
  const g = useRef(null);
  if (!g.current) g.current = { held: null, tap: null, busy: true, found: saved.found, secrets: saved.secrets, x: 0, y: 0, dir: 0, from: null, t: 0, path: [], goal: null, cam: null, follow: true, drag: null, ping: null };
  g.current.busy = phase !== 'play' || !!dialog || !!moment;
  g.current.opts = opts; // look, voice and HUD, set from the debug panel
  g.current.phase = phase; g.current.wide = wide;
  if (import.meta.env.DEV) window.__recap = g.current; // for poking at the game from the console

  const world = useMemo(() => {
    if (!art) return null;
    const view = VIEWS[art.hero ? 'iso' : 'flat']; // the toy look is isometric, with its own layout
    const map = view.iso ? buildIsoTown() : buildTown();
    const ents = map.ents.map((e) => { const sprite = art.sprites[e.type]; return { ...e, sprite, ...place(view, e, sprite) }; });
    // what the camera may show: the town's outline on screen
    const bounds = view.iso ? { x0: -map.h * U, x1: map.w * U, y0: 0, y1: ((map.w + map.h) * U) / 2 } : { x0: 0, x1: map.w * T, y0: 0, y1: map.h * T };
    g.current.cam = null;
    Object.assign(g.current, { x: map.start.x, y: map.start.y, dir: map.start.dir });
    return { map, art, ents, view, bounds, ground: renderGround(map, art.ground) };
  }, [art]);

  const say = (page, then) => { const s = g.current; s.busy = true; s.held = null; s.tap = null; setDialog({ page, then }); };
  const closeDialog = () => { const then = dialog?.then; setDialog(null); then?.(); };
  const left = () => g.current.found.filter((f) => !f).length;

  // what a thing does when the mascot reaches it
  const trigger = (e) => {
    const s = g.current; const a = e.act;
    if (a.kind === 'stop') {
      const fresh = !s.found[a.id];
      if (fresh) { s.found = s.found.map((f, i) => f || i === a.id); setFound(s.found); saveRecap({ found: s.found }); }
      const on = world.ents.find((p) => p.x === e.x && p.y === e.y); // where it is drawn (a keyboard bump hands us the bare map entry)
      s.busy = true; if (on) s.focus = { x: on.tx, y: on.dy + on.sprite.h * 0.55, ...(s.opts.pages === 'flat' ? { z: 1.25, at: 0.5 } : { z: OVER[STOPS[a.id].look].z, at: OVER[STOPS[a.id].look].at, over: true }) }; // the camera pushes in on it first; a moment over the town holds it in the top of the screen
      setTimeout(() => setMoment({ stop: STOPS[a.id], last: fresh && !left() }), 420);
    } else if (a.kind === 'secret') {
      const fresh = !s.secrets.includes(a.id);
      if (fresh) { s.secrets = [...s.secrets, a.id]; setSecrets(s.secrets); saveRecap({ secrets: s.secrets }); }
      say({ label: fresh ? 'Secret found' : SECRETS[a.id].place, text: fresh ? SECRETS[a.id].text : 'You already found this one.', art: e.type });
    } else say({ label: NOTES[a.id].place, text: NOTES[a.id].text, art: e.type });
  };
  const triggerRef = useRef(trigger); triggerRef.current = trigger;
  const closeMoment = () => { const { last } = moment; setMoment(null); g.current.focus = null; if (last) setPhase('share'); }; // after the eighth: the ending

  const startOver = () => { resetRecap(); const blank = loadRecap(); Object.assign(g.current, { found: blank.found, secrets: blank.secrets }); setFound(blank.found); setSecrets(blank.secrets); };

  pressA.current = () => {
    const s = g.current;
    if (moment || dialog) return advance.current?.();
    if (phase === 'menu') return setPhase('intro');
    if (phase === 'intro') return setPhase('play');
    if (phase !== 'play' || s.from || !world) return undefined; // only the buttons leave the end cards
    const [dx, dy] = FACING[s.dir];
    const e = world.map.acts[`${s.x + dx},${s.y + dy}`];
    return e ? trigger(e) : undefined;
  };
  const press = (dir) => { const s = g.current; if (s.busy) return; s.held = dir; s.tap = dir; s.path = []; s.goal = null; };
  const release = (dir) => { if (g.current.held === dir) g.current.held = null; };

  // ── touch: drag to look around, tap to walk ──
  const local = (e) => { const c = canvasRef.current; const r = c.getBoundingClientRect(); const k = c.clientWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  // screen point → world point, through the camera (its centre and zoom)
  const toWorld = (sx, sy) => { const c = canvasRef.current; const { cam } = g.current; return [cam.x + (sx - c.clientWidth / 2) / cam.z, cam.y + (sy - c.clientHeight / 2) / cam.z]; };
  const walkTo = (wx, wy) => {
    const s = g.current; const { map, ents } = world;
    const [mx, my] = feet(world.view, s.x, s.y);
    if (!s.from && Math.abs(wx - mx) < 22 && wy > my - 52 && wy < my + 6) { say({ label: NOTES.me.place, text: NOTES.me.text, art: 'me' }); return; } // you tapped the S guy himself
    // the thing under the finger that does something (if several overlap, the one whose middle is nearest), else the ground there
    const off = (e) => Math.hypot(wx - e.tx, wy - (e.dy + e.sprite.h / 2));
    const hit = ents.filter((e) => e.act && wx >= e.dx - 6 && wx <= e.dx + e.sprite.w + 6 && wy >= e.dy - 6 && wy <= e.dy + e.sprite.h + 6).sort((a, b) => off(a) - off(b))[0];
    const to = hit ? hit.at : world.view.tile(wx, wy).map(Math.floor);
    const path = map.path([s.x, s.y], to);
    if (!path) return;
    Object.assign(s, { path, goal: hit || null, follow: true, held: null, tap: null, ping: { x: to[0], y: to[1], at: performance.now() } });
    setHint(false); if (wide) { s.wide = false; setWide(false); } // tapping a place on the whole-town view goes there and zooms back in
  };
  const onDown = (e) => { const s = g.current; if (s.busy || !world || !s.cam) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer: carry on without capture */ } const [x, y] = local(e); s.drag = { x, y, cam: { ...s.cam }, moved: false }; };
  const onMove = (e) => {
    const s = g.current; const d = s.drag; if (!d || s.wide) return;
    const [x, y] = local(e);
    if (!d.moved && Math.abs(x - d.x) + Math.abs(y - d.y) < 8) return;
    d.moved = true; s.follow = false; s.cam = { ...s.cam, x: d.cam.x - (x - d.x) / s.cam.z, y: d.cam.y - (y - d.y) / s.cam.z };
    setHint(false);
  };
  const onUp = () => { const s = g.current; const d = s.drag; s.drag = null; if (d && !d.moved && !s.busy) walkTo(...toWorld(d.x, d.y)); };

  // the town's top edge is dark or saturated in every look: ask the shell for light status-bar icons while it is open
  useEffect(() => {
    const ask = (detail) => window.dispatchEvent(new CustomEvent('status-surface', { detail }));
    ask('dark');
    return () => ask(null);
  }, []);

  // keyboard: arrows or WASD to walk, Enter / Space / Z to use, Esc to leave
  useEffect(() => {
    const down = (e) => {
      if (e.repeat) return;
      if (KEYS[e.key]) { e.preventDefault(); press(KEYS[e.key]); }
      else if (['Enter', ' ', 'z'].includes(e.key)) { if (e.target.closest?.('button')) return; e.preventDefault(); pressA.current(); }
      else if (e.key === 'Escape') onClose();
    };
    const up = (e) => { if (KEYS[e.key]) release(KEYS[e.key]); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the frame loop
  useEffect(() => {
    if (!world) return undefined;
    const canvas = canvasRef.current; const ctx = canvas.getContext('2d');
    const { map } = world;
    const s = g.current;
    let dpr = 1;
    const size = () => { dpr = Math.min(3, window.devicePixelRatio || 1); canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); };
    size(); const ro = new ResizeObserver(size); ro.observe(canvas);

    const update = (dt) => {
      let spare = 0; // time left over when a step ends goes into the next one, so walking never stutters between tiles
      if (s.from) {
        s.t += dt / STEP_MS;
        if (s.t < 1) return;
        spare = Math.min(0.9, s.t - 1); s.from = null; s.t = 0;
      }
      if (s.busy) { s.path = []; s.goal = null; return; }
      let next = s.path.shift();
      if (!next && s.goal) { // arrived: turn to it and use it
        const e = s.goal; s.goal = null;
        const dx = e.x + e.cols / 2 - (s.x + 0.5); const dy = e.y + e.rows / 2 - (s.y + 0.5);
        s.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3);
        triggerRef.current(e); return;
      }
      if (!next) {
        const want = s.held || s.tap; s.tap = null;
        if (!want) return;
        const [dx, dy, dir] = DIRS[want]; s.dir = dir; s.follow = true;
        const e = map.acts[`${s.x + dx},${s.y + dy}`];
        if (e) { triggerRef.current(e); return; }
        if (!map.walkable(s.x + dx, s.y + dy)) return;
        next = [s.x + dx, s.y + dy];
      }
      s.dir = next[0] > s.x ? 2 : next[0] < s.x ? 1 : next[1] > s.y ? 0 : 3;
      s.from = { x: s.x, y: s.y }; [s.x, s.y] = next; s.t = spare;
    };

    let raf; let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(250, now - last); last = now;
      update(dt);
      // ── the camera: a centre and a zoom, always easing toward where it wants to be ──
      const vw = canvas.clientWidth; const vh = canvas.clientHeight; const B = world.bounds;
      const whole = { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2, z: Math.min(1, vw / (B.x1 - B.x0 + 48)) }; // the whole town in view
      const [mx, my] = feet(world.view, ...spot(s));
      let want = null;
      if (s.wide) want = whole; // the map button
      else if (s.focus) want = { x: s.focus.x, y: s.focus.y + (vh * (0.5 - s.focus.at)) / s.focus.z, z: s.focus.z }; // arriving at a stop
      else if (s.phase === 'menu' || s.phase === 'intro') want = { x: mx, y: my - 24 + vh * (s.phase === 'menu' ? 0.2 : 0.24), z: 1 }; // before you start: the S guy sits in the open top of the screen
      else if (s.follow) { // walking: stay on the S guy, looking a little ahead to where he is going
        const [ex, ey] = s.path.length ? feet(world.view, ...s.path[s.path.length - 1]) : [mx, my];
        want = { x: mx + (ex - mx) * 0.25, y: my - 24 + (ey - my) * 0.25, z: 1 };
      }
      if (!s.cam) s.cam = { x: mx, y: my - 24 + vh * 0.2, z: 1 }; // open close in, on the S guy
      if (want && !s.drag) {
        const k = 1 - Math.exp(-dt / (Math.abs(want.z - s.cam.z) > 0.02 ? 360 : 200)); // a zoom is a slower, calmer move than a follow
        s.cam = { x: s.cam.x + (want.x - s.cam.x) * k, y: s.cam.y + (want.y - s.cam.y) * k, z: s.cam.z + (want.z - s.cam.z) * k };
      }
      s.cam.x = Math.max(B.x0, Math.min(B.x1, s.cam.x)); s.cam.y = Math.max(B.y0, Math.min(B.y1, s.cam.y)); // its centre never leaves the town
      const z = s.cam.z; const w = vw / z; const h = vh / z;
      ctx.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
      drawWorld(ctx, world, s, s.cam.x - w / 2, s.cam.y - h / 2, [w, h], now);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [world]);

  const count = found.filter(Boolean).length;
  const inTown = ['play', 'share', 'earned'].includes(phase);
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#43994A', fontFamily: FONT }}>
      <Styles />

      <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { g.current.drag = null; }} aria-label={`${TOWN}, a small town. Tap a place to walk there.`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'pointer' }} />

      {/* the opening: the town itself, live, with slice's colour rising from the bottom to hold the title */}
      {phase === 'menu' && (
        <div className="recap-fade" style={{ position: 'absolute', inset: 0, background: `linear-gradient(to bottom, rgba(211,10,215,0) 30%, ${MAGENTA} 62%)`, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0 24px 40px' }}>
          <div className="recap-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingBottom: 40, textAlign: 'center' }}>
            <p style={text(20, 28, 500, WHITE)}>slice recap</p>
            <PixelRow digits="2026" px={10} color={WHITE} />
            <p style={{ ...text(16, 24, 400, 'rgba(255,255,255,0.8)'), marginTop: 4 }}>Your year, as a town called {TOWN}.</p>
          </div>
          <button type="button" style={pill(false)} onClick={() => setPhase('intro')}>{count ? 'Continue' : 'Start'}</button>
          {count > 0 && <button type="button" onClick={startOver} style={quiet()}>Start over ({count} of 8 found)</button>}
        </div>
      )}

      {/* how to play, over the town: a slice sheet, with the town's own sprites */}
      {phase === 'intro' && art && (
        <Sheet>
          <p style={h3}>How to play</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {HOW.map(([sprite, title, line]) => (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ width: 48, height: 48, borderRadius: 24, flexShrink: 0, display: 'grid', placeItems: 'center', background: V_100 }}><Art sprite={sprite === 'me' ? (art.hero || art.mascot[0][0]) : art.sprites[sprite]} box={36} /></span>
                <div>
                  <p style={text(16, 24, 500)}>{title}</p>
                  <p style={text(14, 20, 400, GREY)}>{line}</p>
                </div>
              </div>
            ))}
          </div>
          <button type="button" style={pill(true)} onClick={() => setPhase('play')}>Let's go</button>
        </Sheet>
      )}

      {/* HUD: close and how many places you have seen, straight on the game */}
      {!moment && (
        <div style={{ position: 'absolute', top: 'calc(var(--status-reserve, 54px) + 8px)', left: 0, right: 0, height: 48, padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'none' }}>
          {/* the close cross, where the profile screen's app bar has it: a 48 × 48 button with the 14px glyph and nothing behind it */}
          <button type="button" onClick={onClose} aria-label="close recap" style={{ ...NO_SELECT, pointerEvents: 'auto', width: 48, height: 48, flexShrink: 0, display: 'grid', placeItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
            <span aria-hidden="true" style={{ width: 14, height: 14, background: WHITE, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))' }} />
          </button>
          {inTown && <span style={{ ...text(14, 20, 500, 'rgba(0,0,0,0.9)'), padding: '8px 16px', borderRadius: 100, background: '#F6F9FC', letterSpacing: '0.28px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)' }}>{count} of 8</span>}
          <span style={{ width: 48 }} />
        </div>
      )}

      {/* DLS Small button, on-colour primary: 36 high, 8/16 padding, 14/20 Medium */}
      {phase === 'play' && !dialog && !moment && (
        <button type="button" onClick={() => setWide(!wide)} style={{ ...NO_SELECT, ...text(14, 20, 500, 'rgba(0,0,0,0.9)'), position: 'absolute', right: 16, bottom: 36, height: 36, padding: '8px 16px', borderRadius: 100, border: 'none', background: '#F6F9FC', letterSpacing: '0.28px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', cursor: 'pointer' }}>{wide ? 'Zoom in' : 'Whole town'}</button>
      )}

      {phase === 'play' && hint && !dialog && !moment && (
        <p className="recap-in" style={{ ...text(14, 20, 500, '#FFFFFF'), position: 'absolute', left: '50%', bottom: 92, transform: 'translateX(-50%)', whiteSpace: 'nowrap', padding: '10px 16px', borderRadius: 100, background: 'rgba(9,11,12,0.8)', pointerEvents: 'none' }}>Tap a place to walk there. Drag to look around.</p>
      )}

      {dialog && art && <Dialog key={dialog.page.label + dialog.page.text} page={dialog.page} art={art} onDone={closeDialog} advance={advance} />}
      {moment && art && <Moment key={moment.stop.id} stop={moment.stop} last={moment.last} art={art} found={found} flat={opts.pages === 'flat'} onDone={closeMoment} advance={advance} />}
      {phase === 'share' && !dialog && world && <ShareCard world={world} state={g.current} secrets={secrets} onNext={() => setPhase('earned')} />}

      {phase === 'earned' && <EarnedSheet linkLabel="Done" onNext={onClose} />}
    </div>
  );
}

// The quiz was its own file, QuizGame.jsx; it is in archive/town-quiz.
// The pill on Pay home opens whichever game the debug panel has picked.
// The page slides in on the compositor, and mounting the card pack is main-thread work (about 60ms on a slow phone). Done in
// the same instant as the tap, that work held back the slide's first frame, so the page opened with a hitch. Two frames
// later the slide is already under way and does not feel it. His note, 8 Dec: "opening and closing of the page should be
// super smooth, seems jittery.. when i click on the recap pill for the first time".
// It also waits for wait() (the pack's pictures decoded, recapReady), never more than 2.5s, so nothing in it draws blank and then
// fills in. Meanwhile the page is the pack's own ground colour (ground), so the pack lands on the colour it is drawn on, not on a
// blank page that turns violet in one frame mid-slide. After a Replay that colour fades up over the last page (fade). His note,
// 10 Dec: "Things should not just pop in and go instantly.. Loaded".
function Later({ children, wait = null, ground = null, fade = false }) {
  const [go, setGo] = useState(false);
  useEffect(() => { let on = true; let b; const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => { const done = () => on && setGo(true); Promise.race([Promise.all([wait?.(), fade && new Promise((s) => setTimeout(s, 300))]), new Promise((s) => setTimeout(s, 2500))]).then(done, done); }); }); return () => { on = false; cancelAnimationFrame(a); cancelAnimationFrame(b); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return go ? children : ground && <motion.div initial={fade ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} style={{ position: 'absolute', inset: 0, background: ground }} />;
}

// The page shown if the recap itself fails: the app goes on, with a way out and a way to try again.
function Oops({ onClose, retry }) {
  const btn = { height: 48, padding: '0 24px', borderRadius: 24, border: 'none', fontFamily: 'Rubik, sans-serif', fontWeight: 500, fontSize: 16, cursor: 'pointer' };
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, background: PAGE_BG, fontFamily: 'Rubik, sans-serif', textAlign: 'center' }}>
      <p style={{ margin: 0, fontWeight: 500, fontSize: 20, lineHeight: '24px', color: TEXT_PRIMARY }}>Your recap hit a snag</p>
      <p style={{ margin: 0, fontSize: 14, lineHeight: '20px', color: TEXT_SECONDARY }}>Give it another go</p>
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <button type="button" onClick={onClose} style={{ ...btn, background: V_100, color: MAGENTA }}>Close</button>
        <button type="button" onClick={retry} style={{ ...btn, background: MAGENTA, color: WHITE }}>Try again</button>
      </div>
    </div>
  );
}

export default function RecapGame({ onClose }) {
  return <Safe fallback={(retry) => <Oops onClose={onClose} retry={retry} />}><Game onClose={onClose} /></Safe>;
}

function Game({ onClose }) {
  const [opts, setOpts] = useState(loadSettings);
  useEffect(() => subscribeSettings(setOpts), []);
  const calm = useReducedMotion();
  const [run, setRun] = useState(0); // the pack's Replay: a new pack from the very start, as when it was opened (his note, 10 Dec: "the replay should start again")
  const pack = <Later key={`pack-${run}`} wait={() => recapReady(opts)} ground={packGround(opts)} fade={run > 0 && !calm}><PackGame onClose={onClose} onReplay={() => setRun((r) => r + 1)} /></Later>; // keyed: a Replay starts from the very top, through Later again
  if (opts.game === 'pack') return pack;
  if (opts.game === 'book') return <Later><PassbookGame key="book" onClose={onClose} opts={opts} /></Later>;
  if (opts.game === 'vbook') return <Later><PassbookVerticalGame key="vbook" onClose={onClose} opts={opts} /></Later>;
  if (opts.game === 'rive' || opts.game === 'riveparallax' || opts.game === 'riveportal' || opts.game === 'rivepack') return <React.Suspense fallback={null}><RiveGame key={opts.game} onClose={onClose} opts={opts} /></React.Suspense>;
  if (opts.game === 'town') return <TownGame key="town" onClose={onClose} opts={opts} />;
  return pack; // the quiz is archived (archive/town-quiz): a browser left on it opens the pack
}
