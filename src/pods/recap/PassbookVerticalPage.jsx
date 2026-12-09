// What is on the vertical passbook's pages and boards (PassbookVerticalGame.jsx turns them, and says what the game is).
// A page's matter is drawn 370 x 272, upright; Side turns it into the book's own frame, where the spine is at the left.
import React from 'react';
import { motion, useTransform } from 'framer-motion';
import { USERS, deal } from './wrap.js';
import { CARD_SETS, IRIS, IRIS_LIGHT } from './PackGame.jsx';
import { Foil } from './PassbookPage.jsx';

const W = 272; const H = 370; // a page in the book's own frame: W out from the spine, H along it. On screen, turned, it is 370 wide and 272 tall
const FONT = 'Rubik, sans-serif';
const V500 = '#D30AD7'; const INK = '#1A0B33';
// The cover: the one he picked of four on 9 Dec ("the valentino one"): one solid slice colour and white foil. The picture is
// the material alone (generated, no lettering); the wordmark and the words are set in code.
const COVER = { art: '/recap/covers/valentino.webp', board: V500, edge: '#8E0791', wash: ['#D30AD7', '#8A5CF0'] };
const fill = { position: 'absolute', inset: 0 };
const within = (v) => Math.max(0, Math.min(100, v));

// ---- What is on the pages. A page's matter is drawn 370 x 272 and turned a quarter turn against the book's (Side), so it reads upright.
const Side = ({ children }) => <div style={{ position: 'absolute', left: (W - H) / 2, top: (H - W) / 2, width: H, height: W, transform: 'rotate(-90deg)', fontFamily: FONT }}>{children}</div>;
// Type, from the DLS scale: Header/H1 (or H2, beside a large personal thing) for a page's line, Body Normal for the line under it, Caption on the cover.
const T = {
  h1: { margin: 0, fontWeight: 500, fontSize: 32, lineHeight: '40px' },
  h2: { margin: 0, fontWeight: 500, fontSize: 24, lineHeight: '32px', letterSpacing: '0.48px' },
  body: { margin: 0, fontWeight: 400, fontSize: 16, lineHeight: '24px', letterSpacing: '0.32px' },
  cap: { margin: 0, fontWeight: 400, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px' },
};
const LOGO = 'url(/assets/splash_logo.svg) center / contain no-repeat';
const Mark = ({ width, style }) => <div style={{ width, aspectRatio: '140 / 56', background: 'currentColor', WebkitMask: LOGO, mask: LOGO, ...style }} />;
const tint = (g, deep) => `radial-gradient(120% 90% at 25% 0%, rgba(255,255,255,${deep ? 0.08 : 0.2}), rgba(255,255,255,0) 62%), linear-gradient(rgba(0,0,0,${deep ? 0.08 : 0}), rgba(0,0,0,${deep ? 0.08 : 0})), ${g}`;
const face = (white, g, deep) => ({ ...fill, background: white ? '#FFFFFF' : tint(g, deep), color: white ? INK : '#FFFFFF', '--hair': white ? 'rgba(26,11,51,0.12)' : 'rgba(255,255,255,0.28)' });

// The security print: a rosette of fine lines, each ring a few copies of one wavy circle a step out of phase, so they braid.
const ring = (R, amp, petals, lines) => Array.from({ length: lines }, (_, k) => {
  let d = '';
  for (let i = 0; i <= 240; i++) { const a = (Math.PI * 2 * i) / 240; const r = R + amp * Math.sin(petals * a + (Math.PI * 2 * k) / lines); d += `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`; }
  return `${d}Z`;
});
const ROSETTE = [...ring(40, 8.5, 12, 8), ...ring(27.5, 6.5, 10, 8), ...ring(16.5, 5, 8, 6)];
const Rosette = ({ size, cx, cy, color, opacity }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="0.6" style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, opacity }}>
    {ROSETTE.map((d, k) => <path key={k} d={d} vectorEffect="non-scaling-stroke" />)}
  </svg>
);
// The page number, set in dots, 5 x 7 a digit, the way a passbook's is punched: white on a colour page (his note, 9 Dec, on dark
// holes: "The numbers on the top right should be in white. The legibility is very low right now"), ink on a white one.
const DIG = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11110000010000101110000010000111110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
const Perf = ({ text, p = 3, white, style }) => (
  <svg width={text.length * 6 * p - p} height={7 * p} style={{ position: 'absolute', ...style }}>
    {[...text].flatMap((ch, n) => [...DIG[+ch]].map((b, k) => (b === '1' ? <circle key={`${n}-${k}`} cx={n * 6 * p + (k % 5) * p + p / 2} cy={Math.floor(k / 5) * p + p / 2} r={p * 0.4} fill={white ? 'rgba(26,11,51,0.55)' : '#FFFFFF'} /> : null)))}
  </svg>
);
// The bank's stamp, as a bank does it now: a small foil patch. Its colours slide with the lean, as the cards' film does.
function Holo({ size = 36, lean, style }) {
  const at = useTransform([lean.y, lean.x], ([a, b]) => `50% 50%, ${within(50 + a * 5)}% ${within(50 + b * 6)}%`);
  return (
    <motion.div style={{ position: 'absolute', width: size, height: size, borderRadius: '26%', display: 'grid', placeItems: 'center', color: '#FFFFFF', backgroundImage: 'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.34) 0 0.6px, rgba(255,255,255,0) 0.6px 3.2px), linear-gradient(125deg, #f19ae6, #a98cf7, #7fb0fa, #79dbe4, #8fe3b6, #ecdc8a, #f3b08f, #f19ae6)', backgroundSize: '100% 100%, 320% 320%', backgroundPosition: at, boxShadow: 'inset 0 0 0 0.75px rgba(255,255,255,0.75), 0 1px 2px rgba(0,0,0,0.2)', ...style }}>
      <Mark width={size * 0.62} style={{ filter: 'drop-shadow(0 0.5px 0.6px rgba(70,20,130,0.45))' }} />
    </motion.div>
  );
}
// Each cut-out picture's size and where its object is in it (x0, y0, x1, y1 as parts of the picture), measured from the files.
const CUT = { bestie: [0.135, 0.397, 0.851, 0.744], busy: [0.15, 0.305, 0.832, 0.835], catch: [0.305, 0.304, 0.674, 0.835], glowup: [0.135, 0.317, 0.844, 0.824], interest: [0.207, 0.304, 0.774, 0.835], lucky: [0.257, 0.304, 0.722, 0.835], milestone: [0.167, 0.305, 0.814, 0.835], quick: [0.243, 0.305, 0.737, 0.835], regular: [0.159, 0.304, 0.821, 0.835], slab: [0.225, 0.306, 0.755, 0.835], streak: [0.136, 0.403, 0.845, 0.738], vibe: [0.194, 0.304, 0.785, 0.835] };
const RATIO = 1488 / 1104; // every cut-out is 1104 x 1488
// The glass object, fitted into a box of the page and ringed by the fine lines. As on the cards: it slides a little with the
// lean and the film is on the object only, masked by the picture.
function Glass({ id, box, lean, line, lineUp }) {
  const [x0, y0, x1, y1] = CUT[id] || CUT.busy; const w = Math.min(box.w / (x1 - x0), box.h / ((y1 - y0) * RATIO)); const h = w * RATIO;
  const left = box.x + (box.w - (x1 - x0) * w) / 2 - x0 * w; const top = box.y + (box.h - (y1 - y0) * h) / 2 - y0 * h; const pic = `${CARD_SETS.cut.dir}/${id}.webp`;
  const x = useTransform(lean.y, (a) => a * 0.25); const y = useTransform(lean.x, (b) => -b * 0.25);
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 2.2)}% ${within(50 + b * 3)}%`);
  const back = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 - a * 2)}% ${within(50 - b * 3)}%`);
  const up = useTransform([lean.y, lean.x], ([a, b]) => Math.min(0.62, 0.39 + (Math.abs(a) + Math.abs(b)) * 0.013));
  const mask = { WebkitMaskImage: `url(${pic})`, maskImage: `url(${pic})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' };
  return (
    <>
      <Rosette size={box.h * 1.5} cx={box.x + box.w / 2} cy={box.y + box.h / 2} color={line} opacity={lineUp} />
      <motion.div style={{ position: 'absolute', left, top, width: w, height: h, x, y }}>
        <img src={pic} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%' }} />
        <motion.div style={{ ...IRIS, ...mask, opacity: up, backgroundPosition: at }} />
        <motion.div style={{ ...IRIS_LIGHT, ...mask, backgroundPosition: back }} />
      </motion.div>
    </>
  );
}
// What a page says, the same on every page that says anything: one line and one line under it, set a little above the page's
// middle. His notes, 9 Dec, on the pages before this (a running head, the entry's name, a large token with its own caption, a
// three-column row): "too much text hierarchy going on, with multiple kinds of text", then "too much redundant data on the page.
// Figure out what's the most important thing, and we should just show that in a simple heading and subheading.. We don't need
// a year in slice on every single page. We don't need redundant stuff". So nothing is said twice and nothing else is printed:
// no running head, no name under the object, no table. The heading is the entry's line (Header/H1, the card's own line); the
// subheading is its stat, which already carries the user's own thing: the number, the friend's name, the brand.
// What is personal and not words comes into the subheading itself: an entry that names brands (card.logos, wrap.js) shows
// their official logos, small, before the stat ("a brand logo that might come somewhere in it"); a brand the proto has no
// logo for shows nothing extra, since the stat names it.
const Words = ({ head, sub, logos = [] }) => (
  <div style={{ position: 'absolute', left: 24, right: 24, top: 0, bottom: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
    <p style={T.h1}>{head}</p>
    <p style={{ ...T.body, marginTop: 8, display: 'flex', alignItems: 'center' }}>
      {logos.filter((l) => l.logo).slice(0, 3).map((l, k) => <img key={l.name} src={l.logo} alt={l.name} draggable={false} style={{ flex: 'none', width: 24, height: 24, borderRadius: 12, objectFit: 'cover', marginLeft: k ? -6 : 0, boxShadow: '0 0 0 1.5px #FFFFFF', position: 'relative', zIndex: 3 - k }} />)}
      <span style={{ opacity: 0.7, marginLeft: logos.some((l) => l.logo) ? 8 : 0 }}>{sub}</span>
    </p>
  </div>
);

// The light on a page, which moves as the book leans (his note, 9 Dec: "There is no tilt motion action going on"). A colour page
// wears the upright passbook's own foil (Foil, PassbookPage.jsx). On a white page that film cannot show (it is laid on in
// overlay, and white stays white), so a white page is pearly instead: the foil's colours, very thin, sliding the same way.
// A board is not foil: one soft band of light crosses it, as on the upright passbook's covers.
const PEARL = 'linear-gradient(125deg, rgba(217,79,196,0.2), rgba(138,92,240,0.14) 22%, rgba(74,134,240,0.14) 42%, rgba(53,194,207,0.14) 60%, rgba(216,194,74,0.12) 78%, rgba(232,136,79,0.2))';
function Light({ lean, white }) {
  const at = useTransform([lean.y, lean.x], ([a, b]) => `${within(50 + a * 5)}% ${within(50 + b * 6)}%`);
  return white ? <motion.div style={{ ...fill, background: PEARL, backgroundSize: '260% 260%', backgroundPosition: at }} /> : <Foil lean={lean} />;
}
function Sheen({ lean }) {
  const x = useTransform([lean.y, lean.x], ([a, b]) => `${(a * 3 + b * 1.2).toFixed(2)}%`);
  return <motion.div style={{ position: 'absolute', top: '-20%', bottom: '-20%', left: '10%', width: '80%', skewX: -12, x, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.16) 50%, rgba(255,255,255,0))', pointerEvents: 'none' }} />;
}

// An entry's top page: its object, ringed by the fine lines, and its number punched top right. No words.
const Top = ({ c, no, lean, white }) => {
  const g = CARD_SETS.cut.ground[c.id];
  return (
    <div style={white ? { ...face(true), background: `radial-gradient(58% 70% at 50% 50%, ${g}3d 0%, ${g}00 72%), #FFFFFF` } : face(false, g)}>
      <Light lean={lean} white={white} />
      <Perf text={no} white={white} style={{ right: 24, top: 20 }} />
      <Glass id={c.id} box={{ x: 80, y: 30, w: 210, h: 212 }} lean={lean} line={white ? g : '#FFFFFF'} lineUp={white ? 0.3 : 0.2} />
    </div>
  );
};
// Its bottom page, two ways (debug panel, Passbook vertical: bottom page), because his notes of 9 Dec pull both ways: the page
// with a large personal thing was "clean" but had "too much white space" and "too much redundant data"; the page with only a
// heading and a subheading was "way, way too simple".
// Put the two side by side as a switch, he picked the first ("Heading and subheading"), so it is the default.
//   simple    (the default) the line and the stat (Words): nothing else
//   personal  the line, and at the foot the one thing of the user's own that the entry is about, large, with one
//             line under it. Which thing is read off the entry's own data (wrap.js), so any user's entry fills it:
//               logos  the entry names brands (card.logos): their official logos, in circles; a brand with no logo shows its initial
//               run    the streak: a dot a day (only the streak has a run of days)
//               big    every other entry: the user's own word or number, set large: the friend's name, the count, the amount
//             Nothing is said twice: the token is not one the line above already says (the date in "14 March woke up and chose
//             you" gives way to the number), and the line under it drops the token ("86 payments", under "Rahul").
const personal = (c) => {
  if (c.logos.length) return { kind: 'logos', caption: c.stat };
  if (c.id === 'streak') return { kind: 'run', days: parseInt(c.stat, 10) || 0, caption: [c.stat, c.more].filter(Boolean).join(', ') };
  const own = c.hero[0] && c.hero[0].length <= 14 && !c.say.includes(c.hero[0]) ? c.hero[0] : c.short[0]; // the hero's first part when it is the user's own thing (a name, a number) and not a sentence, nor already in the line; else the number
  const caption = c.stat.startsWith(own) ? c.stat.slice(own.length).trim() : c.stat.endsWith(own) ? c.stat.slice(0, -own.length).replace(/\s+(to|at|on|from|in|of)\s*$/, '').trim() : own === c.short[0] ? c.short[1] : c.stat;
  return { kind: 'big', token: own, caption };
};
// The personal thing is sized to fill the page under the line. The token's size by its length: 80/88, then Display/Medium,
// Display/Small and Header/H1. (80/88 continues the display scale's step; the DLS has a Display/Large whose size is not in the
// skill's notes, so it wants checking against the library.)
const BIG = [[5, 80, 88], [7, 64, 72], [9, 48, 56], [99, 32, 40]];
const DOT = [[16, 16, 6], [48, 14, 6], [100, 10, 6], [9999, 8, 5]]; // a run's dots by how many days: up to n days, a dot this wide, this far apart
const Bottom = ({ c, lean, white, rich }) => {
  const g = CARD_SETS.cut.ground[c.id];
  if (!rich) return <div style={face(white, g, true)}><Light lean={lean} white={white} /><Words head={c.say} sub={c.stat} logos={c.logos} /></div>;
  const own = personal(c); const ink = white ? g : '#FFFFFF'; // on a white page the personal thing is in the entry's colour, which ties it to the page above
  const [, size, line] = BIG.find(([n]) => (own.token || '').length <= n); const [, dot, gap] = DOT.find(([n]) => (own.days || 0) <= n);
  const disc = c.logos.length === 1 ? 96 : c.logos.length <= 3 ? 72 : 64; // one brand's logo is large; several share the row
  return (
    <div style={face(white, g, true)}>
      <Light lean={lean} white={white} />
      <p style={{ position: 'absolute', left: 24, right: 24, top: 24, ...T.h2 }}>{c.say}</p>
      <div style={{ position: 'absolute', left: 24, right: 24, bottom: 22 }}>
        {own.kind === 'big' && <p style={{ margin: 0, fontWeight: 500, fontSize: size, lineHeight: `${line}px`, letterSpacing: size > 32 ? `${-size / 100}px` : 0, color: ink, whiteSpace: 'nowrap' }}>{own.token}</p>}
        {own.kind === 'logos' && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            {c.logos.slice(0, 4).map((l) => (
              <span key={l.name} style={{ width: disc, height: disc, borderRadius: disc / 2, overflow: 'hidden', display: 'grid', placeItems: 'center', background: '#FFFFFF', boxShadow: white ? 'inset 0 0 0 1px rgba(26,11,51,0.1)' : undefined, color: g, ...T.h2 }}>
                {l.logo ? <img src={l.logo} alt={l.name} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : l.name[0]}
              </span>
            ))}
          </div>
        )}
        {own.kind === 'run' && <div style={{ display: 'flex', flexWrap: 'wrap', gap, marginBottom: 12 }}>{Array.from({ length: Math.min(own.days, 125) }, (_, k) => <i key={k} style={{ width: dot, height: dot, borderRadius: dot / 2, background: ink }} />)}</div>} {/* 125 small dots is five rows; a longer run stops there */}
        <p style={{ ...T.body, opacity: 0.7 }}>{own.caption}</p>
      </div>
    </div>
  );
};
// Inside the front board: whose book it is, and (once) which book. The name is a sample: the user records carry none.
const HOLDER = 'Aditi Rao';
const Holder = ({ lean }) => <div style={face(true)}><Light lean={lean} white /><Holo size={44} lean={lean} style={{ right: 24, top: 24 }} /><Words head={HOLDER} sub="Year in slice 2026" /></div>;
// The first page: the statement begins.
const Intro = ({ count, lean }) => <div style={face(false, V500)}><Light lean={lean} /><Words head="Your year, on the record." sub={`${count} entries, 1 Jan to 30 Nov 2026`} /></div>;
// The last opening: a term, as a real one prints inside its back cover, and the book's last line. The words are a first go.
const Terms = ({ lean }) => <div style={face(true)}><Light lean={lean} white /><Words head="Not transferable." sub="Bragging rights are." /></div>;
const Last = ({ count, lean }) => <div style={face(false, V500)}><Light lean={lean} /><Words head="That's all, folks." sub={`${count} entries. One good year. See you in 2027.`} /></div>;
// The boards' outsides: the material, and white foil on it. The spine runs along the top of the front and the foot of the back.
const foil = { filter: 'drop-shadow(0 0.6px 0 rgba(255,255,255,0.18)) drop-shadow(0 -0.5px 0 rgba(0,0,0,0.35))' };
const Material = () => <img src={COVER.art} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%', objectFit: 'cover' }} />;
const Cover = ({ lean }) => (
  <div style={{ ...fill, background: COVER.board, color: '#FFFFFF' }}>
    <Material />
    <Sheen lean={lean} />
    <div style={{ ...fill, ...foil }}>
      <Mark width={64} style={{ position: 'absolute', left: 24, top: 30 }} />
      <p style={{ position: 'absolute', left: 24, bottom: 46, margin: 0, fontWeight: 500, fontSize: 40, lineHeight: '48px', letterSpacing: '-0.4px' }}>Passbook</p>
      <p style={{ position: 'absolute', left: 24, bottom: 24, ...T.cap, opacity: 0.9 }}>Year in slice 2026</p>
    </div>
  </div>
);
const Back = ({ lean }) => <div style={{ ...fill, background: COVER.board, color: '#FFFFFF' }}><Material /><Sheen lean={lean} /><div style={{ ...fill, display: 'grid', placeItems: 'center', ...foil }}><Mark width={64} /></div></div>;

export { Back, Bottom, COVER, Cover, FONT, H, Holder, Intro, Last, Side, Terms, Top, W, fill };

if (import.meta.env.DEV) { // the check: every digit has its 35 holes' worth of pattern, and every card has a measured cut-out
  const ids = Object.values(USERS).flatMap(deal).map((c) => c.id);
  console.assert(DIG.every((d) => d.length === 35) && ids.every((id) => CUT[id]), 'PassbookVerticalGame: DIG or CUT', ids.filter((id) => !CUT[id]));
}
