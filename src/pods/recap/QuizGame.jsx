// slice recap 2026, the quiz: a little game show. Guess your own year, one question a card.
// One look throughout: a dark plum stage (public/recap/quiz/stage.png) with the S guy on its podium,
// white Rubik (400 and 500 only), chunky answer tiles. No pixel art, no town, no code.
// Flow: start → a question, then its reveal, for each insight → score → what slice paid you.
// Every screen is the same frame: the sticker on the podium, the words under it, one button at the bottom.
import React, { useEffect, useRef, useState } from 'react';
import { AppBar } from '../../components/AppBar.jsx';
import { loadStickers } from './art.js';
import { POSITIVE, NEGATIVE, WHITE, WHITE_20, WHITE_30, WHITE_70 } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';

const PLUM = '#260227'; // Valentino/950, the stage's floor
const V_400 = '#DE45E1';
const INK = 'rgba(0,0,0,0.9)';
// The stage art is 864 × 1536, drawn 120% of the screen wide from the top. These are where its podium
// lands, as width : height boxes hung from the top of the screen, so they hold on any phone width.
const PODIUM_TOP = '864 / 606'; // down to the podium's surface: the sticker stands on this line
const PODIUM_END = '864 / 800'; // down to just under the podium: the words start here
const stage = { backgroundColor: PLUM, backgroundImage: `linear-gradient(to bottom, transparent 50%, ${PLUM} 88%), url(/recap/quiz/stage.png)`, backgroundSize: '100% 100%, 120% auto', backgroundPosition: 'center top', backgroundRepeat: 'no-repeat' };

const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const text = (size, line, weight = 400, color = WHITE) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const title = text(28, 36, 500);
const sub = text(16, 24, 400, WHITE_70);
const tag = { ...text(12, 16, 500), letterSpacing: '0.24px', padding: '6px 12px', borderRadius: 100, background: WHITE_20 };
// DLS buttons on colour: the white primary, and a quieter second one
const pill = { ...NO_SELECT, ...text(16, 24, 500, INK), width: '100%', padding: '12px 24px', flexShrink: 0, border: 'none', borderRadius: 100, background: WHITE, letterSpacing: '0.32px', cursor: 'pointer' };
const pill2 = { ...pill, color: WHITE, background: WHITE_20 };
// An answer: a white key with a lip under it that goes down when pressed. After a guess the right one
// turns green, a wrong pick turns red, the rest step back.
const TILE = { idle: [WHITE, INK, V_400], dim: [WHITE, INK, V_400], right: [POSITIVE, WHITE], wrong: [NEGATIVE, WHITE] };
const tile = (state) => {
  const [bg, ink, lip = `color-mix(in srgb, ${bg} 65%, black)`] = TILE[state];
  return { ...NO_SELECT, ...text(16, 24, 500, ink), '--lip': lip, padding: '16px 24px', marginBottom: 4, border: 'none', borderRadius: 100, background: bg, boxShadow: '0 4px 0 var(--lip)', opacity: state === 'dim' ? 0.4 : 1, letterSpacing: '0.32px', cursor: 'pointer' };
};
// the official close glyph, white on the stage (masked, the way Profile draws it)
const cross = <span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: WHITE, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>;
const CSS = [
  '@keyframes quiz-in{from{opacity:0;transform:translateY(12px)}}.quiz-in{animation:quiz-in 0.35s cubic-bezier(0.25,0.1,0.25,1) both}',
  '@keyframes quiz-pop{from{opacity:0;transform:scale(0.7)}}.quiz-pop{transform-origin:50% 100%;animation:quiz-pop 0.35s cubic-bezier(0.34,1.56,0.64,1) both}',
  '@keyframes quiz-breathe{50%{transform:scaleY(1.03)}}.quiz-breathe{display:block;transform-origin:50% 100%;animation:quiz-breathe 2.4s ease-in-out infinite}',
  '.quiz-tile{transition:transform 0.08s,box-shadow 0.08s,background 0.15s,opacity 0.2s}.quiz-tile:not(:disabled):active{transform:translateY(4px);box-shadow:0 0 0 var(--lip)}',
  '@keyframes quiz-shake{20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}.quiz-shake{animation:quiz-shake 0.35s}',
  '@keyframes quiz-burst{from{opacity:1;transform:translate(0,0) scale(0)}70%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}.quiz-bit{position:absolute;left:50%;top:45%;width:8px;height:12px;border-radius:3px;opacity:0;animation:quiz-burst 0.9s cubic-bezier(0.2,0.7,0.3,1) both}',
  '@media (prefers-reduced-motion:reduce){.quiz-in,.quiz-pop,.quiz-breathe,.quiz-shake,.quiz-bit{animation:none}}',
].join('');
const BITS = [WHITE, V_400, '#5E8EDB', '#3DBB6C', '#FF9F3D']; // slice's 400s

// One sticker, standing on the bottom edge of a fixed square, so the layout never shifts with the art.
function Sticker({ sprite, box }) {
  const ref = useRef(null);
  const k = sprite ? Math.min(box / sprite.w, box / sprite.h) : 0;
  const w = sprite ? Math.round(sprite.w * k) : 0; const h = sprite ? Math.round(sprite.h * k) : 0;
  useEffect(() => {
    if (!sprite) return;
    const c = ref.current; c.width = w * 2; c.height = h * 2;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sprite.canvas, 0, 0, w * 2, h * 2);
  }, [sprite, w, h]);
  return (
    <span aria-hidden="true" style={{ width: box, height: box, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      {sprite && <span className="quiz-breathe"><canvas ref={ref} className="quiz-pop" style={{ display: 'block', width: w, height: h }} /></span>}
    </span>
  );
}

// A right answer: sixteen bits of paper fly out from behind the sticker, once.
const Confetti = () => Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2; const far = 80 + (i % 3) * 22;
  return <span key={i} className="quiz-bit" style={{ background: BITS[i % BITS.length], '--x': `${Math.round(Math.cos(a) * far)}px`, '--y': `${Math.round(Math.sin(a) * far * 0.8 - 20)}px`, '--r': `${i * 47}deg`, animationDelay: `${(i % 4) * 0.03}s` }} />;
});

export default function QuizGame({ onClose, opts }) {
  const [stickers, setStickers] = useState(null);
  useEffect(() => { let on = true; loadStickers().then((v) => { if (on) setStickers(v); }, (err) => console.error(err)); return () => { on = false; }; }, []);
  // the stage is dark: ask the app for light status-bar icons while it is up (App.jsx listens)
  useEffect(() => {
    const ask = (detail) => window.dispatchEvent(new CustomEvent('status-surface', { detail }));
    ask('dark');
    return () => ask(null);
  }, []);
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
    setTimeout(() => setQ((v) => ({ ...v, shown: true })), 900); // a beat to see right and wrong on the tiles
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

  const playing = phase === 'play';
  const won = q.picked === stop.answer;
  const score = q.right >= n * 0.75 ? ['highfive', 'You know yourself. Slightly scary.'] : q.right >= n * 0.4 ? ['catJudge', 'Not bad. The cat is still unimpressed.'] : ['catLoaf', 'Who even are you? The cat has questions.'];
  // who is on the podium: he reacts the moment you guess
  const face = phase === 'start' ? 'catEars' : !playing ? score[0] : q.picked == null ? (q.i % 2 ? 'catJudge' : 'think') : won ? ['cheer', 'highfive'][q.i % 2] : ['shock', 'sideeye'][q.i % 2];
  const progress = (
    <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ display: 'flex', gap: 4, marginRight: 12 }}>
      {Array.from({ length: n }, (_, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 2, background: k <= q.i ? WHITE : WHITE_30 }} />)}
    </div>
  );
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...stage }}>
      <style>{CSS}</style>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: PODIUM_TOP, pointerEvents: 'none' }}>
        <div key={face} style={{ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)' }}>
          {playing && q.picked != null && won && <Confetti />}
          <Sticker sprite={stickers?.[face]} box={150} />
        </div>
      </div>
      {/* The standard app bar, close variant: a cross, and the progress where a title would be. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }}>
        <div style={{ height: 'var(--status-reserve, 54px)' }} />
        <AppBar variant="standard" title={playing ? progress : null} leading={cross} onBack={onClose} />
      </div>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: 12, padding: '0 24px 40px' }}>
        <div style={{ aspectRatio: PODIUM_END, margin: '0 -24px', flexShrink: 0 }} />
        <div key={playing ? `${stop.id}-${q.shown}` : phase === 'start' ? 'start' : 'score'} className="quiz-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
          {phase === 'start' && (
            <>
              <p style={text(32, 40, 500)}>How well do you know your 2026?</p>
              <p style={sub}>{n} questions. One guess each. The cat is judging.</p>
            </>
          )}
          {playing && !q.shown && (
            <>
              <p style={title}>{stop.ask}</p>
              <div style={{ alignSelf: 'stretch', marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {stop.options.map((option, k) => {
                  const state = q.picked == null ? 'idle' : k === stop.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
                  return <button key={option} type="button" disabled={q.picked != null} onClick={() => pick(k)} className={`quiz-tile${state === 'wrong' ? ' quiz-shake' : ''}`} style={tile(state)}>{option}</button>;
                })}
              </div>
            </>
          )}
          {playing && q.shown && (
            <>
              <span style={{ ...tag, marginBottom: 4 }}>{say(VERDICT[won ? 'right' : 'wrong'])}</span>
              <p style={title}>{say(stop.wink)}</p>
              <p style={sub}>{say(stop.fact)}</p>
            </>
          )}
          {!playing && phase !== 'start' && (
            <>
              <p style={sub}>You called</p>
              <p style={{ ...text(80, 88, 500), letterSpacing: '-0.02em' }}>{q.right} of {n}</p>
              <p style={sub}>{score[1]}</p>
            </>
          )}
        </div>
        {phase === 'start' && <button type="button" style={pill} onClick={() => setPhase('play')}>Start</button>}
        {playing && q.shown && <button type="button" style={pill} onClick={next}>{q.i + 1 < n ? 'Next' : 'See my score'}</button>}
        {!playing && phase !== 'start' && (
          <>
            <button type="button" style={pill} onClick={() => setPhase('earned')}>See what slice paid you</button>
            <button type="button" style={pill2} onClick={share}>{copied ? 'Copied' : 'Share my score'}</button>
          </>
        )}
      </div>
      {phase === 'earned' && <div style={{ position: 'absolute', inset: 0, zIndex: 30 }}><EarnedSheet onNext={onClose} onDismiss={() => setPhase('score')} /></div>}
    </div>
  );
}
