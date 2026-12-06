// slice recap 2026, the quiz. Guess your own year, one question a card.
// The whole screen is the toy town's plaza (public/recap/quiz/plaza.png) with the S guy on its pedestal.
// The words live in a slice bottom sheet: H2 and Body type, Secondary buttons for the answers, a Primary
// to move on. The sheet is only as tall as what it holds, and the scene zooms so the pedestal always sits
// just above it: no screen has dead space, on any phone height.
// Flow: start → a question, then its insight, for each stop → score → what slice paid you.
// The art is light, so this screen stays light in the dark theme too.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { AppBar } from '../../components/AppBar.jsx';
import { V_500, WHITE } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';

// DLS light values, written out because the scene does not change with the theme
const INK = 'rgba(0,0,0,0.9)'; const INK_2 = 'rgba(0,0,0,0.7)'; const OUTLINE = 'rgba(0,0,0,0.2)';
const GREEN = '#00A63E'; const GREEN_50 = '#E0F4E8'; const RED = '#CE1D26'; const RED_50 = '#F9E4E5'; const V_50 = '#FAE2FA';
const SKY = '#E7DDEE'; // the scene's sky, laid over its top so the app bar sits on plain colour
const OUT = [0.22, 1, 0.36, 1]; // slice's default ease
const POP = [0.34, 1.56, 0.64, 1]; // spring-soft: one-shot attention only

// The scene art, in its own pixels: where the pedestal's top is (sprites stand on this line) and where its foot is.
const ART = { w: 864, h: 1536, stand: 682, foot: 785 };
const GAP = 56; // cobbles left showing between the pedestal's foot and the sheet

const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const text = (size, line, weight = 400, color = INK) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const h2 = { ...text(24, 32, 500), letterSpacing: '0.48px', textWrap: 'balance' }; // DLS H2
const h4 = { ...text(16, 24, 500), letterSpacing: '0.32px', textWrap: 'pretty' }; // DLS H4
const body = { ...text(16, 24, 400, INK_2), textWrap: 'pretty' }; // DLS Body
const display = { ...text(48, 56, 500), letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }; // DLS Display/Small
// DLS tag, subtle: Metadata type, 4/8 padding
const tag = (bg, ink) => ({ ...text(10, 12, 400, ink), alignSelf: 'flex-start', letterSpacing: '0.4px', textTransform: 'uppercase', padding: '4px 8px', borderRadius: 100, background: bg });
// DLS buttons, Regular: 48 high, 12/24 padding, a full pill, 16/24 Medium. Pressed dims to 70% (.quiz-press); nothing moves.
const button = { ...NO_SELECT, ...text(16, 24, 500, WHITE), boxSizing: 'border-box', width: '100%', height: 48, padding: '12px 24px', flexShrink: 0, border: '1px solid transparent', borderRadius: 100, background: 'transparent', letterSpacing: '0.32px', cursor: 'pointer' };
const primary = { ...button, background: V_500 };
const secondary = { ...button, color: V_500, borderColor: OUTLINE };
const tertiary = { ...button, color: V_500 };
// an answer is a Secondary button; after a guess the right one goes Positive, a wrong pick Negative, the rest step back
const answer = { idle: secondary, dim: { ...secondary, opacity: 0.5 }, right: { ...secondary, color: GREEN, borderColor: GREEN, background: GREEN_50 }, wrong: { ...secondary, color: RED, borderColor: RED, background: RED_50 } };
// the official close glyph (masked, the way Profile draws it)
const cross = <span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: INK, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>;
const CSS = [
  '.quiz-press{transition:opacity 0.16s,background-color 0.16s,border-color 0.16s,color 0.16s}.quiz-press:not(:disabled):active{opacity:0.7}',
  // blossom petals drift down through the scene; slow and faint, and off for reduced motion
  '@keyframes quiz-petal{0%{opacity:0;transform:translate(0,0) rotate(0deg)}12%,78%{opacity:0.9}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}.quiz-petal{position:absolute;width:9px;height:7px;border-radius:70% 30% 70% 30%;background:#F7B7CE;opacity:0;animation:quiz-petal var(--t) linear var(--d) infinite}',
  // a right answer: a small burst of paper from behind the S guy, once
  '@keyframes quiz-burst{0%{opacity:0;transform:translate(0,0) scale(0.6)}15%,70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}.quiz-bit{position:absolute;left:50%;bottom:26%;width:7px;height:10px;border-radius:2px;opacity:0;animation:quiz-burst 0.9s cubic-bezier(0.22,1,0.36,1) both}',
  '@media (prefers-reduced-motion:reduce){.quiz-petal,.quiz-bit{animation:none}}',
].join('');

// One cell of a 4 × 2 sprite sheet (public/recap/quiz). Every sprite stands on its cell's bottom edge at one
// scale, so swapping one for another never moves or resizes it. width: any CSS width; the height follows.
const FACES = ['think', 'cheer', 'shock', 'sideeye', 'catJudge', 'highfive', 'catEars', 'catLoaf']; // stickers.png
const Sprite = ({ sheet, i, width }) => <span aria-hidden="true" style={{ display: 'block', width, aspectRatio: '384 / 432', flexShrink: 0, backgroundImage: `url(/recap/quiz/${sheet}.png)`, backgroundSize: '400% 200%', backgroundPosition: `${((i % 4) * 100) / 3}% ${Math.floor(i / 4) * 100}%` }} />;
const PETALS = [[8, 10, 60, 210, 11, 0], [26, 0, -40, 230, 14, 4], [58, 6, 50, 220, 12, 7], [78, 14, -30, 200, 15, 2], [92, 2, -70, 240, 13, 9]]; // left %, top px, drift x, fall y, seconds, delay
const BITS = [V_500, '#5E8EDB', '#3DBB6C', '#FF9F3D', '#DE45E1']; // slice's brand colour and its 400s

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
  useEffect(() => { ['stickers', 'props'].forEach((n) => { new Image().src = `/recap/quiz/${n}.png`; }); }, []); // so the first swap has its art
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
    setTimeout(() => setQ((v) => ({ ...v, shown: true })), 800); // a beat to see right and wrong on the answers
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

  // The sheet is as tall as its words; the scene zooms from the top so the pedestal's foot lands GAP above it.
  const root = useRef(null); const inner = useRef(null);
  const [box, setBox] = useState(null); // { w, h, sheet }: the screen and the sheet, CSS px
  useLayoutEffect(() => {
    const read = () => setBox({ w: root.current.offsetWidth, h: root.current.offsetHeight, sheet: inner.current.offsetHeight });
    read();
    const ro = new ResizeObserver(read); ro.observe(root.current); ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  const zoom = box ? Math.max(1, Math.min(1.6, (box.h - box.sheet - GAP) / ((box.w * ART.foot) / ART.w))) : 1.3; // 1 still covers the width; past 1.6 the art goes soft

  const playing = phase === 'play'; const ended = phase === 'score' || phase === 'earned';
  const won = q.picked === stop.answer;
  const score = q.right >= n * 0.75 ? ['highfive', 'You know yourself. Slightly scary.'] : q.right >= n * 0.4 ? ['catJudge', 'Not bad. The cat is still unimpressed.'] : ['catLoaf', 'Who even are you? The cat has questions.'];
  // who is on the pedestal: he reacts the moment you guess
  const face = phase === 'start' ? 'catEars' : ended ? score[0] : q.picked == null ? 'think' : won ? 'cheer' : ['shock', 'sideeye'][q.i % 2];
  const cheer = playing && q.picked != null && won;
  const view = phase === 'start' ? 'start' : ended ? 'score' : `${stop.id}-${q.shown ? 'insight' : 'ask'}`;
  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.14 } } };
  const rise = (delay) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT, delay } } }); // the insight opens in steps
  const progress = (
    <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ display: 'flex', gap: 4, marginRight: 12 }}>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} style={{ flex: 1, height: 4, borderRadius: 2, background: 'rgba(0,0,0,0.1)', overflow: 'hidden' }}>
          <span style={{ display: 'block', height: '100%', borderRadius: 2, background: V_500, width: k <= q.i ? '100%' : '0%', transition: 'width 0.32s cubic-bezier(0.22,1,0.36,1)' }} />
        </span>
      ))}
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: SKY }}>
        <style>{CSS}</style>
        {/* the scene: zooms from its top edge, so the sky stays put and the plaza comes closer */}
        <motion.div initial={false} animate={{ scale: zoom }} transition={{ duration: 0.5, ease: OUT }} style={{ position: 'absolute', top: 0, left: 0, width: '100%', aspectRatio: `${ART.w} / ${ART.h}`, transformOrigin: '50% 0%' }}>
          <img src="/recap/quiz/plaza.png" alt="" style={{ display: 'block', width: '100%', height: '100%' }} />
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: `${ART.w} / ${ART.stand}`, pointerEvents: 'none' }}>
            {PETALS.map(([left, top, dx, dy, t, d], i) => <span key={i} className="quiz-petal" style={{ left: `${left}%`, top: top + 60, '--dx': `${dx}px`, '--dy': `${dy}px`, '--r': `${dx * 4}deg`, '--t': `${t}s`, '--d': `${d}s` }} />)}
            {cheer && BITS.concat(BITS, BITS).map((color, i) => {
              const a = (i / 15) * Math.PI * 2; const far = 60 + (i % 3) * 18;
              return <span key={i} className="quiz-bit" style={{ background: color, '--x': `${Math.round(Math.cos(a) * far)}px`, '--y': `${Math.round(Math.sin(a) * far * 0.7 - 30)}px`, '--r': `${i * 47}deg`, animationDelay: `${(i % 4) * 0.03}s` }} />;
            })}
            <AnimatePresence>
              <motion.span key={face} style={{ position: 'absolute', left: '50%', bottom: 0, width: '42%', x: '-50%' }} initial={{ opacity: 0 }} animate={{ opacity: 1, y: cheer ? [0, -12, 0] : 0, transition: { opacity: { duration: 0.2 }, y: { duration: 0.5, ease: OUT } } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                <Sprite sheet="stickers" i={FACES.indexOf(face)} width="100%" />
              </motion.span>
            </AnimatePresence>
            {/* the question's own toy waits on the cobbles beside the pedestal; it moves into the sheet with the insight */}
            <AnimatePresence>
              {playing && !q.shown && (
                <motion.span key={stop.id} style={{ position: 'absolute', left: '60%', bottom: '-19%', width: '24%' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.14 } }}>
                  <Sprite sheet="props" i={stop.id} width="100%" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 'calc(var(--status-reserve, 54px) + 96px)', background: `linear-gradient(to bottom, ${SKY} 55%, transparent)`, pointerEvents: 'none' }} />
        {/* The standard app bar, close variant: a cross, and the progress where a title would be. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }}>
          <div style={{ height: 'var(--status-reserve, 54px)' }} />
          <AppBar variant="standard" title={playing ? progress : null} leading={cross} onBack={onClose} />
        </div>
        {/* The slice bottom sheet: 16px top corners, 24px padding. Its words are pinned to its bottom edge, so buttons hold still while it grows or shrinks. */}
        <motion.div initial={false} animate={{ height: box ? box.sheet : 'auto' }} transition={{ duration: 0.4, ease: OUT }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 120, background: WHITE, borderRadius: '16px 16px 0 0', boxShadow: '0 -4px 24px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <div ref={inner} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '24px 24px 32px' }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} {...swap} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                {phase === 'start' && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <h1 style={h2}>How well do you know your 2026?</h1>
                      <p style={body}>{n} questions. One guess each. The cat is judging.</p>
                    </div>
                    <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('play')}>Start</button>
                  </>
                )}
                {playing && !q.shown && (
                  <>
                    <h1 style={h2}>{stop.ask}</h1>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {stop.options.map((option, k) => {
                        const state = q.picked == null ? 'idle' : k === stop.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
                        return <button key={option} type="button" disabled={q.picked != null} onClick={() => pick(k)} className="quiz-press" style={answer[state]}>{option}</button>;
                      })}
                    </div>
                  </>
                )}
                {/* the insight: the number counts up beside its toy, then the label, the line and the button follow */}
                {playing && q.shown && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span style={{ ...(won ? tag(GREEN_50, GREEN) : tag(V_50, V_500)), marginBottom: 8 }}>{say(VERDICT[won ? 'right' : 'wrong'])}</span>
                          <Count value={stop.number} style={stop.number.length <= 7 ? display : { ...display, fontSize: 28, lineHeight: '36px', letterSpacing: 0 }} />
                          <motion.p {...rise(0.25)} style={body}>{stop.label}</motion.p>
                        </div>
                        {/* the toy stands on the row's bottom edge and may rise above it; it never makes the row taller */}
                        <span style={{ position: 'relative', alignSelf: 'stretch', width: 112, flexShrink: 0 }}>
                          <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.5, ease: POP, delay: 0.1 } }} style={{ position: 'absolute', right: -4, bottom: 0, transformOrigin: '50% 100%' }}>
                            <Sprite sheet="props" i={stop.id} width={112} />
                          </motion.span>
                        </span>
                      </div>
                      <motion.p {...rise(0.6)} style={h4}>{say(stop.wink)}</motion.p>
                    </div>
                    <motion.div {...rise(0.9)}><button type="button" className="quiz-press" style={primary} onClick={next}>{q.i + 1 < n ? 'Next' : 'See my score'}</button></motion.div>
                  </>
                )}
                {ended && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <p style={body}>You called</p>
                      <p style={display}>{q.right} of {n}</p>
                      <p style={body}>{score[1]}</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('earned')}>See what slice paid you</button>
                      <button type="button" className="quiz-press" style={tertiary} onClick={share}>{copied ? 'Copied' : 'Share my score'}</button>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
        {phase === 'earned' && <div style={{ position: 'absolute', inset: 0, zIndex: 30 }}><EarnedSheet onNext={onClose} onDismiss={() => setPhase('score')} /></div>}
      </div>
    </MotionConfig>
  );
}
