// slice recap 2026, the quiz. Guess your own year, one question a card, with the S guy and a cat reacting.
// One look throughout: V-500, white Rubik (400 and 500 only), the 3D stickers. No pixel art, no town, no code.
// Flow: start → a question, then its reveal, for each insight → score → what slice paid you.
// Two layouts. Start and score are centred heroes. A question and its reveal share one frame,
// so the sticker and the headline sit in the same place and only what they say changes.
import React, { useEffect, useRef, useState } from 'react';
import { AppBar } from '../../components/AppBar.jsx';
import { loadStickers } from './art.js';
import { V_500, WHITE, WHITE_20, WHITE_30, WHITE_70 } from '../../tokens.js';
import { STOPS, VERDICT, QUIZ_PICK } from './data.js';
import { EarnedSheet } from './sheets.jsx';

const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const text = (size, line, weight = 400, color = WHITE) => ({ margin: 0, fontFamily: 'Rubik, sans-serif', fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
const title = text(28, 36, 500);
const sub = text(16, 24, 400, WHITE_70);
const tag = { ...text(12, 16, 500), letterSpacing: '0.24px', padding: '6px 12px', borderRadius: 100, background: WHITE_20 };
// DLS buttons on the brand colour: a white primary, and a white text link
const pill = { ...NO_SELECT, ...text(16, 24, 500, 'rgba(0,0,0,0.9)'), width: '100%', padding: '12px 24px', flexShrink: 0, border: 'none', borderRadius: 100, background: WHITE, letterSpacing: '0.32px', cursor: 'pointer' };
const link = { ...NO_SELECT, ...text(16, 24, 500), height: 48, flexShrink: 0, background: 'transparent', border: 'none', letterSpacing: '0.32px', cursor: 'pointer' };
const page = { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', padding: '4px 24px 40px' }; // fills the space under the app bar
// the official close glyph, white on the brand colour (masked, the way Profile draws it)
const cross = <span aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}><span style={{ width: 14, height: 14, backgroundColor: WHITE, WebkitMask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat', mask: 'url(/assets/icons/profile_close.svg) center / contain no-repeat' }} /></span>;
const CSS = '@keyframes quiz-in{from{opacity:0;transform:translateY(12px)}}.quiz-in{animation:quiz-in 0.35s cubic-bezier(0.25,0.1,0.25,1) both}@keyframes quiz-pop{from{opacity:0;transform:scale(0.8)}}.quiz-pop{transform-origin:50% 100%;animation:quiz-pop 0.3s cubic-bezier(0.22,1,0.36,1) both}@media (prefers-reduced-motion:reduce){.quiz-in,.quiz-pop{animation:none}}';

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
    <span aria-hidden="true" style={{ width: box, height: box, flexShrink: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      {sprite && <canvas ref={ref} className="quiz-pop" style={{ width: w, height: h }} />}
    </span>
  );
}

// Start and score: a big sticker, the words under it, the buttons at the bottom.
function Hero({ sticker, children, actions }) {
  return (
    <div style={page}>
      <div className="quiz-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center' }}>
        <Sticker sprite={sticker} box={200} />
        {children}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>{actions}</div>
    </div>
  );
}

export default function QuizGame({ onClose, opts }) {
  const [stickers, setStickers] = useState(null);
  useEffect(() => { let on = true; loadStickers().then((v) => { if (on) setStickers(v); }, (err) => console.error(err)); return () => { on = false; }; }, []);
  const ids = QUIZ_PICK[opts.count] || QUIZ_PICK[8];
  const n = ids.length;
  const [phase, setPhase] = useState('start'); // start → play → score → earned
  const [q, setQ] = useState({ i: 0, picked: null, shown: false, right: 0 }); // picked: an option's index, or -1 for "just tell me". shown: its reveal is up
  const [copied, setCopied] = useState(false);
  const stop = STOPS[ids[q.i]];
  const say = (lines) => lines[opts.lang] ?? lines.genz;

  const pick = (choice) => {
    if (q.picked != null) return;
    setQ({ ...q, picked: choice, right: q.right + (choice === stop.answer ? 1 : 0) });
    setTimeout(() => setQ((v) => ({ ...v, shown: true })), choice < 0 ? 0 : 500); // a beat to see what you picked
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

  const won = q.picked === stop.answer;
  const face = !q.shown ? (q.i % 2 ? 'catJudge' : 'think') : q.picked < 0 ? 'catLoaf' : won ? ['cheer', 'highfive'][q.i % 2] : ['shock', 'sideeye'][q.i % 2];
  const score = q.right >= n * 0.75 ? ['highfive', 'You know yourself. Slightly scary.'] : q.right >= n * 0.4 ? ['catJudge', 'Not bad. The cat is still unimpressed.'] : ['catLoaf', 'Who even are you? The cat has questions.'];
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: V_500, display: 'flex', flexDirection: 'column' }}>
      <style>{CSS}</style>
      {/* The standard app bar, close variant: a cross and no title. The game slides up from the bottom and back down (main.jsx: slideFrom 'bottom'). */}
      <div style={{ height: 'var(--status-reserve, 54px)', flexShrink: 0 }} />
      <AppBar variant="standard" title={null} leading={cross} onBack={onClose} />
      <div style={{ position: 'relative', flex: 1 }}>
      {phase === 'start' && (
        <Hero sticker={stickers?.catEars} actions={<button type="button" style={pill} onClick={() => setPhase('play')}>Start</button>}>
          <p style={{ ...text(32, 40, 500), marginTop: 16 }}>How well do you know your 2026?</p>
          <p style={sub}>{n} questions. One guess each. The cat is judging.</p>
        </Hero>
      )}
      {phase === 'play' && (
        <div style={page}>
          <div role="img" aria-label={`Question ${q.i + 1} of ${n}`} style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: n }, (_, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 2, background: k <= q.i ? WHITE : WHITE_30 }} />)}
          </div>
          <div key={`${stop.id}-${q.shown}`} className="quiz-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 40, textAlign: 'center' }}>
            <Sticker sprite={stickers?.[face]} box={160} />
            <span style={{ height: 28, margin: '16px 0 8px' }}>{q.shown && q.picked >= 0 && <span style={{ ...tag, display: 'block' }}>{say(VERDICT[won ? 'right' : 'wrong'])}</span>}</span>
            <p style={title}>{q.shown ? say(stop.wink) : stop.ask}</p>
            {q.shown ? <p style={{ ...sub, marginTop: 8 }}>{say(stop.fact)}</p> : (
              <div style={{ alignSelf: 'stretch', marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {stop.options.map((option, k) => (
                  <button key={option} type="button" disabled={q.picked != null} onClick={() => pick(k)} style={{ ...NO_SELECT, ...text(16, 24, 500, q.picked === k ? 'rgba(0,0,0,0.9)' : WHITE), padding: '16px 24px', border: 'none', borderRadius: 100, background: q.picked === k ? WHITE : WHITE_20, letterSpacing: '0.32px', cursor: 'pointer', transition: 'background 0.15s' }}>{option}</button>
                ))}
              </div>
            )}
          </div>
          {q.shown
            ? <button type="button" style={pill} onClick={next}>{q.i + 1 < n ? 'Next' : 'See my score'}</button>
            : <button type="button" style={link} disabled={q.picked != null} onClick={() => pick(-1)}>Just tell me</button>}
        </div>
      )}
      {(phase === 'score' || phase === 'earned') && (
        <Hero
          sticker={stickers?.[score[0]]}
          actions={<><button type="button" style={pill} onClick={share}>{copied ? 'Copied' : 'Share'}</button><button type="button" style={link} onClick={() => setPhase('earned')}>See what slice paid you</button></>}
        >
          <p style={{ ...sub, marginTop: 16 }}>You called</p>
          <p style={{ ...text(80, 88, 500), letterSpacing: '-0.02em' }}>{q.right} of {n}</p>
          <p style={sub}>{score[1]}</p>
        </Hero>
      )}
      </div>
      {phase === 'earned' && <div style={{ position: 'absolute', inset: 0, zIndex: 30 }}><EarnedSheet linkLabel="Done" onNext={onClose} /></div>}
    </div>
  );
}
