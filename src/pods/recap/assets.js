import { USERS, deal } from './wrap.js';
import { COVERS } from './PassbookGame.jsx';
import { packAssets } from './PackGame.jsx';

// Warm the selected recap before it mounts. Alternate artwork is loaded when its
// setting changes, so opening the app does not download every experimental set.
export function recapAssets(opts) {
  const hand = deal(USERS[opts.user] || USERS.heavy);
  const cover = COVERS[opts.bookCover] || COVERS.valentino;
  return [...new Set([
    '/assets/icons/profile_close.svg', '/assets/icons/share.svg',
    '/assets/splash_logo.svg', '/assets/avatar_only.webp',
    cover.front, cover.back,
    ...hand.map((card) => `/recap/cards-cut/${card.id}.webp`),
    ...hand.map((card) => `/recap/stickers/${card.id}.webp`),
    ...(opts.game === 'pack' ? packAssets(opts, hand) : []),
  ])];
}
