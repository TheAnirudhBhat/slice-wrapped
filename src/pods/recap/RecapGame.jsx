// slice recap 2026. Opens from the "2026 Recap" pill on Pay home, as whichever game the debug panel has picked (Recap: game):
// the card pack, the passbook or the vertical passbook. The town and the quiz, which this file used to hold, are in
// archive/town-quiz (his note, 9 Dec: "remove town and quiz, from the proto.. archive it").
import React, { useEffect, useState } from 'react';
import PackGame from './PackGame.jsx';
import PassbookGame from './PassbookGame.jsx';
import PassbookVerticalGame from './PassbookVerticalGame.jsx';
import { loadSettings, subscribeSettings } from './data.js';

// The page slides in on the compositor, and mounting the card pack is main-thread work (about 60ms on a slow phone). Done in
// the same instant as the tap, that work held back the slide's first frame, so the page opened with a hitch. Two frames
// later the slide is already under way and does not feel it. His note, 8 Dec: "opening and closing of the page should be
// super smooth, seems jittery.. when i click on the recap pill for the first time".
function Later({ children }) {
  const [go, setGo] = useState(false);
  useEffect(() => { let b; const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setGo(true)); }); return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); }; }, []);
  return go ? children : null;
}

export default function RecapGame({ onClose }) {
  const [opts, setOpts] = useState(loadSettings);
  useEffect(() => subscribeSettings(setOpts), []);
  if (opts.game === 'book') return <Later><PassbookGame key="book" onClose={onClose} opts={opts} /></Later>;
  if (opts.game === 'vbook') return <Later><PassbookVerticalGame key="vbook" onClose={onClose} opts={opts} /></Later>;
  return <Later><PackGame key="pack" onClose={onClose} /></Later>;
}
