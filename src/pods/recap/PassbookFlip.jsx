import React, { useMemo } from 'react';
import { motion, useTransform } from 'framer-motion';

const W = 246; const H = 344; const DEPTH = 16;
const fill = { position: 'absolute', inset: 0 };
const radians = (angle) => angle * Math.PI / 180;

// The back cover faces us initially. Its large corners are on the left; after
// one continuous half-turn these become the front cover's right corners.
const outline = [[14, 14, 14, 180], [W - 4, 4, 4, 270], [W - 4, H - 4, 4, 0], [14, H - 14, 14, 90]]
  .flatMap(([cx, cy, radius, start]) => Array.from({ length: 17 }, (_, i) => {
    const a = radians(start + i * 90 / 16);
    return [cx + radius * Math.cos(a) - W / 2, cy + radius * Math.sin(a) - H / 2];
  }));

function project([x, y], z, pitch, turn, eye) {
  const cy = Math.cos(turn); const sy = Math.sin(turn); const cx = Math.cos(pitch); const sx = Math.sin(pitch);
  const rotatedX = x * cy + z * sy; const rotatedZ = -x * sy + z * cy;
  const rotatedY = y * cx - rotatedZ * sx;
  const depth = y * sx + rotatedZ * cx - DEPTH / 2;
  const perspective = eye / (eye - depth);
  return [W / 2 + rotatedX * perspective, H / 2 + rotatedY * perspective];
}

// A single silhouette for the rounded block, avoiding separately composited
// corner strips (and their gaps/overlaps when almost edge-on).
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (list) => {
    const out = [];
    for (const point of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], point) <= 0) out.pop();
      out.push(point);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
const path = (points) => `M${points.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join('L')}Z`;

export default function PassbookFlip({ spin, lean, size, edge, board, front, back }) {
  const scale = size * 0.94; const eye = 1400 / scale;
  const pose = useTransform([lean.x, lean.y, spin], ([x, y, turn]) => [x, y + turn]);
  const geometry = useTransform(pose, ([x, y]) => {
    const face = (z) => outline.map((point) => project(point, z, radians(x), radians(y), eye));
    return {
      board: path(hull([...face(-8), ...face(8)])),
      paper: path(hull([...face(-5), ...face(5)])),
      lines: [-3, -1, 1, 3].map((z) => path(face(z))).join(''),
    };
  });
  const boardPath = useTransform(geometry, (g) => g.board);
  const paperPath = useTransform(geometry, (g) => g.paper);
  const linesPath = useTransform(geometry, (g) => g.lines);
  const transform = useTransform(pose, ([x, y]) => `perspective(${eye}px) translateZ(${-DEPTH / 2}px) rotateX(${x}deg) rotateY(${y}deg)`);
  const backTransform = useTransform(transform, (p) => `${p} translateZ(${DEPTH / 2}px)`);
  const frontTransform = useTransform(transform, (p) => `${p} rotateY(180deg) translateZ(${DEPTH / 2}px)`);
  // Test the normal against the actual perspective eye, including the book's depth.
  // Both faces are hidden for a fraction of a degree at the midpoint: only the
  // solid edge is visible there, never a mirrored cover or an exposed page stack.
  const facing = useTransform(pose, ([x, y]) => Math.cos(radians(x)) * Math.cos(radians(y)));
  const backVisible = useTransform(facing, (n) => n * (eye + DEPTH / 2) > DEPTH / 2 ? 1 : 0);
  const frontVisible = useTransform(facing, (n) => -n * (eye + DEPTH / 2) > DEPTH / 2 ? 1 : 0);
  const face = useMemo(() => ({ ...fill, overflow: 'hidden', background: board, willChange: 'transform', transformOrigin: '50% 50%' }), [board]);
  return (
    <div data-passbook-flip style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, transform: `scale(${scale})` }}>
      <svg aria-hidden="true" width={W} height={H} style={{ ...fill, overflow: 'visible' }}>
        <motion.path d={boardPath} fill={edge} />
        <motion.path d={paperPath} fill="#F5EFE3" />
        <motion.path d={linesPath} fill="none" stroke="rgba(26,11,51,0.18)" strokeWidth="0.5" />
      </svg>
      <motion.div style={{ ...face, borderRadius: '14px 4px 4px 14px', transform: backTransform, opacity: backVisible }}>{back}</motion.div>
      <motion.div style={{ ...face, borderRadius: '4px 14px 14px 4px', transform: frontTransform, opacity: frontVisible }}>{front}</motion.div>
    </div>
  );
}
