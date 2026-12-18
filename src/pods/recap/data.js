// slice recap 2026: the settings the debug panel changes and the games read.
// Town was brought back on 9 Dec (his note: "add town back again"); the quiz stays in archive/town-quiz. The data below is the
// town's (and the quiz's, which the town's code still reads), as it was before both were archived.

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
// game: 'pack' (the year as a card pack, PackGame.jsx), 'book' (the passbook), 'vbook' (the vertical passbook), 'rive' (the Rive file the app ships, RiveGame.jsx), 'riveparallax' (the same with the parallax experiment's file), 'riveportal' (the same with the portal experiment's file), 'rivepack' (the same with the pack experiment's file) or 'town' (the town, RecapGame.jsx).
// They are separate games. Town and Quiz were taken out on 9 Dec ("remove town and quiz, from the proto.. archive it"); Town came back the same day
// ("add town back again"); the quiz is still in archive/town-quiz.
// style: the town's look, 'toy' | 'day' (the pixel look, the default). pages: how a stop's moment shows: 'town' (over the place itself) or 'flat'.
// tags: the name tags over the town's places.
const SETTINGS_KEY = 'slice.recap2026.settings';
// shine: the card's foil: 'iris' (iridescent: the colours change as it turns) or 'gloss' (a colour sweep with a band of light, final since 10 Dec).
// packLook: which pack the card pack shows: the tuck box is the default since 9 Dec (his note: "make the tuck box default"; the key was `packArt`,
// renamed for the same reason as before). packArt, before that: which pack the card pack shows. (It was called `pack`; renamed on 8 Dec so that a choice saved while the options were
// being tried no longer hides the default, his "slice wrapped 2026" pack. His note on that chip: "make this default".)
// end: the card pack's last page: 'summary' (one card with the year's three numbers, the cards in a row under it) 'grid' (every card, three to a row) or 'two' (every card, two to a row, its name on it). Default 'grid' again (his note, 10 Dec: "lets also get the grid structure back, which was a 3 card grid").
// bookSummary: the passbook's summary inside its back cover is 'on' by default.
// Choose 'off' in the debug panel to close the book immediately after the last entry.
// bookCover: the passbook's cover: 'valentino' (the default since 9 Dec, his pick from the passbook session's board), 'pearl' (the default before: of the five tried on 8 Dec, public/recap/covers, he picked it: "this one looks good"), the other four, or 'swirl' (the first one).
// bookGround: the screen behind the passbook: 'mix' (the default: grey behind the shut book, so a pale cover stands out, and the open page's own
// wash behind the pages), 'grey' throughout, 'wash' throughout, or 'plain' (the app's background). His note, 8 Dec, on the pearl cover: "if we
// keep this we might wanna go for a grey background, so it stays legible.. have other options available too in the debug panel".
// vbookName: how a page of the vertical passbook says its entry's name: 'label' (the default: the small label) or 'pattern' (his variant of 9 Dec, Figma section "name is the BG": the name repeated across the lower page, behind the object). He asked for it as a debug-panel option "so I can revert", saw it as the default and wrote "revert", so it is there to try, not on.
// cardRow: how the card pack's small cards lie under its main card, while flipping ('Words in card') and under the summary card: 'shelf' (a straight row,
// the default since 9 Dec: "lets do the fan but straigh...", and of the two rows, "Both rows"), 'fan' (as it was), 'arc' (a held hand) or 'rows' (two rows). rowLooks.js.
// (It was called `row`, with the fan as its default; renamed for the same reason as packLook.)
// bookStock (it was bookPaper): what a page of either passbook is made of: 'none' (the foil film) or a paper, 'grain', 'fibre' or 'laid' (his note, 9 Dec: "explore page texture like paper as well"). To try; not on until he picks one.
// vbookRecap: the vertical passbook's summary: 'light' (his frame 167:6621, every sticker named, the default) or 'dark' (167:6929, with two characters).
// vbookTone: its colour: 'own' (the look's own, white or night: the default) or one of PassbookVerticalPage.jsx's TONES.
// pageTexture: a texture over both passbooks' pages, under the glass objects (PassbookPage.jsx, TEXTURES): 'none' (the default) or one of five.
// bookStock: laid paper by default since 9 Dec (his note: "make laid paper default.."); the key was bookPaper, with the foil as its default.
// cardLayout: where a card's words sit: 'inside' (Words in card, the default since 9 Dec. His note: "words in card default") or 'corner'
// (Words on top). (It was called `layout`, with Words on top as its default; renamed for the same reason as tableTop.)
// packIntro: the card pack's opening in 'Words in card' (PackGame.jsx, INTROS): 'aurora' (the default since 10 Dec: a dark violet ground with
// drifting foil colours, after "No white bg or static gradients"); 'glow' (two soft glows, top and bottom, bloom with the words and settle) was the only one since 10 Dec (his note: "Soft glow is final for now. Remove this."; the curtain is gone). lead 'quirk' is final too ("Quirk first is final"): the loader pins both. user: whose year, 'heavy' (Rahul, the default) or another of wrap.js's USERS, picked in the debug panel since 11 Dec (his note: "Will keep Rahul's default"; it was pinned, "Power user is final for now"), so a choice saved earlier does not stick.
// His note, 10 Dec: "add an opening animation with subtle colors, maybe on the top and bottom.. Make two versions."
// cardFast: a step asked for while a card is still moving (strip): 'switch' (the cards change in place) or 'wait' (ignored until it lands). His note, 10 Dec: "We should just appearance-switch cards in that scenario. Like we're doing in the end but if the user does it in between the card motions maybe blocking the user till the animation happens is also a good solution."
// packGrid: the card pack's last page (PackGame.jsx): 'full' (the default since 10 Dec, his note: "make full card, scaled down default": the whole card, words and all, scaled down) or 'name' (each card's art with just its name, a word to a line, top left)
// packGround: the card pack's background (PackGame.jsx): 'bends' (the default: the React Bits ColorBends shader, as he pasted it, 10 Dec), 'ascii' (the aurora with the ASCII glow) or 'aurora' (the aurora alone). His note: "the background options should be available on the debug panel".
// cardNav: the strip's row and paging, 'live' (as it is) or 'select' (PackGame.jsx, nav). His note, 10 Dec: "let's add that as an option in the debug panel and push whenever it's done, but let's keep the live one right now as default."
// cardInk: the film in the big card's words, 'on' or 'off' (PackGame.jsx, ink). His note, 10 Dec: "text inside all cards should be holographic, including the summary card. Have this option in the debug panel."
// music: the card pack's loop (sound.js), 'house', final and off the debug panel (his note, 10 Dec: "Finalize the music to after hours house. And remove it from the debug panel"; before: "lets put after hours house as default music"; 'glass', then 'neon' before it) | 'glass' | 'neon' | 'lofi'. His note, 10 Dec: "3-4 music options, and reactive to my tap.. the one right now feels too childish".
// packHello: the pack's opening words, 'one' (the default: "Hey Rahul" over the line) or 'two' ("Hey Rahul, 2026 dealt you a hand", then "Let's see how you played it"). 'two' is the default since his note, 10 Dec: "Intro words, two parts, is the final default one".
const DEFAULTS = { packHello: 'two', music: 'house', packGrid: 'full', cardInk: 'off', cardNav: 'live', cardFast: 'switch', packIntro: 'aurora', style: 'day', pages: 'town', tags: true, pageTexture: 'none', vbookRecap: 'light', vbookTone: 'own', bookStock: 'laid', cardRow: 'shelf', vbookName: 'label', bookGround: 'mix', bookSummary: 'on', bookCover: 'valentino', end: 'grid', packLook: 'tuck', cardLayout: 'inside', user: 'heavy', cardBack: 'wrapped', progress: 'dots', cut: 'finger', shine: 'gloss', lead: 'quirk', open: 'varied', cardSet: 'cut', game: 'pack', packGround: 'bends', fps: 'off' };

export function loadSettings() {
  try { const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; const s = { ...DEFAULTS, ...raw }; s.game = s.game === 'rive' || s.game === 'riveparallax' || s.game === 'riveportal' || s.game === 'rivepack' ? s.game : DEFAULTS.game; /* the card pack, or the Rive file (Version in the panel) */ s.music = DEFAULTS.music; /* final: a pick saved before is ignored */ s.cardLayout = DEFAULTS.cardLayout; s.packHello = DEFAULTS.packHello; s.packGrid = DEFAULTS.packGrid; /* both final and off the panel (his notes, 10 Dec: "last page full card scaled down is final", "intro in 2 parts is final") */ s.cut = DEFAULTS.cut; s.open = DEFAULTS.open; s.cardBack = DEFAULTS.cardBack; s.cardInk = DEFAULTS.cardInk; s.end = DEFAULTS.end; /* 10 Dec, his notes: "we only need card pack", words on top, cut, open card, the other card backs, holographic text ("trash") and the last-page choice are off the panel; the two-column end is the default */ s.cardSet = DEFAULTS.cardSet; s.cardRow = DEFAULTS.cardRow; s.shine = DEFAULTS.shine; s.progress = DEFAULTS.progress; s.lead = DEFAULTS.lead; s.packIntro = DEFAULTS.packIntro; if (!['tuck', 'lockup'].includes(s.packLook)) s.packLook = DEFAULTS.packLook; return s; } catch { return { ...DEFAULTS }; } // a browser that was last on an archived game opens the card pack. Art, cards below, shine and pack were settled on 10 Dec and taken off the panel: an older saved choice gives way to them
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
