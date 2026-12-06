// slice recap 2026, the pixel game: the user's year, as the town reads it.
// Every number is made up. The rows follow the insights sheet (must-do rows).
// Voice (from the PM's copy rules): a friend who has the receipts. Tease the habit,
// never the person. No advice, no guilt, no emoji.
// In the real thing this file is the user's data: the shop names, the person,
// the numbers. The town is built from it (maps.js), so each user gets their own.

// The code is the user's own year: 318 days, 41-day streak, 17 rides, 14 sparks.
export const CODE = '31841714'; // one digit per stop, in stop order

// The eight stops. look: which sprite (art.js). place: the name tag over it.
// label / number / line: the 5-second moment (small line, the hero, small line).
// line has two voices, picked in the debug panel: genz (default) and hinglish.
// wink / fact: the quiz's reveal. The wink is the main sentence, about the person; the stat sits under it.
// ask / options / answer: the quiz guesses before the reveal (answer = index of the true option).
// Each look has its own scene in RecapGame (SCENES).
export const STOPS = [
  { id: 0, look: 'guide', wink: { genz: 'Your thumb might want a day off.', hinglish: 'Aapka angootha chhutti maang raha hai.' }, fact: { genz: 'You made 1,284 payments, on 318 days.', hinglish: '1,284 payments, 318 dinon mein.' }, ask: 'How many payments did you make in 2026?', options: ['412', '1,284', '2,950'], answer: 1, place: 'Town guide', label: 'Payments, on 318 days', number: '1,284', line: { genz: 'Your thumb deserves a raise.', hinglish: 'Angootha thak gaya hoga. Respect.' } },
  { id: 1, look: 'arcade', wink: { genz: '14 March owes you an explanation.', hinglish: '14 March ko kya hua tha, batao?' }, fact: { genz: 'Your luckiest day on fire. 500 monies in one go.', hinglish: 'Sabse lucky fire day. Ek baar mein 500 monies.' }, ask: 'Your biggest fire win in one go?', options: ['50 monies', '500 monies', '5,000 monies'], answer: 1, place: 'fire arcade', label: 'Luckiest day on fire: 14 March', number: '500', line: { genz: 'monies in one go. Main character moment.', hinglish: 'monies ek hi baar mein. Kismat ho toh aisi.' } },
  { id: 2, look: 'bank', wink: { genz: 'Your money worked while you napped.', hinglish: 'Aap so rahe the, paisa kaam kar raha tha.' }, fact: { genz: '₹6,940 in interest. That is 17 Rapido rides.', hinglish: '₹6,940 interest. Matlab 17 Rapido rides.' }, ask: 'How much interest did your money make?', options: ['₹940', '₹6,940', '₹16,940'], answer: 1, place: 'slice savings', label: 'Interest earned', number: '₹6,940', line: { genz: 'Made while you did nothing. That is 17 Rapido rides, sorted.', hinglish: 'Bina kuch kiye kamaya. 17 Rapido rides ka kharcha nikal gaya.' } },
  { id: 3, look: 'cafe', wink: { genz: 'Third Wave might name a drink after you.', hinglish: 'Third Wave aapke naam ki coffee bana de toh?' }, fact: { genz: '214 visits. Top 1% of their fans on slice.', hinglish: '214 visits. Top 1% fans mein aap.' }, ask: 'How many times did you visit Third Wave?', options: ['54', '120', '214'], answer: 2, place: 'Third Wave', label: 'Top 1% of Third Wave fans', number: '214', line: { genz: 'visits. At this point, ask for equity.', hinglish: 'visits. Ab toh equity maang lo.' } },
  { id: 4, look: 'shop', wink: { genz: 'Full price might be scared of you.', hinglish: 'Full price aapse darta hai.' }, fact: { genz: '14 sparks caught. ₹1,120 back. Best one: Myntra.', hinglish: '14 sparks. ₹1,120 wapas. Best catch: Myntra.' }, ask: 'How many sparks did you catch?', options: ['4', '14', '40'], answer: 1, place: 'Myntra', label: 'sparks caught. Best one: Myntra', number: '14', line: { genz: 'Full price is not in your vocabulary. ₹1,120 back.', hinglish: 'Full price dena aapki aadat nahi. ₹1,120 wapas.' } },
  { id: 5, look: 'traveller', wink: { genz: 'Your auto-reply might deserve a promotion.', hinglish: 'Aapke auto-reply ko promotion milna chahiye.' }, fact: { genz: 'Your mood for 2026: Out of office.', hinglish: '2026 ka mood: Out of office.' }, ask: 'Your mood for 2026 was...', options: ['Homebody', 'Night owl', 'Out of office'], answer: 2, place: 'Traveller', label: 'Your mood for 2026', number: 'Out of office', line: { genz: 'Your auto-reply worked harder than you did.', hinglish: 'Auto-reply ne aapse zyada kaam kiya.' } },
  { id: 6, look: 'runner', wink: { genz: 'You might be more loyal than you think.', hinglish: 'Aap sochte ho usse zyada loyal ho.' }, fact: { genz: 'A 41-day payment streak. 9 Sep to 19 Oct.', hinglish: '41 din ki payment streak. 9 Sep se 19 Oct.' }, ask: 'Your longest payment streak?', options: ['9 days', '41 days', '120 days'], answer: 1, place: 'Runner', label: 'Longest streak', number: '41 days', line: { genz: '9 Sep to 19 Oct. Consistency era.', hinglish: '9 Sep se 19 Oct. Consistency ho toh aisi.' } },
  { id: 7, look: 'rahul', wink: { genz: 'Rahul might owe you a thank-you card.', hinglish: 'Rahul ko aapko thank-you card bhejna chahiye.' }, fact: { genz: 'You paid Rahul 86 times. Your #1 person.', hinglish: 'Rahul ko 86 baar pay kiya. Aapka #1.' }, ask: 'Who did you pay the most?', options: ['Rahul', 'Priya', 'Sharma General Store'], answer: 0, place: 'Rahul', label: 'Your #1 person: Rahul', number: '86', line: { genz: 'payments. We kept score so you two never have to.', hinglish: 'payments. Dosti mein hisaab nahi hota. Humne rakh liya.' } },
];

// The quiz, after a guess
export const VERDICT = {
  right: { genz: 'Nailed it.', hinglish: 'Sahi pakde hain.' },
  wrong: { genz: 'Plot twist.', hinglish: 'Arre nahi.' },
};
// Most users qualify for fewer than eight insights. The quiz can run a thinner
// story (debug panel: insights): stop ids, in order.
export const QUIZ_PICK = { 8: [0, 1, 2, 3, 4, 5, 6, 7], 5: [0, 2, 3, 6, 7], 3: [0, 2, 6] };

// Hidden finds: no name tag, no hint. Tap around to stumble on them.
export const SECRETS = {
  fountain: { place: 'Wishing fountain', text: 'You tossed in a coin. Manifesting. +50 monies.' },
  taxi: { place: 'Rapido stand', text: '17 rides, paid for by your interest. Free rides hit different. +17 monies.' },
  pink: { place: 'The quiet house', text: 'You sent ₹1 to check if UPI works. 12 times. Trust issues. +12 monies.' },
};

// Places with nothing to give, just a line
export const NOTES = {
  home: { place: 'Home', text: 'Home. You know this one.' },
  flats: { place: "Rahul's building", text: 'Rahul lives here. He is right outside, go say hi.' },
  // the toy look's small touches
  qr: { place: 'QR standee', text: 'Scan, pay, done. You did this 1,284 times.' },
  auto: { place: 'Auto', text: 'No meter drama. No change drama either.' },
  chai: { place: 'Chai stall', text: '₹20, 143 times, mostly around 4 pm. We will not ask.' },
  topiary: { place: 'A bush', text: 'Yes, it is shaped like him. He insisted.' },
  me: { place: 'S guy', text: 'That is me. Yes, I am this fluffy. Keep going.' },
};

// The ending: what slice paid this year (interest + cashback), and what slice S would
// have added on top. Made-up numbers; the real ones need a rule from product.
export const EARNED = { label: 'slice paid you', total: '₹8,560', line: 'in interest and cashback this year. For existing.', more: '₹4,860', moreLine: 'is what the same year would have added on top.' };

// The share card's three numbers
export const SHARE = [['1,284', 'payments'], ['₹6,940', 'interest'], ['41 days', 'streak']];
export const MOOD = 'Out of office';

// ── shared state: the game writes it, the Pay home reads it ──────────────────
const KEY = 'slice.recap2026';
const blank = () => ({ found: Array(STOPS.length).fill(false), secrets: [], finished: false, unlocked: false });

export function loadRecap() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.found) && s.found.length === STOPS.length) return { ...blank(), ...s };
  } catch { /* fall through */ }
  return blank();
}

export function saveRecap(patch) {
  const next = { ...loadRecap(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: state lives for the session only */ }
  window.dispatchEvent(new CustomEvent('recap-change', { detail: next }));
  return next;
}

export function resetRecap() {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  window.dispatchEvent(new CustomEvent('recap-change', { detail: blank() }));
}

export function subscribeRecap(fn) {
  const on = (e) => fn(e.detail);
  window.addEventListener('recap-change', on);
  return () => window.removeEventListener('recap-change', on);
}

// ── settings, changed from the debug panel (RecapDebug.jsx) ──────────────────
// cards: which card faces the card pack shows: 'app' (in-app reward card style, the default), 'metaphor' (his own images), 'sguy'.
// game: 'pack' (the year as a card pack, PackGame.jsx), 'town' (walk around, collect the code) or 'quiz' (guess your year; no code). They are separate games.
// style: 'toy' | 'day' | 'night' (playable; day and night are the pixel look), or 'concept:<name>' (a still frame from public/recap/styles)
// lang: which voice the moment lines use. code: how the code shows over the game.
const SETTINGS_KEY = 'slice.recap2026.settings';
const DEFAULTS = { lead: 'quirk', open: 'same', cards: 'app', game: 'pack', style: 'toy', lang: 'genz', code: 'digits', tags: true, dpad: false, count: 8 };

export function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return { ...DEFAULTS }; }
}
export function saveSettings(patch) {
  const next = { ...loadSettings(), ...patch };
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* private mode: lives for the session only */ }
  window.dispatchEvent(new CustomEvent('recap-settings', { detail: next }));
}
export function subscribeSettings(fn) {
  const on = (e) => fn(e.detail);
  window.addEventListener('recap-settings', on);
  return () => window.removeEventListener('recap-settings', on);
}
