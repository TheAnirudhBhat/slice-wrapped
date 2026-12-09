// Art for the recap town. Two looks share one map; each is a folder of generated sheets.
//   pixel (public/recap): detailed pixel art; the S guy is a 6-frame walk sheet
//   toy (public/recap/toy): soft 3D toy town; the S guy is slice's own render, moved in code
// Each sheet is a grid on a flat grey background: we clear the background, cut the grid
// into cells and trim each one. The ground is laid from four textures (end of this file).
export const T = 32; // one tile, CSS px
export const INK = '#2B1245';
export const MAGENTA = '#D30AD7'; // V-500

const NAMES = {
  buildings: ['bank', 'cafe', 'shop', 'arcade', 'home', 'pink', 'flats', 'taxi'], // 4 × 2
  props: ['tree', 'bloom', 'bush', 'lamp', 'fountain', 'bench', 'chest', 'chestOpen', 'guide', 'traveller', 'runner', 'rahul'], // 4 × 3
  extras: ['qr', 'auto', 'chai', 'topiary'], // 4 × 1, toy only: the small slice and India touches
};
const LOOKS = {
  pixel: { dir: '/recap', sheets: ['buildings', 'props'], walk: { src: 'mascot.png', cols: 6, rows: 4 } }, // rows: facing down, left, right, up; the first frame stands
  // isometric: buildings are drawn from the corner on a 5 × 5 tile base (180px wide); everything else is a touch smaller
  toy: { dir: '/recap/toy', sheets: ['buildings', 'props', 'extras'], hero: 's-guy.png', turn: 's-guy-iso.png', soft: true, scale: 0.8, draw: { bank: { w: 180 }, cafe: { w: 180 }, shop: { w: 180 }, arcade: { w: 180 }, home: { w: 180 }, pink: { w: 180 }, flats: { w: 158 }, taxi: { w: 180 }, hero: { h: 46 } } },
};
const GRID = { buildings: [4, 2], props: [4, 3], extras: [4, 1] };
// how big each one is drawn, CSS px: a width or a height, the other follows the art
const DRAW = {
  bank: { w: 150 }, cafe: { w: 168 }, shop: { w: 168 }, arcade: { w: 152 }, home: { w: 160 }, pink: { w: 160 }, flats: { w: 124 }, taxi: { w: 172 },
  tree: { w: 76 }, bloom: { w: 76 }, bush: { w: 46 }, lamp: { h: 78 }, fountain: { w: 100 }, bench: { w: 58 }, chest: { w: 40 }, chestOpen: { w: 42 },
  guide: { h: 56 }, traveller: { h: 58 }, runner: { h: 54 }, rahul: { h: 56 }, mascot: { h: 48 }, hero: { h: 54 },
  qr: { h: 36 }, auto: { w: 62 }, chai: { w: 66 }, topiary: { h: 58 },
};

const load = (src) => new Promise((ok, fail) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => fail(new Error(`recap art missing: ${src}`)); img.src = src; });

// Clear the flat background: everything joined to the sheet's edge that is close to
// the corner pixel's colour. Outlines stop the fill, so greys inside a sprite stay.
function clearBackground(img, soft) {
  const W = img.width; const H = img.height;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, W, H); const p = data.data;
  const off = (i) => Math.abs(p[i * 4] - p[0]) + Math.abs(p[i * 4 + 1] - p[1]) + Math.abs(p[i * 4 + 2] - p[2]);
  const bg = new Uint8Array(W * H); const stack = [];
  if (p[3] < 16) { // the sheet came already cut out: keep what is solid, drop the soft glow and shadow round it
    for (let i = 0; i < W * H; i++) { bg[i] = p[i * 4 + 3] < (soft ? 24 : 128) ? 1 : 0; if (!soft) p[i * 4 + 3] = bg[i] ? 0 : 255; }
    ctx.putImageData(data, 0, 0);
    return { canvas, bg, W, H };
  }
  const seed = (i) => { if (!bg[i] && off(i) < 54) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
  while (stack.length) {
    const i = stack.pop(); const x = i % W;
    if (x > 0) seed(i - 1); if (x < W - 1) seed(i + 1); if (i >= W) seed(i - W); if (i < W * (H - 1)) seed(i + W);
  }
  // the half-blended rim between a sprite and the background: cut it (crisp pixel art),
  // or fade it by how grey it still is (soft 3D renders, so their edges stay smooth)
  const rim = [];
  for (let i = W; i < W * (H - 1); i++) if (!bg[i] && off(i) < 110 && (bg[i - 1] || bg[i + 1] || bg[i - W] || bg[i + W])) rim.push(i);
  for (const i of rim) { if (soft) p[i * 4 + 3] = Math.round((Math.max(0, off(i) - 40) / 70) * 255); else bg[i] = 1; }
  for (let i = 0; i < W * H; i++) if (bg[i]) p[i * 4 + 3] = 0;
  ctx.putImageData(data, 0, 0);
  return { canvas, bg, W, H };
}
// the box around what is left in one grid cell, relative to the cell
function boxIn({ bg, W, H }, cols, rows, col, row) {
  const cw = Math.floor(W / cols); const ch = Math.floor(H / rows);
  let x0 = cw; let y0 = ch; let x1 = -1; let y1 = -1;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (!bg[(row * ch + y) * W + col * cw + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, cw, ch };
}
function crop(sheet, sx, sy, sw, sh, size) {
  const canvas = document.createElement('canvas'); canvas.width = sw; canvas.height = sh;
  canvas.getContext('2d').drawImage(sheet.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  const k = size.w ? size.w / sw : size.h / sh;
  return { canvas, w: Math.round(sw * k), h: Math.round(sh * k) };
}

const loading = {};
// → { sprites: { name: { canvas, w, h } }, ground: textures, wild: forest-floor tile, and the S guy as
//   mascot: [dir][frame] (pixel), or hero: slice's own render plus facing: four sides of him, which the game hops and squashes itself (toy) }
export function loadArt(look = 'pixel') {
  loading[look] ||= (async () => {
    const L = LOOKS[look]; const sprites = {};
    const size = (name) => L.draw?.[name] || (L.scale ? Object.fromEntries(Object.entries(DRAW[name]).map(([k, v]) => [k, v * L.scale])) : DRAW[name]);
    for (const name of L.sheets) {
      const [cols, rows] = GRID[name];
      const sheet = clearBackground(await load(`${L.dir}/${name}.png`), L.soft);
      NAMES[name].forEach((what, i) => {
        const col = i % cols; const row = Math.floor(i / cols);
        const b = boxIn(sheet, cols, rows, col, row);
        sprites[what] = crop(sheet, col * b.cw + b.x0, row * b.ch + b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, size(what));
      });
    }
    const ground = await loadGround(`${L.dir}/ground.png`);
    const art = { sprites, ground, wild: shaded(ground.grass) };
    if (L.hero) {
      const cut = clearBackground(await load(`${L.dir}/${L.hero}`), true); // slice's render sits on white: clear it, keep the fur's soft edge
      const b = boxIn(cut, 1, 1, 0, 0);
      art.hero = crop(cut, b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, size('hero'));
      // the same S guy from four sides, for walking the isometric town: toward-left, toward-right, away-left, away-right
      const turn = clearBackground(await load(`${L.dir}/${L.turn}`), true);
      art.facing = [0, 1, 2, 3].map((i) => { const c = boxIn(turn, 4, 1, i, 0); return crop(turn, i * c.cw + c.x0, c.y0, c.x1 - c.x0 + 1, c.y1 - c.y0 + 1, size('hero')); });
    } else {
      // the walk frames share one box, so the S guy does not jump about between frames
      const W = L.walk; const sheet = clearBackground(await load(`${L.dir}/${W.src}`));
      const cells = [];
      for (let row = 0; row < W.rows; row++) for (let col = 0; col < W.cols; col++) cells.push(boxIn(sheet, W.cols, W.rows, col, row));
      const u = cells.reduce((m, c) => ({ ...m, x0: Math.min(m.x0, c.x0), y0: Math.min(m.y0, c.y0), x1: Math.max(m.x1, c.x1), y1: Math.max(m.y1, c.y1) }));
      art.mascot = Array.from({ length: W.rows }, (_, row) => Array.from({ length: W.cols }, (__, col) => crop(sheet, col * u.cw + u.x0, row * u.ch + u.y0, u.x1 - u.x0 + 1, u.y1 - u.y0 + 1, DRAW.mascot)));
    }
    return art;
  })();
  return loading[look];
}

// The quiz's reaction stickers: the S guy and a judging cat, one sheet of 4 × 2.
const STICKERS = ['think', 'cheer', 'shock', 'sideeye', 'catJudge', 'highfive', 'catEars', 'catLoaf'];
let stickers;
export function loadStickers() {
  stickers ||= (async () => {
    const sheet = clearBackground(await load('/recap/quiz/stickers.png'), true);
    return Object.fromEntries(STICKERS.map((name, i) => {
      const b = boxIn(sheet, 4, 2, i % 4, Math.floor(i / 4));
      return [name, crop(sheet, (i % 4) * b.cw + b.x0, Math.floor(i / 4) * b.ch + b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, { h: 160 })];
    }));
  })();
  return stickers;
}

// ── the ground ───────────────────────────────────────────────────────────────
// Four generated textures (ground.png in the look's folder, one a quadrant): grass, grass with
// flowers, cobbled street, square paving. Each is tiled mirrored, so its edges always meet.
const GROUND = { names: ['grass', 'flowers', 'street', 'plaza'], inset: 8 };
function mirrorTile(img, sx, sy, s) {
  const canvas = document.createElement('canvas'); canvas.width = s * 2; canvas.height = s * 2;
  const ctx = canvas.getContext('2d');
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    ctx.save(); ctx.translate(fx ? s * 2 : 0, fy ? s * 2 : 0); ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
    ctx.drawImage(img, sx, sy, s, s, 0, 0, s, s); ctx.restore();
  }
  return canvas;
}
async function loadGround(src) {
  const img = await load(src);
  const half = img.width / 2; const s = half - GROUND.inset * 2;
  return Object.fromEntries(GROUND.names.map((name, i) => [name, mirrorTile(img, (i % 2) * half + GROUND.inset, Math.floor(i / 2) * half + GROUND.inset, s)]));
}

// forest floor: the grass, darkened (the same tint the map's far rows get)
const FOREST = 'rgba(16,96,72,0.45)';
function shaded(tile) {
  const canvas = document.createElement('canvas'); canvas.width = tile.width; canvas.height = tile.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(tile, 0, 0); ctx.fillStyle = FOREST; ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

// The whole ground as one image, at 2 canvas px a CSS px. Streets everywhere first, then
// each lawn on top with a kerb round it, corners rounded where a lawn turns.
export function renderGround(map, tex) {
  const S = T * 2; const KERB = 6; const ROUND = 20;
  const canvas = document.createElement('canvas'); canvas.width = map.w * S; canvas.height = map.h * S;
  const ctx = canvas.getContext('2d');
  const fill = Object.fromEntries(Object.entries(tex).map(([name, tile]) => [name, ctx.createPattern(tile, 'repeat')]));
  const street = (x, y) => map.ground[y]?.[x] === 'p';
  ctx.fillStyle = fill.street; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const [qx, qy, qw, qh] = map.square;
  ctx.save(); ctx.translate(qx * S, qy * S); // the paving starts at the square's corner, so no seam crosses it
  ctx.fillStyle = fill.plaza; ctx.fillRect(0, 0, qw * S, qh * S);
  ctx.strokeStyle = 'rgba(43,18,69,0.2)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, qw * S - 4, qh * S - 4);
  ctx.restore();
  // lawns alternate plain and flowered, block by block (the block edges fall inside streets)
  const lawn = (x, y) => ((Math.floor(x / 7) + Math.floor((y - 3) / 8)) % 2 ? fill.grass : fill.flowers);
  for (const kerb of [KERB, 0]) for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (street(x, y)) continue;
    const l = street(x - 1, y) ? kerb : 0; const r = street(x + 1, y) ? kerb : 0; const u = street(x, y - 1) ? kerb : 0; const d = street(x, y + 1) ? kerb : 0;
    const turn = (a, b) => (street(x + a, y) && street(x, y + b) ? ROUND + kerb : 0);
    ctx.beginPath(); ctx.roundRect(x * S - l, y * S - u, S + l + r, S + u + d, [turn(-1, -1), turn(1, -1), turn(1, 1), turn(-1, 1)]);
    ctx.fillStyle = kerb ? '#BFA98A' : lawn(x, y); ctx.fill();
    if (!kerb && map.ground[y][x] === 'f') { ctx.fillStyle = FOREST; ctx.fillRect(x * S, y * S, S, S); } // far forest: darker
  }
  return canvas;
}
