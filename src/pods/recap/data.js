// slice recap 2026, the pixel game: the user's year, as the town reads it.
// Every number is made up. The rows follow the insights sheet (must-do rows).
// Voice (from the PM's copy rules): a friend who has the receipts. Tease the habit,
// never the person. No advice, no guilt, no emoji.
// In the real thing this file is the user's data: the shop names, the person,
// the numbers. The town is built from it (maps.js), so each user gets their own.

// The eight stops. look: which sprite (art.js). place: the name tag over it.
// label / number / line: the 5-second moment (small line, the hero, small line).
// wink / fact: the quiz's reveal. The wink is the main sentence, about the person; the stat sits under it.
// ask / options / answer: the quiz guesses before the reveal (answer = index of the true option).
// Each look has its own scene in RecapGame (SCENES).
export const STOPS = [
  { id: 0, look: 'guide', wink: 'Your thumb might want a day off.', fact: 'You made 1,284 payments, on 318 days.', ask: 'How many payments did you make in 2026?', options: ['412', '1,284', '2,950'], answer: 1, place: 'Town guide', label: 'Payments, on 318 days', number: '1,284', line: 'Your thumb deserves a raise.' },
  { id: 1, look: 'arcade', wink: '14 March owes you an explanation.', fact: 'Your luckiest day on fire. 500 monies in one go.', ask: 'Your biggest fire win in one go?', options: ['50 monies', '500 monies', '5,000 monies'], answer: 1, place: 'fire arcade', label: 'Luckiest day on fire: 14 March', number: '500', line: 'monies in one go. Main character moment.' },
  { id: 2, look: 'bank', wink: 'Your money worked while you napped.', fact: '₹6,940 in interest. That is 17 Rapido rides.', ask: 'How much interest did your money make?', options: ['₹940', '₹6,940', '₹16,940'], answer: 1, place: 'slice savings', label: 'Interest earned', number: '₹6,940', line: 'Made while you did nothing. That is 17 Rapido rides, sorted.' },
  { id: 3, look: 'cafe', wink: 'Third Wave might name a drink after you.', fact: '214 visits. Top 1% of their fans on slice.', ask: 'How many times did you visit Third Wave?', options: ['54', '120', '214'], answer: 2, place: 'Third Wave', label: 'Top 1% of Third Wave fans', number: '214', line: 'visits. At this point, ask for equity.' },
  { id: 4, look: 'shop', wink: 'Full price might be scared of you.', fact: '14 sparks caught. ₹1,120 back. Best one: Myntra.', ask: 'How many sparks did you catch?', options: ['4', '14', '40'], answer: 1, place: 'Myntra', label: 'sparks caught. Best one: Myntra', number: '14', line: 'Full price is not in your vocabulary. ₹1,120 back.' },
  { id: 5, look: 'traveller', wink: 'Your auto-reply might deserve a promotion.', fact: 'Your mood for 2026: Out of office.', ask: 'Your mood for 2026 was...', options: ['Homebody', 'Night owl', 'Out of office'], answer: 2, place: 'Traveller', label: 'Your mood for 2026', number: 'Out of office', line: 'Your auto-reply worked harder than you did.' },
  { id: 6, look: 'runner', wink: 'You might be more loyal than you think.', fact: 'A 41-day payment streak. 9 Sep to 19 Oct.', ask: 'Your longest payment streak?', options: ['9 days', '41 days', '120 days'], answer: 1, place: 'Runner', label: 'Longest streak', number: '41 days', line: '9 Sep to 19 Oct. Consistency era.' },
  { id: 7, look: 'rahul', wink: 'Rahul might owe you a thank-you card.', fact: 'You paid Rahul 86 times. Your #1 person.', ask: 'Who did you pay the most?', options: ['Rahul', 'Priya', 'Sharma General Store'], answer: 0, place: 'Rahul', label: 'Your #1 person: Rahul', number: '86', line: 'payments. We kept score so you two never have to.' },
];

// The quiz, after a guess
export const VERDICT = {
  right: 'Nailed it.',
  wrong: 'Plot twist.',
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
const blank = () => ({ found: Array(STOPS.length).fill(false), secrets: [] });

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
// game: 'pack' (the year as a card pack, PackGame.jsx), 'town' (walk around, find the eight stops) or 'quiz' (guess your year). They are separate games.
// style: 'toy' | 'day' (the pixel look, the default).
// pages: how a stop's moment shows: 'town' (over the place itself) or 'flat' (on slice's colour alone).
const SETTINGS_KEY = 'slice.recap2026.settings';
// shine: the card's foil: 'iris' (iridescent, the default: the colours change as it turns) or 'gloss' (a colour sweep with a band of light).
// packLook: which pack the card pack shows: the tuck box is the default since 9 Dec (his note: "make the tuck box default"; the key was `packArt`,
// renamed for the same reason as before). packArt, before that: which pack the card pack shows. (It was called `pack`; renamed on 8 Dec so that a choice saved while the options were
// being tried no longer hides the default, his "slice wrapped 2026" pack. His note on that chip: "make this default".)
// end: the card pack's last page: 'summary' (one card with the year's three numbers, the cards in a row under it) 'grid' (every card, three to a row) or 'two' (every card, two to a row, its name on it: the default).
// bookSummary: the passbook's summary of the year inside its back cover: 'off' (the default; after the last entry the book just closes) or 'on'.
// His note, 8 Dec: "lets remove the summary page from the last, have it optional in the debug panel in the passbook".
// bookCover: the passbook's cover: 'valentino' (the default since 9 Dec, his pick from the passbook session's board), 'pearl' (the default before: of the five tried on 8 Dec, public/recap/covers, he picked it: "this one looks good"), the other four, or 'swirl' (the first one).
// bookGround: the screen behind the passbook: 'mix' (the default: grey behind the shut book, so a pale cover stands out, and the open page's own
// wash behind the pages), 'grey' throughout, 'wash' throughout, or 'plain' (the app's background). His note, 8 Dec, on the pearl cover: "if we
// keep this we might wanna go for a grey background, so it stays legible.. have other options available too in the debug panel".
// vbookPages: which pages of the vertical passbook carry the entry's colour: 'split' (the default: the top page), 'colour' (both) or 'white' (neither).
// vbookText: the vertical passbook's bottom page: 'simple' (the default, his pick on 9 Dec: a heading and a subheading) or 'personal' (the line and one large thing of the user's own).
// tableTop: what the row of cards lies on in 'Words in card': 'off' (nothing, the default since 9 Dec. His note: "Make the table none by default") or one of the four
// tables. (It was called `table`, with the round table as its default; renamed so that a table picked while they were being tried does not hide the new default.)
const DEFAULTS = { vbookPages: 'split', vbookText: 'simple', bookGround: 'mix', bookSummary: 'off', bookCover: 'valentino', end: 'two', packLook: 'tuck', layout: 'corner', tableTop: 'off', user: 'heavy', cardBack: 'simple', progress: 'dots', cut: 'finger', shine: 'iris', lead: 'quirk', open: 'varied', cardSet: 'cut', game: 'pack', style: 'day', pages: 'town', tags: true, count: 8 };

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
