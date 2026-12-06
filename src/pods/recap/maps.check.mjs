// Run: node src/pods/recap/maps.check.mjs
// In both towns, every stop, secret, note and the chest must have a tile you can walk to from the start.
// In the isometric town, no tile you can walk on may lie behind a building (that is its whole point).
import assert from 'node:assert';
import { buildTown, buildIsoTown } from './maps.js';
import { STOPS, SECRETS } from './data.js';

for (const [name, map] of [['flat', buildTown()], ['iso', buildIsoTown()]]) {
  const from = [map.start.x, map.start.y];
  const doers = map.ents.filter((e) => e.act);
  for (const e of doers) assert.ok(map.path(from, e.at), `${name} ${e.type}: no way to ${e.at}`);
  const ids = (kind) => doers.filter((e) => e.act.kind === kind).map((e) => e.act.id).sort();
  assert.deepStrictEqual(ids('stop'), STOPS.map((s) => s.id), `${name}: one thing per stop`);
  assert.deepStrictEqual(ids('secret'), Object.keys(SECRETS).sort(), `${name}: one thing per secret`);
  assert.strictEqual(doers.filter((e) => e.act.kind === 'chest').length, 1, `${name}: one chest`);
  assert.strictEqual(map.path(from, [0, 0]), null, `${name}: no path onto a tree`);
  assert.deepStrictEqual(map.path(from, from), [], `${name}: already there`);
  let hidden = 0;
  if (map.iso) {
    const big = map.ents.filter((e) => e.cols === 5);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      if (map.path(from, [x, y]) && big.some((b) => x < b.x + b.cols && y < b.y + b.rows)) hidden++;
    }
    assert.strictEqual(hidden, 0, 'iso: walkable tiles behind a building');
  }
  console.log(`${name} town ok:`, doers.length, 'things to use, longest walk', Math.max(...doers.map((e) => map.path(from, e.at).length)), 'tiles');
}
