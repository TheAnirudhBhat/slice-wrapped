import { useEffect, useState } from 'react';
import { isMuted, setMuted, subscribeMuted } from './sound.js';

// Mute for the intro music, sized like ShareAction in PackGame.jsx (48 box, 24 glyph, colour from the bar) so it sits beside it.
export default function MuteButton({ style }) {
  const [muted, set] = useState(isMuted);
  useEffect(() => subscribeMuted(set), []);
  return (
    <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute music' : 'Mute music'} aria-pressed={muted}
      style={{ userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none', width: 48, height: 48, padding: 12, background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', ...style }}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <path d="M4 9.5h3l4.5-4v13L7 14.5H4z" />
        {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
      </svg>
    </button>
  );
}
