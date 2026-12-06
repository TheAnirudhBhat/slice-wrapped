// What the recap games share: slice's bottom sheet, and the ending the town and the quiz both land on.
// Shared file: change it with small edits, and tell the other games' owners when you do.
import React from 'react';
import { PAGE_BG, TEXT_PRIMARY, TEXT_SECONDARY, V_100, V_500, WHITE } from '../../tokens.js';
import { EARNED } from './data.js';

const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const text = (size, line, weight = 400, color = TEXT_PRIMARY) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const h3 = { ...text(20, 24, 500), letterSpacing: '0.4px' }; // DLS H3: sheet titles
const body = text(16, 24, 400, TEXT_SECONDARY);
const button = { ...NO_SELECT, ...text(16, 24, 500, WHITE), width: '100%', padding: '12px 24px', flexShrink: 0, border: 'none', borderRadius: 100, background: V_500, letterSpacing: '0.32px', cursor: 'pointer' };
const link = { ...NO_SELECT, ...text(16, 24, 500, V_500), height: 48, flexShrink: 0, background: 'transparent', border: 'none', letterSpacing: '0.32px', cursor: 'pointer' };

// The standard slice bottom sheet: fixed to the bottom edge, 16px top corners, 24px padding, a 30% scrim
// that dismisses on tap (when onScrim is given). One primary button; an escape, if any, is a text link under it.
export function Sheet({ onScrim, children }) {
  return (
    <div onClick={onScrim} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'flex-end' }}>
      <style>{'@keyframes sheet-up{from{transform:translateY(100%)}}.sheet-up{animation:sheet-up 280ms cubic-bezier(0.22,1,0.36,1) both}@media (prefers-reduced-motion:reduce){.sheet-up{animation:none}}'}</style>
      <div onClick={(e) => e.stopPropagation()} className="sheet-up" style={{ width: '100%', background: PAGE_BG, borderRadius: '16px 16px 0 0', padding: '24px 24px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>{children}</div>
    </div>
  );
}

// What slice paid you this year, and what slice S would have added.
// onDismiss: a tap on the scrim closes it. linkLabel: an optional text link under the button.
export function EarnedSheet({ linkLabel, onNext, onDismiss }) {
  return (
    <Sheet onScrim={onDismiss}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={h3}>{EARNED.label}</p>
        <p style={{ ...text(56, 64, 500), letterSpacing: '-0.02em' }}>{EARNED.total}</p>
        <p style={body}>{EARNED.line}</p>
      </div>
      <div style={{ background: V_100, borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={{ ...text(12, 16, 500, V_500), letterSpacing: '0.24px' }}>With slice S</p>
        <p style={text(20, 28, 500)}>{EARNED.more} more</p>
        <p style={text(14, 20, 400, TEXT_SECONDARY)}>{EARNED.moreLine}</p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <button type="button" style={button} onClick={onNext}>Check out slice S</button>
        {linkLabel && <button type="button" style={link} onClick={onNext}>{linkLabel}</button>}
      </div>
    </Sheet>
  );
}
