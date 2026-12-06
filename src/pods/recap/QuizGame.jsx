// slice recap 2026, the quiz. Guess your own year, one question at a time.
// Two kinds of page, on purpose:
//   • the question is as plain as it gets: a white page, the question, three Secondary buttons.
//   • the insight, right after a guess, is one of the approved slice wrapped cards (QuizInsights.jsx, from Figma):
//     full-bleed, a Rubik Black number, slice's own art. That page carries all the delight.
// The chrome is the same on both, as on the Figma cards: story segments along the top and the app bar's cross.
// Flow: start → a question, then its insight, for each stop → score → what slice paid you.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppBar } from '../../components/AppBar.jsx';
import { V_500, POSITIVE, POSITIVE_50, NEGATIVE, NEGATIVE_50, WHITE } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';
import { InsightCard, ScoreCard, isLight } from './QuizInsights.jsx';

const OUT = [0.22, 1, 0.36, 1]; // slice's default ease
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
// The plain pages are light, like the cards' light variant, whatever the theme: the values are written out.
const INK = 'rgba(0,0,0,0.9)'; const INK_SOFT = 'rgba(0,0,0,0.62)';
const text = (size, line, weight = 400, color = INK) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const label = text(16, 21, 500, INK_SOFT); // the cards' label: Rubik Medium 16
const h2 = { ...text(24, 32, 500), letterSpacing: '0.48px', textWrap: 'balance' }; // DLS H2
// DLS buttons, Regular: 48 high, 12/24 padding, a full pill, 16/24 Medium. Pressed dims to 70% (.quiz-press); nothing moves.
const button = { ...NO_SELECT, ...text(16, 24, 500, WHITE), boxSizing: 'border-box', width: '100%', height: 48, padding: '12px 24px', flexShrink: 0, border: '1px solid transparent', borderRadius: 100, background: 'transparent', letterSpacing: '0.32px', cursor: 'pointer' };
const primary = { ...button, background: V_500 };
const secondary = { ...button, color: V_500, borderColor: 'rgba(0,0,0,0.2)' };
// an answer is a Secondary button; after a guess the right one goes Positive, a wrong pick Negative, the rest step back
const answer = { idle: secondary, dim: { ...secondary, opacity: 0.5 }, right: { ...secondary, color: POSITIVE, borderColor: POSITIVE, background: POSITIVE_50 }, wrong: { ...secondary, color: NEGATIVE, borderColor: NEGATIVE, background: NEGATIVE_50 } };
const CSS = '.quiz-press{transition:opacity 0.16s,background-color 0.16s,border-color 0.16s,color 0.16s}.quiz-press:not(:disabled):active{opacity:0.7}';

export default function QuizGame({ onClose, opts }) {
  const ids = QUIZ_PICK[opts.count] || QUIZ_PICK[8];
  const n = ids.length;
  const [phase, setPhase] = useState('start'); // start → play → score → earned
  const [q, setQ] = useState({ i: 0, picked: null, shown: false, right: 0 }); // picked: an option's index. shown: its insight page is up
  const [copied, setCopied] = useState(false);
  const stop = STOPS[ids[q.i]];
  const say = (lines) => lines[opts.lang] ?? lines.genz;

  const pick = (choice) => {
    if (q.picked != null) return;
    setQ({ ...q, picked: choice, right: q.right + (choice === stop.answer ? 1 : 0) });
    setTimeout(() => setQ((v) => ({ ...v, shown: true })), 700); // a beat to see right and wrong on the buttons
  };
  const next = () => { if (q.i + 1 < n) setQ({ ...q, i: q.i + 1, picked: null, shown: false }); else setPhase('score'); };
  const share = () => {
    const words = `I called ${q.right} of ${n} about my own 2026. slice recap 2026`;
    if (navigator.share) navigator.share({ text: words }).catch(() => {});
    else navigator.clipboard?.writeText(words).then(() => setCopied(true), () => {});
  };
  const advance = useRef(null); // what Enter does right now
  advance.current = phase === 'play' && q.shown ? next : null;
  useEffect(() => {
    const down = (e) => { if (e.key === 'Escape') onClose(); else if (e.key === 'Enter' && !e.target.closest?.('button')) advance.current?.(); };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [onClose]);

  const playing = phase === 'play'; const ended = phase === 'score' || phase === 'earned';
  const insight = playing && q.shown;
  const won = q.picked === stop.answer;
  const line = q.right >= n * 0.75 ? 'You know yourself. Slightly scary.' : q.right >= n * 0.4 ? 'Not bad. A few surprises in there.' : 'Who even are you?';
  const view = phase === 'start' ? 'start' : ended ? 'score' : `${stop.id}-${insight ? 'insight' : 'ask'}`;
  // the chrome's ink follows the page under it; a dark card also asks the app for light status-bar icons (App.jsx listens)
  const dark = ended || (insight && !isLight(stop));
  useEffect(() => {
    const ask = (detail) => window.dispatchEvent(new CustomEvent('status-surface', { detail }));
    ask(dark ? 'dark' : null);
    return () => ask(null);
  }, [dark]);
  const ink = dark ? WHITE : INK;
  const swap = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.14 } } };
  const plain = { position: 'absolute', inset: 0, background: WHITE, display: 'flex', flexDirection: 'column', padding: 'calc(var(--status-reserve, 54px) + 64px) 24px 32px' };
  return (
    <MotionConfig reducedMotion="user">
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: WHITE }}>
        <style>{CSS}</style>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} {...swap} style={{ position: 'absolute', inset: 0 }}>
            {phase === 'start' && (
              <div style={plain}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
                  <p style={label}>slice recap 2026</p>
                  <h1 style={{ ...text(48, 44, 900), letterSpacing: '-0.04em', textWrap: 'balance' }}>How well do you know your 2026?</h1>
                  <p style={{ ...text(15, 20, 400, INK_SOFT), marginTop: 4 }}>{n} questions about your year. One guess each.</p>
                </div>
                <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('play')}>Start</button>
              </div>
            )}
            {/* the question: as plain as it gets */}
            {playing && !q.shown && (
              <div style={{ ...plain, gap: 8, paddingTop: 'calc(var(--status-reserve, 54px) + 80px)' }}>
                <p style={label}>Question {q.i + 1} of {n}</p>
                <h1 style={h2}>{stop.ask}</h1>
                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {stop.options.map((option, k) => {
                    const state = q.picked == null ? 'idle' : k === stop.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
                    return <button key={option} type="button" disabled={q.picked != null} onClick={() => pick(k)} className="quiz-press" style={answer[state]}>{option}</button>;
                  })}
                </div>
              </div>
            )}
            {insight && <InsightCard stop={stop} lang={opts.lang} pill={q.i + 1 < n ? 'Next' : 'See score'} onNext={next} />}
            {ended && <ScoreCard right={q.right} n={n} line={line} shareLabel={copied ? 'Copied' : 'Share'} onShare={share} onMore={() => setPhase('earned')} />}
          </motion.div>
        </AnimatePresence>

        {/* The chrome, as on the Figma cards: story segments just under the status bar, then the standard app bar with a cross.
            On an insight the verdict sits at the far end of the bar. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, pointerEvents: 'none' }}>
          <div style={{ height: 'var(--status-reserve, 54px)' }} />
          {playing && (
            <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ position: 'absolute', left: 16, right: 16, top: 'calc(var(--status-reserve, 54px) + 2px)', display: 'flex', gap: 4 }}>
              {Array.from({ length: n }, (_, k) => <span key={k} style={{ flex: 1, height: 3, borderRadius: 2, background: ink, opacity: k <= q.i ? (dark ? 1 : 0.9) : (dark ? 0.25 : 0.15), transition: 'opacity 0.3s, background-color 0.3s' }} />)}
            </div>
          )}
          <div style={{ pointerEvents: 'auto', position: 'relative' }}>
            <AppBar variant="standard" title={null} onBack={onClose} leading={<span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: ink, transition: 'background-color 0.3s', WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>} />
            <AnimatePresence>
              {insight && <motion.span key={stop.id} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3, delay: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} style={{ ...text(12, 16, 500, ink), position: 'absolute', right: 24, top: 20, padding: '4px 10px', borderRadius: 100, background: dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.06)', letterSpacing: '0.24px' }}>{say(VERDICT[won ? 'right' : 'wrong'])}</motion.span>}
            </AnimatePresence>
          </div>
        </div>
        {phase === 'earned' && <div style={{ position: 'absolute', inset: 0, zIndex: 30 }}><EarnedSheet onNext={onClose} onDismiss={() => setPhase('score')} /></div>}
      </div>
    </MotionConfig>
  );
}
