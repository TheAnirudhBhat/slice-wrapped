// How the small cards lie under the card pack's main card (debug panel, Card pack: cards below). One choice, two screens:
// the row of cards still to come under the big card while you flip ('Words in card'; tray, in PackGame's poseOf), and the row
// of all your cards under the summary card on the last page (rowOf, SummaryCard.jsx).
// His note, 9 Dec: "in card pack one, can we try a few version of how the cards will be shown below the main card"; asked
// which of the two rows he meant: "Both".
//  fan:   as it was. A tight hand, a slight lean each; under the big card the cards are squashed and skewed, so they lie down.
//         (Those two screens keep their own numbers for it: this file is not asked.)
//  arc:   a hand of cards, held: every card turned about one point far below, the middle one highest.
//  shelf: a straight row, the default since 9 Dec (his notes: "lets do the fan but straigh...", then "it shodul not extend end to end..").
//         No lean, one line, and a tight one: the numbers are his own frame's (Figma 177:7426: eleven cards 64 wide, 20 apart,
//         264 in all on a 402 screen), kept as shares so they hold at any card size and screen.
//  rows:  two rows, the back one half hidden by the front one, so a card shows about 50px of itself, enough to tap by name.
//         Six cards or fewer are one row.
const W = 246; const H = 344; // a card
const rad = (deg) => (deg * Math.PI) / 180;
const ARC = 340; // px from the cards to the point they turn about
const arcStep = (n) => Math.min(9, 40 / Math.max(1, n - 1)); // degrees between neighbours: 40 from end to end at most, so the corners of twelve leaning cards stay 20px inside a 402 screen (at 46 they reached its edges)
const ROWS = 0.26; // the two rows are always this size, or two of them do not fit under the big card
const SHOW = 20 / 64; const SPAN = 0.66; // the straight row: how much of a card shows beside the next one, and the most of the screen's width the whole row takes

// One card's place in the row. p: its place, 0 to n - 1. n: how many are in the row. wide: the screen, px. s: the size a card
// is in this row. firstOnTop: the caller stacks the first card over the rest (the row under the big card), so the first
// half goes in the front row; otherwise the last half does.
// Gives x (px from the middle), dy (px down from the row's line, where the middle of a standing card of size s is), rotate (degrees) and scale.
// No card's foot goes under the foot of a card of size s standing on that line.
export function rowLook(kind, p, n, wide, s, firstOnTop = false) {
  const at = p - (n - 1) / 2;
  if (kind === 'arc') { const a = arcStep(n) * at; const end = arcStep(n) * ((n - 1) / 2); return { x: ARC * Math.sin(rad(a)), dy: ARC * (Math.cos(rad(end)) - Math.cos(rad(a))), rotate: a, scale: s }; }
  if (kind === 'rows') {
    const front = n <= 6 ? n : Math.ceil(n / 2); const inFront = firstOnTop ? p < front : p >= n - front; // the front row is the fuller one
    const m = inFront ? front : n - front; const q = inFront ? (firstOnTop ? p : p - (n - front)) : (firstOnTop ? p - front : p);
    const pitch = Math.min(W * ROWS + 6, (wide - 48 - W * ROWS) / Math.max(1, front - 1));
    return { x: (q - (m - 1) / 2) * pitch, dy: (H * (s - ROWS)) / 2 - (inFront ? 0 : H * ROWS * 0.6), rotate: 0, scale: ROWS }; // both rows stand on the line a bigger card would; the back one is 60% of a card higher
  }
  return { x: at * Math.min(W * s * SHOW, (wide * SPAN - W * s) / Math.max(1, n - 1)), dy: 0, rotate: 0, scale: s }; // shelf
}
// How much higher than one card of size s the row stands, px: what the summary card must leave for it.
export const rowRise = (kind, n, s) => (kind === 'arc' ? ARC * (1 - Math.cos(rad(arcStep(n) * ((n - 1) / 2)))) : kind === 'rows' ? H * (ROWS - s) + (n > 6 ? H * ROWS * 0.6 : 0) : 0);

if (import.meta.env.DEV) { // the check: every look is centred and inside a 402 screen; an arc's ends stand on the line with its middle highest; twelve cards make two rows of six, six make one
  const all = (kind, n, s, top) => Array.from({ length: n }, (_, p) => rowLook(kind, p, n, 402, s, top));
  const fits = ['arc', 'shelf', 'rows'].every((k) => [3, 8, 12].every((n) => [0.26, 0.36].every((s) => { const r = all(k, n, s, true); return Math.abs(r.reduce((sum, c) => sum + c.x, 0)) < 0.01 && r.every((c) => Math.abs(c.x) + (W * c.scale) / 2 <= 201 && c.dy + (H * c.scale) / 2 <= (H * s) / 2 + 0.01); })));
  const arc = all('arc', 12, 0.36); const rows = all('rows', 12, 0.26, true); const one = all('rows', 6, 0.26, true);
  const shelf = all('shelf', 11, 0.26); const wide = (r, k) => r[r.length - 1].x - r[0].x + W * k; // his frame: 20 apart, 264 in all; and twelve bigger cards still keep to two thirds of the screen
  console.assert(Math.abs(shelf[1].x - shelf[0].x - 20) < 0.05 && Math.abs(wide(shelf, 0.26) - 264) < 0.5 && wide(all('shelf', 12, 0.36), 0.36) <= 402 * SPAN + 0.01, 'rowLooks shelf');
  console.assert(fits && Math.abs(arc[0].dy) < 0.01 && Math.abs(arc[11].dy) < 0.01 && arc[5].dy < -15 && Math.abs(arc[5].dy + rowRise('arc', 12, 0.36)) < 2
    && rows.filter((c) => c.dy === 0).length === 6 && rows[0].dy === 0 && rows[11].dy < 0 && one.every((c) => c.dy === 0) && rowRise('rows', 6, 0.26) === 0, 'rowLooks');
}
