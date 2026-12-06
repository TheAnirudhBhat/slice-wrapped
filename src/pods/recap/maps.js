// slicepur, twice: one layout for each way of looking at it.
//   buildTown     the flat town (pixel look): 21 × 31, a grid of blocks seen from above.
//   buildIsoTown  the isometric town (toy look): 28 × 28. Buildings line the two back edges and
//                 everything you can walk on is in front of them, so the S guy never goes behind a house.
// Both return the same shape; the eight stops come from data.js, so the town is the user's own year.
import { STOPS } from './data.js';

const key = (x, y) => `${x},${y}`;
const stopOf = Object.fromEntries(STOPS.map((s) => [s.look, s]));
// what a thing does when you reach it: a stop (an insight), a secret, or just a note
const actFor = (look) => (stopOf[look] ? { kind: 'stop', id: stopOf[look].id } : look === 'home' || look === 'flats' ? { kind: 'note', id: look } : { kind: 'secret', id: look });

// the bits both layouts share: the grids, add(), and path finding
function kit(W, H, fill, minY = 0) {
  const ground = Array.from({ length: H }, (_, y) => Array(W).fill(fill(y))); // g grass, p path, f far forest
  const solid = new Set(); // "x,y" you cannot walk onto
  const acts = {}; // "x,y" → the thing standing there, if it does something
  const ents = []; // everything that stands on the ground
  // at: the tile you stand on to use it. act: what it does (see RecapGame trigger)
  const add = (type, x, y, more = {}) => {
    const e = { type, x, y, cols: 1, rows: 1, ...more };
    ents.push(e);
    for (let dy = 0; dy < e.rows; dy++) for (let dx = 0; dx < e.cols; dx++) { solid.add(key(x + dx, y + dy)); if (e.act) acts[key(x + dx, y + dy)] = e; }
    return e;
  };
  const pave = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ground[y][x] = 'p'; };
  const walkable = (x, y) => x >= 0 && y >= minY && x < W && y < H && !solid.has(key(x, y));
  // shortest way from one tile to another, as the tiles to step on (null if there is none)
  const path = (from, to) => {
    if (!walkable(to[0], to[1])) return null;
    const prev = new Map([[key(from[0], from[1]), null]]);
    const queue = [from];
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      if (x === to[0] && y === to[1]) {
        const out = [];
        for (let k = key(x, y); prev.get(k); k = prev.get(k)) out.unshift(k.split(',').map(Number));
        return out;
      }
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const k = key(x + dx, y + dy);
        if (prev.has(k) || !walkable(x + dx, y + dy)) continue;
        prev.set(k, key(x, y)); queue.push([x + dx, y + dy]);
      }
    }
    return null;
  };
  return { ground, solid, acts, ents, add, pave, walkable, path };
}

// ── the flat town ────────────────────────────────────────────────────────────
const BUILDING_AT = { // top-left of a 5 × 3 footprint; the door is bottom-centre
  bank: [1, 7], cafe: [8, 7], shop: [15, 7],
  arcade: [1, 15], flats: [15, 15],
  home: [1, 23], taxi: [8, 23], pink: [15, 23],
};
const NPC_AT = { guide: [[11, 28], [11, 27]], runner: [[8, 16], [8, 17]], traveller: [[12, 16], [12, 17]], rahul: [[16, 18], [16, 19]] }; // [stands, you stand]

export function buildTown() {
  const W = 21; const H = 31;
  const k = kit(W, H, (y) => (y < 2 ? 'f' : 'g'), 4); const { add } = k;
  for (const x of [6, 13]) k.pave(x, 4, x + 1, 27);
  for (const y of [10, 18, 26]) k.pave(1, y, 19, y + 1);
  k.pave(8, 12, 12, 17); // the square

  // a treeline on top, trees down both sides and along the bottom
  for (let x = 0; x < W; x++) { add(x % 4 === 1 ? 'bloom' : 'tree', x, 2); add(x % 5 === 3 ? 'bloom' : 'tree', x, 3); add(x % 3 === 0 ? 'bloom' : 'tree', x, 30); }
  for (let y = 4; y < 30; y++) { add(y % 5 === 2 ? 'bloom' : 'tree', 0, y); add(y % 4 === 1 ? 'bloom' : 'tree', W - 1, y); }
  for (const x of [2, 3, 17, 18]) add('bush', x, 28);
  for (const x of [5, 8, 15]) add('lamp', x, 28);
  for (let x = 1; x < W - 1; x += 2) add('bush', x, 29); // low, so the bottom street stays in view

  for (const [look, [x, y]] of Object.entries(BUILDING_AT)) add(look, x, y, { cols: 5, rows: 3, at: [x + 2, y + 3], act: actFor(look), tag: stopOf[look]?.place });
  for (const [look, [[x, y], at]] of Object.entries(NPC_AT)) add(look, x, y, { at, act: actFor(look), tag: stopOf[look].place, person: true });
  add('fountain', 9, 13, { cols: 3, rows: 2, at: [10, 15], act: { kind: 'secret', id: 'fountain' } });
  add('chest', 10, 16, { at: [10, 17], act: { kind: 'chest' } });
  add('bench', 8, 12, { cols: 2 }); add('bench', 11, 12, { cols: 2 });
  return { w: W, h: H, ground: k.ground, square: [8, 12, 5, 6], acts: k.acts, ents: k.ents, walkable: k.walkable, path: k.path, start: { x: 10, y: 19, dir: 0 } }; // just below the square
}

// ── the isometric town ───────────────────────────────────────────────────────
// The camera looks from the +x, +y side. A building hides what is behind it (smaller x and y), so
// buildings stand in an L along the two back edges, each on a 5 × 5 base, and the streets and the
// square fill the corner in front of them. `side` buildings have their door on the wall that faces +x
// (their art is mirrored); the others on the wall that faces +y.
const ISO_BUILDINGS = [
  ['bank', 1, 1, [6, 6]], // the corner, at the top of the screen; you stand at its front corner
  ['cafe', 9, 1], ['shop', 16, 1], ['flats', 23, 1], // along the back-right edge
  ['arcade', 1, 9, 'side'], ['taxi', 1, 16, 'side'], ['pink', 1, 23, 'side'], // along the back-left edge
];
export function buildIsoTown() {
  const W = 29; const H = 29;
  const k = kit(W, H, () => 'g'); const { add } = k;
  k.pave(6, 6, 27, 7); k.pave(6, 6, 7, 27); // the two streets, along the fronts
  k.pave(8, 8, 9, 9); k.pave(10, 10, 17, 17); // a short lane into the square

  for (const [look, x, y, how] of ISO_BUILDINGS) {
    const side = how === 'side';
    add(look, x, y, { cols: 5, rows: 5, flip: side, at: Array.isArray(how) ? how : side ? [x + 5, y + 2] : [x + 2, y + 5], act: actFor(look), tag: stopOf[look]?.place });
  }
  // nothing to walk on between or behind the buildings: hedges close the gaps
  for (let i = 6; i < 28; i++) for (let j = 0; j < 6; j++) for (const [x, y] of [[i, j], [j, i]]) if (!k.solid.has(key(x, y)) && !(x >= 6 && y >= 6)) k.solid.add(key(x, y));
  for (const i of [6, 7, 14, 15, 21, 22]) { add('bush', i, 5); add('bush', 5, i); }
  // trees stand behind everything, where they cannot hide a street
  for (let i = 0; i < 28; i += 2) { add(i % 6 ? 'tree' : 'bloom', i, 0); if (i) add(i % 6 === 2 ? 'bloom' : 'tree', 0, i); }

  add('fountain', 13, 13, { cols: 3, rows: 2, at: [14, 15], act: { kind: 'secret', id: 'fountain' } });
  add('chest', 16, 16, { at: [16, 17], act: { kind: 'chest' } });
  add('bench', 11, 16, { cols: 2 });
  add('runner', 11, 12, { at: [11, 13], act: actFor('runner'), tag: stopOf.runner.place, person: true });
  add('traveller', 16, 11, { at: [16, 12], act: actFor('traveller'), tag: stopOf.traveller.place, person: true });
  add('rahul', 26, 8, { at: [26, 7], act: actFor('rahul'), tag: stopOf.rahul.place, person: true }); // outside his building
  add('guide', 12, 19, { at: [12, 18], act: actFor('guide'), tag: stopOf.guide.place, person: true });
  for (const [x, y] of [[9, 12], [12, 9], [18, 18]]) add('lamp', x, y);
  // the small slice and India touches
  for (const [x, y] of [[12, 8], [19, 8]]) add('qr', x, y, { at: [x, y - 1], act: { kind: 'note', id: 'qr' } });
  add('qr', 8, 12, { at: [7, 12], act: { kind: 'note', id: 'qr' } });
  add('auto', 8, 20, { cols: 2, at: [7, 20], act: { kind: 'note', id: 'auto' } });
  add('chai', 19, 12, { cols: 2, at: [19, 13], act: { kind: 'note', id: 'chai' } });
  add('topiary', 10, 18, { at: [11, 18], act: { kind: 'note', id: 'topiary' } });
  add('topiary', 18, 10, { at: [18, 11], act: { kind: 'note', id: 'topiary' } });
  for (const [x, y] of [[22, 12], [24, 16], [12, 23], [16, 25], [21, 21], [26, 24], [23, 26]]) add('bush', x, y);
  return { w: W, h: H, iso: true, ground: k.ground, square: [10, 10, 8, 8], acts: k.acts, ents: k.ents, walkable: k.walkable, path: k.path, start: { x: 14, y: 19, dir: 3 } }; // in front of the square, in the open
}
