// One-off: cut the flat background out of a generated sticker sheet → transparent PNG.
// node cutout.mjs in.png out.png   (8-bit RGB or RGBA, non-interlaced)
import fs from 'node:fs';
import zlib from 'node:zlib';

const [inPath, outPath] = process.argv.slice(2);
const buf = fs.readFileSync(inPath);
let pos = 8; let W; let H; let ch; const idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos); const type = buf.toString('latin1', pos + 4, pos + 8); const body = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') { W = body.readUInt32BE(0); H = body.readUInt32BE(4); ch = { 2: 3, 6: 4 }[body[9]]; if (body[8] !== 8 || !ch || body[12]) throw new Error('unsupported png'); }
  if (type === 'IDAT') idat.push(body);
  pos += 12 + len;
}
const raw = zlib.inflateSync(Buffer.concat(idat)); const stride = W * ch;
const px = new Uint8Array(W * H * 4); let prev = new Uint8Array(stride);
for (let y = 0; y < H; y++) {
  const f = raw[y * (stride + 1)]; const line = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
  for (let i = 0; i < stride; i++) {
    const a = i >= ch ? line[i - ch] : 0; const b = prev[i]; const c = i >= ch ? prev[i - ch] : 0;
    const paeth = () => { const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
    line[i] = (line[i] + [0, a, b, (a + b) >> 1, paeth()][f]) & 255;
  }
  for (let x = 0; x < W; x++) { px.set(line.subarray(x * ch, x * ch + 3), (y * W + x) * 4); px[(y * W + x) * 4 + 3] = 255; }
  prev = line;
}

// background = everything joined to the edge that is close to the corner colour
const off = (i) => Math.abs(px[i * 4] - px[0]) + Math.abs(px[i * 4 + 1] - px[1]) + Math.abs(px[i * 4 + 2] - px[2]);
const bg = new Uint8Array(W * H); let stack = [];
const seed = (i) => { if (!bg[i] && off(i) < 60) { bg[i] = 1; stack.push(i); } };
for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
// and any pocket of pure background the edge cannot reach (between the feet, inside a curl)
for (let i = 0; i < W * H; i++) if (!bg[i] && off(i) < 36) { bg[i] = 1; stack.push(i); }
while (stack.length) { const i = stack.pop(); const x = i % W; if (x > 0) seed(i - 1); if (x < W - 1) seed(i + 1); if (i >= W) seed(i - W); if (i < W * (H - 1)) seed(i + W); }

// drop specks: islands of leftover pixels smaller than 120 px
const seen = new Uint8Array(W * H); let specks = 0;
for (let s = 0; s < W * H; s++) {
  if (bg[s] || seen[s]) continue;
  const isle = [s]; seen[s] = 1;
  for (let k = 0; k < isle.length; k++) {
    const i = isle[k]; const x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !bg[j] && !seen[j]) { seen[j] = 1; isle.push(j); }
  }
  if (isle.length < 120) { specks++; for (const i of isle) bg[i] = 1; }
}

// fade the rim (two passes) by how close to the background it still is, so fur edges stay soft
for (let pass = 0; pass < 2; pass++) {
  const rim = [];
  for (let i = W; i < W * (H - 1); i++) if (!bg[i] && px[i * 4 + 3] === 255 && off(i) < 120 && (bg[i - 1] || bg[i + 1] || bg[i - W] || bg[i + W] || px[(i - 1) * 4 + 3] < 255 || px[(i + 1) * 4 + 3] < 255 || px[(i - W) * 4 + 3] < 255 || px[(i + W) * 4 + 3] < 255)) rim.push(i);
  for (const i of rim) px[i * 4 + 3] = Math.max(1, Math.min(254, Math.round(((off(i) - 40) / 80) * 255)));
}
for (let i = 0; i < W * H; i++) if (bg[i]) px[i * 4 + 3] = 0;

// despill: within 3px of the cut, a pixel still carries the old background's colour. Give each one
// the colour of its nearest solid, clean neighbour, so the sticker sits on any page colour.
const near = new Uint8Array(W * H); // 1..3: how many px from the background
let ring = []; for (let i = 0; i < W * H; i++) if (bg[i]) ring.push(i);
for (let d = 1; d <= 4; d++) {
  const next = [];
  for (const i of ring) { const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !bg[j] && !near[j]) { near[j] = d; next.push(j); } }
  ring = next;
}
const src = px.slice(); const clean = (j) => !bg[j] && !near[j]; // deep inside: 5px or more from the cut
for (let i = 0; i < W * H; i++) {
  if (!near[i]) continue; // the whole 4px band is recoloured: fur blends the old background in further than it looks
  const x = i % W; const y = (i - x) / W;
  for (let r = 1; r <= 9; r++) {
    let n = 0; let sr = 0; let sg = 0; let sb = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const xx = x + dx; const yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const j = yy * W + xx; if (clean(j)) { n++; sr += src[j * 4]; sg += src[j * 4 + 1]; sb += src[j * 4 + 2]; }
    }
    if (n) { px[i * 4] = sr / n; px[i * 4 + 1] = sg / n; px[i * 4 + 2] = sb / n; break; }
  }
}

// check: each 4 × 2 cell's box of what is left (the loader crops to it), and that no cell touches its edges
const cw = W / 4; const chh = H / 2;
// an 8px clear gutter along every cell edge, so nothing pokes into its neighbour (a tail tip did)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x % cw < 8 || x % cw >= cw - 8 || y % chh < 8 || y % chh >= chh - 8) px[(y * W + x) * 4 + 3] = 0;
// stand every sprite on its cell's bottom edge (8px up), centred, so a plain CSS sprite of any cell
// puts its feet on the same line and they all keep one scale
const boxOf = (c, r) => { let x0 = cw; let y0 = chh; let x1 = -1; let y1 = -1; for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) if (px[((r * chh + y) * W + c * cw + x) * 4 + 3] >= 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
const packed = new Uint8Array(W * H * 4);
for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
  const [x0, y0, x1, y1] = boxOf(c, r); const bw = x1 - x0 + 1; const bh = y1 - y0 + 1;
  const tx = Math.round((cw - bw) / 2); const ty = chh - 8 - bh;
  for (let y = 0; y < bh; y++) { const from = ((r * chh + y0 + y) * W + c * cw + x0) * 4; packed.set(px.subarray(from, from + bw * 4), ((r * chh + ty + y) * W + c * cw + tx) * 4); }
}
px.set(packed);
for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
  let x0 = cw; let y0 = chh; let x1 = -1; let y1 = -1; let n = 0;
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) if (px[((r * chh + y) * W + c * cw + x) * 4 + 3] >= 24) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  console.log(`cell ${c},${r}: box ${x0},${y0} → ${x1},${y1} of ${cw}x${chh}, filled ${(100 * n / (cw * chh)).toFixed(0)}%${x0 === 0 || y0 === 0 || x1 === cw - 1 || y1 === chh - 1 ? '  TOUCHES EDGE' : ''}`);
}
// write RGBA
const out = Buffer.alloc(H * (W * 4 + 1));
for (let y = 0; y < H; y++) out.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, body) => { const head = Buffer.alloc(4); head.writeUInt32BE(body.length); const tb = Buffer.concat([Buffer.from(type, 'latin1'), body]); const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(tb)); return Buffer.concat([head, tb, tail]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(outPath, Buffer.concat([buf.subarray(0, 8), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
const kept = bg.reduce((n, v) => n + (v ? 0 : 1), 0);
console.log(`${W}x${H}, corner rgb(${px[0]},${px[1]},${px[2]}), kept ${(100 * kept / (W * H)).toFixed(1)}%, specks dropped ${specks}`);
