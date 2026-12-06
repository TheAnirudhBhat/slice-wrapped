// slice recap 2026, the quiz. Guess your own year, one question a card.
// It is set in the toy town's plaza: the S guy stands on a pedestal (public/recap/quiz/plaza.png), with a
// small toy object for the question beside him, and the page under the scene is plain white slice DLS:
// H2 and Body type, a Primary button docked at the bottom, Secondary buttons for the answers.
// Flow: start → a question, then its reveal, for each insight → score → what slice paid you.
// Every screen is the same frame, so nothing jumps: scene on top, words under it, the button dock at the bottom.
// The art is light, so this screen stays light in the dark theme too.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppBar } from '../../components/AppBar.jsx';
import { V_500, WHITE } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';

// DLS light values, written out because the scene does not change with the theme
const INK = 'rgba(0,0,0,0.9)'; const INK_2 = 'rgba(0,0,0,0.7)'; const OUTLINE = 'rgba(0,0,0,0.2)';
const GREEN = '#00A63E'; const GREEN_50 = '#E0F4E8'; const RED = '#CE1D26'; const RED_50 = '#F9E4E5'; const V_50 = '#FAE2FA';
const SKY = '#EDE5F3'; // the scene's sky, carried up behind the status bar
const OUT = [0.22, 1, 0.36, 1]; // slice's default ease

// The scene is 864 × 1536 and is drawn the full width of the screen, hung this far from the top.
// The boxes below are width : height, so the pedestal is found on any phone width.
const TOP = 'calc(var(--status-reserve, 54px) + 8px)';
const PEDESTAL = '864 / 470'; // down to the middle of the pedestal's top: sprites stand on this line
const SCENE_END = '864 / 664'; // down to where the cobbles have faded to white: the words start here

const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const text = (size, line, weight = 400, color = INK) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color, textWrap: 'balance' }); // balance: no one-word last lines
const h2 = { ...text(24, 32, 500), letterSpacing: '0.48px' }; // DLS H2
const body = { ...text(16, 24, 400, INK_2), textWrap: 'pretty' }; // DLS Body
// DLS tag, subtle: Metadata type, 4/8 padding
const tag = (bg, ink) => ({ ...text(10, 12, 400, ink), letterSpacing: '0.4px', textTransform: 'uppercase', padding: '4px 8px', borderRadius: 100, background: bg });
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
  '@keyframes quiz-burst{0%{opacity:0;transform:translate(0,0) scale(0.6)}15%,70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}.quiz-bit{position:absolute;left:50%;bottom:70px;width:7px;height:10px;border-radius:2px;opacity:0;animation:quiz-burst 0.9s cubic-bezier(0.22,1,0.36,1) both}',
  '@media (prefers-reduced-motion:reduce){.quiz-petal,.quiz-bit{animation:none}}',
].join('');

// One cell of a 4 × 2 sprite sheet (public/recap/quiz). Every sprite stands on its cell's bottom edge at one
// scale, so swapping one for another never moves or resizes it. h: the cell's height on screen.
const FACES = ['think', 'cheer', 'shock', 'sideeye', 'catJudge', 'highfive', 'catEars', 'catLoaf']; // stickers.png
const Sprite = ({ sheet, i, h }) => <span aria-hidden="true" style={{ display: 'block', width: Math.round((h * 384) / 432), height: h, backgroundImage: `url(/recap/quiz/${sheet}.png)`, backgroundSize: '400% 200%', backgroundPosition: `${((i % 4) * 100) / 3}% ${Math.floor(i / 4) * 100}%` }} />;
const PETALS = [[8, 10, 60, 210, 11, 0], [26, 0, -40, 230, 14, 4], [58, 6, 50, 220, 12, 7], [78, 14, -30, 200, 15, 2], [92, 2, -70, 240, 13, 9]]; // left %, top px, drift x, fall y, seconds, delay
const BITS = [V_500, '#5E8EDB', '#3DBB6C', '#FF9F3D', '#DE45E1']; // slice's brand colour and its 400s

export default function QuizGame({ onClose, opts }) {
  useEffect(() => { ['stickers', 'props'].forEach((n) => { new Image().src = `/recap/quiz/${n}.png`; }); }, []); // so the first swap has its art
  const ids = QUIZ_PICK[opts.count] || QUIZ_PICK[8];
  const n = ids.length;
  const [phase, setPhase] = useState('start'); // start → play → score → earned
  const [q, setQ] = useState({ i: 0, picked: null, shown: false, right: 0 }); // picked: an option's index. shown: its reveal is up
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

  const playing = phase === 'play'; const ended = phase === 'score' || phase === 'earned';
  const won = q.picked === stop.answer;
  const score = q.right >= n * 0.75 ? ['highfive', 'You know yourself. Slightly scary.'] : q.right >= n * 0.4 ? ['catJudge', 'Not bad. The cat is still unimpressed.'] : ['catLoaf', 'Who even are you? The cat has questions.'];
  // who is on the pedestal: he reacts the moment you guess
  const face = phase === 'start' ? 'catEars' : ended ? score[0] : q.picked == null ? 'think' : won ? 'cheer' : ['shock', 'sideeye'][q.i % 2];
  const cheer = playing && q.picked != null && won;
  const view = phase === 'start' ? 'start' : ended ? 'score' : `${stop.id}-${q.shown ? 'reveal' : 'ask'}`;
  const dock = phase === 'start' ? 'start' : ended ? 'score' : q.shown ? 'next' : null;
  const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT } }, exit: { opacity: 0, transition: { duration: 0.14 } } };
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
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: WHITE }}>
        <style>{CSS}</style>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `calc(${TOP} + 2px)`, background: SKY }} />
        {/* the art's lower half is off-white: fade it out under the cobbles so the page's own white takes over with no seam */}
        <img src="/recap/quiz/plaza.png" alt="" style={{ position: 'absolute', top: TOP, left: 0, width: '100%', display: 'block', WebkitMaskImage: 'linear-gradient(to bottom, #000 35%, transparent 43%)', maskImage: 'linear-gradient(to bottom, #000 35%, transparent 43%)' }} />
        <div style={{ position: 'absolute', top: TOP, left: 0, right: 0, aspectRatio: PEDESTAL, pointerEvents: 'none' }}>
          {PETALS.map(([left, top, dx, dy, t, d], i) => <span key={i} className="quiz-petal" style={{ left: `${left}%`, top, '--dx': `${dx}px`, '--dy': `${dy}px`, '--r': `${dx * 4}deg`, '--t': `${t}s`, '--d': `${d}s` }} />)}
          {cheer && BITS.concat(BITS, BITS).map((color, i) => {
            const a = (i / 15) * Math.PI * 2; const far = 60 + (i % 3) * 18;
            return <span key={i} className="quiz-bit" style={{ background: color, '--x': `${Math.round(Math.cos(a) * far)}px`, '--y': `${Math.round(Math.sin(a) * far * 0.7 - 30)}px`, '--r': `${i * 47}deg`, animationDelay: `${(i % 4) * 0.03}s` }} />;
          })}
          <AnimatePresence>
            <motion.span key={face} style={{ position: 'absolute', left: '50%', bottom: 0, marginLeft: -87 }} initial={{ opacity: 0 }} animate={{ opacity: 1, y: cheer ? [0, -12, 0] : 0, transition: { opacity: { duration: 0.2 }, y: { duration: 0.5, ease: OUT } } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              <Sprite sheet="stickers" i={FACES.indexOf(face)} h={196} />
            </motion.span>
          </AnimatePresence>
          {/* the question's own toy, on the cobbles beside the pedestal */}
          <AnimatePresence>
            {playing && (
              <motion.span key={stop.id} style={{ position: 'absolute', left: '50%', bottom: -34, marginLeft: 74 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: OUT, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.14 } }}>
                <Sprite sheet="props" i={stop.id} h={100} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {/* The standard app bar, close variant: a cross, and the progress where a title would be. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }}>
          <div style={{ height: 'var(--status-reserve, 54px)' }} />
          <AppBar variant="standard" title={playing ? progress : null} leading={cross} onBack={onClose} />
        </div>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ paddingTop: TOP, flexShrink: 0 }}><div style={{ aspectRatio: SCENE_END }} /></div>
          <div style={{ flex: 1, minHeight: 0, padding: '0 24px' }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} {...fade} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
                {phase === 'start' && (
                  <>
                    <h1 style={h2}>How well do you know your 2026?</h1>
                    <p style={body}>{n} questions. One guess each. The cat is judging.</p>
                  </>
                )}
                {playing && !q.shown && (
                  <>
                    <h1 style={h2}>{stop.ask}</h1>
                    <div style={{ alignSelf: 'stretch', marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {stop.options.map((option, k) => {
                        const state = q.picked == null ? 'idle' : k === stop.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
                        return <button key={option} type="button" disabled={q.picked != null} onClick={() => pick(k)} className="quiz-press" style={answer[state]}>{option}</button>;
                      })}
                    </div>
                  </>
                )}
                {playing && q.shown && (
                  <>
                    <span style={{ ...(won ? tag(GREEN_50, GREEN) : tag(V_50, V_500)), marginBottom: 4 }}>{say(VERDICT[won ? 'right' : 'wrong'])}</span>
                    <h1 style={h2}>{say(stop.wink)}</h1>
                    <p style={body}>{say(stop.fact)}</p>
                  </>
                )}
                {ended && (
                  <>
                    <p style={body}>You called</p>
                    <p style={{ ...text(48, 56, 500), letterSpacing: '-0.02em' }}>{q.right} of {n}</p>
                    <p style={body}>{score[1]}</p>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          {/* DLS button group: 16 above, 24 at the sides. It keeps its height on a question, so nothing shifts when Next comes in. */}
          <div style={{ boxSizing: 'border-box', minHeight: 104, padding: '16px 24px 40px', flexShrink: 0 }}>
            <AnimatePresence mode="wait" initial={false}>
              {dock && (
                <motion.div key={dock} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.24, delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {dock === 'start' && <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('play')}>Start</button>}
                  {dock === 'next' && <button type="button" className="quiz-press" style={primary} onClick={next}>{q.i + 1 < n ? 'Next' : 'See my score'}</button>}
                  {dock === 'score' && (
                    <>
                      <button type="button" className="quiz-press" style={primary} onClick={() => setPhase('earned')}>See what slice paid you</button>
                      <button type="button" className="quiz-press" style={tertiary} onClick={share}>{copied ? 'Copied' : 'Share my score'}</button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        {phase === 'earned' && <div style={{ position: 'absolute', inset: 0, zIndex: 30 }}><EarnedSheet onNext={onClose} onDismiss={() => setPhase('score')} /></div>}
      </div>
    </MotionConfig>
  );
}
