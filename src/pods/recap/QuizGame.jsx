// slice recap 2026, the quiz. Guess your own year, one question a screen.
// A plain slice screen, built from DLS parts: the standard app bar with a close, a progress bar, an H2
// question, a selection list (radio rows) for the answers, a card for the insight, and a button group
// docked at the bottom. The S guy is the one illustration, on a V-100 circle, and he reacts to each guess.
// Delights are small and run once: the number counts up, he hops for a right answer, the last screen
// throws a little confetti for a good score. Nothing loops.
// Flow: start → a question, then its insight, for each stop → score → what slice paid you.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { AppBar } from '../../components/AppBar.jsx';
import { PAGE_BG, SURFACE, TEXT_PRIMARY, TEXT_SECONDARY, TEXT_TERTIARY, OUTLINE_SUBTLE, V_500, V_100, V_50, POSITIVE, POSITIVE_50, NEGATIVE, NEGATIVE_50, WHITE } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';

const OUT = [0.22, 1, 0.36, 1]; // slice's default ease
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
// DLS type
const text = (size, line, weight = 400, color = TEXT_PRIMARY) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const h2 = { ...text(24, 32, 500), letterSpacing: '0.48px', textWrap: 'balance' };
const body = { ...text(16, 24, 400, TEXT_SECONDARY), textWrap: 'pretty' };
const buttonSmall = { ...text(14, 20, 500), letterSpacing: '0.28px' };
const display = { ...text(48, 56, 500), letterSpacing: '-0.48px', fontVariantNumeric: 'tabular-nums' }; // Display/Small
const tag = (bg, ink) => ({ ...text(10, 12, 400, ink), letterSpacing: '0.4px', textTransform: 'uppercase', padding: '4px 8px', borderRadius: 100, background: bg, flexShrink: 0 }); // Tag, subtle
// DLS buttons, Regular: 48 high, 12/24 padding, a full pill, 16/24 Medium. Pressed dims to 70% (.quiz-press); nothing moves.
const button = { ...NO_SELECT, ...text(16, 24, 500, WHITE), boxSizing: 'border-box', width: '100%', height: 48, padding: '12px 24px', flexShrink: 0, border: 'none', borderRadius: 100, background: 'transparent', letterSpacing: '0.32px', cursor: 'pointer' };
const primary = { ...button, background: V_500 };
const tertiary = { ...button, color: V_500 };
// DLS card surface
const card = { background: SURFACE, border: `1px solid ${OUTLINE_SUBTLE}`, borderRadius: 16, boxShadow: '0px 4px 24px 0px rgba(0,0,0,0.08)', padding: 24 };
const CSS = [
  '.quiz-press{transition:opacity 0.16s}.quiz-press:not(:disabled):active{opacity:0.7}',
  // a good score: a small burst of paper round the S guy, once
  '@keyframes quiz-burst{0%{opacity:0;transform:translate(0,0) scale(0.6)}15%,70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}.quiz-bit{position:absolute;left:50%;top:50%;width:7px;height:10px;border-radius:2px;opacity:0;animation:quiz-burst 0.9s cubic-bezier(0.22,1,0.36,1) 0.2s both}',
  '@media (prefers-reduced-motion:reduce){.quiz-bit{animation:none}}',
].join('');
const BITS = [V_500, '#5E8EDB', '#3DBB6C', '#FF9F3D', '#DE45E1']; // slice's brand colour and its 400s

// the official close glyph (masked, the way Profile draws it)
const cross = <span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: TEXT_PRIMARY, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>;

// The S guy: one cell of the 4 × 2 sheet public/recap/quiz/stickers.png. Every pose stands on its cell's
// bottom edge at one scale, so swapping poses never moves or resizes him. Only the top row (him alone) is used.
const FACES = ['think', 'cheer', 'shock', 'sideeye'];
const SGuy = ({ face, width }) => <span aria-hidden="true" style={{ display: 'block', width, aspectRatio: '384 / 432', backgroundImage: 'url(/recap/quiz/stickers.png)', backgroundSize: '400% 200%', backgroundPosition: `${(FACES.indexOf(face) * 100) / 3}% 0%` }} />;

// DLS radio: 24 in the row's trailing slot. Empty is an outline; selected is V-500 with its dot.
const Radio = ({ on }) => (
  <span aria-hidden="true" style={{ width: 24, height: 24, boxSizing: 'border-box', borderRadius: 12, border: `2px solid ${on ? V_500 : 'var(--outline-bold)'}`, display: 'grid', placeItems: 'center', flexShrink: 0, transition: 'border-color 0.16s' }}>
    <span style={{ width: 12, height: 12, borderRadius: 6, background: V_500, opacity: on ? 1 : 0, transition: 'opacity 0.16s' }} />
  </span>
);

// A number that counts up to its value as the insight opens ("₹6,940", "41 days"). Words just appear.
function Count({ value, style }) {
  const reduce = useReducedMotion();
  const m = value.match(/^(\D*)([\d,]+)(.*)$/);
  const [k, setK] = useState(m && !reduce ? 0 : 1);
  useEffect(() => {
    if (!m || reduce) return undefined;
    let raf; const t0 = performance.now();
    const tick = (t) => { const p = Math.min(1, (t - t0) / 900); setK(1 - (1 - p) ** 3); if (p < 1) raf = requestAnimationFrame(tick); };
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
  const [q, setQ] = useState({ i: 0, picked: null, shown: false, right: 0 }); // picked: an option's index. shown: its insight is up
  const [copied, setCopied] = useState(false);
  const stop = STOPS[ids[q.i]];
  const say = (lines) => lines[opts.lang] ?? lines.genz;

  const pick = (choice) => {
    if (q.picked != null) return;
    setQ({ ...q, picked: choice, right: q.right + (choice === stop.answer ? 1 : 0) });
    setTimeout(() => setQ((v) => ({ ...v, shown: true })), 900); // a beat to see right and wrong on the list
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
  // he reacts the moment you guess
  const face = phase === 'start' ? 'think' : ended ? score[0] : q.picked == null ? 'think' : won ? 'cheer' : ['shock', 'sideeye'][q.i % 2];
  const hop = (playing && q.picked != null && won) || (ended && good);
  const view = phase === 'start' ? 'start' : ended ? 'score' : `${stop.id}-${q.shown ? 'insight' : 'ask'}`;
  const dock = phase === 'start' ? 'start' : ended ? 'score' : q.shown ? 'next' : null;
  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.14 } } };
  const rise = (delay) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT, delay } } }); // the insight opens in steps
  return (
    <MotionConfig reducedMotion="user">
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: PAGE_BG, display: 'flex', flexDirection: 'column' }}>
        <style>{CSS}</style>
        {/* The standard app bar, close variant: a cross and no title. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
        <div style={{ height: 'var(--status-reserve, 54px)', flexShrink: 0 }} />
        <AppBar variant="standard" title={null} leading={cross} onBack={onClose} />

        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '0 24px' }}>
          {/* top: where you are, and the question */}
          <AnimatePresence mode="wait" initial={false}>
            {playing && (
              <motion.div key={stop.id} {...swap} style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
                {/* DLS progress bar: 8 high, V-50 track, V-500 fill */}
                <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ height: 8, borderRadius: 100, background: V_50, marginBottom: 16 }}>
                  <motion.div initial={{ width: `${(q.i / n) * 100}%` }} animate={{ width: `${((q.i + 1) / n) * 100}%` }} transition={{ duration: 0.4, ease: OUT }} style={{ height: '100%', minWidth: 8, borderRadius: 100, background: V_500 }} />
                </div>
                <p style={{ ...buttonSmall, color: TEXT_TERTIARY }}>Question {q.i + 1} of {n}</p>
                <h1 style={h2}>{stop.ask}</h1>
              </motion.div>
            )}
          </AnimatePresence>

          {/* middle: the S guy on his circle. He stays put while the words around him change. */}
          <motion.div layout="position" transition={{ duration: 0.4, ease: OUT }} style={{ flex: 1, minHeight: 168, display: 'grid', placeItems: 'center' }}>
            <div style={{ position: 'relative', width: 192, height: 192, borderRadius: 96, background: V_100 }}>
              {ended && good && BITS.concat(BITS, BITS).map((color, i) => {
                const a = (i / 15) * Math.PI * 2; const far = 96 + (i % 3) * 18;
                return <span key={i} className="quiz-bit" style={{ background: color, '--x': `${Math.round(Math.cos(a) * far)}px`, '--y': `${Math.round(Math.sin(a) * far * 0.8 - 16)}px`, '--r': `${i * 47}deg`, animationDelay: `${0.2 + (i % 4) * 0.03}s` }} />;
              })}
              <AnimatePresence>
                <motion.span key={face} style={{ position: 'absolute', left: '50%', bottom: 14, x: '-50%' }} initial={{ opacity: 0 }} animate={{ opacity: 1, y: hop ? [0, -10, 0] : 0, transition: { opacity: { duration: 0.2 }, y: { duration: 0.5, ease: OUT } } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                  <SGuy face={face} width={168} />
                </motion.span>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* bottom: the words for this step, sitting on the button group */}
          <div style={{ flexShrink: 0, minHeight: playing ? 196 : 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} {...swap}>
                {phase === 'start' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'center', paddingBottom: 8 }}>
                    <h1 style={h2}>How well do you know your 2026?</h1>
                    <p style={body}>{n} questions about your year. One guess each.</p>
                  </div>
                )}
                {/* the answers: a DLS selection list. One tap answers; the row then says how it went. */}
                {playing && !q.shown && (
                  <div role="radiogroup" aria-label={stop.ask}>
                    {stop.options.map((option, k) => {
                      const state = q.picked == null ? 'idle' : k === stop.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
                      return (
                        <button key={option} type="button" role="radio" aria-checked={q.picked === k} disabled={q.picked != null} onClick={() => pick(k)} className="quiz-press" style={{ ...NO_SELECT, width: '100%', height: 52, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: 'transparent', border: 'none', borderTop: k ? `1px solid ${OUTLINE_SUBTLE}` : 'none', cursor: 'pointer', textAlign: 'left', opacity: state === 'dim' ? 0.5 : 1, transition: 'opacity 0.16s' }}>
                          <span style={text(16, 24)}>{option}</span>
                          {state === 'right' ? <span style={tag(POSITIVE_50, POSITIVE)}>Correct</span> : state === 'wrong' ? <span style={tag(NEGATIVE_50, NEGATIVE)}>Your guess</span> : <Radio on={false} />}
                        </button>
                      );
                    })}
                  </div>
                )}
                {/* the insight: a DLS card. Its number counts up, then the label and the line follow. */}
                {playing && q.shown && (
                  <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
                    <p style={{ ...buttonSmall, color: won ? POSITIVE : TEXT_TERTIARY }}>{say(VERDICT[won ? 'right' : 'wrong'])}</p>
                    <Count value={stop.number} style={stop.number.length <= 8 ? display : { ...display, fontSize: 32, lineHeight: '40px', letterSpacing: 0 }} />
                    <motion.p {...rise(0.25)} style={body}>{stop.label}</motion.p>
                    <motion.p {...rise(0.6)} style={{ ...buttonSmall, color: V_500, marginTop: 8, textWrap: 'pretty' }}>{say(stop.wink)}</motion.p>
                  </div>
                )}
                {ended && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'center', paddingBottom: 8 }}>
                    <h1 style={h2}>You called {q.right} of {n}</h1>
                    <p style={body}>{score[1]}</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* DLS button group: 16 above, 24 at the sides. It keeps its height on a question, so nothing shifts when Next comes in. */}
        <div style={{ boxSizing: 'border-box', minHeight: 96, padding: '16px 24px 32px', flexShrink: 0 }}>
          <AnimatePresence mode="wait" initial={false}>
            {dock && (
              <motion.div key={dock} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.24, delay: dock === 'next' ? 0.9 : 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
