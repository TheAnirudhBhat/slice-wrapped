// slice recap 2026, the quiz. Guess your own year, one question at a time.
// Two kinds of page, on purpose:
//   • the question is as plain as a slice screen gets: app bar, progress bar, an H2, three Secondary buttons.
//   • the insight, right after a guess, is where the fun is. Each insight has its own small moving picture
//     (QuizInsights.jsx), its number counts up, and the line lands last. No two insight pages look alike.
// Start and score are the DLS confirmation recipe with the S guy. Every animation runs once.
// Flow: start → a question, then its insight, for each stop → score → what slice paid you.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { AppBar } from '../../components/AppBar.jsx';
import { PAGE_BG, TEXT_PRIMARY, TEXT_SECONDARY, TEXT_TERTIARY, V_500, V_100, V_50, POSITIVE, POSITIVE_50, NEGATIVE, NEGATIVE_50, WHITE } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';
import { InsightPicture, SHOWS_VALUE, UNIT } from './QuizInsights.jsx';

const OUT = [0.22, 1, 0.36, 1]; // slice's default ease
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
// DLS type
const text = (size, line, weight = 400, color = TEXT_PRIMARY) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const h2 = { ...text(24, 32, 500), letterSpacing: '0.48px', textWrap: 'balance' };
const h3 = { ...text(20, 28, 500), letterSpacing: '0.4px', textWrap: 'balance' };
const body = { ...text(16, 24, 400, TEXT_SECONDARY), textWrap: 'pretty' };
const buttonSmall = { ...text(14, 20, 500), letterSpacing: '0.28px' };
const display = { ...text(56, 64, 500), letterSpacing: '-0.56px', fontVariantNumeric: 'tabular-nums' };
const tag = (bg, ink) => ({ ...text(10, 12, 400, ink), letterSpacing: '0.4px', textTransform: 'uppercase', padding: '4px 8px', borderRadius: 100, background: bg }); // Tag, subtle
// DLS buttons, Regular: 48 high, 12/24 padding, a full pill, 16/24 Medium. Pressed dims to 70% (.quiz-press); nothing moves.
const button = { ...NO_SELECT, ...text(16, 24, 500, WHITE), boxSizing: 'border-box', width: '100%', height: 48, padding: '12px 24px', flexShrink: 0, border: '1px solid transparent', borderRadius: 100, background: 'transparent', letterSpacing: '0.32px', cursor: 'pointer' };
const primary = { ...button, background: V_500 };
const secondary = { ...button, color: V_500, borderColor: 'var(--outline-bold)' };
const tertiary = { ...button, color: V_500 };
// an answer is a Secondary button; after a guess the right one goes Positive, a wrong pick Negative, the rest step back
const answer = { idle: secondary, dim: { ...secondary, opacity: 0.5 }, right: { ...secondary, color: POSITIVE, borderColor: POSITIVE, background: POSITIVE_50 }, wrong: { ...secondary, color: NEGATIVE, borderColor: NEGATIVE, background: NEGATIVE_50 } };
const CSS = [
  '.quiz-press{transition:opacity 0.16s,background-color 0.16s,border-color 0.16s,color 0.16s}.quiz-press:not(:disabled):active{opacity:0.7}',
  // a right answer, or a good score: a small burst of paper, once
  '@keyframes quiz-burst{0%{opacity:0;transform:translate(0,0) scale(0.6)}15%,70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}.quiz-bit{position:absolute;left:50%;top:50%;width:7px;height:10px;border-radius:2px;opacity:0;animation:quiz-burst 0.9s cubic-bezier(0.22,1,0.36,1) both}',
  '@media (prefers-reduced-motion:reduce){.quiz-bit{animation:none}}',
].join('');
const BITS = [V_500, '#5E8EDB', '#3DBB6C', '#FF9F3D', '#DE45E1']; // slice's brand colour and its 400s
const Confetti = ({ far = 110 }) => BITS.concat(BITS, BITS).map((color, i) => {
  const a = (i / 15) * Math.PI * 2; const d = far + (i % 3) * 20;
  return <span key={i} className="quiz-bit" style={{ background: color, '--x': `${Math.round(Math.cos(a) * d)}px`, '--y': `${Math.round(Math.sin(a) * d * 0.8 - 16)}px`, '--r': `${i * 47}deg`, animationDelay: `${0.25 + (i % 4) * 0.03}s` }} />;
});

// the official close glyph (masked, the way Profile draws it)
const cross = <span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: TEXT_PRIMARY, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>;

// The S guy, on the start and score pages: one cell of the 4 × 2 sheet public/recap/quiz/stickers.png (its top row).
const FACES = ['think', 'cheer', 'shock', 'sideeye'];
const SGuy = ({ face, width }) => <span aria-hidden="true" style={{ display: 'block', width, aspectRatio: '384 / 432', backgroundImage: 'url(/recap/quiz/stickers.png)', backgroundSize: '400% 200%', backgroundPosition: `${(FACES.indexOf(face) * 100) / 3}% 0%` }} />;

// A number that counts up to its value as the insight opens ("₹6,940", "41 days").
function Count({ value, style }) {
  const reduce = useReducedMotion();
  const m = value.match(/^(\D*)([\d,]+)(.*)$/);
  const [k, setK] = useState(m && !reduce ? 0 : 1);
  useEffect(() => {
    if (!m || reduce) return undefined;
    let raf; const t0 = performance.now() + 200;
    const tick = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 1000)); setK(1 - (1 - p) ** 3); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the insight opens
  }, []);
  return <p style={style}>{m ? `${m[1]}${Math.round(Number(m[2].replace(/,/g, '')) * k).toLocaleString('en-IN')}${m[3]}` : value}</p>;
}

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
  const won = q.picked === stop.answer;
  const good = q.right >= n * 0.75;
  const score = good ? ['cheer', 'You know yourself. Slightly scary.'] : q.right >= n * 0.4 ? ['sideeye', 'Not bad. A few surprises in there.'] : ['shock', 'Who even are you?'];
  const view = phase === 'start' ? 'start' : ended ? 'score' : `${stop.id}-${q.shown ? 'insight' : 'ask'}`;
  const dock = phase === 'start' ? 'start' : ended ? 'score' : q.shown ? 'next' : null;
  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.14 } } };
  const rise = (delay) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT, delay } } }); // the insight lands in steps
  // start and score: the S guy on a V-100 circle, a title and a line, centred
  const hero = (face, title, line, burst) => (
    <>
      <div style={{ flex: 1, minHeight: 200, display: 'grid', placeItems: 'center' }}>
        <div style={{ position: 'relative', width: 192, height: 192, borderRadius: 96, background: V_100 }}>
          {burst && <Confetti />}
          <motion.span style={{ position: 'absolute', left: '50%', bottom: 14, x: '-50%' }} animate={{ y: burst ? [0, -10, 0] : 0 }} transition={{ duration: 0.5, ease: OUT, delay: 0.2 }}><SGuy face={face} width={168} /></motion.span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'center', paddingBottom: 8 }}>
        <h1 style={h2}>{title}</h1>
        <p style={body}>{line}</p>
      </div>
    </>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: PAGE_BG, display: 'flex', flexDirection: 'column' }}>
        <style>{CSS}</style>
        {/* The standard app bar, close variant: a cross and no title. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
        <div style={{ height: 'var(--status-reserve, 54px)', flexShrink: 0 }} />
        <AppBar variant="standard" title={null} leading={cross} onBack={onClose} />
        {/* DLS progress bar: 8 high, V-50 track, V-500 fill. It stays put through a question and its insight. */}
        {playing && (
          <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ height: 8, borderRadius: 100, background: V_50, margin: '0 24px', flexShrink: 0 }}>
            <motion.div initial={false} animate={{ width: `${((q.i + (q.shown ? 1 : 0.5)) / n) * 100}%` }} transition={{ duration: 0.4, ease: OUT }} style={{ height: '100%', minWidth: 8, borderRadius: 100, background: V_500 }} />
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '0 24px' }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view} {...swap} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              {phase === 'start' && hero('think', 'How well do you know your 2026?', `${n} questions about your year. One guess each.`)}

              {/* the question: as plain as it gets */}
              {playing && !q.shown && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 24 }}>
                  <p style={{ ...buttonSmall, color: TEXT_TERTIARY }}>Question {q.i + 1} of {n}</p>
                  <h1 style={h2}>{stop.ask}</h1>
                  <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {stop.options.map((option, k) => {
                      const state = q.picked == null ? 'idle' : k === stop.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
                      return <button key={option} type="button" disabled={q.picked != null} onClick={() => pick(k)} className="quiz-press" style={answer[state]}>{option}</button>;
                    })}
                  </div>
                </div>
              )}

              {/* the insight: its own picture, then the number, what it is, and the line */}
              {playing && q.shown && (
                <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: 24, paddingBottom: 8 }}>
                  <motion.span {...rise(0)} style={won ? tag(POSITIVE_50, POSITIVE) : tag(V_50, V_500)}>{say(VERDICT[won ? 'right' : 'wrong'])}</motion.span>
                  <div style={{ position: 'relative', flex: 1, minHeight: 220, alignSelf: 'stretch' }}>
                    <InsightPicture stop={stop} />
                    {won && <Confetti far={130} />}
                  </div>
                  {!SHOWS_VALUE[stop.look] && <Count value={stop.number + (UNIT[stop.look] || '')} style={display} />}
                  <motion.p {...rise(0.5)} style={body}>{stop.label}</motion.p>
                  <motion.p {...rise(0.9)} style={{ ...h3, marginTop: 16 }}>{say(stop.wink)}</motion.p>
                </div>
              )}

              {ended && hero(score[0], `You called ${q.right} of ${n}`, score[1], good)}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* DLS button group: 16 above, 24 at the sides. It keeps its height on a question, so nothing shifts when Next comes in. */}
        <div style={{ boxSizing: 'border-box', minHeight: 96, padding: '16px 24px 32px', flexShrink: 0 }}>
          <AnimatePresence mode="wait" initial={false}>
            {dock && (
              <motion.div key={dock} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.24, delay: dock === 'next' ? 1.3 : 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {dock === 'start' && <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('play')}>Start</button>}
                {dock === 'next' && <button type="button" className="quiz-press" style={primary} onClick={next}>{q.i + 1 < n ? 'Next' : 'See score'}</button>}
                {dock === 'score' && (
                  <>
                    <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('earned')}>See what slice paid you</button>
                    <button type="button" className="quiz-press" style={tertiary} onClick={share}>{copied ? 'Copied' : 'Share score'}</button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {phase === 'earned' && <div style={{ position: 'absolute', inset: 0, zIndex: 30 }}><EarnedSheet onNext={onClose} onDismiss={() => setPhase('score')} /></div>}
      </div>
    </MotionConfig>
  );
}
