// Club L0 (Figma Credit-score Rr85yxcGta797PZ0jGcjSS 4346:71537, "Club · no slice S").
// Kept here for later, not wired: the kit's pager still shows Explore. To use it, point
// AppBase's `explore` page at this file (projects/credit-ai-coach does) and pass
// `onCibil` / `onUnlock` from the project. Assets: public/assets/club/.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppBar, usePageScroll } from '../../components/AppBar.jsx';
import BottomFade from '../../components/BottomFade.jsx';
import { useL1 } from '../../components/L1Stack.jsx';
import { OUTLINE_SUBTLE, SLATE_10, TEXT_PRIMARY, TEXT_SECONDARY, TEXT_TERTIARY, WHITE } from '../../tokens.js';

const A = '/assets/club';
const FONT = 'Rubik, sans-serif';
const T = {
  small: { fontFamily: FONT, fontSize: 14, lineHeight: '20px', letterSpacing: '0.28px', fontWeight: 400 },
  caption: { fontFamily: FONT, fontSize: 12, lineHeight: '16px', letterSpacing: '0.24px', fontWeight: 400 },
  captionM: { fontFamily: FONT, fontSize: 12, lineHeight: '16px', letterSpacing: '0.24px', fontWeight: 500 },
  displayS: { fontFamily: FONT, fontSize: 48, lineHeight: '56px', letterSpacing: '-0.48px', fontWeight: 500 },
};

// Single-colour glyph from an exported SVG (fill-opacity stripped), tinted by `color`.
function Glyph({ src, w, h = w, color }) {
  const m = `url(${src}) center / contain no-repeat`;
  return <span aria-hidden="true" style={{ display: 'inline-block', flexShrink: 0, width: w, height: h, background: color, WebkitMask: m, mask: m }} />;
}

// The line under Unlock slice S rolls through what slice S gets you, every 2.6s.
const PERKS = ['upto 15% cashback on travel', 'Zero forex with VISA card', 'Earn 120% repo rate interest'];
const PERK_TEXT = { ...T.captionM, whiteSpace: 'nowrap', color: 'transparent', backgroundImage: 'linear-gradient(90deg, #C800FF 0%, #7E21FF 99.3%)', WebkitBackgroundClip: 'text', backgroundClip: 'text' };

function PerkRoll() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % PERKS.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ position: 'relative', height: 16, overflow: 'hidden', display: 'grid' }}>
      {PERKS.map((p) => <div key={p} aria-hidden="true" style={{ ...PERK_TEXT, gridArea: '1 / 1', visibility: 'hidden' }}>{p}</div>)}
      <AnimatePresence initial={false}>
        <motion.div
          key={PERKS[i]}
          initial={{ transform: 'translateY(100%)', opacity: 0 }}
          animate={{ transform: 'translateY(0%)', opacity: 1 }}
          exit={{ transform: 'translateY(-100%)', opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          style={{ ...PERK_TEXT, position: 'absolute', left: 0, right: 0, top: 0, willChange: 'transform, opacity' }}
        >
          {PERKS[i]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const TILES = [
  ['Flights', 'ic_flight'], ['Hotels', 'ic_hotel'], ['Bills', 'ic_bills'], ['Recharges', 'ic_recharge'],
  ['Spends', 'ic_spends'], ['fire', 'ic_fire'], ['CIBIL', 'ic_cibil'], ['Autopay', 'ic_autopay'],
];
// Figma's tile fill: a 24% radial glow from above the top edge
const TILE_BG = 'radial-gradient(61.125px 61.125px at 29px -14px, rgba(246,249,252,0.24) 0%, rgba(200,201,203,0.12) 50%, rgba(153,153,153,0) 100%)';

function Tile({ label, icon, onClick }) {
  const body = (
    <>
      <span style={{ boxSizing: 'border-box', width: 58, height: 58, padding: 16, borderRadius: 16, border: `1px solid ${OUTLINE_SUBTLE}`, background: TILE_BG, display: 'flex' }}>
        <Glyph src={`${A}/${icon}.svg`} w={24} color={TEXT_SECONDARY} />
      </span>
      <span style={{ ...T.caption, color: TEXT_SECONDARY, textAlign: 'center' }}>{label}</span>
      {label === 'Bills' && <BillsDue />}
    </>
  );
  const box = { position: 'relative', width: 62, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 };
  if (!onClick) return <div style={box}>{body}</div>;
  return (
    <button type="button" onClick={onClick} style={{ ...box, border: 'none', background: 'none', padding: 0, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
      {body}
    </button>
  );
}

// "2 bills due" on the Bills tile: reverse (black) pill with a light streak across it
function BillsDue() {
  return (
    <span style={{ position: 'absolute', left: 0, top: 46, width: 62, boxSizing: 'border-box', padding: '0 4px', borderRadius: 150, overflow: 'hidden', background: '#000000', border: `1px solid ${OUTLINE_SUBTLE}`, display: 'flex', justifyContent: 'center' }}>
      <span style={{ fontFamily: FONT, fontSize: 8, lineHeight: '12px', letterSpacing: '0.32px', textTransform: 'uppercase', color: WHITE, whiteSpace: 'nowrap' }}>2 Bills due</span>
      <span aria-hidden="true" style={{ position: 'absolute', left: 14.6, top: -5.3, width: 5.177, height: 23.8, background: 'rgba(255,255,255,0.4)', transform: 'rotate(30deg)' }} />
    </span>
  );
}

export default function ClubL0({ onScrollChange, onCibil, onUnlock }) {
  const scrollRef = useRef(null);
  const scrolled = usePageScroll(scrollRef);
  const { push } = useL1();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onScrollChange?.(scrolled); }, [scrolled]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div ref={scrollRef} style={{ width: '100%', height: '100%', overflowY: 'auto', overflowX: 'hidden', overscrollBehaviorY: 'none', touchAction: 'pan-y', fontFamily: FONT, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          scroll={scrolled}
          variant="l0"
          title="Club"
          avatar={<img src="/assets/avatar_only.webp" alt="profile" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
          onAvatarTap={() => push('profile')}
        />

        {/* monies balance, then Unlock slice S with the mascot peeking over its edge. It fills
            the height between the app bar and the offer pill and sits centred in it. */}
        <div style={{ flex: '1 0 auto', padding: '24px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <span style={{ ...T.small, color: TEXT_TERTIARY }}>monies</span>
            <Glyph src={`${A}/chevron12.svg`} w={12} color={TEXT_TERTIARY} />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Glyph src={`${A}/rupee.svg`} w={20.8} h={36} color={TEXT_PRIMARY} />
            <span style={{ ...T.displayS, color: TEXT_PRIMARY }}>1,24,740</span>
          </div>
          <button
            type="button"
            onClick={onUnlock}
            aria-label="Unlock slice S"
            style={{ position: 'relative', marginTop: 32, width: 159.13, height: 48, padding: 0, border: 'none', background: 'none', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
          >
            {/* Figma layer order: the mascot sits behind the button, only its head shows above it */}
            <img src={`${A}/mascot.png`} alt="" width={43.74} height={57.63} style={{ position: 'absolute', left: 115.39, top: -19.21, display: 'block', pointerEvents: 'none' }} />
            <img src={`${A}/unlock.png`} alt="" width={159.13} height={48} style={{ position: 'relative', display: 'block' }} />
          </button>
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <img src={`${A}/shimmer.svg`} alt="" width={12} height={12} style={{ display: 'block' }} />
            </span>
            <PerkRoll />
          </div>
        </div>

        {/* S-tier offer, then the 4×2 grid, held just above the nav (Figma: 12 above its
            120 frame; the kit's nav frame is 132) */}
        <div style={{ padding: '0 32px 132px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderRadius: 100, background: SLATE_10, border: `1px solid ${OUTLINE_SUBTLE}` }}>
            <span style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <img src={`${A}/ic_flight20.svg`} alt="" width={19} height={20} style={{ display: 'block' }} />
            </span>
            <span style={{ ...T.caption, color: TEXT_SECONDARY }}>₹1,000 off on your first flight with S-tier</span>
          </div>
          {[TILES.slice(0, 4), TILES.slice(4)].map((row) => (
            <div key={row[0][0]} style={{ display: 'flex', justifyContent: 'space-between' }}>
              {row.map(([label, icon]) => (
                <Tile key={label} label={label} icon={icon} onClick={label === 'CIBIL' ? onCibil : undefined} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <BottomFade color="var(--page-bg)" />
    </div>
  );
}
