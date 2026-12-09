// slice recap 2026: the settings the debug panel changes and the games read.
// The town's and the quiz's own data and saved state went to archive/town-quiz with those two games (9 Dec).

// ── settings, changed from the debug panel (RecapDebug.jsx) ──────────────────
// cards: which card faces the card pack shows: 'app' (in-app reward card style, the default), 'metaphor' (his own images), 'sguy'.
// game: 'pack' (the year as a card pack, PackGame.jsx), 'book' (the passbook) or 'vbook' (the vertical passbook). They are separate games.
// Town and Quiz were taken out on 9 Dec (his note: "remove town and quiz, from the proto.. archive it"); they are in archive/town-quiz.
const SETTINGS_KEY = 'slice.recap2026.settings';
// shine: the card's foil: 'iris' (iridescent, the default: the colours change as it turns) or 'gloss' (a colour sweep with a band of light).
// packLook: which pack the card pack shows: the tuck box is the default since 9 Dec (his note: "make the tuck box default"; the key was `packArt`,
// renamed for the same reason as before). packArt, before that: which pack the card pack shows. (It was called `pack`; renamed on 8 Dec so that a choice saved while the options were
// being tried no longer hides the default, his "slice wrapped 2026" pack. His note on that chip: "make this default".)
// end: the card pack's last page: 'summary' (one card with the year's three numbers, the cards in a row under it) 'grid' (every card, three to a row) or 'two' (every card, two to a row, its name on it: the default).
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
const DEFAULTS = { pageTexture: 'none', vbookRecap: 'light', vbookTone: 'own', bookStock: 'laid', cardRow: 'shelf', vbookName: 'label', bookGround: 'mix', bookSummary: 'on', bookCover: 'valentino', end: 'summary', packLook: 'tuck', cardLayout: 'inside', user: 'heavy', cardBack: 'rosette', progress: 'dots', cut: 'finger', shine: 'iris', lead: 'quirk', open: 'varied', cardSet: 'cut', game: 'pack' };

export function loadSettings() {
  try { const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; if (s.game === 'town' || s.game === 'quiz') s.game = DEFAULTS.game; return s; } catch { return { ...DEFAULTS }; } // a browser that was last on an archived game opens the card pack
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
