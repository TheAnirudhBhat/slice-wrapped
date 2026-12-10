import { USERS, deal } from './wrap.js';
import { COVERS } from './PassbookGame.jsx';
import { packAssets } from './PackGame.jsx';
import { preloadImages } from '../../boot.js';

// Warm the selected recap before it mounts. Alternate artwork is loaded when its
// setting changes, so opening the app does not download every experimental set.
export function recapAssets(opts) {
  const hand = deal(USERS[opts.user] || USERS.heavy);
  const cover = COVERS[opts.bookCover] || COVERS.valentino;
  return [...new Set([
    '/assets/icons/profile_close.svg', '/assets/icons/share.svg', '/recap/pill/pill_rewind.svg', // the pill's own glyph, on Pay home
    '/assets/splash_logo.svg', '/assets/avatar_only.webp',
    cover.front, cover.back,
    ...hand.map((card) => `/recap/cards-cut/${card.id}.webp`),
    ...hand.map((card) => `/recap/stickers/${card.id}.webp`),
    ...(opts.game === 'pack' ? packAssets(opts, hand) : []),
  ])];
}

// What the card pack waits for before it first shows (RecapGame, Later): every picture it uses fetched and decoded, the fonts, and
// the bends ground's code. Already done at boot in the usual case, so this is at once. His note, 10 Dec: "Things should not just
// pop in.. Loaded".
export const recapReady = (opts) => Promise.all([preloadImages(recapAssets(opts)), document.fonts?.ready, opts.game === 'pack' && (opts.packGround || 'bends') === 'bends' && import('./ColorBends.jsx')]);
