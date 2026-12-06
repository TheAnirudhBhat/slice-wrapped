// slice recap 2026, the quiz. Guess your own year, one question at a time.
// Two kinds of page, on purpose:
//   • the question is the AI banker's question screen (aibanker-design, PitchQuestions.tsx; Figma Onboarding 670:4594):
//     one row of chrome with a progress bar that fills, an H1 question, white select rows. Each new question pushes in.
//   • the insight, right after a guess, is one of the approved slice wrapped cards (QuizInsights.jsx, from Figma):
//     full-bleed, a Rubik Black number, slice's own art. That page carries all the delight.
// The cross sits in the same place on both. A plain page shows the progress bar beside it; a card shows story segments above it.
// Flow: start → a question, then its insight, for each stop → score → what slice paid you.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppBar } from '../../components/AppBar.jsx';
import { V_500, WHITE } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';
import { InsightCard, ScoreCard, isLight } from './QuizInsights.jsx';

const OUT = [0.22, 1, 0.36, 1]; // slice's default ease; the AI banker's push uses it at 380ms
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
// The plain pages are light, like the cards' light variant, whatever the theme: the values are written out.
const INK = 'rgba(0,0,0,0.9)'; const INK_3 = 'rgba(0,0,0,0.5)';
const GREEN = '#00A63E'; const GREEN_50 = '#E0F4E8'; const RED = '#CE1D26'; const RED_50 = '#F9E4E5';
const text = (size, line, weight = 400, color = INK) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const h1 = { ...text(32, 40, 500), textWrap: 'balance' }; // DLS H1, as the AI banker's question
// The AI banker's select row: a white card, 52 high, 12 radius, 1.5px subtle outline, the card shadow, Body small label.
// There a pick turns Valentino; here it says how the guess went: the right row Positive, a wrong pick Negative, the rest step back.
const row = { ...NO_SELECT, ...text(14, 20), boxSizing: 'border-box', width: '100%', minHeight: 52, padding: '0 16px', display: 'flex', alignItems: 'center', textAlign: 'left', letterSpacing: '0.28px', borderRadius: 12, background: WHITE, border: '1.5px solid rgba(0,0,0,0.05)', boxShadow: '0px 2px 32px 0px rgba(0,0,0,0.05)', cursor: 'pointer' };
const answer = { idle: row, dim: { ...row, opacity: 0.5 }, right: { ...row, color: GREEN, borderColor: GREEN, background: GREEN_50 }, wrong: { ...row, color: RED, borderColor: RED, background: RED_50 } };
// DLS Primary button: 48 high, a full pill, 16/24 Medium
const primary = { ...NO_SELECT, ...text(16, 24, 500, WHITE), width: '100%', height: 48, flexShrink: 0, border: 'none', borderRadius: 100, background: V_500, letterSpacing: '0.32px', cursor: 'pointer' };
const CSS = '.quiz-press{transition:opacity 0.16s,background-color 0.16s,border-color 0.16s,color 0.16s}.quiz-press:not(:disabled):active{opacity:0.7}';
// a plain page sits under the 64px chrome row, with 24 at the sides
const plain = { position: 'absolute', inset: 0, background: WHITE, display: 'flex', flexDirection: 'column', padding: 'calc(var(--status-reserve, 54px) + 64px) 24px 24px' };
// how pages arrive and leave: a question pushes in from the right, as in the AI banker; the cards fade, and bring their own entrance
const push = { initial: { x: '100%' }, animate: { x: 0, transition: { duration: 0.38, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.2 } } };
const leave = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3 } }, exit: { x: '-100%', transition: { duration: 0.38, ease: OUT } } };
const fade = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.2 } } };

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
    setTimeout(() => setQ((v) => ({ ...v, shown: true })), 700); // a beat to see right and wrong on the rows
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
  const card = insight || ended;
  const dark = ended || (insight && !isLight(stop));
  useEffect(() => {
    const ask = (detail) => window.dispatchEvent(new CustomEvent('status-surface', { detail }));
    ask(dark ? 'dark' : null);
    return () => ask(null);
  }, [dark]);
  const ink = dark ? WHITE : INK;
  return (
    <MotionConfig reducedMotion="user">
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: WHITE }}>
        <style>{CSS}</style>
        <AnimatePresence initial={false}>
          <motion.div key={view} {...(phase === 'start' ? leave : card ? fade : push)} style={{ position: 'absolute', inset: 0 }}>
            {/* the intro: a title and a line a little above the middle, the button at the bottom */}
            {phase === 'start' && (
              <div style={plain}>
                <div style={{ flex: '0 0 22%' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 32 }}>
                  <h1 style={h1}>How well do you know your 2026?</h1>
                  <p style={text(16, 24, 400, INK_3)}>{n} questions about your year. One guess each.</p>
                </div>
                <div style={{ flex: 1 }} />
                <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('play')}>Start</button>
              </div>
            )}
            {/* the question: 32 under the chrome, then 44 to the first row, the same on every question */}
            {playing && !q.shown && (
              <div style={{ ...plain, paddingTop: 'calc(var(--status-reserve, 54px) + 96px)' }}>
                <h1 style={h1}>{stop.ask}</h1>
                <div style={{ marginTop: 44, display: 'flex', flexDirection: 'column', gap: 16 }}>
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

        {/* The chrome stays put while pages move under it. The cross is the standard app bar's, in one place throughout.
            A plain page has the AI banker's progress bar beside it, filling as you go; a card has the Figma cards' story
            segments above it and the verdict at the far end. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, pointerEvents: 'none' }}>
          <div style={{ height: 'var(--status-reserve, 54px)' }} />
          {insight && (
            <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ position: 'absolute', left: 16, right: 16, top: 'calc(var(--status-reserve, 54px) + 2px)', display: 'flex', gap: 4 }}>
              {Array.from({ length: n }, (_, k) => <span key={k} style={{ flex: 1, height: 3, borderRadius: 2, background: ink, opacity: k <= q.i ? (dark ? 1 : 0.9) : (dark ? 0.25 : 0.15) }} />)}
            </div>
          )}
          <div style={{ pointerEvents: 'auto', position: 'relative' }}>
            <AppBar
              variant="standard"
              onBack={onClose}
              leading={<span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: ink, transition: 'background-color 0.3s', WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>}
              title={card ? null : (
                <div role="img" aria-label={playing ? `Question ${q.i + 1} of ${n}` : 'Not started'} style={{ margin: '0 24px 0 12px', height: 4, borderRadius: 12, background: '#EAEBED', overflow: 'hidden' }}>
                  <div style={{ width: `${playing ? ((q.i + 1) / n) * 100 : 0}%`, height: '100%', borderRadius: 12, background: V_500, transition: 'width 340ms cubic-bezier(0.22,1,0.36,1)' }} />
                </div>
              )}
            />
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
