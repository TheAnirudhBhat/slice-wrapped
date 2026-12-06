// slice recap 2026, the pixel game. Opens from the "2026 Recap" pill on Pay home.
// Flow: splash → menu (the three steps) → how it works → quick play or the town → share card →
// what slice paid you → the code. Quick play asks a question before each reveal.
// The town fills the whole screen. Drag to look around; tap a place or a person and
// the mascot walks there. Each of the eight stops plays its own short moment (a scene
// while the number counts up) and gives one digit of the code. A few things hide a secret.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { T, INK, MAGENTA, loadArt, loadStickers, renderGround } from './art.js';
import { PAGE_BG, TEXT_PRIMARY, TEXT_SECONDARY, V_100, SLATE_30, WHITE } from '../../tokens.js';
import { buildTown, buildIsoTown } from './maps.js';
import PackGame from './PackGame.jsx';
import QuizGame from './QuizGame.jsx';
import { CODE, STOPS, SECRETS, NOTES, SHARE, MOOD, EARNED, VERDICT, QUIZ_PICK, loadRecap, saveRecap, resetRecap, loadSettings, subscribeSettings } from './data.js';

const TOWN = 'slicepur'; // the world's name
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
const STEPS = ['Find your insights', 'Get a number', 'Crack the code'];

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
function CodeRow({ digits = CODE, px = 4, color = BLACK }) {
  return <div role="img" aria-label={`Code ${digits}`} style={{ display: 'flex', gap: px * 1.5 }}>{[...digits].map((d, i) => <PixelDigit key={i} d={d} px={px} color={color} />)}</div>;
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
export function Mascot({ size = 40 }) {
  const art = useArt('toy'); // slice's own render of the S guy
  return art ? <Art sprite={art.hero} box={size} /> : <span style={{ width: size, height: size, flexShrink: 0 }} />;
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
    const sp = e.type === 'chest' && s.finished ? art.sprites.chestOpen : e.sprite;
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
  if (s.opts?.style === 'night') { // the same town after dark: a violet wash, then warm light at lamps and shopfronts
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#4A3AA8'; ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = 'lighter';
    for (const e of ents) {
      const lamp = e.type === 'lamp'; if (!lamp && e.cols !== 5) continue;
      const x = e.tx - cx; const y = (lamp ? e.dy + 12 : e.dy + e.sprite.h * 0.68) - cy; const r = lamp ? 78 : 96;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, lamp ? 'rgba(255,196,96,0.6)' : 'rgba(255,170,110,0.38)'); glow.addColorStop(1, 'rgba(255,170,110,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (!live || s.opts?.tags === false) return;
  // name tags: magenta while a stop still has a number for you, quiet once it is done
  ctx.font = `500 12px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const allFound = s.found.every(Boolean);
  for (const e of ents) {
    const stop = e.act?.kind === 'stop';
    if (!stop && !(e.act?.kind === 'chest' && allFound && !s.finished)) continue;
    const open = !stop || !s.found[e.act.id];
    const name = stop ? e.tag : 'Open me';
    const w = Math.ceil(ctx.measureText(name).width) + 20;
    const x = e.tx - cx; const y = e.dy - cy - 14 + (open ? Math.round(Math.sin(now / 280 + e.x) * 2) : 0);
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 20, 10);
    ctx.fillStyle = open ? MAGENTA : '#FFFFFF'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = open ? '#FFFFFF' : 'rgba(43,18,69,0.18)'; ctx.stroke();
    ctx.fillStyle = open ? '#FFFFFF' : 'rgba(0,0,0,0.7)'; ctx.fillText(name, x, y + 1);
  }
}

// ── cards over the game ──────────────────────────────────────────────────────
const Styles = () => <style>{'@keyframes recap-in{from{opacity:0;transform:translateY(12px)}}.recap-in{animation:recap-in 0.35s cubic-bezier(0.25,0.1,0.25,1) both}@keyframes recap-fade{from{opacity:0}}.recap-fade{animation:recap-fade 0.25s both}@keyframes recap-pop{from{transform:scale(0)}60%{transform:scale(1.3)}}.recap-pop{display:block;animation:recap-pop 0.25s both}@keyframes recap-drop{from{transform:translateY(-140px);opacity:0}}.recap-drop{animation:recap-drop 0.25s ease-in both}@keyframes recap-pulse{50%{transform:scale(1.15)}}.recap-pulse{display:block;transform-origin:50% 100%;animation:recap-pulse 0.5s ease-in-out infinite}@keyframes recap-slide{from{transform:translateX(-80px);opacity:0}}.recap-slide{display:block;animation:recap-slide 0.6s cubic-bezier(0.25,0.1,0.25,1) both}@keyframes recap-send{from{transform:translateX(0);opacity:0}15%,85%{opacity:1}to{transform:translateX(104px);opacity:0}}.recap-send{opacity:0;animation:recap-send 1.4s linear infinite}@keyframes recap-rise{from{transform:translateY(0);opacity:1}to{transform:translateY(-36px);opacity:0}}.recap-rise{opacity:0;animation:recap-rise 1.5s ease-out infinite}@keyframes recap-sheet{from{transform:translateY(100%)}}.recap-sheet{animation:recap-sheet 280ms cubic-bezier(0.22,1,0.36,1) both}@media (prefers-reduced-motion:reduce){.recap-sheet,.recap-in,.recap-fade,.recap-pop,.recap-drop,.recap-pulse,.recap-slide,.recap-send,.recap-rise{animation:none}}'}</style>;

// The standard slice bottom sheet: fixed to the bottom edge, 16px top corners, 24px padding, a 30% scrim
// that dismisses on tap (when onScrim is given). One primary button; an escape, if any, is a text link under it.
function Sheet({ onScrim, children }) {
  return (
    <div onClick={onScrim} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} className="recap-sheet" style={{ width: '100%', background: PAGE_BG, borderRadius: '16px 16px 0 0', padding: '24px 24px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>{children}</div>
    </div>
  );
}

// A note from the town (a secret, a locked chest, a house): picture, title, one line, one button.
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
// two stops show their number in their own way
const HEROES = {
  // three reels spin, then lock left to right
  arcade: ({ k, value }) => (
    <span style={{ display: 'flex', gap: 8 }}>
      {[...value].map((d, i) => <span key={i} style={{ ...text(64, 96, 700, MAGENTA), width: 72, height: 96, borderRadius: 16, background: '#FFFFFF' }}>{k >= 0.5 + (0.5 * i) / (value.length - 1) ? d : Math.floor(Math.random() * 10)}</span>)}
    </span>
  ),
  // letters flip through the alphabet and settle left to right
  traveller: ({ k, value }) => (
    <span style={{ ...text(40, 48, 700, '#FFFFFF'), display: 'flex' }}>
      {[...value].map((ch, i) => <span key={i} style={{ width: '0.62em', textAlign: 'center' }}>{ch === ' ' || k >= (i + 1) / value.length ? ch : String.fromCharCode(65 + Math.floor(Math.random() * 26))}</span>)}
    </span>
  ),
};

// The code so far, as eight slots. `fresh` lists the slots that were just filled; they pop once `landed`.
function CodeSlots({ found, fresh, landed, small }) {
  const [w, h, px] = small ? [20, 28, 2] : [32, 44, 3];
  return (
    <span role="img" aria-label={`Your code: ${found.filter(Boolean).length} of ${found.length} slots filled`} style={{ display: 'flex', gap: small ? 4 : 6 }}>
      {found.map((f, i) => (
        <span key={i} className={fresh?.includes(i) && landed ? 'recap-pop' : undefined} style={{ width: w, height: h, borderRadius: small ? 6 : 10, display: 'grid', placeItems: 'center', background: fresh?.includes(i) ? MAGENTA : f ? V_100 : SLATE_30 }}>
          {f ? <PixelDigit d={CODE[i]} px={px} color={fresh?.includes(i) ? '#FFFFFF' : BLACK} /> : <span style={{ width: 6, height: 6, borderRadius: 3, background: 'rgba(9,11,12,0.2)' }} />}
        </span>
      ))}
    </span>
  );
}

// A stop's five seconds: its scene plays while the number counts up, then its digit drops into the code.
function Moment({ stop, art, found, fresh, verdict, sticker, lang, onDone, advance }) { // found: the town's code so far; sticker: the quiz's reaction (it has no code)
  const line = stop.line[lang] ?? stop.line.genz;
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(reduce ? 2 : 0); // 0 counting · 1 the line · 2 the digit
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
  const Scene = SCENES[stop.look]; const Hero = HEROES[stop.look];
  const m = stop.number.match(/^(\D*)([\d,]+)(.*)$/);
  const counted = m ? `${m[1]}${Math.round(Number(m[2].replace(/,/g, '')) * k).toLocaleString('en-IN')}${m[3]}` : stop.number;
  const size = stop.number.length <= 3 ? 144 : stop.number.length <= 6 ? 96 : 72;
  return (
    <button type="button" onClick={next} aria-label={`${stop.label}: ${stop.number}. ${line}`} className="recap-fade" style={{ ...NO_SELECT, position: 'absolute', inset: 0, border: 'none', background: MAGENTA, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', cursor: 'pointer', textAlign: 'center' }}>
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0 12px' }}>
        <span aria-hidden="true" style={{ height: 184, marginBottom: 16, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}><Scene k={k} art={art} /></span>
        {sticker ? (
          <>
            {verdict && <span style={{ ...text(12, 16, 500, WHITE), letterSpacing: '0.24px', padding: '6px 12px', borderRadius: 100, background: 'rgba(255,255,255,0.2)', marginBottom: 4 }}>{verdict}</span>}
            <span style={{ ...text(28, 36, 500, WHITE), opacity: 0.2 + 0.8 * k }}>{stop.wink[lang] ?? stop.wink.genz}</span>
            <span style={{ ...text(16, 24, 400, 'rgba(255,255,255,0.8)'), opacity: stage >= 1 ? 1 : 0, transition: 'opacity 0.3s' }}>{stop.fact[lang] ?? stop.fact.genz}</span>
          </>
        ) : (
          <>
            <span style={text(16, 24, 500, 'rgba(255,255,255,0.8)')}>{stop.label}</span>
            {Hero ? <Hero k={k} value={stop.number} /> : <span style={{ ...text(size, Math.round(size * 1.1), 700, '#FFFFFF'), letterSpacing: '-0.02em' }}>{counted}</span>}
            <span style={{ ...text(18, 26, 400, '#FFFFFF'), minHeight: 26, opacity: stage >= 1 ? 1 : 0, transition: 'opacity 0.3s' }}>{line}</span>
          </>
        )}
      </span>
      {found ? (
        <span style={{ background: PAGE_BG, borderRadius: '16px 16px 0 0', padding: '24px 24px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: stage >= 2 ? 1 : 0, transform: stage >= 2 ? 'none' : 'translateY(100%)', transition: 'opacity 0.2s, transform 280ms cubic-bezier(0.22,1,0.36,1)' }}>
          <span style={{ ...h3, display: 'block' }}>{found.every(Boolean) ? 'Your code is complete' : 'Added to your code'}</span>
          <CodeSlots found={found} fresh={fresh} landed={stage >= 2} />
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
        <button type="button" style={link} onClick={onNext}>Get my code</button>
      </div>
    </Sheet>
  );
}

function TownGame({ onClose, opts }) {
  const art = useArt(opts.style === 'toy' ? 'toy' : 'pixel');
  const [saved] = useState(loadRecap);
  const [found, setFound] = useState(saved.found);
  const [secrets, setSecrets] = useState(saved.secrets);
  const [phase, setPhase] = useState('splash'); // splash → menu → intro → play → share → earned → done
  const [dialog, setDialog] = useState(null); // { page, then }
  const [moment, setMoment] = useState(null); // the reveal on screen: { stop, fresh: the code slots it fills }
  const [hint, setHint] = useState(true);
  const [wide, setWide] = useState(false); // the map button: the whole town in view
  const canvasRef = useRef(null);
  const advance = useRef(null); // the open card's "next"
  const pressA = useRef(null);
  // everything the frame loop reads lives here, so the loop never restarts on a render
  const g = useRef(null);
  if (!g.current) g.current = { held: null, tap: null, busy: true, found: saved.found, secrets: saved.secrets, finished: saved.finished, x: 0, y: 0, dir: 0, from: null, t: 0, path: [], goal: null, cam: null, follow: true, drag: null, ping: null };
  g.current.busy = phase !== 'play' || !!dialog || !!moment;
  g.current.opts = opts; // look, voice and HUD, set from the debug panel
  g.current.phase = phase; g.current.wide = wide;
  const concept = opts.style.startsWith('concept:') ? opts.style.slice(8) : null;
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
      if (!s.found[a.id]) { s.found = s.found.map((f, i) => f || i === a.id); setFound(s.found); saveRecap({ found: s.found }); }
      const on = world.ents.find((p) => p.x === e.x && p.y === e.y); // where it is drawn (a keyboard bump hands us the bare map entry)
      s.busy = true; if (on) s.focus = { x: on.tx, y: on.dy + on.sprite.h * 0.55 }; // the camera pushes in on it first
      setTimeout(() => setMoment({ stop: STOPS[a.id], fresh: [a.id] }), 420);
    } else if (a.kind === 'secret') {
      const fresh = !s.secrets.includes(a.id);
      if (fresh) { s.secrets = [...s.secrets, a.id]; setSecrets(s.secrets); saveRecap({ secrets: s.secrets }); }
      say({ label: fresh ? 'Secret found' : SECRETS[a.id].place, text: fresh ? SECRETS[a.id].text : 'You already found this one.', art: e.type });
    } else if (a.kind === 'note') say({ label: NOTES[a.id].place, text: NOTES[a.id].text, art: e.type });
    else if (left()) say({ label: 'Locked chest', text: 'It needs your full code. Keep exploring.', art: 'chest' });
    else { s.finished = true; saveRecap({ finished: true }); say({ label: 'Chest', text: 'It opens. Your code is inside.', art: 'chestOpen' }, () => setPhase('share')); }
  };
  const triggerRef = useRef(trigger); triggerRef.current = trigger;
  const closeMoment = () => { setMoment(null); g.current.focus = null; if (!left() && !g.current.finished) say({ label: 'Code complete', text: 'Open the chest in the square.', art: 'chest' }); };

  const startOver = () => { resetRecap(); const blank = loadRecap(); Object.assign(g.current, { found: blank.found, secrets: blank.secrets, finished: false }); setFound(blank.found); setSecrets(blank.secrets); };

  pressA.current = () => {
    const s = g.current;
    if (moment || dialog) return advance.current?.();
    if (phase === 'splash') return setPhase('menu');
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

  // the splash moves on by itself
  useEffect(() => {
    if (phase !== 'splash') return undefined;
    const t = setTimeout(() => setPhase('menu'), 1800);
    return () => clearTimeout(t);
  }, [phase]);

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
      if (s.wide || !['play', 'share', 'earned', 'done'].includes(s.phase)) want = whole; // before you start, and on the map button
      else if (s.focus) want = { ...s.focus, z: 1.25 }; // arriving at a stop: push in on it before its moment
      else if (s.follow) { // walking: stay on the S guy, looking a little ahead to where he is going
        const [ex, ey] = s.path.length ? feet(world.view, ...s.path[s.path.length - 1]) : [mx, my];
        want = { x: mx + (ex - mx) * 0.25, y: my - 24 + (ey - my) * 0.25, z: 1 };
      }
      if (!s.cam) s.cam = { ...whole };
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
  const inTown = ['play', 'share', 'earned', 'done'].includes(phase);
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#43994A', fontFamily: FONT }}>
      <Styles />

      <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { g.current.drag = null; }} aria-label={`${TOWN}, a small town. Tap a place to walk there.`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'pointer' }} />

      {/* splash, then the menu: both on the brand colour */}
      {(phase === 'splash' || phase === 'menu') && (
        <div onClick={phase === 'splash' ? () => setPhase('menu') : undefined} style={{ position: 'absolute', inset: 0, background: MAGENTA, display: 'flex', flexDirection: 'column', padding: '0 24px 40px' }}>
          {phase === 'splash' ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
              <Mascot size={128} />
              <p style={text(20, 28, 500, '#FFFFFF')}>slice recap</p>
              <CodeRow digits="2026" px={8} color="#FFFFFF" />
              <p style={text(16, 24, 400, 'rgba(255,255,255,0.7)')}>Welcome to {TOWN}</p>
            </div>
          ) : (
            <>
              <div className="recap-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Mascot size={48} />
                  <p style={text(14, 20, 500, 'rgba(255,255,255,0.7)')}>{TOWN} · slice recap 2026</p>
                </div>
                <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {STEPS.map((step, i) => (
                    <li key={step} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <PixelDigit d={i + 1} px={4} color="#FFFFFF" />
                      <span style={text(32, 40, 500, '#FFFFFF')}>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <button type="button" style={pill(false)} onClick={() => setPhase('intro')}>{count ? 'Continue' : 'Start'}</button>
              {count > 0 && <button type="button" onClick={startOver} style={quiet('rgba(255,255,255,0.7)')}>Start over ({count} of 8 found)</button>}
            </>
          )}
        </div>
      )}

      {/* how it works, over the town */}
      {phase === 'intro' && (
        <Sheet>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <p style={h3}>Welcome to {TOWN}</p>
            <p style={body}>Your recap, in one view. Every insight you uncover gives you a number.</p>
            <p style={body}>Got all 8? Type the full number on your home screen for a secret gift.</p>
          </div>
          <button type="button" style={pill(true)} onClick={() => setPhase('play')}>Let's go</button>
        </Sheet>
      )}

      {/* HUD: close and the code so far, straight on the game */}
      {!moment && (
        <div style={{ position: 'absolute', top: 'calc(var(--status-reserve, 54px) + 8px)', left: 0, right: 0, height: 48, padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'none' }}>
          {/* the close cross, where the profile screen's app bar has it: a 48 × 48 button with the 14px glyph and nothing behind it */}
          <button type="button" onClick={onClose} aria-label="close recap" style={{ ...NO_SELECT, pointerEvents: 'auto', width: 48, height: 48, flexShrink: 0, display: 'grid', placeItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
            <span aria-hidden="true" style={{ width: 14, height: 14, background: WHITE, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))' }} />
          </button>
          {inTown && opts.code === 'slots' && <span style={{ background: PAGE_BG, borderRadius: 12, padding: 6, boxShadow: '0 4px 12px rgba(0,0,0,0.12)' }}><CodeSlots found={found} small /></span>}
          {inTown && opts.code === 'digits' && (
            <div role="img" aria-label={`${count} of 8 numbers found`} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {found.map((f, i) => (f
                ? <PixelDigit key={i} d={CODE[i]} px={3} color="#FFFFFF" outline={INK} />
                : <span key={i} style={{ width: 21, height: 27, display: 'grid', placeItems: 'center' }}><span style={{ width: 21, height: 9, marginTop: 18, background: 'rgba(255,255,255,0.8)', border: `3px solid ${INK}` }} /></span>))}
            </div>
          )}
          <span style={{ width: 48 }} />
        </div>
      )}

      {/* DLS Small button, on-colour primary: 36 high, 8/16 padding, 14/20 Medium */}
      {phase === 'play' && !concept && !dialog && !moment && (
        <button type="button" onClick={() => setWide(!wide)} style={{ ...NO_SELECT, ...text(14, 20, 500, 'rgba(0,0,0,0.9)'), position: 'absolute', right: 16, bottom: 36, height: 36, padding: '8px 16px', borderRadius: 100, border: 'none', background: '#F6F9FC', letterSpacing: '0.28px', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', cursor: 'pointer' }}>{wide ? 'Zoom in' : 'Whole town'}</button>
      )}

      {phase === 'play' && hint && !dialog && !moment && (
        <p className="recap-in" style={{ ...text(14, 20, 500, '#FFFFFF'), position: 'absolute', left: '50%', bottom: 92, transform: 'translateX(-50%)', whiteSpace: 'nowrap', padding: '10px 16px', borderRadius: 100, background: 'rgba(9,11,12,0.8)', pointerEvents: 'none' }}>Tap a place to walk there. Drag to look around.</p>
      )}

      {/* a still of another look, picked in the debug panel: to compare, not to play */}
      {concept && inTown && (
        <div style={{ position: 'absolute', inset: 0, background: BLACK }}>
          <img src={`/recap/styles/${concept}.png`} alt={`Concept frame: ${concept}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <p style={{ ...text(12, 16, 500, WHITE), position: 'absolute', left: '50%', bottom: 40, transform: 'translateX(-50%)', whiteSpace: 'nowrap', padding: '8px 12px', borderRadius: 100, background: 'rgba(0,0,0,0.7)' }}>Concept frame. Not playable yet.</p>
        </div>
      )}

      {phase === 'play' && opts.dpad && !concept && !dialog && !moment && (
        <div style={{ position: 'absolute', left: 16, bottom: 32, width: 132, height: 132, display: 'grid', gridTemplate: '". u ." 1fr "l . r" 1fr ". d ." 1fr / 1fr 1fr 1fr', gap: 3 }}>
          {[['up', 'u', 0], ['left', 'l', -90], ['right', 'r', 90], ['down', 'd', 180]].map(([dir, area, turn]) => (
            <button key={dir} type="button" aria-label={`move ${dir}`} onPointerDown={(e) => { e.preventDefault(); press(dir); }} onPointerUp={() => release(dir)} onPointerLeave={() => release(dir)} onPointerCancel={() => release(dir)} onContextMenu={(e) => e.preventDefault()} style={{ ...NO_SELECT, touchAction: 'none', gridArea: area, borderRadius: 14, border: 'none', background: 'rgba(255,255,255,0.88)', boxShadow: '0 4px 12px rgba(0,0,0,0.12)', display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0 }}>
              <span style={{ width: 0, height: 0, borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderBottom: `11px solid ${INK}`, transform: `rotate(${turn}deg)` }} />
            </button>
          ))}
        </div>
      )}

      {dialog && art && <Dialog key={dialog.page.label + dialog.page.text} page={dialog.page} art={art} onDone={closeDialog} advance={advance} />}
      {moment && art && <Moment key={moment.stop.id} stop={moment.stop} fresh={moment.fresh} art={art} found={found} lang={opts.lang} onDone={closeMoment} advance={advance} />}
      {phase === 'share' && !dialog && world && <ShareCard world={world} state={g.current} secrets={secrets} onNext={() => setPhase('earned')} />}

      {phase === 'earned' && <EarnedSheet linkLabel="Get my code" onNext={() => setPhase('done')} />}

      {phase === 'done' && (
        <Sheet>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
            <p style={h3}>You cracked it</p>
            <CodeRow px={4} />
            <p style={body}>Type this number on your slice home.</p>
          </div>
          <button type="button" style={pill(true)} onClick={onClose}>Go to home</button>
        </Sheet>
      )}
    </div>
  );
}

// The quiz is its own file: QuizGame.jsx.
// The pill on Pay home opens whichever game the debug panel has picked.
export default function RecapGame({ onClose }) {
  const [opts, setOpts] = useState(loadSettings);
  useEffect(() => subscribeSettings(setOpts), []);
  if (opts.game === 'pack') return <PackGame key="pack" onClose={onClose} />;
  return opts.game === 'quiz' ? <QuizGame key="quiz" onClose={onClose} opts={opts} /> : <TownGame key="town" onClose={onClose} opts={opts} />;
}

// What typing the code on Pay home opens. The reward itself is a placeholder.
export function RecapUnlock({ onClose }) {
  return (
    <div style={{ width: '100%', height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', padding: '0 24px 40px', fontFamily: FONT }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, textAlign: 'center' }}>
        <Mascot size={128} />
        <p style={{ ...label, marginTop: 8 }}>Code cracked</p>
        <CodeRow px={4} />
        <h1 style={{ ...text(28, 36, 500), marginTop: 8 }}>2026 Legend badge unlocked</h1>
        <p style={text(16, 24, 400, GREY)}>Plus 2,026 monies, on us.</p>
      </div>
      <button type="button" style={pill(true)} onClick={onClose}>Collect</button>
    </div>
  );
}
