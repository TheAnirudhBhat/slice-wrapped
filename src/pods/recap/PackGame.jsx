// slice wrapped 2026 as a card pack: the year in eight cards. You slide a finger across
// the top of the foil pack and the top tears off under it; the cards rise out of the open
// pack, and you flip them one after the other. A flipped card sits bottom-right and takes
// most of the screen; its insight is a sentence top-left with the data point under it.
// Cards carry no text.
// The foil is not on a timer: its colours and glare follow how the card is turned (the
// flip, your finger, the phone's tilt).
// Art: public/recap/cards. The pack and the card back are generated; the eight card faces are
// slice's own recent images from the wrapped Figma file's Assets page (abstract metaphors,
// no mascot). An earlier S guy set is kept in cards/sguy.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion';
import { startMusic, stopMusic, whoosh } from './sound.js';
import MuteButton from './MuteButton.jsx';
import GradientASCII from './GradientASCII.jsx';
import Safe from './Safe.jsx';
import { isLow, measureTier } from './tier.js';
import { preloadImages } from '../../boot.js';
// The colour bends ground is three.js (about 600 KB): loaded only when the pack opens, not with the app, and if it cannot load
// or start (no WebGL, a lost context) the plain ground under it shows instead of a crash.
const ColorBends = React.lazy(() => import('./ColorBends.jsx'));
import { V_500 as MAGENTA, WHITE } from '../../tokens.js';
import AppBar from '../../components/AppBar.jsx';
import { loadSettings, subscribeSettings } from './data.js';
import { IPHONE, tick } from '../../utils/haptics.js';
import { askMotion } from '../../utils/motion.js';
import { USERS, deal, tie } from './wrap.js';
import { copyFor, helloCopy, togetherCopy } from './copy.js';
import { TUCK_DY, TUCK_H, TUCK_NOTCH, TUCK_TOP, TuckBack, TuckFront, useTuck } from './TuckBox.jsx';
import SummaryCard, { SummaryFace, rowOf } from './SummaryCard.jsx';
import { rowLook } from './rowLooks.js';

// Three sets of card faces, picked in the debug panel (Card pack: art). Same eight ids in each.
// dir: where the images are. tall: the images are 9:16 with the subject at card.at (the others are 3:4, centred).
// stage: the colour the whole screen takes while that card is face up.
// lift: how far up a card's art is moved, % of the card's height, where the object sits low in its image.
const CARD_SETS = {
  metaphor: { dir: '/recap/cards', tall: true, stage: { busy: '#2A1245', regular: '#0F2A1E', bestie: '#1E1638', streak: '#2B0F3D', interest: '#10233F', catch: '#1B1B2B', lucky: '#0B2238', vibe: '#141A3A' } }, // his own images: abstract metaphors on black
  app: { dir: '/recap/cards-app', lift: { busy: 16, regular: 16, bestie: 18, streak: 11, interest: 5 }, stage: { busy: '#5B2BD9', regular: '#2338C9', bestie: '#D02A72', streak: '#3327C2', interest: '#C4138F', catch: '#E8690F', lucky: '#4A1158', vibe: '#9A6AD6', milestone: '#D08A0C', quick: '#0E7A43', slab: '#0C6E78', glowup: '#E04A3A' } }, // in the style of the app's reward cards: one colour, one glassy object
  sguy: { dir: '/recap/cards/sguy' }, // the first set: the S guy on every card
  // The in-app set again, with each card's name drawn into the picture as lettering in the manner of the pack's "slice wrapped",
  // a little different on every card. Generated in Figma, 8 Dec. named: the card prints no name of its own over it. A card's
  // file is its template's `art` (wrap.js): its id, or for the mood card one file per mood. His notes: "the heading can be in
  // this style like the pack", "our initial cards were better.. i just gave you typography info", then "the card name should be
  // a part of the visual.. and not separate.. it can be slightly different with each card". (Tried and thrown out on the way:
  // a whole set in the pack's foil, and the name set in code over the old art.) To go back: Card pack: art, In-app style.
  named: { dir: '/recap/cards-named', named: true },
  // The second way, kept beside the first ("keep this set of visual and add another one"): the plain in-app art, and over it
  // the person's own headline as live lettering (Hero): their number, their friend's name, their brand with its logo. A card
  // drawn with one fixed title says the same thing to everyone; this one says something only they have. His brief, 8 Dec:
  // "brands need to be shown in spark and my top brand one, so our visual should allow for any brand logo to be put in it",
  // "for the important numbers card or #1 person, we should show name up top", "some cards need to be more textual with heavy
  // visual and dynamic text", "the text we use and the visual should gel together".
  // sink: these four pictures have their object a little above the middle, right where the headline goes. Each is enlarged by
  // that many percent from its top edge, which moves the object down and out from under the lettering.
  // Its pictures are a set of their own, "studio glass" (public/recap/cards-studio, generated in Figma, 8 Dec): one object of
  // clear glass and brushed chrome on a deep colour, lit like a product photo, a different colour on every card, the top 40%
  // left empty for the header. He chose it over the frosted in-app art for this set ("the current visual style and this font
  // is not working well together.. it should feel cool, modern, and elegant, maintain different colours").
  // The three brand cards' object is an empty glass holder, and the brand's logo is set inside it (SLOTS, Card): the brand is
  // the picture's main object, not a badge added on top. Those three are raised 24%, since their header sits under the
  // picture (LOOK: 'low').
  personal: { dir: '/recap/cards-studio', personal: true, lift: { regular: 24, quick: 24, catch: 24 } },
  // After his Figma frame "Card / The usual" (wrapped file, node 140:4925; 8 Dec: "try another card version with this layout"):
  // a flat colour, the object big and running off the bottom-right corner, the line and the stat top-left, the card's name
  // small at the bottom-left. The object is its own picture with alpha, laid over the flat card, so it can move against it
  // (Card: floatX, floatY). His notes, 8 Dec: "Let's generate the visuals for the object in the corner one because the current
  // visuals are not really working out there", "The image quality should be super high.. It almost looks realistic", "generate
  // the object separately and place it on top of the card so that we can also introduce a little parallax inside the card".
  // The twelve .webp files (public/recap/cards-cut): one object of thick frosted glass each, generated in Figma on a flat backdrop
  // of the card's colour (wrapped file, nodes 145:1223 and 145:1225 to 145:1235; 960 x 1280 is the most Figma gives, so the object
  // fills the frame), then cut off that backdrop by script. Each is on a 1104 x 1488 canvas laid out as his own cut-out was: the
  // object's middle 49% across and 57% down, and no bigger in it than his object. So no picture needs a nudge to sit where his
  // does. The .png files beside them are the set's first pictures (his own interest cut-out, and eleven cut from the in-app art).
  // ground: the card's colour, each picture's own backdrop. nudge: a picture moved by hand, % of its width and height, and enlarged.
  cut: { dir: '/recap/cards-cut', cut: true,
    ground: { summary: '#2b197a', passport: '#113067', triple: '#0c5d8e', busy: '#6426c8', regular: '#183dc6', bestie: '#c42c5d', streak: '#3b28c8', interest: '#b4066d', catch: '#c85005', lucky: '#6c125f', vibe: '#9b53b5', milestone: '#a86602', quick: '#0a6a3b', slab: '#02606a', glowup: '#d1453c' }, // Every ground is at least 4.5:1 with white: three are a little deeper than their picture's backdrop for that (milestone, catch, glowup), and their objects were cut against the deeper colour. His note, 8 Dec: the text was hardest to read on the "Add to cart" card (the mood card)
    look: { regular: 'close', quick: 'close', catch: 'top', slab: 'close' },
    // spot: a card's own place for its object, over its layout's: where the object's middle goes (% of the card) and its size.
    // Every object runs off one edge of the card, as the coin does in his frame; none floats in the middle. His notes, 8 Dec: "The
    // object placement.. is very weird in some cases, like the usual card", "also very weird in the hot streak one", "really wack in
    // the Deal Hunter one", then "they can all be made slightly better, and it is good if they get cut off on one of the edges".
    // (Those three were in the 'left' and 'top' layouts, where the object hung in the middle with space all round it.)
    //  milestone: the trophy stands bottom-right, its handle off the right edge.  regular: the stairs stand on the foot, low and left, cut by the foot.
    //  streak: the row of spheres climbs to the right, the biggest one off the right edge.  catch: the bolt comes down from the top-right corner, its top cut off.
    // box: the object's own box in card px (left, top, width, height), as he placed it in his Figma frames (slice wrapped, section
    // "Passbook", 151:1223; his note, 9 Dec: "Normal passbook and cards should become like this"). It is used as it stands, over
    // the layout's place. The streak has no upright frame there (its page is sideways in the passbook), so it keeps its place.
    spot: {
      summary: { box: [60, 66, 230, 322] }, // the hand of glass cards sits low, clear of the words (his note, 10 Dec: "heavy overlap" on the last card)
      triple: { box: [61.64, 52, 229.24, 320.62] }, // the gift box (Figma 342:4306, option B), laid like busy and 11 lower so the lid clears the words
      busy: { box: [61.64, 41.29, 229.24, 320.62] } /* 22 left of where it was: 44 in was too close to the name at the foot (his notes, 10 Dec) */, milestone: { box: [75.48, 54.81, 233.78, 326.94] }, regular: { box: [14.56, 24.64, 315.4, 441.06] }, quick: { box: [9.75, 27.71, 303.46, 424.32] },
      bestie: { box: [59.2, 28.21, 252.9, 353.67] }, interest: { box: [57.23, 38.33, 268.13, 374.97] }, catch: { box: [19.9, -161.51, 346.19, 447.5] } /* 40 into the card (his note, 10 Dec: "the spark object is way far to the right") */, lucky: { box: [40.27, -17.92, 303.91, 425.03] },
      slab: { box: [-29.57, -9.43, 350.1, 489.53] }, glowup: { box: [32.8, -5.52, 289.7, 405.14] }, vibe: { box: [57.65, 25.29, 280.82, 392.71] },
      streak: { at: [72, 62], zoom: 1.3 },
      passport: { box: [87.5, 154.3, 222.3, 296.5] } /* 24 lower (his note, 10 Dec: "Lower it by 24 pixels") */, // his frame 308:4411 (312 wide), scaled to the card's 246
    },
    nudge: {} },
};
// The first eight cards have art in every set. The four added on 8 Dec (milestone, quick, slab, glowup) have it in the named
// and the in-app sets only, so in the other two they show the in-app picture. ponytail: draw them for a set if it ships.
const FIRST = new Set(['busy', 'regular', 'bestie', 'streak', 'interest', 'catch', 'lucky', 'vibe']);
// Where a brand's logo goes in the 'Personal headline' set's three brand pictures (studio glass): each holder's centre x, centre y and width,
// in card px (246 x 344; the pictures are 3:4, so 6px is cut from each side). Measured off the pictures with a 5% grid.
// The first holder is the main one; the spark card has two small ones for two more brands.
const SLOTS = { regular: [[123, 114, 111]], quick: [[125, 126, 103]], catch: [[122, 115, 89], [53, 141, 49], [193, 141, 49]] }; // y is 82 less than in the picture: these three are raised 24% of the card (see the set's lift)
// The cut-out set's four layouts. The first is his frame; the other three are the same card rearranged, so twelve in a row do
// not all look alike (his note, 8 Dec: "having the same layout again and again might get monotonous.. make a few more, keeping
// the fonts and mostly the colors the same way, but we can update the visual and the layout for a few in the middle of it where
// it makes sense"). Type, colours and margins are the frame's in all four; six cards keep the frame's layout, six take another (the set's `look`):
//  corner: the frame. Object bottom-right, words top-left, name bottom-left.
//  top: the object hangs from the top-right (the medal, the bubbles), smaller; the name goes top-left and the words sit at the foot.
//  left: the object bottom-left; the name moves to the bottom-right.
//  close: the object much bigger, low and nearly centred, cropped by the foot; the name goes top-left, over the words.
// at: where the object's middle goes, % of the card. zoom: its size against the frame's. words: 'foot' puts them at the bottom.
// name: 'bl' bottom-left, 'br' bottom-right, 'tl' top-left.
const CUT_LOOKS = {
  corner: { at: [71.15, 64.68], name: 'bl' },
  top: { at: [72, 29], zoom: 0.85, words: 'foot', name: 'tl' },
  left: { at: [27, 66], name: 'br' },
  close: { at: [56, 90], zoom: 1.2, name: 'tl' }, // low enough that the object's top stays under three lines of words
};
// Where a cut-out picture is drawn, in card px. In his frame the picture is 105.89% of the card and its object's middle is 49%
// across and 57% down it; nudge says how far off that a picture's own object is, and how much bigger it must be drawn.
const cutBox = (look, nudge = [0, 0, 1]) => {
  if (look.box) { const [left, top, width, height] = look.box; return { left, top, width, height }; } // a box given outright (spot)
  const k = (nudge[2] || 1) * (look.zoom || 1); const width = 1.0589 * CARD_W * k; const height = 1.0589 * CARD_H * k;
  return { left: (look.at[0] / 100) * CARD_W - (0.49 - nudge[0] / 100) * width, top: (look.at[1] / 100) * CARD_H - (0.57 - nudge[1] / 100) * height, width, height };
};
const faceOf = (set, card) => (set.cut ? `${set.dir}/${card.face || card.id}.webp` /* face: the picture deal() gave it (wrap.js) */ : set.personal ? `${set.dir}/${card.id}.jpg` : set.named ? `${set.dir}/${card.art}.jpg` : `${FIRST.has(card.id) ? set.dir : CARD_SETS.app.dir}/${card.id}.jpg`);

// The screen behind a face-up card: a mesh of four soft blobs over a deep base. The colours are slice's own
// (Valentino, violet, blue, coral) and are chosen against the card, so the card stands out on it instead of
// sinking into its own colour. [top-left, top-right, bottom-left, bottom-right, base]
// STAGE false: behind a face-up card the screen stays in the app's light or dark theme, nothing else. His note, 7 Dec:
// "The gradient ... is not clean. It looks really odd ... Let's just have it in light and dark mode and see how it looks."
// true brings the mesh and the glow back.
const STAGE = false;
// The background behind a face-up card: one soft two-colour gradient across the whole screen, corner to corner. The two
// colours are neighbours of the card's own colour, never the same as it (a violet card sits on pink into blue, an orange one
// on rose into amber), so the card stands out from its ground instead of sinking into it. They are laid thinly over the
// app's background: pastel on white, a deep muted tone on black, and text keeps the theme's colours in both.
// (The first version was a single tint centred behind the card, so the card covered nearly all of it.)
const WASH = {
  busy: ['#FFB3C7', '#C9B8FF'], regular: ['#D4C2FF', '#FFC9DC'], bestie: ['#FF9E7A', '#B48CFF'], streak: ['#7CC4FF', '#FF8DD6'],
  interest: ['#9AA6FF', '#FFB08F'], catch: ['#FF8DB6', '#FFC46B'], lucky: ['#FFA07A', '#B07CFF'], vibe: ['#8FD0FF', '#FFC2A1'],
  milestone: ['#FFB08F', '#F3D36B'], quick: ['#7FD9D0', '#C8E68C'], slab: ['#8FD0FF', '#9BE3C4'], glowup: ['#FF9EC0', '#FFB98A'], // the four cards added on 8 Dec: gold, green, teal, coral
};
const wash = ([a, b]) => `linear-gradient(155deg, ${a}52 0%, ${b}42 100%)`; // about a third and a quarter strength: clearly a ground, still pale enough for dark text
const MESH = {
  busy: ['#D30AD7', '#2B6ACF', '#FF6B8B', '#1B0A3C', '#0E0620'],
  regular: ['#D30AD7', '#7A3BFF', '#FF7A59', '#0B1B4D', '#0A0A24'],
  bestie: ['#2B6ACF', '#7A3BFF', '#D30AD7', '#2A0A3A', '#12061F'],
  streak: ['#D30AD7', '#FF6B8B', '#2B6ACF', '#1A0B33', '#0C0620'],
  interest: ['#2B6ACF', '#5B2BD9', '#FF7A59', '#1A0B33', '#0D0720'],
  catch: ['#5B2BD9', '#D30AD7', '#2B6ACF', '#1A0B33', '#0E0620'],
  lucky: ['#D30AD7', '#FF7A59', '#2B6ACF', '#2A0A3A', '#10061C'],
  vibe: ['#2B6ACF', '#D30AD7', '#FF6B8B', '#1B0A3C', '#0E0620'],
};
const mesh = ([a, b, c, d, base]) => `radial-gradient(75% 45% at 8% 10%, ${a}cc 0%, transparent 70%), radial-gradient(60% 40% at 96% 26%, ${b}b3 0%, transparent 70%), radial-gradient(75% 50% at 18% 96%, ${c}99 0%, transparent 70%), radial-gradient(70% 50% at 100% 88%, ${d} 0%, transparent 75%), ${base}`;

// The cards are not written here. wrap.js holds the templates and the user records; deal(user) gives one user's pack, which
// can be 3 cards or 8. A card is a kind of insight, not a brand or a number: the art says the kind, and the words carry
// the person's own brand, name and number. Nothing below may assume a count.
const KEPT = [-2, 1.25, -1, 1.75, -1.5, 2, -1.25, 1.5]; // each card's turn on the last page, from his frame 255:9391 (Figma's angles are anticlockwise, CSS's clockwise)
const CARD_W = 246; const CARD_H = 344; const EDGE = (32 * CARD_W) / 312; // every word on a card stays 32 in from every edge, in his 312-wide frame (25.2 here). His note, 10 Dec: "the whole card should have a 32 interior margin, all cards"
// (before it the words sat 14 off the foot, so on some cards they were very close to the bottom edge)
 // taller than the art's 3:4 (328), so the big card takes up more of the screen; the art is cropped a little at its sides to fill it. His notes, 8 Dec: "the cards in the center can be slightly taller to take up more area" (it went to 360), then "make the cards height a little lower so it doesnt interact with the bottom table"
if (import.meta.env.DEV) { const b = cutBox(CUT_LOOKS.corner); console.assert(Math.abs(b.left - 0.1926 * CARD_W) < 0.5 && Math.abs(b.top - 0.0432 * CARD_H) < 0.5, 'cutBox'); } // the frame's own layout comes out as the frame has it: 19.26% in, 4.32% down
const PACK_W = 330; const PACK_H = 440; // the pack image's box; the pack itself is the middle of it
// The pack's art (debug panel, Card pack: pack). Every one is drawn into the same place, so nothing else changes with the art:
// the pack fills x 61 to 269 and y 20 to 420 of the box. box: the pack's edges in the image, px. plain: stretches of bare
// foil, px down the image, that are squeezed so a tall slim pack comes out the shape of a card booster without squashing
// the art printed on it. print: where the wordmark block starts, px down the box (none: the art carries its own lettering).
// small: a smaller print, where the bare foil is short. paint: the image model's lettering has to be painted out first.
// gem and fan were generated in Figma on 8 Dec with no lettering, after feedback that the first pack "looks like a chocolate
// pack": flat foil, straight sealed bands and cards on the front, not a pillowy wrapper with a mascot.
const PACKS = {
  // the first one, and the default: a glossy holo pouch with the S guy on it. Used as it is, its lettering painted out. His
  // verdict on the two below, 8 Dec: "the old pack was better.. this new ones seems pretty bland".
  sguy: { src: '/recap/cards/pack-mid.jpg', print: 308, paint: true },
  // His own pack art, from the wrapped Figma file, 8 Dec. Both carry their own lettering and are used exactly as they are:
  // nothing painted out, no print set over them. lockup (node 109:3494, "use this for the card pack") is the default: violet
  // foil with a big slice wrapped 2026 lockup and no mascot. wrapped (node 109:3493) has the S guy over a smaller lockup.
  lockup: { src: '/recap/cards/pack-wrapped-2026.jpg' },
  wrapped: { src: '/recap/cards/pack-wrapped.jpg' },
  gem: { src: '/recap/cards/pack-gem.jpg', box: [240, 83, 719, 1195], plain: [[150, 225], [775, 1090]], print: 306, small: true },
  fan: { src: '/recap/cards/pack-fan.jpg', box: [226, 39, 733, 1240], plain: [[135, 300], [800, 1125]], print: 303, small: true },
  // A box in place of the pack, to try. His words, 8 Dec: "lets also explore a box instead of card pack, same visual"; of three
  // boxes on a pick board in Figma he took the lidded one (wrapped file, node 142:1223). fit: the box's edges in the image,
  // px; it is drawn at its own shape, as tall as the packs. lid: where the lid meets the base, px down the box. A box is not
  // cut open: its lid lifts off (Pack, and the stage's drag).
  box: { src: '/recap/cards/box-lidded.jpg', fit: [160, 106, 798, 1175], lid: 139 },
  // A tuck box in the Passbook cover's board. It is not a picture: TuckBox.jsx builds it, and a tap opens it (untuck, below).
  // His note, 9 Dec: "We wanted a tuck box like that for the card one at the start, where I tap, the box opens, and the cards come out".
  tuck: { tuck: true },
};
const PACK_L = 61; const PACK_R = 269; const SPAN = PACK_R - PACK_L; // the pack's left and right edge inside the box
const LID_GO = 96; const LID_ENOUGH = 48; const LID_MAX = 130; // the box's lid, px lifted: it opens itself at LID_GO, opens on letting go past LID_ENOUGH, and never follows the finger past LID_MAX
const TEAR_Y = 62; // where the top comes off, px down the box: just under the top crimp strip
const PACK_DY = -8; // the pack sits a touch above the middle of the screen, as in his Figma frame of the first page (wrapped file, node 112:1223; 8 Dec). It was 46, under a heading that is gone.
const DECK_DY = 8; // the open deck sits in the middle of the screen. (It was 46, the middle of the room under the app bar; but that bar is nearly empty, so the stack read as low. His note, 7 Dec: "the whole deck is a little lower on the screen. It's not visually in the center.")
const FONT = 'Rubik, sans-serif';
const text = (size, line, weight, color) => ({ margin: 0, fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: `${line}px`, color });
// Type, from the DLS 2.0 text styles (read from the library, 7 Dec): nothing on this screen uses a size outside them.
const H1 = { ...text(32, 40, 500, 'var(--text-primary)'), textWrap: 'balance' }; // Header/H1: short, high-emphasis text. The insight sentence. Its lines are evened out, so none is left with one word
const H2 = { ...text(24, 32, 500, 'var(--text-primary)'), letterSpacing: '0.48px', textWrap: 'balance' }; // Header/H2: the screen's title
const BODY = { ...text(16, 24, 400, 'var(--text-secondary)'), letterSpacing: '0.32px', marginTop: 8 }; // Paragraph/Body Normal, 8 under its title
const NO_SELECT = { userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' };
const SOFT = 'rgba(255,255,255,0.7)';
const fill = { position: 'absolute', inset: 0 };
const clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));

// Where card i sits once the pack is open, measured from the centre of the screen.
// step: the card in play. flipped: is it face up. step === N: the pack is done.
const MESS = [[-3, 2, -4], [2, -4, 2.5], [4, 3, -2], [3, -3, 3.5], [-2, 4, -3], [-4, -2, 4], [2, 3, -2.5], [-3, -4, 3]]; // a loose pile's x, y nudge (px) and lean (deg) per card; now only the lean is used, for the stack just out of the pack
const FLIP = { spin: 1, stiffness: 120 }; // the standard flip. No damping here: every flip is damped exactly enough to stop face up without swinging past (see Card)
// In 'Different each time' each card also turns over its own way: some to the left, some to the right, some quick, some lazy.
const FLIPS = [FLIP, { spin: -1, stiffness: 150 }, { spin: 1, stiffness: 95 }, { spin: -1, stiffness: 120 }, { spin: 1, stiffness: 160 }, { spin: -1, stiffness: 100 }, { spin: 1, stiffness: 135 }, { spin: -1, stiffness: 120 }];
// Where each open card lands in the 'Different each time' version: x, y, size, lean. All stay bottom-right, a little
// off the right edge and over part of the small deck; what changes is how far in, how low and which way they lean.
const LANDINGS = [[41, 128, 1.4, 6], [26, 146, 1.36, -5], [54, 116, 1.42, 9], [18, 134, 1.38, -3], [48, 152, 1.36, 4], [30, 118, 1.44, -7], [58, 140, 1.4, 8]];

// The card screens' layouts (debug panel, Card pack: layout). Two are left: 'Words below' and 'Centred' were taken out on his word, 8 Dec.
//  up: the face-up card [x, y, size, lean]. deck: the small deck
// [x, y]; a null y means just above the bottom of the screen. end: the last card, which has no deck beside it [x, y, size].
const LAYOUT = {
  corner: { up: [41, 128, 1.4, 6], deck: [-150, 290], end: [0, 96, 1.4] }, // words top-left; the card bottom-right and off the edge
  // Words in card, after his Figma frame (8 Dec, wrapped file node 109:4004): one big card that carries its own words. fit: the
  // card is the screen's width less 24px each side and starts 32px under the app bar; the rest of the deck is a small fan
  // row of the cards still to come (tray, in poseOf), in the middle of the room under it. Worked out in poseOf, because it depends on the screen.
  inside: { fit: true, still: true },
};


// h: the screen's height, px. The collection is laid out inside the room it leaves.
// focus: on the collection, the card brought to the middle (the others step back).
// top: the card last picked. It keeps the highest place while it travels back, so it never passes under another card.
// vary: each open card lands a little differently from the last (debug panel: Card pack: open card).
// layout: one of LAYOUT. n: how many cards this user's pack has. wide: the screen's width, px. under: where the app bar ends, px down the screen.
// 'Words in card' on this screen: where the big card starts, its size, and the row's line (the middle of the room left under the card, px below the screen's centre).
// The last page: every card, three to a row, 32px in from each side ("the margin of the last screen should be 32"), in the
// room from under the page's heading to 32 off the bottom; no button on this page (Share was its one button for an hour, then: "dont
// need the main CTA to be share, it can go back as an icon on the top right"). (Four to a row was tried on his word and taken back the same
// day: "the 3-4 grid was better lets revert to that".) A card is as wide as three across allow with 32 between them, whatever
// the height ("way too close to each other, maintain more gap, each card can be made slightly smaller", then "cards can be more
// smaller maintain more gap"). If the rows fit with at least 20 between them, they spread over the room (never more than 32
// apart) around its middle. If they do not (a shorter phone, or a bigger pack), they start at the top, 28 apart, and the page scrolls (his note, 8 Dec: "this page
// can also have a scroll on some devices"). All in px from the screen's centre.
// first: the first row's centre. end: the last row's foot.
// words: the heading block's own height, measured (64 with the line under the heading on one row, 88 when it wraps to two).
// cols: 3, or 2 for the two-column version (debug panel, Card pack: last page, Two columns): bigger cards, 16 apart both ways,
// each with its name on it large enough to read (Card's `title`). His note, 8 Dec: "In the grid summary case, let's try another
// version, which is a two-column grid.. so that at least the name of the card is visible". Twelve cards are six rows, so it scrolls.
export const gridOf = (n, h, foot, wide, under, words = 88, cols = 3, loose = false) => {
  if (loose && cols === 3) { // his frame "04 Collection" (255:9391, 10 Dec: "let's use this layout for the cards on the last page.. a little rotated, so it feels naturally kept"): on a 360 screen the cards are 79.3 wide, columns 106.8 apart, rows 140.2, a short last row centred 97.8 apart; scaled to the width
    const k = wide / 360; const size = (79.3 * k) / CARD_W; const tall = CARD_H * size; const pitch = tall + 34.5 * k; const pad = Math.max(32, foot - 18);
    // the rows sit in the middle of the room between the heading and Replay (its top is foot + 48 off the bottom), 24 under the heading at
    // least. His note, 10 Dec: "the cards should be center the rest of the remaining vertical area" (the frame: 56 above and below). It was 37 under the heading.
    const rows = Math.ceil(n / cols); const roof = -h / 2 + under + 16 + words; const floor = h / 2 - foot - 48;
    const first = Math.max(roof + 24 + tall / 2, (roof + floor) / 2 - ((rows - 1) * pitch) / 2);
    return { size, pitch, first, fits: true, pad, across: 106.8 * k, short: 97.8 * k, end: first + (rows - 1) * pitch + tall / 2 };
  }
  const pad = Math.max(32, foot - 18); const roof = -h / 2 + under + 16 + words + 24; // the heading block starts 16 under the app bar; the cards start 24 under its last line. (It was a fixed 134: room for a two-row block and 30 under it, so a one-row block had 54 under it. His note, 8 Dec: "there is too much space between the first card and the text above it")
   const bottom = h / 2 - pad; const rows = Math.ceil(n / cols); const gap = cols === 2 ? 16 : 32; // pad: the bottom margin, 32, more where the phone's safe area is deeper
  const size = (wide - 48 - gap * (cols - 1)) / cols / CARD_W; /* 24 at each side, two columns or three, in line with the heading (his note, 10 Dec: "let's make it 24 for the whole page") */ const tall = CARD_H * size; const fits = rows * tall + (rows - 1) * 20 <= bottom - roof; // 32 between cards across, the same as the margins (it was 12, then 20), and at least 20 down
  const pitch = rows > 1 ? (cols === 2 ? tall + gap : fits ? Math.min((bottom - roof - tall) / (rows - 1), tall + 32) : tall + 28) : 0;
  const first = roof + tall / 2; // always from the top. (Rows that fit with room to spare used to sit around the middle of that room, which on a tall phone left over 100px under the text.)
  return { size, pitch, first, fits, pad, across: CARD_W * size + gap, end: first + (rows - 1) * pitch + tall / 2 };
};
export const fitOf = (h, foot, wide, under) => { const from = under + 32; const size = Math.min((wide - 48) / CARD_W, (h - foot - from - 110) / CARD_H); return { from, size, row: h / 2 - foot - 52 }; }; // row: the hand of cards rests on the bottom margin (a lying card is about 97 tall, so its foot is on the line the buttons used to stand on). It was halfway between the big card and that line. His note, 8 Dec: "the skewed cards should be lower"
// One place in the row under the big card, face down: p, its place, 0 to count - 1; deckY, the row's line (fitOf's row); kind,
// the look (rowLooks.js, or 'fan', which keeps its own numbers). The first place is on top. Shared by the cards still to come
// (tray, in poseOf) and the strip's fixed row of every card and the summary.
export const rowPlace = (p, count, deckY, wide, kind) => {
  if (kind !== 'fan') { const r = rowLook(kind, p, count, wide, 0.36, true); return { x: r.x, y: deckY + r.dy, scale: r.scale, scaleY: 1, skewX: 0, rotate: r.rotate, rotateY: 0, opacity: 1, zIndex: count - p }; } // another look from the debug panel: these stand, they are not squashed to lie down
  const gap = Math.min(13, (wide - 48 - CARD_W * 0.36) / Math.max(1, count - 1)); const at = p - (count - 1) / 2; // its place: 0 is the middle
  return { x: at * gap, y: deckY + Math.abs(at) * 0.6, scale: 0.36, scaleY: 0.78, skewX: -at * 1.4, rotate: at * 1.6, rotateY: 0, opacity: 1, zIndex: count - p }; // a tight hand of cards: 13px apart at most, a slight lean and shear (it was 30px, 3 and 3.9 degrees a card, and the end cards came out as slanted slabs. His note, 8 Dec: "the skewed cards below are looking weird.. make them sharper.. and spread less")
};
// strip: 'Words in card' with the summary card as the last page. His notes, 10 Dec: "Decided to have the cards open up and go
// back to the bottom rather than going away from the screen. The last card, which is the summary card, should also be at the
// bottom. Once all cards are opened, it should handle pagination like it's in a photos app, where you tap and scroll between,
// and it changes in the center with a subtle, elegant animation of the card appearing and disappearing, maybe a subtle scale
// up and down." And: "Also, with this updated structure, there is no last page. The summary page is the last page, and the
// user can scroll between all the others. It should be like photos: when you scroll over them, there's sort of a haptic, and
// it switches in the center." So one row of n places for the whole flow: the cards in order, the summary the last of them (it is
// the deck's last card, n - 1: "The last card should also appear the same way as the others. It should be a part of the deck.",
// 10 Dec). A card seen goes back down to its own place face up; the place of the card in play is empty. At the end no card
// leaves the row: the one shown in the middle (focus; none is the summary) is a copy (PackGame), its place lifted 10, in its own stacking.
export const stackPitch = (wide, size) => wide / 2 + (CARD_W * size) / 2 + 28; // one place to the next round the ring: a neighbour waits wholly off the screen, so only the card in play shows (his note, 10 Dec: "more space.. i should not be able to see the next card")
export function poseOf(i, step, flipped, h = 874, focus = null, top = null, vary = false, foot = 32, layout = 'corner', n = 8, wide = 402, under = 118, words = 88, cols = 3, row = 'fan', strip = false, opened = -1) { // opened: the strip, the furthest card turned so far // row: how the cards under a fitted card lie (rowLooks.js)
  const L = LAYOUT[layout] || LAYOUT.corner;
  let up = L.up; let end = L.end; let deckY = L.deck ? L.deck[1] ?? h / 2 - foot - 70 : 0;
  if (L.fit) { // the card starts 32 under the app bar. Its size also gives way on a short screen, to leave 110px for the fan
    const { from, size, row } = fitOf(h, foot, wide, under); const y = from + (CARD_H * size) / 2 - h / 2;
    up = [0, y, size, 1.4]; deckY = row; // 1.4: the lean, in degrees, at its middle value (see tip)
    end = [0, (under + h - foot) / 2 - h / 2, size]; // the last card has no row under it, so it sits in the middle of the room under the app bar (his note, 8 Dec: "the last card can be centered.. as there is no deck at the bottom")
  }
  strip = strip && !!L.fit;
  if (strip && (i < step || step === n)) { const r = rowPlace(i, n, deckY, wide, row); return { ...r, rotateY: 180, ...(step === n && (focus ?? n - 1) === i ? { y: r.y - 10 } : null) }; } // the one shown is only lifted, never put over the others (his note, 10 Dec: "In the pagination, the selected card should never overlap the others. It should just be a little move up, slightly, like it's moving up right now.")
  if (strip && i === step && flipped && step === n - 1) return { x: up[0], y: up[1], scale: up[2], rotate: 0, rotateY: 180, opacity: 1, zIndex: 20 }; // the summary lands straight, as its copy at the end stands // seen: face up in its place
  if (step === n && focus === i) return L.fit ? { x: end[0], y: end[1], scale: end[2], rotate: 0, rotateY: 180, opacity: 1, zIndex: 40 } : { x: 0, y: -16, scale: 1.4, rotate: 0, rotateY: 180, opacity: 1, zIndex: 40 }; // picked out of the collection, alone: it and its two lines sit centred in the room under the app bar, so a little below the screen's own middle
  if (step === n) { // the collection (see gridOf)
    const { size, pitch, first, across, short } = gridOf(n, h, foot, wide, under, words, cols, !!(LAYOUT[layout] || LAYOUT.corner).fit && !strip);
    // The last card flipped takes the first place (top row, first column) and the others follow it in order. It is the one card
    // on screen when the collection forms, in the middle; going up and left it clears the way for the others coming in from the
    // right, so nothing crosses it. (In the last place it sat under their paths.) His note, 7 Dec.
    const ring = !!(LAYOUT[layout] || LAYOUT.corner).fit && !strip; // the row (they slide up into place, see gin): in order, and a short last row keeps to the columns, not centred (his note, 10 Dec: "the grid should follow the grid")
    const slot = ring ? i : (i + 1) % n;
    const row = Math.floor(slot / cols); const inRow = ring && cols !== 3 ? cols : Math.min(cols, n - row * cols); const col = slot % cols; const loose = ring && cols === 3; // his frame: the short last row is centred
    // A plain grid: every card straight and exactly on its place. (Until 8 Dec each was nudged a few px and leaned a couple of
    // degrees, "slightly messy but in order", his note of 7 Dec. His note, 8 Dec: "Let's organize these properly in a grid, with
    // no rotation. Let's not scatter them. Let's just keep them plain, simple, and clean in a grid.")
    return { x: (col - (inRow - 1) / 2) * (loose && inRow < cols ? short : across), y: first + row * pitch, scale: size, rotate: loose ? KEPT[i % KEPT.length] : 0, rotateY: 180, opacity: focus == null ? 1 : 0, zIndex: i === top ? 39 : i };
  }
  // The row under a fitted card: every card still to come, face down, the next one on the left and on top. A card that has been
  // turned leaves the screen like in the other layouts and they all come back at the end, so the row shrinks as you go: it is
  // also the pagination. The cards are squashed and skewed a little against their lean, so they read as cards lying down,
  // seen from above. His notes on the build, 8 Dec: "we should be showcasing all the cards at the bottom", "the cards at the
  // bottom is the pagination", then "let's not put back the cards in the bottom after opening.. remove them from the screen
  // and get them all back at the end".
  // The strip: each card keeps its own place, and a card once opened stays face up for good, ahead of the card in play too (his
  // note, 10 Dec: "Once the cards have opened and I press back, they should not close back again. They should not flip.").
  // The row ('Words in card' without the strip, so the default): the cards come out of the pack face up and lie in one row in
  // order, the first in the middle and the rest waiting to its right; the one in play is centred at the screen's visual middle,
  // its neighbours just peeking at the edges. Every card keeps its own place in the row (stackPitch apart) and the whole row is
  // slid by one value (PackGame's rowX), with the finger and on a spring after, so a swipe or a tap either way is one smooth move.
  // His notes, 10 Dec: "the cards need to be in the center of the screen.. visual center where it feels balanced", "lets
  // orchestrate a motion where the cards are in order.. and then the tap right and left.. and slide right and left will work much
  // better", "the card should open with insight side up.. and they wont ever flip".
  if (L.fit && !strip) { const d = Math.abs(i - step); return { x: i * stackPitch(wide, up[2]), y: (under + h - foot) / 2 - h / 2 - 12, scale: up[2], rotate: 0, rotateY: 180, opacity: d <= 2 ? 1 : 0, zIndex: 20 - d }; }
  const tray = () => (strip ? { ...rowPlace(i, n, deckY, wide, row), rotateY: i <= opened ? 180 : 0 } : rowPlace(i - step - 1, n - step - 1, deckY, wide, row));
  if (i < step) return { x: 480, y: up[1], scale: up[2], rotate: 20, rotateY: 180, opacity: 0, zIndex: 0 }; // seen: off to the right
  // tip: in a layout whose cards all land in one place, each leans a very little, left then right, by 1, 1.4 or 1.8 degrees, so
  // one card after another does not arrive the same way (his note, 8 Dec: "the cards should be slightly tilted when viewed,
  // very slightly so the motion doesnt feel monotonous").
  const tip = L.still ? (step % 2 ? -1 : 1) * up[3] * (0.7 + (step % 3) * 0.3) : up[3];
  if (i === step && flipped && step === n - 1 && !strip) return { x: end[0], y: end[1], scale: end[2], rotate: L.still ? tip : 0, rotateY: 180, opacity: 1, zIndex: 20 }; // the last card: no deck is left beside it, so it sits whole and straight
  if (i === step && flipped && vary && up[3] && !L.still) { const [x, y, scale, rotate] = LANDINGS[step % LANDINGS.length]; return { x: x - 41 + up[0], y: y - 128 + up[1], scale: scale - 1.4 + up[2], rotate, rotateY: 180, opacity: 1, zIndex: 20 }; } // the landings are written for the corner layout; other leaning layouts shift them. A straight layout does not vary.
  if (i === step && flipped) return { x: up[0], y: up[1], scale: up[2], rotate: tip, rotateY: 180, opacity: 1, zIndex: 20 }; // face up. In the corner layout: bottom-right and big, a little off the right edge, its left edge over part of the small deck (not all of it)
  const k = i - step; // place in the deck, 0 on top
  if (step === 0 && !flipped) return { x: k * 1.5, y: DECK_DY - k * 1.5, scale: 1, rotate: k ? MESS[k % MESS.length][2] * 0.6 : 0, rotateY: 0, opacity: 1, zIndex: n - k }; // just out of the pack: they come forward to a full-size stack in the middle, the top card straight and the rest a little loose
  // The rest of the deck while you flip: small, bottom-left. His call, 7 Dec ("the rest of the cards on the bottom left were a much
  // better placement. This in the center is very weird"), after seeing the full-size stack kept behind the face-up card. The cost is a
  // longer trip for each next card as it turns; if that swoop reads badly, tune the flip (start the turn later), not this position.
  if (L.fit) return tray();
  return { x: L.deck[0] + k * 1.2, y: deckY - k * 1.2, scale: 0.36, rotate: -4, rotateY: 0, opacity: 1, zIndex: n - k };
}
if (import.meta.env.DEV) { // the check: the strip's row is centred (its first and last places mirror each other), and a card seen lies face up in its place
  const a = rowPlace(0, 9, 320, 402, 'shelf'); const b = rowPlace(8, 9, 320, 402, 'shelf'); const s = poseOf(1, 3, true, 874, null, null, false, 50, 'inside', 8, 402, 118, 88, 3, 'shelf', true);
  console.assert(Math.abs(a.x + b.x) < 0.01 && a.y === b.y && a.zIndex === 9 && b.zIndex === 1 && s.rotateY === 180 && s.opacity === 1 && s.scale === 0.36, 'rowPlace');
}
// Leaving the pack. The cards do not travel: they wait in the middle of the screen, inside the pack and hidden by it; once the
// top is cut off, the pack slides down off them, and they grow to full size where they are (phase 'open'). So the eye stays
// in the middle from the cut to the first card. (They used to rise out of the mouth and then come back down to the middle.
// His note, 8 Dec: "at every point the focus should stay in the center.. right now on opening the cards go up then down,
// rather we can have the pack come off from the bottom".) In the pack they are one size, narrower than its waist.
const FIT = 0.68; // a card's size while it is in the pack: narrower than the pack's waist, so nothing shows past its sides
const IN_PACK = { x: 0, y: DECK_DY, scale: FIT, rotate: 0, opacity: 1 }; // where the open stack will be, so nothing has to move
const emerge = (i, n, sink = 0) => ({ x: 0, y: DECK_DY + sink - i * 1.5, scale: FIT, rotate: 0, rotateY: 0, opacity: 1, zIndex: n - i }); // the same place; each card a hair higher than the one over it, so the stack has edges
// Leaving the tuck box, the cards do travel, because that is the point of a box: they slide up out of its mouth while it goes
// down off them (TuckBox.jsx). In the box they are one flush block, hidden behind its front board. Out of it each is a hair
// higher than the one over it, and the top of the stack is exactly where the top of the full-size stack will be, so when
// they then come forward they grow down and out from that edge and never drop back.
const TUCK_RISE = (CARD_H * (1 - FIT)) / 2;
const boxed = (i, n, out, sink = 0) => ({ x: 0, y: DECK_DY + sink - (out ? TUCK_RISE + i * 1.5 : 0), scale: FIT, rotate: 0, rotateY: 0, opacity: 1, zIndex: n - i });
const BACK_IN = 0.45; // seconds the card before takes to come back in, when you go back a card
const EXIT = 0.28; // seconds a face-up card takes to leave when the next is asked for
// A step asked for while a card is still moving, in the strip (debug panel, Card pack: fast taps). His note, 10 Dec: "we need
// some sort of handling for when the user switches the pages really fast. He taps the forward tap, tap, tap, tap, tap really
// fast and then goes back really fast. That should be smooth and seamless", then "We should just appearance-switch cards in that
// scenario. Like we're doing in the end but if the user does it in between the card motions maybe blocking the user till the
// animation happens is also a good solution. Consider which is the best user experience, and let's push that. Let's make the
// top two." 'switch': the cards go at once to their places and the new card fades in, as on the last page. 'wait': the tap is
// ignored until the move has landed. At rest a step is always the full move.
export const stepKind = (mode, moving) => (!moving ? 'full' : mode === 'wait' ? 'drop' : 'swap');
const RUSH = 280; // ms: an item in the middle replaced sooner than this was passing through, so it goes and the next comes at once (no fades piling up)
if (import.meta.env.DEV) console.assert(stepKind('switch', false) === 'full' && stepKind('wait', false) === 'full' && stepKind('switch', true) === 'swap' && stepKind('wait', true) === 'drop', 'stepKind');
const SLOW = (import.meta.env.DEV && Number(new URLSearchParams(window.location.search).get('slow'))) || 1; // ?slow=6 plays the opening six times slower, to review it
const MOVE = { type: 'spring', stiffness: 170 / SLOW ** 2, damping: 20 / SLOW }; // a little overshoot, so cards land rather than stop
const PACK_OFF = { duration: 0.7 * SLOW, ease: [0.45, 0, 0.85, 0.6] }; // the pack lowering away: a slow start, then it goes

// The pack photo has a black background. Clear it (everything dark that is joined to the
// edge), so the pack is a real cut-out and cards can rise from behind it.
// ponytail: a plain flood fill at one threshold; swap for a PNG with alpha if the art is redrawn.
// A tap you can feel. Android: the Vibration API, for the given milliseconds. iPhone: Safari has no such API, but toggling a
// switch checkbox plays one light tick, so a hidden one is made, clicked through its label and removed (the ios-haptics
// trick; iOS 17.4 or 18 on, and only from inside a real tap). On the iPhone it is always that one tick: ms has no effect.
// ponytail: not checked on a phone; if a later iOS stops scripted clicks from ticking, this falls silent and nothing else breaks.
// The haptic score: one entry per beat of the pack, timed to what is on screen. Each is an Android pattern
// (buzz, pause, buzz, ... in ms): a light touch is 8 to 10, a landing 16 to 18, the tear 36. On iPhone each plays as one tick.
// A new beat replaces one still playing, so quick taps never pile up.
const BUZZ = {
  zip: 6, // while slashing: one every 12px of the cut, growing to 20ms by the far side, so the tear rattles and builds under the finger
  off: [36, 800, 10, 1140, 18], // the top comes off; the cards have risen out of the mouth (0.85s); the stack has come forward (2s)
  tuck: [10, 150, 14, 690, 10, 830, 18], // the tuck box: the tap; its flap springs open (0.16s); the cards are out (0.86s); the stack has come forward (1.7s)
  shut: [8, 50, 8], // a slash that fell short: the top closes again
  flip: [10, 300, 18], // the tap, then the first card landing face up
  across: [10, 650, 18], // the same for a card that comes over from the deck, turning in the middle of its move: it lands at about 0.7s
  deal: [10, 380, 8, 32, 8, 32, 8, 32, 8, 32, 8, 32, 8, 32, 8, 32, 8, 170, 22], // the last tap; eight cards landing 40ms apart; the buttons arriving
  pick: [10, 330, 16], // a card picked out of the collection: the tap, then it arriving in the middle
  home: [10, 330, 12], // it going back to its place
};
// The pack plays its own haptics (the proto's every-button tick is utils/haptics.js; the stage and the cards opt out of it
// with data-haptic="off", because that plain tick would cut these patterns short). On iPhone a tick can only come from a
// finger toggling a switch, so Feel is an invisible one laid over the stage and each card: one tick per tap, no patterns.
// pan: a card on the last page, where a finger dragged over it has to scroll the page (his note, 10 Dec: "the last page is not scrolling when scrolling on the card"; 'none' kept iPhone from ever starting the scroll there).
const Feel = ({ box, pan }) => (IPHONE ? <input ref={box} type="checkbox" switch="" aria-hidden="true" tabIndex={-1} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', margin: 0, opacity: 0, touchAction: pan ? 'pan-y' : 'none', WebkitTapHighlightColor: 'transparent' }} /> : null);

// The phone's tilt, for leaning a card. gravity: which way is down in the phone's own axes; unlike the raw angles it never
// jumps when the phone passes upright. leanFrom: how far the phone has turned since it was held at g0, as [sideways, forward],
// each the sine of the angle and 0 at g0.
const gravity = (beta, gamma) => { const b = beta * Math.PI / 180; const c = gamma * Math.PI / 180; return [Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)]; };
export function leanFrom(g0, g) {
  const u = [1 - g0[0] * g0[0], -g0[0] * g0[1], -g0[0] * g0[2]]; // the phone's sideways axis, with the part along g0 taken out
  const n = Math.hypot(...u); if (n < 0.3) return [0, 0]; // held on its side: sideways and down are the same line
  const v = [g0[1] * u[2] - g0[2] * u[1], g0[2] * u[0] - g0[0] * u[2], g0[0] * u[1] - g0[1] * u[0]];
  const along = (p) => (p[0] * g[0] + p[1] * g[1] + p[2] * g[2]) / n;
  return [along(u), along(v)];
}
if (import.meta.env.DEV) { // the check: nothing at the start, the right way for each turn, and no jump where the angles wrap (80, -10 is 100, 170)
  const at = (b, c, b0 = 45, c0 = 0) => leanFrom(gravity(b0, c0), gravity(b, c));
  console.assert(Math.abs(at(45, 0)[0]) < 1e-9 && Math.abs(at(45, 0)[1]) < 1e-9 && at(45, 20)[0] > 0.2 && at(65, 0)[1] > 0.3 && Math.abs(at(100, 170, 80, -10)[0]) < 1e-9, 'leanFrom');
}

const packArt = {};
function loadPack(kind) {
  const art = PACKS[kind] || PACKS.lockup;
  if (art.tuck) return Promise.resolve(null); // the tuck box has no picture to cut out
  packArt[art.src] ||= new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const W = PACK_W * 3; const H = PACK_H * 3; // the box, at 3x
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      let solid = null; // for a box: the part of the canvas that is box for certain
      if (art.fit) {
        const [x0, y0, x1, y1] = art.fit; const tall = (PACK_H - 72) * 3; const k = tall / (y1 - y0); const w = (x1 - x0) * k; const X0 = (W - w) / 2; const Y0 = 36 * 3;
        ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, X0, Y0, w, tall);
        solid = [X0 + 6 * k, Y0 + 64 * k, X0 + w - 6 * k, Y0 + tall - 4 * k]; // below the lid's slanted top face its sides are straight
      } else if (!art.box) ctx.drawImage(img, 0, 0, W, H);
      else { // band by band, top to bottom: the art at one scale, the bare foil between squeezed by whatever makes the whole pack fit
        const [x0, y0, x1, y1] = art.box; const X0 = PACK_L * 3; const wide = SPAN * 3; const Y0 = 60; const tall = H - 120;
        const k = wide / (x1 - x0); const bare = art.plain.reduce((sum, [a, b]) => sum + (b - a), 0) * k;
        const squeeze = (bare - ((y1 - y0) * k - tall)) / bare;
        const cuts = [y0, ...art.plain.flat(), y1]; let y = Y0;
        for (let i = 0; i < cuts.length - 1; i++) { const h = (cuts[i + 1] - cuts[i]) * k * (i % 2 ? squeeze : 1); ctx.drawImage(img, x0, cuts[i], x1 - x0, cuts[i + 1] - cuts[i], X0, y, wide, h + 1); y += h; }
      }
      const d = ctx.getImageData(0, 0, W, H); const p = d.data;
      if (art.paint) {
      // The image model drew its own lettering on the foil ("slice wrapped", "2026 · 8 cards"), in a face that is not slice's.
      // It is painted out here: the patch is refilled from the foil along all four of its edges (a Coons patch: each pixel is
      // the blend of the edge above, below, left and right of it), so no edge of the patch shows. The real wordmark is set
      // over the same spot in Pack.
      // ponytail: tuned to pack-mid.jpg; redraw the art without lettering and this goes.
      const [x0, y0, x1, y1] = [0.26 * W, 0.716 * H, 0.74 * W, 0.826 * H].map(Math.round);
      const near = (x, y, k) => { let sum = 0; let n = 0; for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) { sum += p[((y + dy) * W + x + dx) * 4 + k]; n++; } return sum / n; };
      const w = x1 - x0; const h = y1 - y0;
      for (let k = 0; k < 3; k++) {
        const top = Array.from({ length: w + 1 }, (_, i) => near(x0 + i, y0 - 8, k)); const bot = Array.from({ length: w + 1 }, (_, i) => near(x0 + i, y1 + 8, k));
        const left = Array.from({ length: h + 1 }, (_, j) => near(x0 - 8, y0 + j, k)); const right = Array.from({ length: h + 1 }, (_, j) => near(x1 + 8, y0 + j, k));
        for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
          const u = i / w; const v = j / h;
          const fillIn = (1 - v) * top[i] + v * bot[i] + (1 - u) * left[j] + u * right[j] - ((1 - u) * (1 - v) * top[0] + u * (1 - v) * top[w] + (1 - u) * v * bot[0] + u * v * bot[w]);
          const soft = Math.min(1, i / 10, (w - i) / 10, j / 10, (h - j) / 10); // feathered into the foil at the patch's rim
          const at = ((y0 + j) * W + x0 + i) * 4 + k; p[at] += (fillIn - p[at]) * soft;
        }
      }
      }
      const seen = new Uint8Array(W * H); const stack = [];
      const push = (i) => { if (seen[i] || p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] >= 60) return; if (solid) { const x = i % W; const y = (i - x) / W; if (x > solid[0] && x < solid[2] && y > solid[1] && y < solid[3]) return; } seen[i] = 1; stack.push(i); };
      for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
      while (stack.length) { const i = stack.pop(); const x = i % W; p[i * 4 + 3] = 0; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < W * (H - 1)) push(i + W); }
      ctx.putImageData(d, 0, 0); c.toBlob((blob) => { const url = URL.createObjectURL(blob); const im = new Image(); im.src = url; (im.decode ? im.decode() : Promise.resolve()).then(() => ok(url), () => ok(url)); }, 'image/png'); // encoded off the main thread, and decoded before it is handed over, so the pack does not make the page stutter as it slides in
    };
    img.onerror = () => fail(new Error(`recap art missing: ${art.src}`));
    img.src = art.src;
  });
  return packArt[art.src];
}

// Cut the pack out ahead of time, while the app is idle, so opening the recap never waits on it (the wait showed as a late pop).
if (typeof window !== 'undefined') (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(() => { loadPack(loadSettings().packLook).catch(() => {}); });

// The card back. The image model wrote its own "slice" on it too, in the same face as on the pack. It is painted out with a
// piece of the same foil from lower down the image, moved up by a whole number of the pattern's rows (the shift that best
// matches a strip beside the word) and feathered in at its rim. Card sets the real wordmark over it.
// ponytail: tuned to back.jpg; redraw the back without lettering and this goes.
const BACK_ART = '/recap/cards/back.jpg';
// Other backs to try (debug panel, Card pack: card back). Generated in Figma on 7 Dec with no lettering, so they are used as
// they are; the real wordmark still goes over them in Card. 'weave' is BACK_ART, the first one.
// wrapped: his own back, the slice wrapped 2026 lockup on violet with its white frame (wrapped file, node 109:3494; 10 Dec: "Let's use this image for the backside of the card").
const BACKS = { simple: 'simple', wrapped: '/recap/cards/back-wrapped.jpg', rosette: '/recap/cards/back-rosette.jpg', prism: '/recap/cards/back-prism.jpg', satin: '/recap/cards/back-satin.jpg' };
let backArt;
function loadBack() {
  backArt ||= new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const W = img.width; const H = img.height;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, W, H); const p = d.data; const from = p.slice();
      const [x0, y0, x1, y1] = [0.33 * W, 0.445 * H, 0.67 * W, 0.555 * H].map(Math.round); // the word, with a margin
      const at = (x, y) => (y * W + x) * 4;
      let shift = 0; let least = Infinity;
      for (let dy = Math.round(0.1 * H); dy < Math.round(0.17 * H); dy++) { // far enough down to be clear of the word
        let sum = 0;
        for (let y = y0; y < y1; y += 3) for (let x = x0 - 140; x < x0 - 20; x += 3) sum += Math.abs(from[at(x, y)] - from[at(x, y + dy)]) + Math.abs(from[at(x, y) + 2] - from[at(x, y + dy) + 2]);
        if (sum < least) { least = sum; shift = dy; }
      }
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const soft = Math.min(1, (x - x0) / 16, (x1 - x) / 16, (y - y0) / 16, (y1 - y) / 16);
        for (let k = 0; k < 3; k++) p[at(x, y) + k] += (from[at(x, y + shift) + k] - p[at(x, y) + k]) * soft;
      }
      ctx.putImageData(d, 0, 0); ok(c.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => fail(new Error(`recap art missing: ${BACK_ART}`));
    img.src = BACK_ART;
  });
  return backArt;
}

// Foil. holo: bands of slice's own hues. glare: one bar of light. Neither moves by itself:
// each takes its position from a motion value.
const HOLO = { ...fill, backgroundRepeat: 'no-repeat', background: 'linear-gradient(115deg, transparent 16%, rgba(255,70,225,0.55) 33%, rgba(140,115,255,0.5) 42%, rgba(70,205,255,0.5) 50%, rgba(255,220,250,0.5) 59%, transparent 78%)', backgroundSize: '300% 300%', mixBlendMode: 'color-dodge' }; // one sweep of slice's hues, soft at both edges: no stripes
const SHEEN = { ...fill, background: 'linear-gradient(115deg, transparent 34%, rgba(255,255,255,0.06) 41%, rgba(255,255,255,0.8) 48%, rgba(255,255,255,0.14) 52%, rgba(255,255,255,0.38) 55%, transparent 62%)', backgroundSize: '300% 300%', mixBlendMode: 'overlay' }; // the gloss: a soft band of light with a bright core and a fainter second edge beside it (the way a lamp reflects in a glossy card), riding in the middle of the colour sweep. It lifts the art under it instead of covering it (overlay). It replaced a grid of sparkle points, which read as dots on the card.
// The other shine (debug panel, Card pack: shine): iridescent. No band of light: a film of colour over the whole face that
// changes hue as the card turns, like a soap bubble or the inside of a shell. Two layers of the same hues slide opposite ways
// as it tilts, so the colours seem to change in place rather than sweep across. Each is far wider than the card (only about
// a quarter of it shows at once), so what is seen is one colour melting into the next, never stripes.
// Only separable blend modes (overlay, color-dodge): iPhone Safari has been unreliable with hue and color.
// The film at rest (QUIET): one still layer, plain alpha, no blend mode and nothing that follows the tilt. It is what a card
// wears when it is not the one in play: the row of cards to come, and every card on the last page. A soft white band over a
// faint wash of the film's colours; the band lies in a slightly different place on each card (see Card, `still`). The full
// film is three blended layers that are repainted as the card turns; twelve of those moving at once is what made the cards
// stutter as they gathered. His notes, 8 Dec: "the animation of all the cards gathering in a grid.. is slow, glitching, not
// smooth.. it should work smoothly on low end devices as well"; "the gyro tilts should not apply to last page, but they should
// still have a subtle shine to them"; "the gyro tilt should not apply to the skewed cards at the bottom".
const QUIET = { ...fill, background: 'linear-gradient(118deg, rgba(255,255,255,0) 32%, rgba(255,255,255,0.26) 47%, rgba(255,255,255,0.06) 58%, rgba(255,255,255,0) 70%), linear-gradient(125deg, rgba(217,79,196,0.12), rgba(74,134,240,0.1) 35%, rgba(53,194,207,0.1) 60%, rgba(232,136,79,0.12))', backgroundSize: '220% 100%, 100% 100%' };
const INK = 'linear-gradient(115deg, #ffffff 0%, #ffc4f2 14%, #d6c4ff 28%, #b3ecff 42%, #c8ffd9 56%, #fff2b0 70%, #ffc9d9 84%, #ffffff 100%)'; // the words' film: slice's hues, pale (see inkFilm)
const IRIS = { ...fill, backgroundRepeat: 'no-repeat', background: 'linear-gradient(125deg, #d94fc4, #8a5cf0, #4a86f0, #35c2cf, #4fd08a, #d8c24a, #e8884f, #d94fc4)', backgroundSize: '450% 450%', mixBlendMode: 'overlay' }; // the film: it shifts the art's hue. Its colours are strong but mid-bright on purpose: in overlay a mid-bright colour pushes some channels up and others down, so the art changes colour and keeps its light, dark and detail. (The first version used pale pastels, which only push up: the illustration faded toward white.)
const IRIS_LIGHT = { ...fill, background: 'linear-gradient(55deg, transparent 36%, rgba(255,122,217,0.5) 43%, rgba(255,245,154,0.55) 50%, rgba(94,230,224,0.5) 57%, transparent 64%)', backgroundSize: '300% 300%', mixBlendMode: 'overlay' }; // its light: one narrow ribbon of pink, lemon and aqua that crosses the other way. Light is added only inside the ribbon, never over the whole face.

// Colours that depend on the app's theme. pk-on: a card's stage colour is up, so everything on it is white.
const THEME = `.pk{--pk-ground:rgba(0,0,0,0.16);text-wrap:pretty}
[data-theme="dark"] .pk{--pk-ground:rgba(0,0,0,0.55)}
.pk{--pk-shadow:0 4px 12px rgba(0,0,0,0.08);--pk-pack-shadow:0 10px 16px rgba(0,0,0,0.1)}
[data-theme="dark"] .pk{--pk-shadow:0 8px 20px rgba(0,0,0,0.35);--pk-pack-shadow:0 14px 24px rgba(0,0,0,0.4)}
.pk.pk-on{--pk-shadow:0 8px 20px rgba(0,0,0,0.16)}
.pk-on{--text-primary:#FFFFFF;--text-secondary:rgba(255,255,255,0.7);--text-tertiary:#FFFFFF}
.pk-pill{background:rgba(0,0,0,0.06);color:var(--text-primary)}
.pk-bar *{transition:color 0.3s ease}
.pk-deck{scrollbar-width:none}.pk-deck::-webkit-scrollbar{display:none}
[data-theme="dark"] .pk-pill,.pk-on .pk-pill{background:rgba(255,255,255,0.14);color:#FFFFFF}
.pk-drift{will-change:transform;animation:pk-drift 15s ease-in-out infinite alternate}
@keyframes pk-drift{to{transform:translate3d(var(--dx),var(--dy),0) scale(var(--ds))}}
.pk-spark{opacity:0;will-change:transform,opacity;animation:pk-spark 3.2s ease-in-out infinite;filter:drop-shadow(0 0 4px rgba(255,255,255,0.8))}
@keyframes pk-spark{0%,100%{opacity:0;transform:scale(0.4) rotate(0deg)}50%{opacity:0.6;transform:scale(1) rotate(45deg)}}
@media (prefers-reduced-motion:reduce){.pk-drift,.pk-spark{animation:none}.pk-spark{opacity:0.6}}
`;
const PRINT = { position: 'absolute', margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 10, lineHeight: '12px', letterSpacing: '0.5px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.8)', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }; // a card's small print: DLS Metadata (10 Regular, uppercase), the smallest token

// One card. turn: the flip (0 face down, 180 face up) on a spring. tilt: the lean from your
// finger or the phone, only for the card in play. The foil reads the sum of the two.
// Turning a card up is three beats, not one spin: it lifts off the deck first, then turns
// with a tip backwards and a small swell, swings a little past flat, and settles.
// onPick: in the collection, a tap picks the card. loose: it is the picked card: it stays where it is, and a finger moved over
// it tilts it that way (onLean) so the foil catches the light; it settles back when let go.
// flip: how this card turns over. spin 1 or -1 (which way round), and the spring it turns on.
// foil: draw this card's holo and glare. Blend layers cost a lot on a phone, so only the cards that can be seen turning get them.
// The colour at the foot of a card's art, as "r, g, b". The 'Words in card' layout tints the card's foot with it, so the words
// sit on the art's own colour (in his frame the coin card's foot is its own pink, #D2549B). Read once per image from a tiny
// copy of it; bright art is held down so white type still reads.
// ponytail: for the tall image set this is the foot of the whole image, not of the part the card shows.
const tones = {};
function footTone(src) {
  tones[src] ||= new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 8; c.height = 8; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 8, 8);
        const d = x.getImageData(0, 6, 8, 2).data; let rgb = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) rgb = [rgb[0] + d[i], rgb[1] + d[i + 1], rgb[2] + d[i + 2]];
        rgb = rgb.map((v) => v / (d.length / 4)); const light = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
        if (light > 0.55) rgb = rgb.map((v) => (v * 0.55) / light);
        ok(rgb.map(Math.round).join(', '));
      } catch { ok('26, 10, 51'); }
    };
    im.onerror = () => ok('26, 10, 51'); im.src = src;
  });
  return tones[src];
}

// The holographic film and its light are on every card, all the time: the card in play, the ones leaving and waiting, and the
// whole collection on the last screen. The card in play, the one leaving and the one coming wear the full film, which answers
// the tilt; every other card wears the film at rest (QUIET). On the last screen the cards do not lean with the phone: a quiet
// shine ("the gyro tilts should not apply to last page, but they should still have a subtle shine to them"). A card picked out
// of it leans again. (The film used to be on the card in play and the next one only, so a card lost its film the
// moment it was tapped away. His note, 8 Dec: "the holographic effect goes away when i tap on the card.. that effect should even
// stay on the last screen".) foil now only says which cards are kept as moving layers.
// ponytail: twelve cards with three blended layers each; if a phone stutters on the last screen, drop the glare there first.
// A brand inside a glass holder of the picture: the logo as a round token, 62% of the holder's width, and over it the
// glass's own light (a highlight top-left, a pale rim), so it reads as sitting in the holder, behind the glass. Any round
// logo image; a brand with none shows its initial on a white token.
const InGlass = ({ name, logo, at: [x, y, d] }) => (
  <div style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%' }}>
    <div style={{ position: 'absolute', inset: '19%', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 3px 8px rgba(0,0,0,0.22)', background: 'rgba(255,255,255,0.94)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 500, fontSize: d * 0.26, color: '#1A0B33' }}>
      {logo ? <img src={logo} alt={name} draggable={false} style={{ width: '100%', height: '100%', maxWidth: 'none', display: 'block' }} /> : name.slice(0, 1)}
    </div>
    <div style={{ ...fill, borderRadius: '50%', background: 'radial-gradient(58% 46% at 32% 24%, rgba(255,255,255,0.5), rgba(255,255,255,0) 70%), radial-gradient(closest-side, rgba(255,255,255,0) 80%, rgba(255,255,255,0.22) 100%)' }} />
  </div>
);
// The 'Personal headline' set's header: a quirky line about this person, live text, so it can carry any name, number or
// brand. His brief, 8 Dec: "the top copy can be more quirky.. Rahul is your partner in crime.. QRs are scared of you the way
// you be scanning"; "the stat should not necessarily be the top thing"; "the visual font style can be different with each
// card"; "it should feel cool, modern, and elegant"; "maybe we should have just 3-4 layouts of cards where the header is
// slightly differently placed, so that all the cards dont look exactly the same".
// FACES: four type treatments. big is the first part of the line (often the person's own thing), rest the small line under
// it. sizes: [up to this many characters, this size], so a name sets large and a sentence smaller. small/least: the rest's
// size as a share of the big one, and its floor.
//   serif: Instrument Serif, the big part italic. grot: Bricolage Grotesque ExtraBold. soft: Fraunces italic.
//   wide: Unbounded Bold (Rubik lends it the rupee sign).
// These faces are outside Rubik on purpose and only here: a card's header is its artwork, not interface text; the lines at
// the card's foot stay Rubik.
// LOOK: each card's face, and where its header sits: 'left' (top-left), 'centre' (top, centred), 'low' (under the picture,
// over the foot: the three brand cards, where the logo is the picture and the header says what the brand is to them).
const FACES = {
  serif: { big: { fontFamily: "'Instrument Serif', serif", fontStyle: 'italic', fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 0.92 }, rest: { fontFamily: "'Instrument Serif', serif", fontWeight: 400, lineHeight: 1.04 }, sizes: [[6, 54], [12, 42], [20, 32], [99, 27]], small: 0.5, least: 20 },
  grot: { big: { fontFamily: "'Bricolage Grotesque', Rubik, sans-serif", fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 0.94 }, rest: { fontFamily: "'Bricolage Grotesque', Rubik, sans-serif", fontWeight: 500, lineHeight: 1.2 }, sizes: [[8, 46], [14, 38], [22, 32], [99, 27]], small: 0.36, least: 12.5 },
  soft: { big: { fontFamily: 'Fraunces, serif', fontStyle: 'italic', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.02 }, rest: { fontFamily: 'Fraunces, serif', fontWeight: 500, lineHeight: 1.15 }, sizes: [[12, 36], [22, 28], [99, 24]], small: 0.5, least: 14 },
  wide: { big: { fontFamily: 'Unbounded, Rubik, sans-serif', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 0.98 }, rest: { fontFamily: 'Unbounded, Rubik, sans-serif', fontWeight: 400, lineHeight: 1.3 }, sizes: [[6, 40], [9, 33], [14, 25], [99, 20]], small: 0.34, least: 12 },
};
const LOOK = { busy: ['grot', 'centre'], milestone: ['wide', 'left'], regular: ['soft', 'low'], quick: ['soft', 'low'], bestie: ['serif', 'left'], streak: ['grot', 'left'], interest: ['wide', 'left'], catch: ['grot', 'low'], lucky: ['serif', 'centre'], slab: ['wide', 'centre'], glowup: ['grot', 'left'], vibe: ['serif', 'centre'] };
function Hero({ card, words }) {
  const [face, lay] = LOOK[card.id] || ['grot', 'left']; const f = FACES[face]; const [big, rest] = card.hero;
  const size = f.sizes.find(([n]) => big.length <= n)[1] * (lay === 'low' ? 0.86 : 1); // a header under the picture has less room
  const place = lay === 'low' ? { bottom: words ? 98 : 44, textAlign: 'center' } : { top: 22, textAlign: lay === 'centre' ? 'center' : 'left' };
  return (
    <div style={{ position: 'absolute', left: 22, right: 22, ...place, color: WHITE, textShadow: '0 1px 2px rgba(0,0,0,0.16), 0 2px 16px rgba(0,0,0,0.24)', textWrap: 'balance', pointerEvents: 'none' }}>
      <div style={{ ...f.big, fontSize: size }}>{big}</div>
      {rest && <div style={{ ...f.rest, fontSize: Math.max(f.least, size * f.small), marginTop: size * 0.14, opacity: 0.9 }}>{rest}</div>}
    </div>
  );
}

const STACK_MOVE = { type: 'spring', stiffness: 320, damping: 36 }; // the pile's one move: quick, settles without a bounce
function CardBody({ rowAt = null, pitch = 1, sway = null, sharp = false, card, lead, set, back, pose, move, tilt, active, wait = 0, from = IN_PACK, calm, onPick, loose, onLean, flip = FLIP, foil, iris, words, still = null, shine, zWait = 0, pull = null, title = 0, ink = true, onDismiss = null }) {
  // The quiet shine. In the strip every row card carries it at every step, whether or not it is beside the card in play: those two
  // wear the full film, which shows nothing while the phone is flat, so a row card's shine went as you stepped next to it and came
  // back two steps on. His note, 10 Dec: "The bottom cards randomly have that shine and then randomly don't.. When I go next to the
  // last card before it, the shine vanishes." (Found and fixed by the main session; put back here after a rewrite was rolled back.)
  const quiet = shine || (still != null ? { at: still, on: true } : null);
  const { zIndex, rotateY, opacity = 1, ...place } = pose;
  const { zIndex: z0, ...start } = from; // eslint-disable-line no-unused-vars -- a zIndex in `initial` makes it a motion value, and the card's stacking (style zIndex) then never changes again: the card in play stayed under the one leaving
  const wasSmall = useRef(words?.small); const blend = wasSmall.current !== words?.small && !calm && opacity !== 0; useEffect(() => { wasSmall.current = words?.small; }); // the words just changed size on a card that is on screen: they cross-fade (see the words block)
  const inCard = !!words; const [tone, setTone] = useState(null); // the foot tint, for the 'Words in card' layout
  // The card's fade is put on its two faces, not on the card: the card keeps its 3D (preserve-3d) for the turn, and iPhone
  // Safari does not apply opacity to a preserve-3d element's turned children. (On the phone the other cards stayed at full
  // strength behind a picked card, the bottom row showing under it.)
  const fade = { opacity }; const fadeMove = { duration: move.duration === 0 || move.opacity?.duration === 0 ? 0 : move.opacity?.duration ?? 0.25 * SLOW, delay: move.opacity?.delay || 0 }; // a move may set its own fade length (the row's last card fades slowly, see gin)
  const turn = useSpring(rotateY * flip.spin, { stiffness: flip.stiffness / SLOW ** 2, damping: 2 * Math.sqrt(flip.stiffness) / SLOW }); // critically damped: the card turns and stops face up. (The springs used to be looser, about 0.7 of this, and every flip swung 7 to 9 degrees past flat and came back. His note, 7 Dec: "The card flips a little over... it should not flip a little over like it's doing. Kind of looks weird.")
  const on = useMotionValue(0);
  // wait: ms before the turn starts, for a card coming over from the deck. It leaves and grows a little first, then turns in
  // the middle of its move, and the two finish together (see `across` in PackGame). His notes, 7 Dec: first "the card scales
  // and then flips. Can it scale and flip sort of at the same time", then, when the turn started at once, "It should not flip
  // as soon as we pick it. It should scale slightly and start flipping in the middle of the motion, not at the start of it."
  const waits = useRef(wait); waits.current = wait; // read at the moment the turn is asked for: a later render with a different wait must not restart it
  const snaps = useRef(false); snaps.current = !!move.snap; // a switch in place (PackGame's 'switch'): the card is turned at once, no turn seen
  useEffect(() => { if (move.snap && turn.get() !== rotateY * flip.spin) turn.jump(rotateY * flip.spin); }); // also a card caught mid-turn whose side does not change (it was coming up face up): it must not finish its turn in the row
  useEffect(() => {
    const w = waits.current; if (snaps.current) { turn.jump(rotateY * flip.spin); return undefined; }
    if (rotateY !== 180 || !w || calm) { turn.set(rotateY * flip.spin); return undefined; }
    const t = setTimeout(() => turn.set(180 * flip.spin), w * SLOW);
    return () => clearTimeout(t);
  }, [turn, rotateY, calm, flip.spin]);
  useEffect(() => { on.set(active ? 1 : 0); }, [on, active]);
  // drop: a card picked on the last page follows a finger dragged down, at half its distance and a touch smaller; let go past 80px
  // (or flicked down) and it goes back to its place, as the back button does; short of that it settles (onDismiss). His note, 10 Dec:
  // "Ideally, if I swipe down on a card, it should also dismiss it."
  const drop = useMotionValue(0);
  const tapFrom = useRef(null); // where a tap began: a finger that moved (scrolling the last page) is not a pick (his note, 10 Dec: "if you scroll on the cards it opens the card")
  const rowD = (v) => Math.max(-1.6, Math.min(1.6, (rowAt + v) / pitch)); const rest0 = useMotionValue(0); // the ring: where this card is, in places from the one in front
  const swingY = useTransform([pull || rest0, sway || rest0], ([v, w]) => (rowAt == null ? 0 : -rowD(v) * 58 + w * 1.6)); // turned to face us, the way a wall of a ring we stand inside does, and the whole ring turns a little more with the speed (sway)
  // Coming round the ring, a card is out of focus and sharpens as it reaches the front, like a screen unfolding towards you (his
  // note, 10 Dec: "it should kinda feel like the iPhone Duo opening.. that blur giving that perspective"). On the face only: a
  // filter on a 3D layer would flatten the card's two sides. None at all at rest, so a still card costs nothing.
  const faceBlur = useTransform(pull || rest0, (v) => { const b = rowAt == null || sharp || isLow() ? 0 /* (none on the last card as it leaves: see gin) */ : Math.min(1, Math.abs(rowD(v))) ** 1.6 * 10; /* eased, so a card is sharp well before it is home */ return b < 0.4 ? 'none' : `blur(${b.toFixed(1)}px)`; });
  const rotY = useTransform([turn, tilt.y, on, swingY], ([t, lean, o, sw]) => t + lean * o + sw);
  const rotX = useTransform([tilt.x, on], ([lean, o]) => lean * o);
  // The cut-out set's object is a layer of its own, a little above the card: as the card leans, it slides the way the near side
  // of something 26px off the card would (0.45px a degree, about 10px at the most the card leans). Its shine goes with it (onObject).
  const floatX = useTransform([tilt.y, on], ([lean, o]) => lean * o * 0.12); const floatY = useTransform(rotX, (b) => -b * 0.12); // from the lean alone, not the flip: off the whole turn it slid 40px as the card came over. 0.12px a degree: about 3px at the card's fullest lean (26 degrees). It was 0.45, near 12px. His note, 8 Dec: "The parallax effect on the objects is way too much. We need to reduce it and make it very subtle."
  const within = (v) => Math.max(0, Math.min(100, v));
  const holoAt = useTransform([rotY, rotX], ([a, b]) => `${within(50 + (Math.abs(a) - 180) * 3.5)}% ${within(50 + b * 4.8)}%`); // at rest the gloss band crosses the middle of the card, so any tilt moves it (it rested at 34% 42%, which put the band low on the right: his note, 10 Dec: "right now it's somewhere on the right tilt... a user has to go out of his way to reach that tilt") // kept inside 0 to 100: past it the repeating film showed its seam as a hard-edged rectangle at a steep tilt (his note, 10 Dec: "when I tilt it to the extreme.. there are the rectangle things")
  const holoUp = useTransform([rotY, rotX], ([a, b]) => Math.min(0.42, 0.14 + (Math.abs(Math.abs(a) - 180) + Math.abs(b)) * 0.022)); /* the film answers the tilt about 1.6 times as much as before, in where it lies and how bright it gets, with the same ceilings (his note, 10 Dec: "make the holographic effect a little more sensitive to the gyro so that it's more prominent") */ // brighter the more it is turned, never enough to wash the art out
  const sheenUp = useTransform(holoUp, (v) => Math.min(0.9, v * 2.2)); // faint with the card flat, clear once it is turned
  // iridescent: the film slides a long way for a small turn (a few degrees is a new colour), its light the other way
  // Both stay inside 0 to 100%: past that the gradient would repeat, and a slanted gradient does not tile (a hard edge shows).
  const irisAt = useTransform([rotY, rotX], ([a, b]) => `${within(50 + (Math.abs(a) - 180) * 3.5)}% ${within(50 + b * 4.8)}%`);
  const irisBack = useTransform([rotY, rotX], ([a, b]) => `${within(50 - (Math.abs(a) - 180) * 3.2)}% ${within(50 - b * 4.8)}%`);
  const irisUp = useTransform(holoUp, (v) => Math.min(0.62, 0.26 + v * 0.9)); // always there, stronger once it is turned, never enough to bury the art
  // the highlight: a round, soft patch of light. It slides across as the card turns and up or down as it tips, and it is
  // faint when the card lies flat.
  const spot = (flat) => ([a, b]) => { const d = flat ? Math.abs(a) - flat : a; const k = Math.min(0.5, 0.1 + (Math.abs(d) + Math.abs(b)) * 0.022); return `radial-gradient(75% 55% at ${50 - d * 2.4}% ${40 - b * 2.6}%, rgba(255,255,255,${k.toFixed(3)}) 0%, rgba(255,255,255,${(k * 0.3).toFixed(3)}) 40%, rgba(255,255,255,0) 72%)`; };
  const glareFace = useTransform([rotY, rotX], spot(180));
  const glareBack = useTransform([rotY, rotX], spot(0));
  // the back's own colour sweep: placed and brightened by how far the card leans from lying face down (0 degrees, either way)
  const backAt = useTransform([rotY, rotX], ([a, b]) => `${within(50 + a * 3.5)}% ${within(50 + b * 4.8)}%`);
  const backUp = useTransform([rotY, rotX], ([a, b]) => Math.min(0.5, 0.2 + (Math.abs(a) + Math.abs(b)) * 0.022));
  // pull: how far the finger has dragged this card sideways, px of the screen (only the card in play gets one). It goes with
  // the finger and leans a little the way it is going; the card is scaled, so the distance is divided by its size.
  const still0 = useMotionValue(0); const slideX = useTransform(pull || still0, (v) => v / (place.scale || 1)); const slideLean = useTransform(pull || still0, (v) => (rowAt == null ? v / 26 : 0)); const near = useTransform(pull || still0, (v) => (rowAt == null ? 1 : 1 + Math.min(1.6, Math.abs(rowAt + v) / pitch) * 0.18)); // nearer, so bigger, the further round the ring
  const shrink = useTransform([near, drop], ([n, d]) => n * (1 - Math.min(0.08, d / 1200))); // and a touch smaller as it is pulled down (drop)
  // The ring: we stand inside a circle of cards. The one in front faces us; the others go round us, each turned to face the
  // middle and nearer (bigger) the further round it is, so they come on screen from outside the phone, swinging round to face
  // us as they reach the middle. All of it from where the card is this frame (rowD), so the finger drives it directly. His notes,
  // 10 Dec: "the right left swipe needs to be more extravagant.. its too simple", then "like we are inside a circle of cards and
  // they are coming on screen from the outside of the phone".
  const face = faceOf(set, card); const pid = card.face || card.id; const lift = set.lift?.[pid] || 0; const sink = set.sink?.[pid] || 0; const nudge = set.nudge?.[pid];
  const look = set.cut ? { ...(CUT_LOOKS[set.look[pid]] || CUT_LOOKS.corner), ...set.spot?.[pid] } : null; const pic = look ? cutBox(look, nudge) : null;
  // The cut-out set's shine is on the object only: each shine layer is drawn in the picture's box and masked by the picture
  // itself. Over the whole card it swept light bands across the flat ground behind the words (his note, 8 Dec: "The shine seems
  // to be reducing the legibility of text on some cards").
  // The rest of the card has the film too, at under a third of the object's strength and with no ribbon of light or glare: enough
  // for the flat colour to shift a little as the card leans, not enough to put bands behind the words. It lies under the object's
  // picture. His note, 8 Dec: "the rest of the card should also have a subtle holographic effect.. not as loud as" the object's.
  const softIris = useTransform(irisUp, (v) => v * 0.3); const softHolo = useTransform(holoUp, (v) => v * 0.3);
  const onObject = pic ? { inset: 'auto', ...pic, x: floatX, y: floatY, WebkitMaskImage: `url(${face})`, maskImage: `url(${face})`, WebkitMaskSize: 'cover', maskSize: 'cover', WebkitMaskPosition: 'center', maskPosition: 'center', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' } : null;
  useEffect(() => { if (!inCard || set.cut) return undefined; let on = true; footTone(face).then((t) => { if (on) setTone(t); }); return () => { on = false; }; }, [face, inCard]);
  // The object's film inside the letters of the cut set's words, on the card wearing the full film. Plain alpha, not the
  // object's blend: color-dodge or overlay over white letters gives white, so nothing would show. His note, 10 Dec: "we should
  // add the holographic effect on the text of each card as well, matching the object."
  const inked = ink && still == null; // ink: the debug panel's holographic text
  // The film in the words. It was the object's film at the object's strength, but that film is a blend (color-dodge / overlay) and
  // text cannot blend, so in plain colour at 0.42 it barely tinted white letters. The letters now take an opaque pastel rainbow of
  // their own, light enough to keep white's contrast on every ground, that slides with the tilt as the object's film does and is
  // always there (his note, 10 Dec: "The holographic text is not evident. It should be as evident as it is in the object").
  const inkUp = useTransform(holoUp, (v) => Math.min(1, 0.72 + v * 0.7)); // clear when flat, full once turned
  const inkFilm = { ...fill, background: INK, backgroundSize: '400% 400%', color: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text', opacity: inkUp, backgroundPosition: iris ? irisAt : holoAt };
  // softFilm: the faint film over the whole face; film(on): the full film (colour, its light, the glare) over a picture (on: its box and mask)
  const softFilm = iris ? { ...IRIS, opacity: softIris, backgroundPosition: irisAt } : { ...HOLO, opacity: softHolo, backgroundPosition: holoAt };
  // film(on): the object's film over a box.
  const film = (on) => <>
    <motion.div key={iris ? 'film' : 'holo'} style={iris ? { ...IRIS, ...on, opacity: irisUp, backgroundPosition: irisAt } : { ...HOLO, ...on, opacity: holoUp, backgroundPosition: holoAt }} />
    <motion.div key={iris ? 'light' : 'sheen'} style={iris ? { ...IRIS_LIGHT, ...on, backgroundPosition: irisBack } : { ...SHEEN, ...on, opacity: sheenUp, backgroundPosition: holoAt }} />
    <motion.div style={{ ...fill, ...on, mixBlendMode: 'screen', background: glareFace }} />
  </>;
  const art = { ...fill, width: '100%', height: '100%', objectFit: 'cover', objectPosition: `50% ${set.tall ? card.at : 50}%` };
  const side = { ...fill, borderRadius: 16, overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
  return (
    <motion.div data-haptic="off" initial={start} animate={{ scaleY: 1, skewX: 0, ...place }} transition={move} data-pick={loose ? '' : undefined} onTapStart={onPick ? (e, info) => { tapFrom.current = info.point; } : undefined} onTap={onPick ? (e, info) => { const d = tapFrom.current; if (!d || Math.hypot(info.point.x - d.x, info.point.y - d.y) < 10) onPick(); } : undefined} onPan={loose ? (e, info) => { onLean(info.offset.x, info.offset.y); if (onDismiss) drop.set(Math.max(0, info.offset.y) * 0.5); } : undefined} onPanEnd={loose ? (e, info) => { onLean(0, 0); if (onDismiss && info.offset.y > Math.abs(info.offset.x) && (info.offset.y > 80 || info.velocity.y > 600)) onDismiss(); animate(drop, 0, { type: 'spring', stiffness: 320, damping: 30 }); } : undefined} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : undefined} aria-label={onPick ? card.name : undefined} onKeyDown={onPick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } } : undefined} style={{ position: 'absolute', left: '50%', top: '50%', width: CARD_W, height: CARD_H, marginLeft: -CARD_W / 2, marginTop: -CARD_H / 2, zIndex, transition: zWait ? `z-index 0s linear ${zWait}s` : undefined, transformStyle: 'preserve-3d', pointerEvents: onPick || loose ? 'auto' : undefined, cursor: loose ? 'grab' : onPick ? 'pointer' : undefined, touchAction: loose ? 'none' : undefined, outline: 'none' }}>
      <motion.div style={{ ...fill, x: slideX, y: drop, scale: shrink, rotateZ: slideLean, rotateY: rotY, rotateX: rotX, transformStyle: 'preserve-3d', willChange: foil ? 'transform' : undefined }}> {/* only the card in play and the next are kept as moving layers; the small ones in the row are drawn at their own size, so they stay crisp */}
        <motion.div initial={false} animate={fade} transition={fadeMove} style={{ ...side, background: MAGENTA, boxShadow: 'var(--pk-shadow)' }}>
          {/* 'simple' is no image: flat Valentino, the wordmark and one hairline (his note, 8 Dec: "lets try a simplified card back") */}
          {back === 'simple' ? <div style={{ position: 'absolute', inset: 10, borderRadius: 9, border: '1px solid rgba(255,255,255,0.4)' }} /> : <img src={back} alt="" draggable={false} style={{ ...fill, width: '100%', height: '100%', objectFit: back.includes('back-wrapped') ? 'fill' : 'cover' }} />}
          {!back.includes('back-wrapped') && <img src="/assets/splash_logo.svg" alt="" draggable={false} style={{ position: 'absolute', left: '50%', top: '50%', width: 70, height: 28, margin: '-14px 0 0 -35px' }} />} {/* his frame already says "slice wrapped 2026": the wordmark sat on top of it (his note, 10 Dec: "Slice text written on the back side of the card.. overlapping with the visual") */}
          {quiet && <div style={{ ...QUIET, backgroundPosition: `${20 + ((quiet.at * 37) % 60)}% 0, 0 0`, opacity: quiet.on ? 1 : 0, transition: 'opacity 0.3s ease' }} />}
          {still == null && <motion.div style={{ ...(iris ? IRIS : HOLO), opacity: backUp, backgroundPosition: backAt }} />}
          {still == null && <motion.div style={{ ...fill, mixBlendMode: 'screen', background: glareBack }} />}
        </motion.div>
        <motion.div initial={false} animate={fade} transition={fadeMove} style={{ ...side, rotateY: 180, filter: faceBlur, background: card.summary ? MAGENTA : set.cut ? set.ground[pid] : '#1A0B33', boxShadow: 'var(--pk-shadow)' }}>
          <div style={{ ...fill, backgroundImage: `url(${grain()})`, backgroundSize: '480px 14px', mixBlendMode: 'overlay', opacity: 0.07 }} /> {/* brushed grain: the ground's own noise, stretched (see GRAIN) */}
          {/* the strip's summary card: its own face, with the card's edge, in place of everything below; as the big card it wears the same film (10 Dec) */}
          {card.summary ? <SummaryFace {...card.summary} ground={still == null ? <><motion.div style={{ ...softFilm, opacity: iris ? irisUp : holoUp }} /><motion.div style={iris ? { ...IRIS_LIGHT, backgroundPosition: irisBack } : { ...SHEEN, opacity: sheenUp, backgroundPosition: holoAt }} /></> /* the film and its light at full strength, under the words: at a third the film barely showed on the bright Valentino ground */ : null} film={still == null ? film : null} ink={inked ? inkFilm : null} /> : <>
          {/* under a lifted image, for the gap it leaves at the bottom: the image's own last 2% (plain floor), stretched to fill it */}
          {lift > 0 && <img src={face} alt="" decoding="sync" draggable={false} style={{ ...art, transform: `scaleY(${lift / 2})`, transformOrigin: '50% 100%' }} />}
          {/* the cut-out set: the picture goes where its layout puts the object (cutBox) */}
          {set.cut && still == null && <motion.div style={softFilm} />}
          {set.cut ? <motion.img src={face} alt="" decoding="sync" draggable={false} style={{ position: 'absolute', ...pic, maxWidth: 'none' /* the app caps images at their container's width, and this one is wider than the card */, objectFit: 'cover', x: floatX, y: floatY }} />
            : <img src={face} alt="" decoding="sync" draggable={false} style={{ ...art, transform: lift ? `translateY(-${lift}%)` : sink ? `scale(${1 + sink / 100})` : undefined, transformOrigin: sink ? '50% 0%' : undefined }} />}
          {set.personal && SLOTS[card.id] && card.logos.slice(0, SLOTS[card.id].length).map((l, k) => <InGlass key={l.name} {...l} at={SLOTS[card.id][k]} />)}
          {set.personal && !words && <Hero card={{ ...card, hero: [copyFor(card, lead).heading, ''] }} words={false} />}
          {quiet && <div style={{ ...QUIET, backgroundPosition: `${20 + ((quiet.at * 37) % 60)}% 0, 0 0`, opacity: quiet.on ? 1 : 0, transition: 'opacity 0.3s ease' }} />}
          {still == null && film(onObject)}
          {/* the 'Words in card' layout, after his Figma frame: the foot of the card is a tint of the art's own colour, fading in from
              63% down, and on it the line (Medium) and one small line (the stat). No other print at the foot. The sizes are his, kept
              as shares of the card's width so they scale with it. Later, 8 Dec: "text in the card can be center aligned.. maintain 24
              margin on left and right, so they always look center, and avoid orphan text": centred, 24px of the screen in from the card's
              sides at any card size (the card is scaled, so the inset is divided by its scale), lines balanced so none ends on one word.
              And 32 off the card's foot ("on the subtext inside the card, lets make the bottom margin bigger, like 32").
              The sizes: on a 360 screen the line is 18.4/22.1, the small line 12.9/18.4
              and the name 22.1/29.5, each 24px in from the card's border. Shown only while the card is the big one. */}
          {/* the cut-out set's own words, after his frame (312 wide there, 246 here): 32 in and 36 down, the line 22.1/29.5 Medium over the
              stat 14/20 (Body Small), 4 apart, in a column 244 wide; the card's name, Body Small, 29.5 in and 20 off the foot.
              Since his frames of 9 Dec (section "Passbook", 151:1223: "Normal passbook and cards should become like this") the line is
              DLS Header/H3, 20/24 Medium, and the stat Paragraph/Caption, 12/16, 8 apart, at the card's own size; words at the foot end 14.15 off it. */}
          {/* The words never scale on their own. When a card on the last page is picked or put back (words.small changes), the old
              words blur away at their old size over the first half of the card's grow, riding its scale, while the new ones, already at
              theirs, blur in over the whole grow on the card's own curve and are sharp and still on the frame it lands. A card not on
              screen (opacity 0) just swaps (blend). His notes, 10 Dec: "There is a weird scaling effect when I click on any of the cards
              on the last screen.. the text scales a little bit longer than the rest of the card", "the text should not disappear. Maybe
              it should blur up, and then in the blur, this text goes away and the next one comes up", then "when the card is scaled, the
              text should also be done. It should happen at the same time". */}
          {set.cut && words && <AnimatePresence initial={false} custom={blend}>
            <motion.div key={words.small ? 'small' : 'big'} initial={blend ? { opacity: 0, filter: 'blur(4px)' } : false} animate={{ opacity: words.on ? 1 : 0, filter: words.on ? 'blur(0px)' : 'blur(6px)' }} exit="out" variants={{ out: (b) => (b ? { opacity: 0, filter: 'blur(4px)', transition: { duration: 0.25 * SLOW, ease: [0.22, 1, 0.36, 1] } } : { opacity: 0, transition: { duration: 0 } }) }} transition={blend ? { duration: 0.5 * SLOW, ease: [0.22, 1, 0.36, 1] } : { duration: 0.4, ease: 'easeInOut' }} style={{ position: 'absolute', left: EDGE, right: EDGE, ...(look.words === 'foot' ? { bottom: EDGE } : { top: look.name === 'tl' ? EDGE + 24 : EDGE }), display: 'flex', flexDirection: 'column', gap: 8 }}> {/* the words blur in and out as they change places with the name (his note, 10 Dec: "blur fade in fade out when morphing the text when user clicks on the card") */}
              <p style={{ margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 20, lineHeight: '24px', letterSpacing: '0.4px', color: WHITE, position: 'relative', transform: words.small ? 'scale(0.7)' : 'none', transformOrigin: look.words === 'foot' ? '0 100%' : '0 0' /* set while unseen (see above) */ }} /* the grid's smaller line (14/18) is the big one scaled, not a smaller font: the same line breaks at both sizes, so nothing rewraps as a picked card grows (his note, 10 Dec: "the text line breaks change as it scales.. lets maintain the same line breaks") */>{words.lead}{inked && <motion.span aria-hidden="true" style={inkFilm}>{words.lead}</motion.span>}</p>
              {words.sub && <p style={{ margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 12, lineHeight: '16px', letterSpacing: '0.24px', color: WHITE, position: 'relative', paddingRight: 24, textWrap: 'balance' /* a line that would run near the card's right edge breaks into two even ones (his note, 10 Dec, on the Swiggy Fan club card) */ }}>{words.sub}{inked && <motion.span aria-hidden="true" style={inkFilm}>{words.sub}</motion.span>}</p>}
            </motion.div>
          </AnimatePresence>}
          {/* the two-column grid: the card's name, 16/24 Medium on the screen (Header/H4; title is the card's scale there, so the size is
              divided by it), 25 in from the card's edge like the words. It goes opposite the object: at the foot when the object hangs
              from the top, at the top otherwise. The small name steps aside for it. */}
          {set.cut && <span style={{ position: 'absolute', left: EDGE, right: EDGE, top: EDGE /* always top left, the same on every card (his note, 10 Dec: "keep the heading pattern consistent") */, margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 16 / (title || 1), lineHeight: `${24 / (title || 1)}px`, letterSpacing: `${0.32 / (title || 1)}px`, color: WHITE, whiteSpace: 'pre-line', opacity: title ? 1 : 0, filter: title ? 'none' : 'blur(6px)', transition: 'opacity 0.35s ease, filter 0.35s ease' }}>{card.name.split(' ').join('\n') /* a word to a line (his note, 10 Dec) */}</span>}
          {set.cut && <span style={{ position: 'absolute', opacity: title ? 0 : 1, filter: title ? 'blur(6px)' : 'none', transition: 'opacity 0.35s ease, filter 0.35s ease', ...(look.name === 'tl' ? { left: EDGE, top: EDGE } : look.name === 'br' ? { right: EDGE, bottom: EDGE } : { left: EDGE, bottom: EDGE }), margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 11.04, lineHeight: '15.77px', letterSpacing: '0.22px', color: WHITE }}>{card.name}{inked && <motion.span aria-hidden="true" style={inkFilm}>{card.name}</motion.span>}</span>}
          {words && !set.cut && (
            <>
              <div style={{ position: 'absolute', left: 0, right: 0, top: '63.1%', bottom: 0, background: tone ? `linear-gradient(to bottom, rgba(${tone}, 0) 0%, rgb(${tone}) 39.3%)` : undefined, opacity: words.on ? 1 : 0, transition: 'opacity 0.4s ease' }} />
              <div style={{ position: 'absolute', left: 24 / (place.scale || 1), right: 24 / (place.scale || 1), bottom: 32 / (place.scale || 1), display: 'flex', flexDirection: 'column', gap: 5.82, textAlign: 'center', textWrap: 'balance', opacity: words.on ? 1 : 0, transition: 'opacity 0.4s ease' }}>
                <p style={{ margin: 0, fontFamily: FONT, fontWeight: 500, fontSize: 14.54, lineHeight: '17.45px', letterSpacing: '0.29px', color: WHITE }}>{words.lead}</p>
                <p style={{ margin: 0, fontFamily: FONT, fontWeight: 400, fontSize: 10.18, lineHeight: '14.54px', letterSpacing: '0.2px', color: 'rgba(255,255,255,0.7)' }}>{words.sub}</p>
              </div>
            </>
          )}
          <div style={{ ...fill, borderRadius: 16, boxShadow: 'inset 0 0 0 5px rgba(255,255,255,0.28), inset 0 0 0 6px rgba(0,0,0,0.25)' }} />
          {/* the small print at the card's foot is the person's own second fact ("Top 1% of their fans"), not "2026" and "slice"
              (his note, 8 Dec: "we don't need 2026 and slice on the bottom right.. that can be more user data") */}
          {card.more && !words && !set.cut && <span style={{ ...PRINT, bottom: 16, left: 16, right: 16 }}>{card.more}</span>}
          {/* the card's name, top-left: the one thing it says, plainly. No box, no number. (His note, 7 Dec: "the name of the card should be on the top left, and 2026 can go on the bottom left".) */}
          {!set.named && !set.personal && !set.cut && <span style={{ position: 'absolute', margin: 0, fontFamily: FONT, fontWeight: 500, color: WHITE, textShadow: '0 1px 3px rgba(0,0,0,0.45)', ...(words ? { left: 23.25, top: 23.25, fontSize: 17.45, lineHeight: '23.27px', letterSpacing: '0.35px' } : { left: 16, top: 12, fontSize: 16, lineHeight: '24px', letterSpacing: '0.32px' }) }}>{card.name}</span>}
          </>}
        </motion.div>
      </motion.div>
      {onPick && <Feel pan />}
    </motion.div>
  );
}

// Card is drawn again only when what it is given changes (his note, 8 Dec: "it should work smoothly on low end devices as well").
// A step redrew every card, and the timers after it (lit, rest, the hint) did it three times more; now only the cards whose pose,
// move, words or film change. Props are compared by value, plain objects and arrays all the way down; anything else (motion values,
// the card's data) by identity. onPick and onLean count as the same while both are there: they only call setters and read refs,
// and the card that leans changes (loose) whenever the picked card does, so an older one does what a new one would.
const same = (a, b) => { if (a === b || (typeof a === 'function' && typeof b === 'function')) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false; const pa = Object.getPrototypeOf(a); if (pa !== Object.getPrototypeOf(b) || (pa !== Object.prototype && !Array.isArray(a))) return false; const ka = Object.keys(a); return ka.length === Object.keys(b).length && ka.every((k) => same(a[k], b[k])); };
if (import.meta.env.DEV) { const m = { x: 1 }; console.assert(same({ a: [1, { b: 2 }], f: () => 1 }, { a: [1, { b: 2 }], f: () => 2 }) && !same({ a: [1, 2] }, { a: [1, 3] }) && same({ m }, { m }) && !same({ m: new Map() }, { m: new Map() }), 'same'); }
const Card = React.memo(CardBody, same);

// One sliver of the pack's top strip. The strip is cut into slivers so it can bend: a sliver
// the cut has passed rises along a curve, higher and steeper the further behind the cut it is.
// Text comes and goes softly: a pure fade, no movement, 0.6s in and 0.35s out on an even ease. The old line starts leaving on
// the tap and the new one comes in over it (no waiting for the old one to finish), timed to the card: see the words block.
// His notes, 7 Dec: "the text appearing and disappearing should be smooth and soft.. right now it feels harsh", then
// "its not in sync with the card flips, also i feel like it can be softer".
const GENTLE = { duration: 0.6 * SLOW, ease: 'easeInOut' };
const LEAVE = { opacity: 0, transition: { duration: 0.35 * SLOW, ease: 'easeInOut' } };
// The opening, in 'Words in card' (debug panel, Card pack: opening). His note, 10 Dec: "We need to add an opening animation with
// subtle colors, maybe on the top and bottom.. It should say something like "Hey" and the name.. it should be a center-aligned
// heading and subtitle. It should come in the center smoothly, elegantly. It should move up, and the card pack should come below
// it. Orchestrate this animation. Make two versions." Once per visit (not again on a new pack), in three beats:
//   from 0s     the colours at the top and bottom come up, and in the middle of the screen the heading (at[0]) and then its line
//               (at[1]) come in, 0.8s each
//   to `hold`   they stay, to be read (1.2s once both are in)
//   `hold`      the words glide up to 24 under the app bar (`glide` long) and the box rises into its place under them, as one
//               move: it starts as far below its place as the words are below theirs, and away.y further (rise: [delay, duration]),
//               so the gap between them never closes on the way. The colours settle back (relax)
// A tap in the hold goes straight to the glide. The box takes no tap until it has landed, and its hint waits for that too.
//  glow: two soft round glows, magenta into lilac at the top and peach into lilac at the bottom. They bloom with the words and
//        settle fainter. The words fade up; the box rises a little way and grows a touch.
// Only transform and opacity move, each on its own layer; the colours are plain gradients, no blur.
const GLIDE = [0.65, 0, 0.35, 1]; const LINE_IN = { duration: 0.8 * SLOW, ease: [0.22, 1, 0.36, 1] };
const INTROS = {
  glow: { at: [0.35, 0.6], hold: 2.6, glide: 1, away: { opacity: 0, y: 24, scale: 0.92, rotate: -7 }, rise: [0.15, 1.5], from: { opacity: 0, scale: 0.8 }, bloom: { opacity: 1, scale: 1 }, relax: { opacity: 0.7, scale: 0.9 }, place: { left: '-25%', right: '-25%', height: '70%' }, edge: '-30%',
    wash: ['radial-gradient(closest-side, rgba(211,10,215,0.18), rgba(180,140,255,0.09) 55%, rgba(180,140,255,0))', 'radial-gradient(closest-side, rgba(255,176,143,0.26), rgba(180,140,255,0.09) 55%, rgba(180,140,255,0))'] },
  // aurora (the default): a deep violet ground with the box's foil colours drifting over it and a few sparkles. Feedback on the
  // glow, 10 Dec: "can we jazz up this page.. No white bg or static gradients". The same timings as glow; the ground is on
  // from the first frame and stays under every card, in that card's colours. Each blob is a plain gradient moved on its own layer (Aurora, below).
  aurora: { at: [0.35, 0.6], hold: 2.6, glide: 1, away: { opacity: 0, y: 24, scale: 0.92, rotate: -7 }, rise: [0.15, 1.5], dark: true },
};
// The aurora. His notes, 10 Dec: keep it "throughout all cards", "more subtle, more elegant, and each color change should emphasize
// the card in the center", "the blobs can also move a little. With every card switch.. At the flip moment, the background can react".
// So: a halo in the face-up card's own colour (CARD_SETS.cut.ground) sits behind the card and blooms in when it flips; three
// corner glows drift on their own (pk-drift) and shift to a new place on every card (POSES); the third takes the card's colour.
// Every glow fades out over six stops, so no edge shows. Only transform and opacity move, each glow on its own layer.
// No muddy middles (his note, 10 Dec: "The gradients you're using get muddy.. in the middle of the colors"): two colours far
// apart on the wheel turn grey or brown where they meet, so every colour on screen comes from the card's own hue (tones):
// the ground and the glows step from it toward violet (hue 280) along the short way round, never more than about 60deg apart.
// BLOBS: [where, size px, drift x, drift y, grow, seconds, which tone]. Sparkles: [left %, top %, size px, delay s].
const BLOBS = [
  [{ left: -230, top: -210 }, 640, 70, 60, 1.1, 16, 'far'],
  [{ right: -250, top: '30%' }, 580, -60, 50, 1.08, 19, 'mid'],
  [{ left: -210, bottom: -250 }, 660, 60, -70, 1.1, 17, 'near'],
];
const hueOf = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const M = Math.max(r, g, b); const d = M - Math.min(r, g, b); if (!d) return 280; const h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const hsl = (h, sat, l) => { const a = sat * Math.min(l, 1 - l); const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
const auroraTones = (hex) => { const h = hueOf(hex); const to = (f) => (h + f * ((((280 - h) % 360) + 540) % 360 - 180) + 360) % 360; // f of the way from the card's hue to violet
  return { ground: hsl(to(0.4), 0.6, 0.08), far: hsl(to(0.55), 0.8, 0.5), mid: hsl(to(0.25), 0.85, 0.52), near: hsl(h, 0.85, 0.5), halo: hsl(h, 0.9, 0.58) }; };
if (import.meta.env.DEV) { const t = auroraTones("#c85005"); console.assert(hsl(0, 1, 0.5) === '#ff0000' && Math.round(hueOf('#00ff00')) === 120 && hueOf(t.ground) > 300 && hueOf(t.ground) < 360, 'aurora tones'); } // orange's ground goes the short way to violet, through rose, not round through green
const POSES = [[[0, 0], [0, 0], [0, 0]], [[60, 40], [-40, 60], [50, -30]], [[-30, 80], [-70, -20], [80, 20]], [[40, -20], [30, 70], [-20, -60]], [[-50, 30], [-30, -50], [40, 40]]];
const REST = '#9B2BE0'; // the halo's colour while no card is face up: the opening, between cards, the summary
export const packGround = (opts) => ((INTROS[opts.packIntro] || INTROS.glow).dark ? auroraTones(REST).ground : null); // the ground's first colour: RecapGame's Later shows it while the pack waits to mount, so the pack lands on its own colour
const SPARKS = [[10, 30, 10, 0], [86, 17, 14, 1.1], [76, 36, 8, 2], [14, 63, 12, 0.6], [85, 70, 10, 1.7], [22, 88, 8, 2.6], [80, 91, 12, 0.3], [62, 9, 8, 1.4]];
const SPARK = 'M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z';
const soft = (hex, a) => `radial-gradient(closest-side, ${[1, 0.78, 0.48, 0.22, 0.06, 0].map((k, i) => `${hex}${Math.round(a * k * 255).toString(16).padStart(2, '0')} ${i * 20}%`).join(', ')})`;
const swap = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
// Changes that come quicker than SETTLE apart (a finger scrubbing along the row) are held and only the last is shown once
// they stop: every change cross-fades the whole ground for a second, so a scrub through the row stacked a dozen copies of
// its big soft layers, several hundred MB at 3x, and iPhone Safari killed the page. His note, 10 Dec: "App is crashing on the
// phone when interacting with the bottom slider at the end". A single change (a tap, the next card) still shows at once.
const SETTLE = 400;
// GRAIN: one small tile of fine noise, made once, laid over the ground and every card face so the whole recap has one texture
// (his note, 10 Dec: "lets try consistent texture in each background"). A tile repeated, not a filter: drawn once, it costs
// nothing per frame. On the faces it is stretched sideways, which reads as brushed metal (from the reflective card he liked).
let grainUrl = null;
const grain = () => { if (grainUrl || typeof document === 'undefined') return grainUrl; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); const d = x.createImageData(96, 96);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); grainUrl = c.toDataURL(); return grainUrl; };
const ASCII_FADE = 'linear-gradient(to top, #000 45%, transparent)'; // the bands melt into the ground towards the middle
function Aurora(props) {
  const [now, setNow] = useState({ ...props, n: 0 }); const lastAt = useRef(0); const count = useRef(0);
  useEffect(() => { const t = performance.now(); const quick = t - lastAt.current < SETTLE; lastAt.current = t; const next = { id: props.id, hex: props.hex, beat: props.beat, n: ++count.current }; // n: every shown change is a new halo, so a quick back-and-forth (A, B, A) never asks AnimatePresence to bring back a key that is still leaving, which left the old colour stuck
    if (!quick) { setNow(next); return undefined; } const wait = setTimeout(() => setNow(next), SETTLE); return () => clearTimeout(wait); }, [props.id, props.hex, props.beat]);
  const { id, hex, beat, n } = now; const { kind = 'bends' } = props; // kind: the ground (debug panel, packGround): 'bends', 'ascii' (aurora with the ASCII glow) or 'aurora'
  const pose = POSES[beat % POSES.length]; const t = auroraTones(hex);
  return (
    <div style={{ ...fill, overflow: 'hidden', background: '#120428', pointerEvents: 'none' }}>
      {/* the ground's colour: one layer that eases to the card in play at once, however fast the cards change (his note, 10 Dec: "when i rapidly switch the cards the BG colour sometimes doesnt change"). It was a cross-fade of keyed layers, held back while the changes came quick (SETTLE). */}
      <div style={{ ...fill, backgroundColor: auroraTones(props.hex).ground, transition: `background-color ${0.8 * SLOW}s ease` }} />
      {kind === 'bends' && <Safe><React.Suspense fallback={null}><ColorBends drive={props.drive} push={props.push} turn={props.turn} colors={[hsl(hueOf(hex), 0.8, 0.28), hsl(hueOf(hex), 0.85, 0.5), hsl(hueOf(hex), 0.9, 0.7)]} rotation={90} speed={0.2} scale={1} frequency={1} warpStrength={1} mouseInfluence={1} noise={0.15} parallax={0.5} iterations={1} intensity={1.5} bandWidth={10} /* thinner rings than React Bits' 6, more dark between them (his note, 10 Dec: "the original one, but with more space between the rings") */ transparent style={{ ...fill, opacity: 0.6 }} /></React.Suspense></Safe>}
      {kind !== 'bends' && BLOBS.map(([at, size, dx, dy, ds, sec, tone], i) => (
        <motion.div key={i} animate={{ x: pose[i][0], y: pose[i][1] }} transition={{ duration: 1.8 * SLOW, ease: GLIDE }} style={{ position: 'absolute', ...at, width: size, height: size, willChange: 'transform' }}>
          <div className="pk-drift" style={{ ...fill, '--dx': `${dx}px`, '--dy': `${dy}px`, '--ds': ds, animationDuration: `${sec}s`, animationDelay: `${-i * 4}s` }}>
            <AnimatePresence initial={false}><motion.div key={t[tone]} {...swap} transition={{ duration: 1 * SLOW }} style={{ ...fill, background: soft(t[tone], 0.36), willChange: 'opacity' }} /></AnimatePresence>
          </div>
        </motion.div>
      ))}
      <AnimatePresence initial={false}>
        <motion.div key={n} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 1, 0.85], scale: [0.6, 1.12, 1] }} exit={{ opacity: 0, scale: 1.15, transition: { duration: 0.8 * SLOW, ease: 'easeOut' } }} transition={{ duration: 1.3 * SLOW, ease: 'easeOut' }} style={{ position: 'absolute', left: '50%', top: '44%', width: 720, height: 720, margin: '-360px 0 0 -360px', background: soft(t.halo, id === 'rest' ? 0.42 : 0.6), willChange: 'transform, opacity' }} />
      </AnimatePresence>
      {/* ASCII glow at the top and the bottom (GradientASCII): a little light in the card's own colour going to pale, quiet
          characters, no glow pass (the costly part), at most 1.5x pixels. The bottom one ripples where you tap. */}
      {kind === 'ascii' && <GradientASCII shape="rise" colors={[hex, '#F4E5F8']} characters=" .:-=+*" cellSize={13} density={0.6} glyphOpacity={0.6} gradientOpacity={0.32} glow={0} flicker={0.15} grain={0} flow={0.6} speed={0.7} dpr={1.5} scrambleRadius={0.14} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', WebkitMaskImage: ASCII_FADE, maskImage: ASCII_FADE }} />}
      {kind === 'ascii' && <GradientASCII shape="rise" colors={[hex, '#F4E5F8']} characters=" .:-=+*" cellSize={13} density={0.5} glyphOpacity={0.5} gradientOpacity={0.26} glow={0} flicker={0.15} grain={0} flow={0.6} speed={0.6} variation={3} dpr={1.5} mouseInteraction={false} clickEffect="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '22%', transform: 'rotate(180deg)', WebkitMaskImage: ASCII_FADE, maskImage: ASCII_FADE }} />}
      {!isLow() && <div style={{ ...fill, backgroundImage: `url(${grain()})`, backgroundSize: '96px 96px', mixBlendMode: 'overlay', opacity: 0.09 }} />} {/* a full-screen blend: a low phone (tier.js) goes without */}
      {kind !== 'bends' && SPARKS.map(([x, y, size, delay], i) => <svg key={i} className="pk-spark" viewBox="0 0 24 24" width={size} height={size} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }}><path d={SPARK} fill="#FFFFFF" /></svg>)}
    </div>
  );
}
const TAIL = 160; // ms of the finger's path the slash shows
const SLIVERS = 22; const SLIVER = PACK_W / SLIVERS;
const CURL = 0.0016; // the curve: rise = CURL x (px behind the cut) squared. About 70px at the free end of a full tear
const FLAT = Array(SLIVERS + 1).fill(TEAR_Y); // the straight cut, at every sliver edge

// The finger's cut ('Follows your finger'). The cut is a depth down the pack at each sliver edge (line), over what has
// already fallen off (gone). cutRuns reads it as runs of cut edges: [first, last, openAtFirst, openAtLast].
// An end is open at the pack's side (within one sliver of it), or where the cut runs out through the top (there it thins to nothing). It is closed
// where the finger simply stopped: that is the hinge a flap hangs from.
//   open at both ends: it has come away. Side to side opens the pack; anything less is a piece that falls.
//   open at one end: a flap. It stays cut and curls up from its hinge.
//   closed at both ends: a slit with nothing free. It closes again.
const K_L = Math.round(PACK_L / SLIVER); const K_R = Math.round(PACK_R / SLIVER);
const THIN = 6; const CUT_MAX = 280; // CUT_MAX keeps the cut on the foil, above the print
const noCut = () => ({ line: Array(SLIVERS + 1).fill(0), gone: Array(SLIVERS + 1).fill(0), chips: [] });
const depth = (c, a, b) => Math.max(...c.line.slice(a, b + 1).map((y, i) => y - c.gone[a + i]));
export function cutRuns(line, gone) {
  const runs = []; let a = -1;
  for (let k = K_L; k <= K_R + 1; k++) {
    const cut = k <= K_R && line[k] > gone[k];
    if (cut && a < 0) a = k;
    if (!cut && a >= 0) { const b = k - 1; runs.push([a, b, a <= K_L + 1 || line[a] - gone[a] <= THIN, b >= K_R - 1 || line[b] - gone[b] <= THIN]); a = -1; }
  }
  return runs;
}
if (import.meta.env.DEV) { // the check: nothing, a full cut, a flap from the left, and a corner that runs out through the top
  const made = (fn) => { const c = noCut(); for (let k = K_L; k <= K_R; k++) c.line[k] = fn(k); return JSON.stringify(cutRuns(c.line, c.gone)); };
  console.assert(made(() => 0) === '[]' && made(() => 50) === JSON.stringify([[K_L, K_R, true, true]])
    && made((k) => (k <= 10 ? 50 : 0)) === JSON.stringify([[K_L, 10, true, false]])
    && made((k) => (k < 9 ? 50 : k === 9 ? 1 : 0)) === JSON.stringify([[K_L, 9, true, true]]), 'cutRuns');
}
// One sliver of the finger's cut. behind: how far it is from its flap's hinge, px (0: it lies flat); s: which way it curls.
function Strip({ k, skin, top, edge, behind, s, curl }) {
  const x0 = k * SLIVER; const xc = x0 + SLIVER / 2;
  const to = useMotionValue(behind); useEffect(() => { to.set(behind); }, [to, behind]);
  const b = useSpring(to, { stiffness: 260, damping: 14 }); // it springs up and settles, the way foil does
  const y = useTransform(b, (v) => -curl * Math.max(0, v) ** 2);
  const rotate = useTransform(b, (v) => s * Math.atan(2 * curl * Math.max(0, v)) * (180 / Math.PI));
  return <motion.div style={{ ...skin, y, rotate, transformOrigin: `${xc}px ${(edge[k] + edge[k + 1]) / 2}px`, clipPath: `polygon(${x0 - 0.5}px ${top[k]}px, ${x0 + SLIVER + 0.5}px ${top[k + 1]}px, ${x0 + SLIVER + 0.5}px ${edge[k + 1]}px, ${x0 - 0.5}px ${edge[k]}px)` }} />;
}
function Sliver({ k, d, tear, skin, yL = TEAR_Y, yR = TEAR_Y, curl = CURL }) {
  const x0 = k * SLIVER; const xc = x0 + SLIVER / 2;
  const along = d > 0 ? xc - PACK_L : PACK_R - xc; // where this sliver is on the tear, from the side it starts
  const behind = useTransform(tear, (t) => Math.max(0, Math.abs(t) - along));
  const y = useTransform(behind, (v) => -curl * v * v);
  const rotate = useTransform(behind, (v) => d * Math.atan(2 * curl * v) * (180 / Math.PI));
  return <motion.div style={{ ...skin, y, rotate, transformOrigin: `${xc}px ${(yL + yR) / 2}px`, clipPath: `polygon(${x0 - 0.5}px 0, ${x0 + SLIVER + 0.5}px 0, ${x0 + SLIVER + 0.5}px ${yR}px, ${x0 - 0.5}px ${yL}px)` }} />;
}

// The pack. tear: how far your finger has pulled the top across, px, signed by direction.
// The top peels: the part already cut curls up behind your finger (Sliver), light comes out of the cut behind your
// finger, and once it is off (off) it flies the way you were going and falls.
// Left alone, the pack sways a little; its shine does not follow the sway, only a lean (see shine).
function Pack({ art, kind, count, calm, tear, dir, off, cut, tilt, away, rise, k = 1, dy = 0 }) { // away, rise: as the tuck box's (TuckBox.jsx, Scene). k: how much smaller the pack is drawn than its box, about the box's middle; dy: px it sits lower. His note, 10 Dec: the picture pack's size and place should match the tuck box's
  const sway = useMotionValue(0);
  useEffect(() => {
    if (calm || off || dir) { animate(sway, 0, { duration: 0.2 }); return undefined; }
    let raf; const t0 = performance.now();
    const tick = (t) => { sway.set(Math.sin((t - t0) / 900) * (tilt.live.current ? 2 : 6)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [calm, off, dir, sway]);
  // Its own sway, plus the phone's tilt. The pack takes 0.7 of the lean a card takes (12 degrees at most, 8 forward and back) on
  // a spring that follows the hand without bouncing. (Full lean on the cards' quick spring was "very sensitive"; a third of
  // it on a slow spring could not be seen at all: "the pack should also tilt with gyro".) While the phone is reporting its
  // tilt the pack's own sway drops to a third, so the two are not fighting.
  // No second spring here: tilt is already on one, and a spring following a spring ran about a quarter of a second behind the
  // hand (his note, 7 Dec: "it's not smooth. I feel like it's lagging a bit"). Forward and back is doubled for the pack, up to
  // 16 degrees: at 0.7 a 20 degree tip of the phone was under 4 degrees on screen ("Right/left is still visible, but top/bottom is not").
  const leanY = useTransform(tilt.y, (v) => v * 0.7); const leanX = useTransform(tilt.x, (v) => Math.max(-16, Math.min(16, v * 2)));
  // More than a turn (his note: "the tilt on the pack with gyro can be a little more elaborate"): the pack slides a little the
  // way it leans, its shadow goes the other way, and the print rides a touch further than the foil under it, so it has depth.
  const slideX = useTransform(leanY, (v) => v * 0.5); const slideY = useTransform(leanX, (v) => -v * 0.6);
  const shadowX = useTransform(leanY, (v) => -v * 1.2);
  const printX = useTransform(leanY, (v) => v * 0.35); const printY = useTransform(leanX, (v) => -v * 0.35);
  const turnY = useTransform([sway, leanY], ([a, b]) => a + b);
  // The pack's shine reacts: to the phone's tilt (or a mouse over it on a desktop) and to the cut as it crosses. It does not
  // follow the pack's own idle sway any more: that sent a bar of light across the foil every few seconds whether or not
  // anything had moved (his note, 8 Dec: "looks glitching.. it should be reacting not keep shining randomly"). Two soft
  // lights on the foil: a round highlight that slides against the lean, and a wide faint band across it. Both are dim at
  // rest and come up as the pack leans.
  const shine = useTransform([leanY, leanX, tear], ([a, b, t]) => {
    const turn = a + (t / SPAN) * 9; const k = Math.min(0.46, 0.08 + (Math.abs(turn) + Math.abs(b)) * 0.022);
    return `radial-gradient(62% 36% at ${(50 - turn * 2.6).toFixed(1)}% ${(30 - b * 1.8).toFixed(1)}%, rgba(255,255,255,${k.toFixed(3)}) 0%, rgba(255,255,255,${(k * 0.28).toFixed(3)}) 42%, rgba(255,255,255,0) 72%), linear-gradient(${(104 + turn * 0.6).toFixed(1)}deg, rgba(255,255,255,0) ${(36 - turn * 2).toFixed(1)}%, rgba(255,255,255,${(k * 0.4).toFixed(3)}) ${(50 - turn * 2).toFixed(1)}%, rgba(255,255,255,0) ${(64 - turn * 2).toFixed(1)}%)`;
  });
  const cutW = useTransform(tear, (t) => Math.abs(t));
  const cutX = useTransform(tear, (t) => (t >= 0 ? PACK_L : PACK_R + t));
  const cutOn = useTransform(tear, (t) => Math.min(1, Math.abs(t) / 24));
  const skin = { ...fill, backgroundImage: `url(${art})`, backgroundSize: '100% 100%' };
  const mask = { WebkitMaskImage: `url(${art})`, maskImage: `url(${art})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' };
  const lidded = kind.lid != null; // a box: its lid lifts by `tear` px, nothing is cut
  const lidY = useTransform(tear, (t) => -Math.max(0, t)); const lidTip = useTransform(tear, (t) => -Math.min(3, Math.max(0, t) / 40));
  const edge = cut ? cut.line : FLAT;
  const tornRest = `polygon(${edge.map((y, k) => `${k * SLIVER}px ${y}px`).join(', ')}, ${PACK_W}px ${PACK_H}px, 0 ${PACK_H}px)`; // everything under the cut
  const rest = lidded ? `inset(${kind.lid}px 0 0 0)` : tornRest; // the body: everything under the cut, or under the lid
  // the finger's cut: which flap a sliver is on, how far it is from that flap's hinge, which way it curls and how much
  const runs = cut ? cutRuns(cut.line, cut.gone) : [];
  const strip = (k) => {
    const r = runs.find(([a, b]) => k >= a - 1 && k <= b); if (!r) return [0, 1, CURL];
    const [a, b, openA, openB] = r; const curl = CURL * TEAR_Y / Math.max(TEAR_Y, depth(cut, a, b)); // a taller piece bends less: with the full curl its slivers would fan apart at the top
    if (openA && !openB) return [Math.max(0, (b - k - 0.5) * SLIVER), 1, curl];
    if (openB && !openA) return [Math.max(0, (k + 0.5 - a) * SLIVER), -1, curl];
    return [0, 1, curl];
  };
  const d = dir || 1;
  return (
    <motion.div initial={calm ? false : away || { opacity: 0, y: 16 }} animate={away || { opacity: 1, y: 0, scale: 1 }} transition={rise || { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.28 }} exit={{ y: 640, transition: calm ? { duration: 0 } : PACK_OFF }} style={{ position: 'absolute', left: '50%', top: '50%', width: PACK_W, height: PACK_H, marginLeft: -PACK_W / 2, marginTop: -PACK_H / 2 + PACK_DY + dy, zIndex: 5, perspective: 900, pointerEvents: 'none' }}>
      {/* the pack's shadow on the ground: a painted gradient, not a CSS filter (filters on moving things stutter and box in on iPhones) */}
      <motion.div style={{ position: 'absolute', left: '16%', right: '16%', bottom: 6, height: 40, x: shadowX, scale: k, background: 'radial-gradient(closest-side, var(--pk-ground), transparent)' }} />
      <motion.div animate={off && !calm ? { scaleX: [1, 1.035, 1.01], scaleY: [1, 0.985, 1] } : {}} transition={{ duration: 0.8 * SLOW, times: [0, 0.35, 1] }} style={{ ...fill, x: slideX, y: slideY, rotateY: turnY, rotateX: leanX, scale: k }}>
        <div style={{ ...skin, clipPath: rest }} />
        {/* the print on the foil: slice's wordmark and Rubik (DLS Header/H3), not the image model's lettering */}
        {kind.print != null && (
        <motion.div style={{ position: 'absolute', left: 0, right: 0, top: kind.print, x: printX, y: printY, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <img src="/assets/splash_logo.svg" alt="slice" draggable={false} style={kind.small ? { width: 70, height: 28 } : { width: 80, height: 32 }} />
          <span style={{ ...(kind.small ? text(16, 24, 500, WHITE) : text(20, 24, 500, WHITE)), letterSpacing: kind.small ? '0.32px' : '0.4px' }}>wrapped 2026</span>
          {/* what a card pack says on its face: how many are inside */}
          <span style={{ ...PRINT, position: 'static' }}>{count} cards</span>
        </motion.div>
        )}
        <motion.div style={{ ...fill, ...mask, clipPath: rest, mixBlendMode: 'screen', background: shine }} />
        {!cut && !lidded && <motion.div style={{ position: 'absolute', top: TEAR_Y - 2, height: 4, borderRadius: 2, left: cutX, width: cutW, opacity: off ? 0 : cutOn, background: WHITE, boxShadow: `0 0 14px 4px ${WHITE}, 0 0 40px 12px ${MAGENTA}` }} />} {/* the light in a straight cut; a finger's cut has the finger's own trail on it */}
        {/* the box's lid: it follows the finger up, tipping a touch, and once the box is open it goes on up and away */}
        {lidded && (
          <motion.div initial={false} animate={off ? { y: -520, rotate: -9, opacity: [1, 1, 0] } : { y: 0, rotate: 0, opacity: 1 }} transition={off ? { duration: 0.8 * SLOW, ease: 'easeIn', opacity: { duration: 0.8 * SLOW, times: [0, 0.7, 1] } } : { duration: 0 }} style={fill}>
            <motion.div style={{ ...skin, clipPath: `inset(0 0 ${PACK_H - kind.lid}px 0)`, y: lidY, rotate: lidTip, transformOrigin: `50% ${kind.lid}px` }} />
          </motion.div>
        )}
        {!lidded && <motion.div initial={false} animate={off ? { x: [0, d * 60, d * 150], y: [0, -40, 560], rotate: [0, d * 14, d * 50], opacity: [1, 1, 0] } : { x: 0, y: 0, rotate: 0, opacity: 1 }} transition={off ? { duration: 1.1 * SLOW, times: [0, 0.22, 1], ease: ['easeOut', 'easeIn'] } : { duration: 0 }} style={fill}>
          {Array.from({ length: SLIVERS }, (_, k) => {
            if (!cut) return <Sliver key={`${d}${k}`} k={k} d={d} tear={tear} skin={skin} />;
            const [behind, s, curl] = strip(k);
            return <Strip key={k} k={k} skin={skin} top={cut.gone} edge={cut.line} behind={behind} s={s} curl={curl} />;
          })}
        </motion.div>}
        {/* pieces the finger has cut clean off: they drop */}
        {cut && cut.chips.map((c) => <motion.div key={c.id} initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: c.s * 50, y: 520, rotate: c.s * 40, opacity: 0 }} transition={{ duration: 0.9 * SLOW, ease: 'easeIn', opacity: { duration: 0.25 * SLOW, delay: 0.65 * SLOW } }} style={{ ...skin, clipPath: c.shape, transformOrigin: c.at }} />)}
      </motion.div>
    </motion.div>
  );
}

// Where you are in the pack, in the app bar between close and share: slice's own pagination, the DLS Dot Indicator, Pill type
// (reference_dls_dot_indicator.md). 6px dots, 6 apart, the current one 12 wide; black at 20% and at 5%. Here that is the text
// colour at those strengths, so it turns white in dark mode. at: how many cards have been turned so far.
// (Story bars and a "3 of 8" count were tried beside it on 7 Dec; his call: "Set slice pagination as default. Remove all the rest.")
const Progress = ({ at, total }) => (
  <div style={{ display: 'flex', gap: 6, height: 6 }}>
    {Array.from({ length: total }, (_, k) => <div key={k} style={{ width: k === at - 1 ? 12 : 6, height: 6, borderRadius: 45, background: 'var(--text-primary)', opacity: k === at - 1 ? 0.8 : 0.3 /* the DLS 20% and 5% were lost over the moving colour; same token, stronger (his note, 10 Dec: "the pagination at the bottom is not really legible.. use DLS tokens only, opacity can be tinkered with") */, transition: 'width 0.3s ease, opacity 0.3s ease' }} />)}
  </div>
);

// The official close glyph, masked so it takes the bar's colour (same as the Profile screen's).
const CloseGlyph = () => (
  <div aria-hidden="true" style={{ width: 24, height: 24, display: 'grid', placeItems: 'center' }}>
    {/* inline, not a CSS mask of the file: the mask waited for its download, so the cross came in late (his note, 10 Dec) */}
    <svg width="14" height="14" viewBox="0 0 14 14" style={{ display: 'block' }}><path fill="currentColor" d="M8.88842 6.99866L13.6068 2.28479C14.1311 1.76102 14.1311 0.916587 13.6068 0.392823C13.0825 -0.130941 12.2373 -0.130941 11.713 0.392823L6.99465 5.1067L2.27627 0.403512C1.76271 -0.120252 0.906764 -0.120252 0.393198 0.403512C-0.120367 0.927276 -0.131066 1.77171 0.393198 2.28479L5.10088 6.99866L0.393198 11.7125C-0.131066 12.2363 -0.131066 13.0807 0.393198 13.6045C0.649981 13.861 0.992358 14 1.33473 14C1.67711 14 2.01949 13.8717 2.27627 13.6045L6.99465 8.89063L11.713 13.6045C11.9698 13.861 12.3122 14 12.6546 14C12.9969 14 13.3393 13.8717 13.5961 13.6045C14.1204 13.0807 14.1204 12.2363 13.5961 11.7125L8.87772 6.99866H8.88842Z" /></svg>
  </div>
);

// One trailing slot of the app bar, its icon coming and going with a short fade, never at once: share as the first card turns, and on
// the last page share taking the speaker's place as the music stops. The bar's icons also ease to their new colour as the dark ground
// goes (.pk-bar). His note, 10 Dec: "Things should not just pop in and go instantly".
const Swap = ({ calm, children }) => (
  <div style={{ position: 'relative', width: 48, height: 48 }}>
    <AnimatePresence initial={false}>{children && <motion.div key={children.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.2 }} style={{ position: 'absolute', inset: 0 }}>{children}</motion.div>}</AnimatePresence>
  </div>
);

// Share in the app bar's trailing slot: the DLS icon General/Share (public/assets/icons/share.svg),
// masked so it takes the slot's colour (tertiary, like every trailing app bar icon).
const ShareAction = ({ onShare, copied }) => (
  <button type="button" onClick={onShare} aria-label={copied ? 'Copied' : 'Share'} style={{ ...NO_SELECT, width: 48, height: 48, padding: 12, background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>
    {/* inline, as the close glyph: as a CSS mask the file was parsed the moment share first showed, as the first card came out of the box (15ms at 6x CPU) */}
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" style={{ display: 'block' }}><path fill="currentColor" d="M17.8549 13.6642C16.5527 13.6642 15.3996 14.2839 14.6441 15.2334L10.2107 12.8046C10.2604 12.5447 10.2903 12.2749 10.2903 12.005C10.2903 11.7351 10.2604 11.4653 10.2107 11.2054L14.6441 8.77661C15.3996 9.72614 16.5527 10.3458 17.8549 10.3458C20.1412 10.3458 22 8.47676 22 6.17791C22 3.87906 20.1412 2 17.8549 2C15.5686 2 13.7097 3.86907 13.7097 6.16792C13.7097 6.25787 13.7296 6.34783 13.7396 6.43778C13.7097 6.44778 13.67 6.44778 13.6402 6.46777L9.01789 9.0065C8.27237 8.28686 7.26839 7.83708 6.15507 7.83708C3.85885 7.82709 2 9.69615 2 11.995C2 14.2939 3.85885 16.1629 6.14513 16.1629C7.25845 16.1629 8.26243 15.7131 9.00795 14.9935L13.6402 17.5322C13.6402 17.5322 13.7097 17.5622 13.7396 17.5722C13.7396 17.6622 13.7097 17.7421 13.7097 17.8321C13.7097 20.1309 15.5686 22 17.8549 22C20.1412 22 22 20.1309 22 17.8321C22 15.5332 20.1412 13.6642 17.8549 13.6642ZM17.8549 4.49875C18.7694 4.49875 19.5149 5.24838 19.5149 6.16792C19.5149 7.08746 18.7694 7.83708 17.8549 7.83708C16.9404 7.83708 16.1948 7.08746 16.1948 6.16792C16.1948 5.24838 16.9404 4.49875 17.8549 4.49875ZM6.14513 13.6642C5.23062 13.6642 4.48509 12.9145 4.48509 11.995C4.48509 11.0755 5.23062 10.3258 6.14513 10.3258C7.05964 10.3258 7.80517 11.0755 7.80517 11.995C7.80517 12.9145 7.05964 13.6642 6.14513 13.6642ZM17.8549 19.4913C16.9404 19.4913 16.1948 18.7416 16.1948 17.8221C16.1948 16.9025 16.9404 16.1529 17.8549 16.1529C18.7694 16.1529 19.5149 16.9025 19.5149 17.8221C19.5149 18.7416 18.7694 19.4913 17.8549 19.4913Z" /></svg>
  </button>
);

// A fingertip, drawn as a dot (the DLS has no hand icon). It shows the gesture, in place of a line of text.
// tap: it presses, and a ring goes out. slash: it sweeps across the top of the pack with a tail behind it.
// at: where, px from the centre of the screen.
function Touch({ kind, at, span = SPAN }) {
  const dot = { position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: '50%' };
  const tip = { ...dot, background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 1px 6px rgba(0,0,0,0.25)' };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: at[0], marginTop: at[1], zIndex: 9, pointerEvents: 'none' }}>
      {kind === 'tap' ? (
        <>
          <motion.div animate={{ scale: [0.8, 0.8, 2.4], opacity: [0, 0.7, 0] }} transition={{ duration: 1.5, times: [0, 0.2, 1], repeat: Infinity, ease: 'easeOut' }} style={{ ...dot, border: '2px solid rgba(255,255,255,0.9)' }} />
          <motion.div animate={{ scale: [1, 0.76, 1, 1] }} transition={{ duration: 1.5, times: [0, 0.2, 0.45, 1], repeat: Infinity }} style={tip} />
        </>
      ) : kind === 'lift' ? (
        <motion.div animate={{ y: [34, -46], opacity: [0, 1, 1, 0] }} transition={{ duration: 1, times: [0, 0.15, 0.8, 1], repeat: Infinity, repeatDelay: 0.8, ease: 'easeInOut' }}>
          {/* the same finger as the slash, going up: it takes hold of the lid and lifts */}
          <img src="/assets/gen_hand.svg" alt="" draggable={false} style={{ position: 'absolute', left: -24, top: -7, width: 56, height: 56, maxWidth: 'none', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.35))' }} />
        </motion.div>
      ) : (
        <motion.div animate={{ x: [-span / 2, span / 2], y: [8, -8], opacity: [0, 1, 1, 0] }} transition={{ duration: 1, times: [0, 0.15, 0.8, 1], repeat: Infinity, repeatDelay: 0.8, ease: 'easeInOut' }}>
          {/* from one edge of the pack to the other, not from the edge of the screen; the tail grows out of the finger, so it never
              sticks out past the pack. The finger is one plain shape. His notes, 8 Dec: "more prominent.. maybe with a finger", then
              "the swiping motion was good before.. a simple finger silhouette.. on the edge of the card to the other". */}
          <motion.div animate={{ scaleX: [0, 1, 1] }} transition={{ duration: 1, times: [0, 0.4, 1], repeat: Infinity, repeatDelay: 0.8, ease: 'easeOut' }} style={{ position: 'absolute', right: 4, top: -4, width: 84, height: 8, borderRadius: 4, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9))', rotate: -4, originX: 1 }} />
          {/* gen_hand.svg is a generated stand-in (Figma, 8 Dec): the DLS has no hand. Its fingertip is 41.5, 12 in a 96 box; drawn at 56px that is 24, 7. */}
          <img src="/assets/gen_hand.svg" alt="" draggable={false} style={{ position: 'absolute', left: -24, top: -7, width: 56, height: 56, maxWidth: 'none', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.35))' }} />
        </motion.div>
      )}
    </motion.div>
  );
}

// Sparks from the cut as the top comes off.
function Sparks({ y = TEAR_Y }) {
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', marginTop: -PACK_H / 2 + PACK_DY + y, pointerEvents: 'none', zIndex: 6 }}>
      {Array.from({ length: 14 }, (_, k) => {
        const a = Math.PI + (k / 13) * Math.PI; const r = 90 + (k % 3) * 50; // a fan upwards
        return <motion.span key={k} initial={{ x: (k - 6.5) * 14, y: 0, opacity: 1, scale: 1 }} animate={{ x: (k - 6.5) * 14 + Math.cos(a) * r, y: Math.sin(a) * r, opacity: 0, scale: 0.3 }} transition={{ duration: 0.6 + (k % 4) * 0.1, ease: 'easeOut' }} style={{ position: 'absolute', left: -3, top: -3, width: 6, height: 6, borderRadius: '50%', background: k % 2 ? MAGENTA : '#FF9CF9', boxShadow: `0 0 10px ${MAGENTA}` }} />;
      })}
    </div>
  );
}

const PACK_IDS = new Set(['busy', 'milestone', 'regular', 'quick', 'bestie', 'lucky', 'interest', 'catch', 'passport', 'vibe', 'slab', 'payslip', 'triple', 'food', 'dineout', 'repeat', 'test', 'credited', 'holders']); // with the cards of the data grids (11 Dec)
export default function PackGame({ onClose, onReplay }) {
  const calm = useReducedMotion();
  const stage = useRef(null); const deck = useRef(null); // deck: the layer the cards are on; it scrolls on the last page if the rows run past the button
  const [art, setArt] = useState(null);
  const [phase, setPhase] = useState('sealed'); // sealed → cut (top off, cards pulled out) → clear (the pack slides off them) → open
  const [dir, setDir] = useState(0); // which way the top is being pulled: -1, 0 (not yet), 1
  const [step, setStep] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [lastFocus, setLastFocus] = useState(null); // the card last picked: kept on top while it returns
  const [focus, setFocus] = useState(null); // on the collection: the card that has been tapped and brought to the middle, if any
  const [high, setHigh] = useState(874); // the stage's height: the collection is fitted to it
  const [wide, setWide] = useState(402); // and its width: the 'Words in card' card is fitted to it
  const head = useRef(null); const [under, setUnder] = useState(118); // the app bar, and where it ends: that card starts 32 under it
  const bar = useRef(null); const [foot, setFoot] = useState(50); // the bottom bar, and how far it sits off the bottom of the screen: 50 (16 above the iPhone's safe area)
  useEffect(() => { const el = stage.current; const ro = new ResizeObserver(() => { setHigh(el.offsetHeight); setWide(el.offsetWidth); setUnder(head.current?.offsetHeight || 118); setFoot((bar.current && parseFloat(getComputedStyle(bar.current).bottom)) || 50); /* the bar is not there on every screen */ }); ro.observe(el); return () => ro.disconnect(); }, []);
  const press = useRef(null);
  // The slash: the last moment of the finger's path over the sealed pack, [x, y, when] in the stage's px. It is a short tail that
  // thins to a point and is gone TAIL ms behind the finger, moving or not (his note: "It should keep disappearing as I move").
  const [trail, setTrail] = useState([]);
  const recent = (t) => t.filter((q) => performance.now() - q[2] < TAIL);
  const tailing = trail.length > 0;
  useEffect(() => { if (!tailing) return undefined; const t = setInterval(() => setTrail(recent), 40); return () => clearInterval(t); }, [tailing]);
  const tear = useMotionValue(0);
  const rawX = useMotionValue(0); const rawY = useMotionValue(0);
  const gyro = useRef(false); // the phone is reporting its tilt: then the phone turns the card, and the idle turn stands down
  const follow = { stiffness: 480, damping: 35 }; // quicker than the old 220/18 and nearly without bounce: it keeps up with the phone and does not wobble after it
  const tilt = { x: useSpring(rawX, follow), y: useSpring(rawY, follow), live: gyro };
  const [packKind, setPackKind] = useState(() => loadSettings().packLook); // which pack art
  const packNow = PACKS[packKind] || PACKS.lockup; const lidded = packNow.lid != null; // a box: opened by lifting its lid, not by a cut
  const tucked = !!packNow.tuck; // the tuck box: a tap opens it
  const [introKind, setIntroKind] = useState(() => loadSettings().packIntro); useEffect(() => subscribeSettings((v) => setIntroKind(v.packIntro)), []); // the opening's version (INTROS)
  const I = INTROS[introKind] || INTROS.glow;
  const [intro, setIntro] = useState(() => (calm || loadSettings().cardLayout !== 'inside' ? 'rest' : 'hold')); // the opening: 'hold' (the words in the middle), 'glide' (going up, the box coming in), 'rest'. Once per visit
  // The two-part opening (debug panel, Card pack: intro words, 'two'; not the default): "Hey Rahul" alone, then it turns into the
  // line, big, before the box comes. His note, 10 Dec: "let's explore an intro where it's a 2 parter, Hey Rahul, and then changes to
  // '2026 dealt you a hand, let's see how you played it'.. this is an experiment, add in the debug panel, don't make default".
  const [hello2, setHello2] = useState(() => loadSettings().packHello === 'two'); useEffect(() => subscribeSettings((v) => setHello2(v.packHello === 'two')), []);
  const HI_FIRST = 1.8; // s: "Hey Rahul" on its own
  const [part, setPart] = useState(0); const second = part === 1 || intro !== 'hold';
  useEffect(() => { if (!hello2 || intro !== 'hold' || part) return undefined; const t = setTimeout(() => setPart(1), HI_FIRST * 1000 * SLOW); return () => clearTimeout(t); }, [hello2, intro, part]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (intro === 'rest') return undefined; const t = setTimeout(() => setIntro(intro === 'hold' ? 'glide' : 'rest'), (intro === 'hold' ? I.hold + (hello2 ? HI_FIRST : 0) : I.rise[0] + I.rise[1]) * 1000 * SLOW); return () => clearTimeout(t); }, [intro, introKind]); // eslint-disable-line react-hooks/exhaustive-deps
  const tuck = useTuck(tilt, { idle: tucked && phase === 'sealed' && !calm && intro === 'rest', slow: SLOW }); // it sways once it is in
  const [out, setOut] = useState(false); const [boxOn, setBoxOn] = useState(false); // the tuck box, once tapped: its cards have started up out of it; it is still on the screen
  useEffect(() => { let on = true; loadPack(packKind).then((url) => on && setArt(url), () => on && setArt(packNow.src)); return () => { on = false; }; }, [packKind]); // eslint-disable-line react-hooks/exhaustive-deps
  const [back, setBack] = useState(null); // the card back with the generated word painted out; cards wait for it, like the pack waits for its art
  const [backKind, setBackKind] = useState(() => loadSettings().cardBack); // which back the cards wear (the key was `back`; renamed so the simple back shows over an older saved choice)
  useEffect(() => { if (BACKS[backKind]) return; loadBack().then(setBack, () => setBack(BACK_ART)); }, [backKind]); // only the 'weave' back needs this (a canvas pass and a JPEG encode on the main thread); it used to run on every open, in the middle of the page sliding in
  const [layout, setLayout] = useState(() => loadSettings().cardLayout); // where the card and its words sit: one of LAYOUT
  const [who, setWho] = useState(() => loadSettings().user); // whose year it is: one of USERS
  const dealt0 = useMemo(() => deal(USERS[who] || USERS.heavy).filter((c) => PACK_IDS.has(c.id)), [who]); /* the pack's 8 insights by name, in deal()'s order (his notes, 10 Dec: the six mandatory cards, the 1000 club, Rush order, and "add the spark insight as well, maintain the 9 cards only") */ // this user's insight cards: 3 to 8 (the deck, hand, is below: in the strip the summary is one more card)
  const backArtNow = BACKS[backKind] || back || BACK_ART;
  useEffect(() => { new Image().src = backArtNow; }, [backArtNow]); // fetched before the cards come out
  const [cards, setCards] = useState(() => loadSettings().cardSet); // which set of card faces (the key was `cards`, then `cardArt`; renamed each time a new default has to show over an older saved choice)
  const [vary, setVary] = useState(() => loadSettings().open === 'varied'); // does each open card land a little differently
  const [statFirst, setStatFirst] = useState(() => loadSettings().lead === 'stat'); // which line leads: the stat (the number) or the quirk
  const [progress, setProgress] = useState(() => loadSettings().progress !== 'off'); // the pagination dots in the app bar: on or off
  const [iris, setIris] = useState(() => loadSettings().shine === 'iris'); // which shine the cards have: gloss, or iridescent
  const [freeCut, setFreeCut] = useState(() => loadSettings().cut !== 'straight'); // does the pack tear along the finger's own path, or straight across under the crimp
  const cutNow = useRef(noCut()); const [cut, setCut] = useState(cutNow.current); // the finger's cut so far: handlers write cutNow, paint() shows it
  const paint = () => { const c = cutNow.current; setCut({ line: [...c.line], gone: [...c.gone], chips: c.chips }); };
  useEffect(() => subscribeSettings((v) => { setCards(v.cardSet); setVary(v.open === 'varied'); setStatFirst(v.lead === 'stat'); setIris(v.shine === 'iris'); setFreeCut(v.cut !== 'straight'); setProgress(v.progress !== 'off'); setBackKind(v.cardBack); setLayout(v.cardLayout); setWho(v.user); setPackKind(v.packLook); }), []);
  const [endPage, setEndPage] = useState(() => loadSettings().end); useEffect(() => subscribeSettings((v) => setEndPage(v.end)), []);
  // nav: the strip's 'select' way (debug panel, Card pack: row and paging), off by default. His note, 10 Dec: "I feel like the live
  // implementation is slightly better. Whatever this agent is making, let's add that as an option in the debug panel and push
  // whenever it's done, but let's keep the live one right now as default." Everything behind it is marked nav.
  const [nav, setNav] = useState(() => loadSettings().cardNav === 'select'); useEffect(() => subscribeSettings((v) => setNav(v.cardNav === 'select')), []);
  // ink: the film in the words of the big card (Card's inkFilm), on by default (debug panel, Card pack: holographic text). His note, 10 Dec:
  // "When I mean text holographic, I mean text inside all cards should be holographic, including the summary card. Have this option in the debug panel."
  const [ink, setInk] = useState(() => loadSettings().cardInk !== 'off'); useEffect(() => subscribeSettings((v) => setInk(v.cardInk !== 'off')), []);
  // A tap while a card is moving is ignored, always, so every step plays the same whole move. (For a few hours a setting chose
  // between that and switching the cards in place; in place was the default. His note, 10 Dec: "in the first run, we should just
  // avoid the second tap.. Sometimes it just randomly switches. Sometimes it does the whole thing, so the experience should
  // feel consistent for the user, not glitchy like this.") ponytail: the switch-in-place code (swap, stepKind) is still below, unused.
  const fastKind = 'wait';
  const [opened, setOpened] = useState(-1); useEffect(() => { if (phase === 'open' && flipped) setOpened((o) => Math.max(o, step)); }, [phase, step, flipped]); // the furthest card turned so far: in the strip it stays face up (poseOf)
  const [swap, setSwap] = useState(false); // the last step was a switch in place: the card in play is shown by its copy in the middle (see stepKind)
  const changedAt = useRef(0); const rush = useRef(false); const changed = () => { whoosh(); const now = performance.now(); rush.current = now - changedAt.current < RUSH; changedAt.current = now; }; // the item in the middle changes: was the last one only passing through?
  const [groundKind, setGroundKind] = useState(() => loadSettings().packGround || 'bends'); useEffect(() => subscribeSettings((v) => setGroundKind(v.packGround || 'bends')), []);
  const [gridFace, setGridFace] = useState(() => loadSettings().packGrid || 'name'); useEffect(() => subscribeSettings((v) => setGridFace(v.packGrid || 'name')), []); // the last page: 'name' or 'full' (debug panel) // the card pack's ground (debug panel)
  const [rowKind, setRowKind] = useState(() => loadSettings().cardRow); useEffect(() => subscribeSettings((v) => setRowKind(v.cardRow)), []); // how the cards under the main card lie: under the big card while flipping ('Words in card') and under the summary card (debug panel, Card pack: cards below)
  const cols = endPage === 'two' ? 2 : 3; // the grid: three across, or two with each card's name on it
  const summary = endPage !== 'grid' && endPage !== 'two'; // the last page: one summary card over a row of the cards (SummaryCard.jsx), or the grid of every card (debug panel, Card pack: last page)
  const strip = !!(LAYOUT[layout] || LAYOUT.corner).fit && summary;
  const stack = !strip && !!(LAYOUT[layout] || LAYOUT.corner).fit; // the face-up pile (see poseOf): no turning, no row
  const rowX = useMotionValue(0); const fling = useRef(0); const dragging = useRef(false); // the row: how far it is slid (px; -step x pitch at rest), the finger's speed to carry into the next spring, and a finger on it
  useEffect(() => measureTier(), []); // is this a slow phone (tier.js)
  useEffect(() => { startMusic(); return () => stopMusic(); }, []); // the music starts with the intro (his note, 10 Dec: "music should start from the intro"; the tap that opened the recap let it, see sound.js unlock) and fades out when the recap closes
// one row for the whole flow, the summary its last place, and photos-app paging at the end (see poseOf)
  // In the strip the summary is the deck's last card (his note, 10 Dec: "The last card should also appear the same way as the
  // others. It should be a part of the deck."): it comes out of the pack with the others, lies face down in the row's last place,
  // comes up and turns like any card, and Card draws its face (SummaryFace) in place of a picture and words.
  // Out of the strip the summary is a card like the others, the deck's last: its own glass object (a hand of cards, cards-cut/summary.webp,
  // generated in Figma 10 Dec, node 288:874), no name, only the heading and the line under it. His note, 10 Dec: "lets add a summary slide
  // in the last one, lets make new visual which is consistent for it, keep it no card name just heading and subheading.. and same handling
  // like all the other cards".
  const sumCard = useMemo(() => { const t = togetherCopy(USERS[who] || USERS.heavy); const c = { heading: tie(t.heading), subtext: tie(t.subtext) }; return { id: 'summary', name: 'Thank you' /* his note, 10 Dec: "we can have thank you as the card name" */, art: 'summary', logos: [], short: [], copy: { quirk: c, stat: c }, hero: [c.heading, ''], foot: [c.heading, c.subtext], say: c.heading, stat: c.subtext, more: '', award: c.heading }; }, [who]);
  const hand = useMemo(() => (strip ? [...dealt0, { id: 'summary', name: 'Summary', summary: { name: (USERS[who] || USERS.heavy).first_name, line: togetherCopy(USERS[who] || USERS.heavy) } }] : [...dealt0, sumCard] /* 9 in all, the summary one of them: the 8 insights now take in the sparks card (his note, 10 Dec: "add the spark insight as well, maintain the 9 cards only") */), [dealt0, strip, who, sumCard]); const N = hand.length;
  const set = CARD_SETS[cards] || CARD_SETS.named;
  // fetch and decode this set's faces while the pack is still sealed, so no card waits on its image mid-flip. faces: they all are,
  // and till then the box does not open (a tap meanwhile opens it the moment they are; see wantOpen). His note, 10 Dec: "sometimes I
  // notice the object of the first card appears after the card has scaled up. It's not already there." ponytail: 8s at most, so a
  // dead network never locks the pack; past that a face can still come in late.
  const [faces, setFaces] = useState(false);
  useEffect(() => { let on = true; setFaces(false); Promise.race([preloadImages(hand.filter((c) => !c.summary).map((c) => faceOf(set, c))).then(() => Promise.all([...(deck.current?.querySelectorAll('img') || [])].map((im) => im.decode?.().catch(() => {})))), new Promise((s) => setTimeout(s, 8000))]).then(() => on && setFaces(true)); /* and then the deck's own <img>s, the ones on screen: iPhone can decode a picture again for the element that shows it, so a decoded copy alone is not enough (his note, 10 Dec, on his phone: the picture "suddenly loads, and it jerks in") */ return () => { on = false; }; }, [set, hand]);
  // The screen follows the app's theme (white in light, near-black in dark). While a card is face
  // up in a set with stage colours, the whole screen takes that colour: then text and icons go
  // white (class pk-on) and the app is asked for light status-bar icons (App.jsx listens).
  const [gin, setGin] = useState(0);
  // landed: every card of the last page has slid into its place (gin 2, then the slide's 0.8s and its row delays). Till then no card can be
  // picked: a tap where a card was still coming opened it (his note, 10 Dec: "on the last page i should not be able to tap any card unless all of them have appeared").
  const [landed, setLanded] = useState(false); useEffect(() => { if (gin !== 2) { setLanded(false); return undefined; } const t = setTimeout(() => setLanded(true), calm ? 0 : 1000 * SLOW); return () => clearTimeout(t); }, [gin, calm]);
  const onColour = (STAGE && phase === 'open' && step < N && flipped) || (!!I.dark && !(phase === 'open' && step === N)) /* the page turns white as the last card goes, before the heading and grid come (his note, 10 Dec) */; // (the last page follows the theme, once the last card has faded: see gin) // (not on the last page, which follows the theme) // a card is up on its mesh, or the pack is on its dark ground (INTROS.aurora, the whole way through): text and icons go white
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('status-surface', { detail: onColour ? 'dark' : null }));
    return () => window.dispatchEvent(new CustomEvent('status-surface', { detail: null }));
  }, [onColour]);

  const sealed = phase === 'sealed'; const open = phase === 'open';
  // The opening's words (INTROS), 'Words in card' only. sink: on a short screen the box would run into them, so it sits lower by
  // whatever keeps 40px between the words' last line and its top. ponytail: the tuck box only; a picture pack (debug panel) stays
  // where it is and can touch the words on a short screen.
  const hello = layout === 'inside'; const hi = helloCopy(USERS[who] || USERS.heavy);
  // the line split at its comma: "Hey Rahul, 2026 dealt you a hand", then "Let's see how you played it" (his note, 10 Dec)
  const hiParts = (([a, ...b]) => [`${hi.heading}, ${a}`, b.length ? b.join(', ').replace(/^./, (c) => c.toUpperCase()) : a])(hi.subtext.split(', '));
  const helloAt = useRef(null); const [helloH, setHelloH] = useState(96); useLayoutEffect(() => { if (helloAt.current) setHelloH(helloAt.current.offsetHeight); }, [wide, who, sealed, hello, second]);
  // It also sits midway between the words' last line and the hint line under them (60 off the bottom, 20 tall). His note, 10 Dec:
  // "the card pack can be lower, between the top text and the bottom text".
  const sink = hello && !lidded ? Math.max(0, Math.round(under + 32 + helloH + 40 - (high / 2 + TUCK_TOP)), Math.round((under + 32 + helloH - 80) / 2 - TUCK_DY)) : 0;
  // The picture pack is drawn as tall as the tuck box and in its place, sunk the same way under the words (his note, 10 Dec: "Tuck box size and position is correct, match that").
  const picturePack = !tucked && !lidded; const packK = picturePack ? TUCK_H / (PACK_H - 40) : 1; /* the pack fills y 20 to 420 of its box: that part, not the whole box, is as tall as the tuck box */ const packY = picturePack ? TUCK_DY - PACK_DY + sink : 0;
  const onScreen = (u, v) => { const el = stage.current; return [el.offsetWidth / 2 + (u - PACK_W / 2) * packK, el.offsetHeight / 2 + PACK_DY + packY + (v - PACK_H / 2) * packK]; }; // a point of the pack's box, where it is on the stage
  const travel = high / 2 - under - 32 - helloH / 2; // how far the words go up: from the middle of the screen to 32 under the app bar (his frame "00 Opening", 279:12019)
  // The box's entrance. It waits below the bottom edge of the screen, a little small and turned, and comes up once the words
  // have started to make room for it (0.15s in): a long, soft rise that lands with a touch of give, its turn settling just after,
  // as if set down by a hand. (It used to fade in from 24px under its place, so it seemed to come from nothing. His note, 10 Dec:
  // "it should slowly come in.. a better orchestration of how it comes in".)
  const boxAway = hello && intro === 'hold' ? { ...I.away, y: Math.max(travel + I.away.y, Math.round(high * 0.7)) } : undefined;
  const boxRise = hello && intro !== 'rest' ? { delay: I.rise[0] * SLOW, y: { type: 'spring', duration: I.rise[1] * SLOW, bounce: 0.12, delay: I.rise[0] * SLOW }, rotate: { type: 'spring', duration: (I.rise[1] + 0.3) * SLOW, bounce: 0.25, delay: I.rise[0] * SLOW }, scale: { duration: I.rise[1] * SLOW, ease: [0.22, 1, 0.36, 1], delay: I.rise[0] * SLOW }, opacity: { duration: 0.35 * SLOW, delay: I.rise[0] * SLOW, ease: 'easeOut' } } : undefined;
  const done = open && step === N; const last = step === N - 1;
  useEffect(() => { if (done) stopMusic(); }, [done]); // the last page is quiet: the music fades out and the speaker goes (his note, 10 Dec)
  const fresh = open && step === 0 && !flipped; // the cards have just come out
  const [growing, setGrowing] = useState(false); // the row: the cards' first move, out of the box to full size (see the move below)
  // The strip's end is played like a step: the item shown (focus; none is the summary, the last card) is the card in play,
  // big in the middle, its row place empty, and every change is the step move. His notes, 10 Dec: "If I go back or forward, or
  // if I tap on a certain card, it opens up directly in the motion we have defined", and "When you leave it, that card should
  // come in the center.. The original card will go back to its original place, and the new card will pop in, yes, with the
  // exact same motion". pStep / pFlip / pDone: step, flipped, done as the cards are posed and moved.
  const endStep = nav && done && strip; // nav only: as it is, the end shows a copy (middle) over a row of every card
  const pStep = endStep ? focus ?? N - 1 : step; const pFlip = endStep || flipped; const pDone = done && !endStep;
  // 'Words in card', the first flip. The stack stays in the middle until the tap (his note, 8 Dec: "the cards should keep stack in
  // the center"). Then two things at once, each one clean move: the top card comes up to its place and turns on the way, and the
  // rest go down as the neat pile they are (smaller, nothing else), and only once the pile has landed does it open into the
  // fan (spread, lean, the lying-down squash and skew). His notes: "the way the cards skew and go down is not clean", then
  // "they should go down and then skew.. and the one card should come up and flip in one go". wasFresh is true only on that render.
  const wasFresh = useRef(true); const wasStep = useRef(0); useEffect(() => { wasFresh.current = fresh; wasStep.current = pStep; });
  // One card at a time. The card that was face up leaves first (EXIT), and only then does the next one set off from the row or
  // the deck; going back, the card returning to the row takes longer, so the one coming back in waits longer. hold is that
  // wait, in seconds; none on the very first flip, where nothing is leaving. His note, 8 Dec: "the card should fully go away
  // before the next card comes.. there is some overlap happening".
  // Going back is quicker than going on (his note, 8 Dec: "the back transition needs to be faster"): the card returning to the row
  // takes 0.35s (it was 0.6), the one coming back in waits EXIT (it was 0.45) and takes BACK_IN (it was 0.7). About 0.75s in all; it was 1.15.
  const backing = !wasFresh.current && pStep < wasStep.current;
  // The strip turns that round (his note, 10 Dec: "The weird artifacting is that the card is in the center, so it just randomly
  // appears at the bottom. When the user switches the cards, it should elegantly pop in the bottom right. It should not already
  // be there. It should not be noticeable. It should be very subtly just put in there. It should not even fade, and it should
  // slide from behind the card."): the one leaving slides down into its own place, face up, at full strength, under the card
  // coming in (see `leaving` in the render). It still goes first: the next card waits hold, as before the row (his note,
  // 10 Dec: "Now one card is coming over the other, and then the card behind it is leaving. It's not looking good.").
  const hold = wasFresh.current ? 0 : EXIT;
  // rest: the step the last move has landed on. In the strip the cards' film (live, foil) and lean follow it, not step, so the
  // card leaving, the one in play and the one coming each keep their look for the whole move, and a row card changes only once
  // nothing is moving. His notes, 10 Dec: "I notice when the next card comes in, the card before it loses its shine, or
  // something happens. That should not be happening.", "The card after it also loses its shine."
  // lit: the one card that wears the full film, in the strip. A card in the row never changes while it lies there: the film is
  // taken off the card going down a moment into its trip (small and moving), and put on the card coming up as it turns edge on,
  // so neither change can be seen. Before, both happened on a card sitting in the row (the next card got its film at the tap,
  // the one before lost it once the move had landed) and each showed as a flicker. His note, 10 Dec: "The card back and the
  // card before it both flicker."
  const [lit, setLit] = useState(0);
  useEffect(() => { if (calm) { setLit(pStep); return undefined; } const a = setTimeout(() => setLit(null), 200 * SLOW); const b = setTimeout(() => setLit(pStep), (EXIT + 0.35) * 1000 * SLOW); return () => { clearTimeout(a); clearTimeout(b); }; }, [pStep, calm]); // pStep: the end hands the film over like a step (10 Dec)
  const [rest, setRest] = useState(0);
  useEffect(() => { const t = setTimeout(() => setRest(pStep), calm ? 0 : Math.max(0, busy.current.till - performance.now())); return () => clearTimeout(t); }, [pStep, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const dealt = layout === 'inside' && !fresh && wasFresh.current ? 0.45 : 0; // seconds the pile takes to land, before it fans
  const shown = open && !done && flipped ? hand[step] || null : null; // the card whose line is on screen
  const upAt = poseOf(step, step, true, high, null, null, false, foot, layout, N, wide, under, 88, cols, rowKind, strip); // where the face-up card sits in this layout: the tap hint goes there
  const fit = fitOf(high, foot, wide, under);
  const picked = done && focus != null ? hand[focus] || null : null; // the card picked out of the collection: then it is the only thing on screen
  // the last page's heading block is measured as it goes in (before the first paint), so the cards start a fixed 24 under it however its lines wrap
  const wrapUp = useRef(null); const [words, setWords] = useState(88);
  useLayoutEffect(() => { if (wrapUp.current) setWords(wrapUp.current.offsetHeight); }, [done, picked, wide, N]);
  const grid = gridOf(N, high, foot, wide, under, words, cols, stack);
  const pitch = stackPitch(wide, fitOf(high, foot, wide, under).size); // the row's spacing (see poseOf)
  // The row as it moves, for the cards and the ground: how far it is off its resting place (in places, -1 to 1) and how fast it
  // is going. The ground's bends lean with a swipe and rush while the row is moving (ColorBends drive and push); the cards lean
  // into the speed (rowSway, in Card).
  const pitchAt = useRef(pitch); pitchAt.current = pitch;
  const rowSpeed = useVelocity(rowX);
  // The ground follows where the row is, never which card is in play (that changes at once and made the bends jump): each card
  // has its own angle and lean of the bands, and a swipe morphs one into the next (his note, 10 Dec: "the background is sort of
  // jerky in the card change, it should be a smooth effect.. the pattern of the lines can also sort of change").
  const heldAt = useRef(null); if (done && heldAt.current == null) heldAt.current = rowX.get(); if (!done) heldAt.current = null; const heldRow = (v) => heldAt.current ?? v; // at the end the bands stay where they were while they fade (his note, 10 Dec: "after the last slide there is some weird full rotation")
  const bendsDrive = useTransform(rowX, (v) => Math.sin((heldRow(v) / pitchAt.current) * 1.3) * 0.9);
  const bendsTurn = useTransform(rowX, (v) => (heldRow(v) / pitchAt.current) * 16);
  const bendsPush = useSpring(useTransform(rowSpeed, (v) => Math.min(1.5, Math.abs(v) / 900)), { stiffness: 40, damping: 14 }); // a gentle rush while the row moves
  const rowSway = useSpring(useTransform(rowSpeed, (v) => clamp(v / 260, 7)), { stiffness: 260, damping: 26 });
  // The row slides to the card in play on one spring, carrying the finger's speed from a swipe; at the end (the grid) it comes back to 0.
  // The end of the row: the last card fades where it is (0), the cards are put just below their grid places, unseen (1), then
  // slide up into the two columns a row at a time (2). Nothing crosses the screen (his note, 10 Dec: "we dont need to show the
  // cards coming.. they can just slide in from the bottom.. when the page cleans up").
  useEffect(() => { if (!(stack && done)) { setGin(0); return undefined; } if (calm) { rowX.stop(); rowX.set(0); setGin(2); return undefined; } const a = setTimeout(() => { rowX.stop(); rowX.set(0); setGin(1); }, 600 * SLOW); const b = setTimeout(() => setGin(2), 660 * SLOW); return () => { clearTimeout(a); clearTimeout(b); }; }, [stack, done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!(stack && open && done) || calm) return undefined; const a = animate(rowX, Math.min(rowX.get() - pitch * 0.5, -(N - 1) * pitch - pitch), { type: 'spring', stiffness: 40 / SLOW ** 2, damping: 14 / SLOW, velocity: Math.max(-900, Math.min(900, fling.current)) }); fling.current = 0; /* a soft, slow spring that starts at the finger's own speed, so there is no hitch as it lets go (his notes: "it should be elegant, gentle.. we don't need to do it fast"; "still not smooth") */ return () => a.stop(); }, [stack, open, done]); // eslint-disable-line react-hooks/exhaustive-deps -- past the last card: it carries on round the ring, the way it was swiped or tapped, as it fades (see gin), rather than stopping where the finger let go (his note, 10 Dec: "the last card swiping left, the page just acts weird")
  useEffect(() => { if (!stack || dragging.current || done) return undefined; const a = animate(rowX, open && !done ? -step * pitch : 0, calm ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32, velocity: fling.current }); fling.current = 0; return () => a.stop(); }, [step, stack, open, done, pitch]); // eslint-disable-line react-hooks/exhaustive-deps
  // The last page can be taller than a short phone, and then it scrolls (the cards' layer, `deck`). The app's own rules for that:
  // the app bar stays put, clear at the top of the page; once anything has gone under it (scrollTop over 1) it takes the page's
  // colour, with the status bar above it, and the DLS 'Below' shadow. The scroll stops at the page's ends without pulling the
  // screen behind it. A card picked while the page is scrolled opens in the middle of what is on screen (lift: how far the page
  // was scrolled), and the page stays where it was for the way back. His note, 8 Dec: "the last page might scroll on some phone
  // so handle for that, app bar elevation on scroll and all".
  const [scrolled, setScrolled] = useState(false); const [lift, setLift] = useState(0);
  useEffect(() => { if (!done) setScrolled(false); }, [done]);
  const lifted = scrolled && done && !picked;
  const [more, setMore] = useState(false); // the last page has cards under the Replay footer: then, and only then, the footer has its shadow (his note, 10 Dec: "only have elevation where there are more cards, and it becomes a scroll")
  useEffect(() => { const el = deck.current; if (!el || !done) { setMore(false); return undefined; } const t = setTimeout(() => setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 1), 1500 * SLOW); return () => clearTimeout(t); }, [done, high, wide, cols]); // eslint-disable-line react-hooks/exhaustive-deps
  const scrollAt = useRef(0); // when the last page last scrolled: a tap that ends a scroll is not a pick
  const pick = (i) => { if (performance.now() - scrollAt.current < 250) return; tick(BUZZ.pick); setLift(deck.current?.scrollTop || 0); setLastFocus(i); setFocus(i); };
  // The strip's end, paged like photos (see poseOf): solo is a card picked out alone, which the strip never has (its row keeps
  // every card; the one shown is a copy in the middle). page(p): show place p; the summary is the last card, N - 1, shown when
  // focus is none. One light tick per change, so a finger scrubbing along the row ticks once for each card it passes. seen: the
  // item shown, ahead of the render.
  const solo = strip ? null : focus;
  const seen = useRef(null); seen.current = focus;
  // The last card's own place in the row. While it is up in the middle for the first time nothing is put in the row for it:
  // its row card waits exactly behind the card before it, hidden. The first time another card is picked it slides out from
  // behind that card into its place, with no fade, while the eye is on the middle; after that it is simply there. His notes,
  // 10 Dec: "when it's on the last card, there should not be any random card appearing at the bottom because it looks glitchy.
  // When the user selects a different card, this card should just slightly, elegantly, and subtly add to the cards from the
  // back.. The user should not know that this was added", and "one should never notice that it was not there initially".
  // nav: none of this; page is the step move (go) and the summary is a card like the others (his note, 10 Dec: "the summary
  // card thing that we had done, where it slid in subtly from behind the cards, that will not be involved").
  const [lastHome, setLastHome] = useState(false);
  const page = (p) => { if (nav) { go(Math.max(0, Math.min(N - 1, p)), BUZZ.zip); return; } const q = Math.max(0, Math.min(N - 1, p)); const f = q === N - 1 ? null : q; if (f === seen.current) return; seen.current = f; tick(BUZZ.zip); changed(); setFocus(f); if (f != null) { setLastFocus(f); setLastHome(true); } };
  const places = strip ? Array.from({ length: N }, (_, p) => rowPlace(p, N, fit.row, wide, rowKind)) : [];
  const rowTop = strip ? Math.min(...places.map((r) => r.y - (CARD_H * r.scale * r.scaleY) / 2)) - 10 : 0; const rowFoot = strip ? Math.max(...places.map((r) => r.y + (CARD_H * r.scale * r.scaleY) / 2)) : 0; // px from the centre; the raised place included
  // A finger on the row picks the card whose visible part it is on, not the one whose middle is nearest: the cards overlap, the
  // first on top, so what shows of a card is the strip from the right edge of the card before it to its own right edge (the
  // first card shows whole). His note, 10 Dec: "the tap area should be the visible area of the card, not the center of the card".
  // The pointer is not captured: on iPhone the tick comes from a switch laid in this layer (haptics.js), and a captured pointer
  // takes the tap off it. So a tap ticks on iPhone; a drag along the row ticks per card on Android only (Safari gives a page no
  // haptic without a tap). His note: "the pagination should have haptics so that the user feels that something is selected".
  const scrub = (e) => { if (e.type !== 'pointerdown' && !e.buttons && e.pointerType === 'mouse') return; const x = local(e)[0] - wide / 2; const at = places.findIndex((r) => x <= r.x + (CARD_W * r.scale) / 2); page(at < 0 ? places.length - 1 : at); };
  const big = { x: 0, y: fit.from + (CARD_H * fit.size) / 2 - high / 2, scale: fit.size, rotate: 0 }; // the card shown: where the card in play was
  const placeAt = (x) => { const at = places.findIndex((r) => x <= r.x + (CARD_W * r.scale) / 2); return at < 0 ? places.length - 1 : at; }; // nav: as scrub picks; x: px from the centre
  // nav: a finger along the row selects, it does not switch: the card under it is lifted (hover), one tick per card, the middle
  // stays; let go and that card comes up with the step move (go). Only cards already opened, and not the one shown (its place is
  // empty), can be selected. At the end, and while flipping once two cards are open (rowOk). His notes, 10 Dec: "when you
  // slide, it's going to be more of a select with haptics. When you leave it, that card should come in the center.", and "The
  // pagination thing we do at the end should also work as soon as two cards are open". liftedAt: the last card lifted, so its
  // lift and its settling glide (see move).
  const rowOk = nav && strip && open && !fresh && opened >= 1;
  const [hover, setHover] = useState(null); const hovered = useRef(null); const rowOn = useRef(false); const liftedAt = useRef(null);
  const onRow = (e) => { const r = e.currentTarget.getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom; };
  const choose = (e) => { if (!rowOn.current || moving() || !onRow(e)) return; const j = placeAt(local(e)[0] - wide / 2); if (j === pStep || j > opened || j === hovered.current) return; hovered.current = j; liftedAt.current = j; tick(BUZZ.zip); setHover(j); };
  const unchoose = () => { rowOn.current = false; hovered.current = null; setHover(null); };
  const chosen = (e) => { const on = rowOn.current && onRow(e); const j = placeAt(local(e)[0] - wide / 2); unchoose(); if (on && j !== pStep && j <= opened) go(j); };
  // A switch in place (stepKind 'swap'): the real card in play is hidden in its place and its copy shows in the middle, coming
  // and going like the last page's items. unswap: a full move right after one; the copy goes at once and the real card, in the
  // same place under it, takes over. middle: the item in the middle, if a copy is showing, and where.
  const swapping = strip && swap && open && !done && flipped;
  const wasSwap = useRef(false); useEffect(() => { wasSwap.current = swapping; });
  const unswap = strip && wasSwap.current && !swapping && !done;
  const { rotateY: _r, zIndex: _z, opacity: _o, ...upPlace } = upAt; // eslint-disable-line no-unused-vars
  const middle = done && strip && !nav ? { it: picked || hand[N - 1], at: big } : swapping && shown ? { it: shown, at: upPlace } : null; // nav: no copy at the end, its real cards move (pStep)
  const swipe = useRef(null); // the finger on the middle item: where it went down
  const flick = (e) => { const s = swipe.current; swipe.current = null; if (!s) return; const q = local(e); const dx = q[0] - s[0]; const dy = q[1] - s[1]; const at = seen.current ?? N - 1;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) page(at + (dx < 0 ? 1 : -1)); else if (Math.hypot(dx, dy) < 10) page(at + (q[0] < wide * 0.3 ? -1 : 1)); }; // a swipe goes the way it is thrown; a tap on the left 30% goes back, elsewhere on
  const idle = useRef(false); // a card is picked and no thumb is on it: it turns by itself
  const held = useRef(false); // a thumb is on the picked card
  // At the end a finger dragged on the item in the middle tilts it in place, as on any card in play (drag); a tap or a swipe
  // still pages (flick). His note, 10 Dec: "The tilt on tap, and I think gyro, is not working on the summary page."
  const tip = (e) => { const s = swipe.current; if (!s) return; const q = local(e); const dx = q[0] - s[0]; const dy = q[1] - s[1]; if (!held.current && Math.hypot(dx, dy) < 8) return; held.current = true; idle.current = false; rawY.set(clamp(dx / 6, 14)); rawX.set(clamp(-dy / 8, 10)); };
  const untip = () => { if (!held.current) return; held.current = false; idle.current = !!picked; rawX.set(0); rawY.set(0); };
  const lean = (dx, dy) => { held.current = !!(dx || dy); idle.current = !!picked && !held.current; rawY.set(clamp(dx / 4, 26)); rawX.set(clamp(-dy / 6, 18)); }; // a finger over the picked card tilts it; it does not move
  // The picked card is the hero and is never quite still: a slow turn left and right with a slight nod, small enough to read
  // as the card catching light. A thumb on it takes over (lean); letting go hands it back.
  useEffect(() => {
    if (!picked || calm) return undefined;
    idle.current = true;
    let raf; const t0 = performance.now();
    const tick = (t) => { if (idle.current && !gyro.current) { const sec = (t - t0) / 1000; rawY.set(Math.sin(sec * 0.9) * 9); rawX.set(Math.sin(sec * 0.6 + 1) * 5); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); idle.current = false; rawX.set(0); rawY.set(0); };
  }, [picked, calm, rawX, rawY]);
  const hint = !flipped && !stack ? 'Tap to flip' : stack && !last ? 'Swipe or tap for the next card' : last ? 'Tap to finish' : 'Tap for the next card';
  // The hint waits. It shows after a few seconds of nothing, or right after a slide that did not open the pack.
  const [nudge, setNudge] = useState(false);
  useEffect(() => { setNudge(false); if (phase === 'sealed' && intro !== 'rest') return undefined; /* the opening first: the hint waits for the box to land */ const t = setTimeout(() => setNudge(true), phase === 'sealed' ? 1600 : 30000); /* the slash hint and its line come soon (nothing else says how to open it); the tap hint only after 30s of doing nothing */ return () => clearTimeout(t); }, [phase, step, flipped, intro]);

  // a point on the screen → px inside the stage (the proto scales the phone to fit)
  const local = (e) => { const el = stage.current; const r = el.getBoundingClientRect(); const k = el.offsetWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };

  // the top is off: d is the way it was pulled
  const detach = (d) => {
    press.current = null;
    tick(calm ? 36 : BUZZ.off);
    // iOS only hands out tilt after a touch asks for it; this is that touch
    askTilt();
    animate(tear, d * SPAN, { duration: 0.12 }); // the last of the tear finishes itself rather than snapping
    setPhase(calm ? 'open' : 'cut');
    if (!calm) { setTimeout(() => setPhase('clear'), 380 * SLOW); setTimeout(() => setPhase('open'), 900 * SLOW); } // the top comes off; the pack slides down off the cards; once it has cleared them (about 0.5s into its fall) they grow
  };
  // one tap does the next thing: flip the top card, or put it away and flip the next
  // The phone's tilt turns the card (the deviceorientation listener below). iOS asks the person once, and only from inside a
  // tap: that is the tap on the recap pill that opens this screen (L0_valentinoHome). It is asked again here on every finger
  // lifted until it is given, in case the screen was opened some other way.
  const askTilt = askMotion;
  // One move at a time around going back (his note, 8 Dec: "multiple should not be allowed at the same time"): while a card is
  // on its way back in, taps wait; and a tap to go back waits for a card that is still coming over. Tapping on through the
  // cards is not held up. busy: when the move now running ends, and whether it is a move back.
  const pull = useMotionValue(0); const sides = useRef({}); // pull: the sideways drag on the card in play, px. sides: which way each card was swiped off (-1 left), so it leaves and comes back that way
  const busy = useRef({ till: 0, back: false });
  const free = (back) => performance.now() >= busy.current.till || (!back && !busy.current.back);
  const mark = (sec, back) => { busy.current = { till: calm ? 0 : performance.now() + sec * 1000 * SLOW, back }; };
  // The strip has no page after its last card: once the summary has come up and landed face up, the end (paging) takes over by
  // itself (toEnd), with no tap. A tap meanwhile, forward, does nothing more; back cancels it.
  const toEnd = useRef(null);
  // In the strip a tap while a card is moving follows the fast-taps setting (stepKind): 'wait' drops it; 'switch' changes the
  // card in place (swap; only from one card to another, not the first turn nor back to the stack), and a switch is itself a
  // short move (0.3s), so taps inside it switch again. Outside the strip, the old lock (free) as it was.
  const moving = () => performance.now() < busy.current.till;
  const next = () => { if (stack ? !!growing /* the row: never blocked, a quick run of swipes all count; only not while the hand is still coming out of the box (see down) */ : strip ? (last && flipped) || (fastKind === 'wait' && moving()) : !free(false)) return; const sw = strip && fastKind === 'switch' && flipped && moving();
    tick(!flipped ? BUZZ.flip : last ? BUZZ.deal : BUZZ.across); changed(); setSwap(sw); mark(sw ? 0.3 : EXIT + 0.7, false);
    if (stack) { if (last) { setStep(N); setFlipped(false); } else { setFlipped(true); setStep(step + 1); } } /* the pile: every tap is the next card, none is spent turning one */ else if (!flipped) setFlipped(true); else if (last) { setStep(N); setFlipped(false); } else setStep(step + 1);
    if (strip && flipped && step + 1 === N - 1) toEnd.current = setTimeout(() => { setStep(N); setFlipped(false); }, calm ? 0 : (sw ? 0.3 : EXIT + 0.85) * 1000 * SLOW); }; // EXIT, then the 0.7s move with its turn settling a little after
  // back a card: the one face up goes back on the deck and the one before it comes back in. From the first card, it turns face down again.
  const prev = () => { if (stack && step === 0) return; if (stack ? !!growing : strip ? step === 0 /* the strip: nothing before the first card, and it does not turn face down again */ || (fastKind === 'wait' && moving()) : !free(true)) return; const sw = strip && fastKind === 'switch' && step > 0 && moving();
    clearTimeout(toEnd.current); tick(BUZZ.across); changed(); setSwap(sw); mark(sw ? 0.3 : EXIT + BACK_IN, true); if (step > 0) setStep(step - 1); else setFlipped(false); };
  // go(j): straight to card j with the step move, timed as next (on) or prev (back): a tap on a card already opened in the row
  // while flipping, and every change at the end (pStep). His note, 10 Dec: "I should also be able to go back to the first card
  // when I'm on the third, but then the motion stays consistent throughout the flow." ponytail: next and prev keep their own
  // code (the first turn, the summary's hand-over); fold them in here only if they change.
  const go = (j, buzz) => { const at = done ? focus ?? N - 1 : step; if (j === at || moving()) return; const back = j < at; if (buzz) tick(buzz); changed(); mark(EXIT + (back ? BACK_IN : 0.7), back);
    if (done) { setFocus(j === N - 1 ? null : j); if (j < N - 1) setLastFocus(j); return; }
    clearTimeout(toEnd.current); setStep(j); if (j === N - 1) toEnd.current = setTimeout(() => { setStep(N); setFlipped(false); }, calm ? 0 : (EXIT + 0.85) * 1000 * SLOW); };
  // On iPhone a tap acts on its click, not on the finger lifting: the tick comes from the switch under the finger (Feel), which
  // toggles on the click, and the last card's tap takes the stage (and that switch) away. Acting on the lift left that one tap
  // silent. If no click comes within 80ms, it acts anyway.
  const pend = useRef(null);
  useEffect(() => () => { clearTimeout(toEnd.current); clearTimeout(pend.current?.t); }, []); // closed mid-move: nothing of it runs after
  const act = (fn) => { if (!IPHONE) { fn(); return; } clearTimeout(pend.current?.t); pend.current = { fn, t: setTimeout(() => { pend.current = null; fn(); }, 80) }; };
  const clicked = () => { const p = pend.current; if (!p) return; clearTimeout(p.t); pend.current = null; p.fn(); };
  // Share: a card while it is face up, the whole year on the last screen. The phone's own share sheet where there is one, else the line is copied.
  const [copied, setCopied] = useState(false);
  const share = async () => {
    tick();
    const one = shown?.summary ? null : shown || picked; // a single card is up: share that card (the summary card shares the year)
    const copy = one && copyFor(one, statFirst ? 'stat' : 'quirk');
    const line = copy ? `${copy.heading} — ${copy.subtext} · My 2026 on slice` : `My 2026 on slice · ${hand.slice(0, 3).map((c) => c.award).join(' · ')}`;
    try {
      if (navigator.share) await navigator.share({ text: line });
      else { await navigator.clipboard.writeText(line); setCopied(true); setTimeout(() => setCopied(false), 1600); }
    } catch { /* the share sheet was closed */ }
  };
  const again = () => { clearTimeout(toEnd.current); setSwap(false); setLastHome(false); setOpened(-1); tuck.reset(); setOut(false); setBoxOn(false); sides.current = {}; tear.set(0); setDir(0); cutNow.current = noCut(); paint(); setPhase('sealed'); setStep(0); setFlipped(false); setFocus(null); setLastFocus(null); };
  const whoWas = useRef(who); // another user's pack: start again from the sealed pack
  useEffect(() => { if (whoWas.current !== who) { whoWas.current = who; again(); } }, [who]); // eslint-disable-line react-hooks/exhaustive-deps

  const cutDone = Math.min(SPAN * 0.85, 190); const cutEnough = Math.min(SPAN * 0.5, 110); // the straight cut: it finishes itself at 85%, and letting go past half finishes it too
  // The finger's cut. settle: what has come away, comes away (a piece falls; a cut from side to side opens the pack).
  // With the finger lifted, a scratch or a slit with nothing free also closes. Flaps stay as they are.
  const settle = (d, lifted) => {
    const c = cutNow.current;
    for (const [a, b, openA, openB] of cutRuns(c.line, c.gone)) {
      if (depth(c, a, b) <= THIN || (!openA && !openB)) { if (lifted) for (let k = a; k <= b; k++) c.line[k] = c.gone[k]; continue; }
      if (!(openA && openB)) continue;
      if (a <= K_L + 1 && b >= K_R - 1) { paint(); detach(d); return true; } // side to side, give or take a sliver
      const ks = Array.from({ length: b - a + 1 }, (_, i) => a + i);
      const shape = `polygon(${[...ks.map((k) => `${k * SLIVER}px ${c.gone[k]}px`), ...ks.reverse().map((k) => `${k * SLIVER}px ${c.line[k]}px`)].join(', ')})`;
      c.chips = [...c.chips, { id: c.chips.length, s: d, shape, at: `${((a + b) / 2) * SLIVER}px ${c.line[Math.round((a + b) / 2)]}px` }];
      for (let k = a; k <= b; k++) c.gone[k] = c.line[k];
      tick([14, 60, 20]); // the snip, then the piece dropping
    }
    paint(); return false;
  };
  // slice: one more stretch of the finger's path, in the pack's own px (X across, Y down from its top). Every sliver edge the
  // stretch crosses is cut to the finger's depth; where the path is above what is left of the top, the cut runs out there, thin.
  const inPack = (p) => ({ X: PACK_W / 2 + (p[0] - stage.current.offsetWidth / 2) / packK, Y: PACK_H / 2 + (p[1] - (stage.current.offsetHeight / 2 + PACK_DY + packY)) / packK }); // and back: a point on the stage, in the box's own px
  const slice = (p, d) => {
    const c = cutNow.current; const g = press.current;
    const now = inPack(p);
    const was = g.at; g.at = now; if (was.X === now.X) return;
    const inside = (q) => q.X >= PACK_L && q.X <= PACK_R && q.Y >= 0 && q.Y <= PACK_H;
    // A fast finger is only seen every 40 to 100px, so the stretch between two sightings is cut as a straight line, whether or
    // not either end of it is on the pack. (Before, the stretch from where the finger went down to the first sighting was
    // dropped, and a quick slash from outside the pack read as one that began on it: a flap, not a full cut.)
    let cutAny = false;
    for (let k = Math.ceil(Math.min(was.X, now.X) / SLIVER); k <= Math.floor(Math.max(was.X, now.X) / SLIVER); k++) {
      if (k < K_L || k > K_R) continue;
      const y = was.Y + (now.Y - was.Y) * ((k * SLIVER - was.X) / (now.X - was.X));
      if (y < 0 || y > PACK_H) continue; // the path is off the pack at this edge
      c.line[k] = Math.max(c.line[k], y > c.gone[k] ? Math.min(y, CUT_MAX) : c.gone[k] + 1); cutAny = true;
    }
    if ((was.Y < 0) !== (now.Y < 0)) { // in or out through the top between two edges: the nearest edge outside takes the thin end
      const x = was.X + (now.X - was.X) * (-was.Y / (now.Y - was.Y)); const out = (was.Y < 0) === (now.X > was.X) ? Math.floor(x / SLIVER) : Math.ceil(x / SLIVER);
      if (out >= K_L && out <= K_R) c.line[out] = Math.max(c.line[out], c.gone[out] + 1);
    }
    g.cut = (g.cut || 0) + Math.abs(now.X - was.X);
    if (g.cut - zip.current >= 12) { zip.current = g.cut; tick(BUZZ.zip + Math.round(Math.min(1, g.cut / SPAN) * 14)); shake(p[0]); }
    if (!inside(now) && (inside(was) || cutAny)) settle(d, false); else paint();
  };
  const zip = useRef(0); // how far the cut had got at the last zip tick, px
  // iPhone's rattle while cutting. A switch ticks each time a dragging finger crosses its middle, so at every zip the stage's
  // switch is slid to put the finger on the other side of its middle: a tick per zip instead of one per slash.
  // ponytail: a guess from how Safari tracks a switch drag, not felt on a phone. If it is silent, the slash still works.
  const rattle = useRef(null); const flip = useRef(false);
  const shake = (x) => { const el = rattle.current; if (!el) return; flip.current = !flip.current; el.style.transform = x == null ? '' : `translateX(${x - el.offsetWidth * (flip.current ? 0.75 : 0.25)}px)`; };
  // A tap on the sealed pack slashes it for you: a finger is drawn across the top, left to right and a little downhill, through
  // the same code a real slash goes through, so the trail shows, the top is cut along it, curls and comes off. (A tap used to
  // run the straight tear's number, which the finger's-cut pack does not draw, so the pack opened with nothing torn. His note,
  // 8 Dec: "When I tap on the card pack, it should automatically swipe, and it should not just randomly open. The top part
  // should tear open like it does when I slash it.") auto: that slash is running; the real finger waits for it.
  const auto = useRef(false);
  // The tuck box opens on a tap, and only that: its flap comes up, the cards come out, the box goes (the beats are in TuckBox.jsx).
  const untuck = () => {
    press.current = null; askTilt(); rawX.set(0); rawY.set(0);
    // Out of the box the first card comes straight up face up, with no stop at the stack first; every card after it waits for a
    // tap (his notes, 9 Dec: "when I click on the tuck box, it should straight go to the first card.. and I should have to tap to
    // flip the cards", then "go straight to the first card face up").
    if (calm) { tick(36); setPhase('open'); setFlipped(true); return; }
    tick(BUZZ.tuck); setDir(1); setBoxOn(true); setPhase('cut');
    tuck.open({ rise: () => setOut(true), grow: () => { setPhase('open'); setFlipped(true); setGrowing(true); setTimeout(() => setGrowing(false), 1000 * SLOW); }, gone: () => setBoxOn(false) });
  };
  // A tap in the opening. While the words are in the middle it moves them on. Once the box is coming up it is on screen and
  // a tap on it is kept, and the box opens the moment it lands. (It used to be dropped, tap sound and all, so the first tap on
  // the box did nothing. His note, 10 Dec: "when I tap on the tuck box, the first time, it doesn't open. It opens the second time".)
  const wantOpen = useRef(false);
  const early = () => { if (!sealed || !hello || intro === 'rest') return false; if (intro === 'hold') setIntro('glide'); else wantOpen.current = true; return true; };
  const slash = () => {
    if (early()) return;
    if (!faces) { wantOpen.current = true; return; } // the faces are not all decoded yet: it opens once they are
    if (tucked) { untuck(); return; }
    if (calm || lidded || !freeCut) { tearByKey(); return; } // those have their own opening: none, the lid, the straight tear
    if (auto.current) return;
    const [x0, y0] = onScreen(PACK_L - 28, TEAR_Y - 6); const [x1] = onScreen(PACK_R + 28, 0);
    auto.current = true; setDir(1); zip.current = 0;
    press.current = { from: [x0, y0], moved: true, at: inPack([x0, y0]) };
    const end = () => { if (!auto.current) return; auto.current = false; setTrail([]); if (press.current) { press.current = null; if (!settle(1, true)) tearByKey(); } }; // the slash left the pack and opened it (detach clears press); if it somehow did not, it still opens
    animate(0, 1, { duration: 0.45 * SLOW, ease: [0.4, 0, 0.6, 1], onUpdate: (t) => { if (!auto.current || !press.current || !stage.current) return; /* closed mid-slash */ const q = [x0 + (x1 - x0) * t, y0 + 16 * packK * t]; setTrail((tr) => [...recent(tr), [...q, performance.now()]]); slice(q, 1); }, onComplete: end });
  };
  useEffect(() => { if (intro === 'rest' && faces && sealed && wantOpen.current) { wantOpen.current = false; slash(); } }, [intro, faces]); // eslint-disable-line react-hooks/exhaustive-deps
  const down = (e) => {
    if (!done) startMusic(); // (not on the last page, where the music has stopped) the first tap (on the box) starts the intro music: iPhone only lets sound start inside a tap. Safe to call on every tap
    if (auto.current || early()) return;
    if (!sealed && !open) return;
    if (stack && growing) return; // the hand is still coming out of the box: a swipe now dragged the cards not yet on the ring sideways and leaned them flat (his note, 10 Dec: "If I open a pack and swipe really quick.. The next card sort of tilts, and this is a glitch")
    // not on iPhone: capture hands the lift, and so the click, to the stage, and the switch under the finger (Feel) would never toggle. A touch stays with what it landed on anyway.
    if (!IPHONE) try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* no such pointer: the drag still works while it stays over the stage */ }
    const at = local(e); press.current = { from: at, moved: false, at: inPack(at) }; zip.current = 0; shake(null); setTrail((t) => (sealed && !lidded && !tucked ? [[...at, performance.now()]] : t.length ? [] : t)); // an empty trail stays the same array, so a press on the cards does not redraw the whole pack
  };
  const drag = (e) => {
    if (auto.current) return;
    if (!press.current) { // a mouse over the sealed pack leans it a little towards the pointer, so on a desktop its shine has something to react to
      if (sealed && e.pointerType === 'mouse' && !gyro.current) { const el = stage.current; const q = local(e); rawY.set(clamp((q[0] / el.offsetWidth - 0.5) * 30, 12)); rawX.set(clamp(-(q[1] / el.offsetHeight - 0.5) * 16, 6)); }
      return;
    }
    const p = local(e); const { from } = press.current; const dx = p[0] - from[0];
    if (Math.hypot(dx, p[1] - from[1]) > 8) press.current.moved = true;
    if (sealed && tucked) return; // nothing to drag on the tuck box: letting go opens it
    if (sealed && lidded) { // the box: the lid follows the finger up, and at LID_GO it comes off by itself
      const lifted = Math.max(0, from[1] - p[1]);
      if (lifted > 0 && !dir) setDir(1);
      tear.set(Math.min(LID_MAX, lifted));
      if (lifted - zip.current >= 14) { zip.current = lifted; tick(BUZZ.zip + Math.round(Math.min(1, lifted / LID_GO) * 10)); }
      if (lifted >= LID_GO) detach(1);
      return;
    }
    if (sealed) {
      setTrail((t) => [...recent(t), [...p, performance.now()]]);
      let d = dir;
      if (!d && Math.abs(dx) > 8) { d = Math.sign(dx); setDir(d); }
      if (!d) return;
      if (freeCut) { slice(p, d); return; }
      // A slash can start beside the pack: the cut begins at the pack's edge, or where the finger went down if that was on the pack.
      const left = onScreen(PACK_L, 0)[0];
      const gone = d > 0 ? p[0] - Math.max(from[0], left) : p[0] - Math.min(from[0], left + SPAN);
      const pulled = gone * d > 0 ? clamp(gone, SPAN) : 0; // only the way you started
      tear.set(pulled);
      if (Math.abs(pulled) - zip.current >= 12) { zip.current = Math.abs(pulled); tick(BUZZ.zip + Math.round(Math.abs(pulled) / SPAN * 14)); shake(p[0]); }
      if (Math.abs(pulled) >= cutDone) detach(d);
    } else if (shown && strip) { if (press.current.moved) { rawY.set(clamp(dx / 6, 14)); rawX.set(clamp(-(p[1] - from[1]) / 8, 10)); } } // the strip: a finger only tilts the card where it stands, gently, to show its film; `up` lays it flat. His note, 10 Dec: "When I swipe the card right and left, it moves a lot.. When I swipe on the card, it should sort of tilt here and there to showcase the holographic effect or the shine."
    else if (shown && stack) { /* the pile: no turn while it is dragged. The turn repaints every blended film layer each frame, which cost frames on a slow phone; the card just goes with the finger (pull) */ }
    else if (shown) { rawY.set(clamp(dx / 5, 22)); rawX.set(clamp(-(p[1] - from[1]) / 7, 14)); }
    if (open && !done) { const pc = press.current; const now = performance.now(); if (pc.last && now > pc.t) pc.vx = 0.6 * ((p[0] - pc.last[0]) / (now - pc.t)) + 0.4 * (pc.vx || 0); pc.t = now; pc.last = p; if (stack) { if (!pc.moved) return; if (pc.base == null) { rowX.stop(); dragging.current = true; pc.base = rowX.get() - dx; } const at = pc.base + dx; rowX.set(at > 0 ? at * 0.3 : at); } else if (!strip) pull.set(dx); } /* vx: the finger's sideways speed, px/ms, smoothed; on the first card there is nothing to go back to, so a pull right only gives a little */ // the card in play comes along with the finger (see `up`: far enough and it is swiped away); not in the strip, where it stays put (his note, 10 Dec: "It is not moving left or right. It is just tilting on touch. That is how it should be.")
  };
  const up = () => {
    if (auto.current) return;
    askTilt(); shake(null);
    if (!press.current) return;
    const press0 = press.current; const { moved, from } = press0; press.current = null;
    if (sealed && (tucked || !moved)) { slash(); return; }
    if (sealed && lidded) { // let go: far enough and the lid comes off, else it settles back on
      rawX.set(0); rawY.set(0);
      if (tear.get() >= LID_ENOUGH) detach(1);
      else { tick(BUZZ.shut); setNudge(true); animate(tear, 0, { type: 'spring', stiffness: 400, damping: 28 }).then(() => setDir(0)); }
      return;
    } // a plain tap opens the pack too, as the line under it says
 if (sealed && Math.abs(tear.get()) < cutEnough) setTrail([]);
    rawX.set(0); rawY.set(0);
    if (sealed && freeCut) { // the finger's cut: what is cut stays cut
      setTrail([]); setDir(0);
      if (!settle(dir || 1, true) && moved && !cutRuns(cutNow.current.line, cutNow.current.gone).length) { tick(BUZZ.shut); setNudge(true); } // nothing came of it: the hint comes up
    } else if (sealed) {
      const pulled = tear.get();
      if (Math.abs(pulled) >= cutEnough) detach(Math.sign(pulled)); // far enough: it finishes tearing
      else { if (Math.abs(pulled) > 8) tick(BUZZ.shut); setNudge(true); animate(tear, 0, { type: 'spring', stiffness: 400, damping: 28 }).then(() => setDir(0)); } // not far enough: it closes again, and the hint comes up
    } else if (open && !done && !moved) {
      // the left side of the screen goes back a card, the way stories do; anywhere else, and the small deck itself, goes on
      const dk = poseOf(step + 1, step, true, high, null, null, false, foot, layout, N, wide, under); // where the small deck is
      const onDeck = !stack && !last && Math.abs(from[1] - stage.current.offsetHeight / 2 - dk.y) < (layout === 'inside' ? 50 : 75) && (layout === 'inside' || Math.abs(from[0] - stage.current.offsetWidth / 2 - dk.x) < 60); // in 'Words in card' the deck is a row right across
      const back = (step > 0 || flipped) && from[0] < stage.current.offsetWidth * (stack ? 0.5 : 0.3) && !onDeck; // the pile: the left half goes back, the right half on (his note, 10 Dec: "let allow for right left tap and swipe both to go forward and backward")
      act(back ? prev : next);
    } else if (open && !done && moved) {
      // A swipe: the card was picked up and carried sideways. Past 56px, and more sideways than up or down, it is thrown off the
      // way it was going and the next card comes; short of that it settles back. A tap still does the same as before.
      // His note, 8 Dec: "I should be able to swipe, pick, and swipe the card to go to the next, rather than just tapping".
      const to = press0.last || from; const dx = to[0] - from[0]; const dy = to[1] - from[1];
      const vx = press0.vx || 0;
      if (stack) { // the row: where it was let go, carried on a little by the finger's speed, decides: the next card, the one before, or back
        dragging.current = false; const pos = -rowX.get() / pitch - vx * 0.35; const to = Math.max(step - 1, Math.min(step + 1, Math.round(pos)));
        fling.current = vx * 1000;
        if (to > step) next(); else if (to < step) prev(); else { animate(rowX, -step * pitch, { type: 'spring', stiffness: 260, damping: 32, velocity: fling.current }); fling.current = 0; }
        return;
      } else if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.2) { if (!strip) sides.current[step] = Math.sign(dx); act(next); } // the strip: no throw, no mirroring, just the step (10 Dec)
    }
    animate(pull, 0, { type: 'spring', stiffness: 320, damping: 30 });
  };
  // the phone's own tilt leans the card in play, when no finger is on it. It is measured from how the phone was being held
  // when that card came up (zero), not from a fixed pose.
  const zero = useRef(null);
  useEffect(() => { zero.current = null; }, [step, flipped, focus]);
  useEffect(() => {
    const lean = (e) => {
      if (e.gamma == null || e.beta == null) return; gyro.current = true;
      const g = gravity(e.beta, e.gamma); if (!zero.current) zero.current = g; // however the phone is held when the card comes up is flat
      if (press.current || held.current) return;
      const [side, fore] = leanFrom(zero.current, g); rawY.set(clamp(side * 55, 18)); rawX.set(clamp(-fore * 21, 12)); // gain up about 1.4x (was 40 and 15) so a small, natural tilt moves the shine; the limits are unchanged
    };
    // Every tap takes a new baseline, wherever it lands: how the phone is held a moment after the finger lifts is flat. The
    // moment (150ms) lets the knock of the tap itself die down first. (Before, it was only retaken when a new card came up, and
    // then at the instant of the tap, so it read as set once and stuck.)
    let wait;
    const retake = () => { clearTimeout(wait); wait = setTimeout(() => { zero.current = null; }, 150); };
    window.addEventListener('deviceorientation', lean);
    window.addEventListener('pointerup', retake);
    return () => { clearTimeout(wait); window.removeEventListener('deviceorientation', lean); window.removeEventListener('pointerup', retake); };
  }, [rawX, rawY]);
  useEffect(() => { if (import.meta.env.DEV) window.__pack = { phase, step, flipped, tuck, out: setOut, rowX }; }, [phase, step, flipped]); // eslint-disable-line react-hooks/exhaustive-deps -- tuck: the tuck box's own values, to hold it at any point of its opening (tuck.lid.set(60))

  const tearByKey = () => { setDir(1); animate(tear, SPAN * 0.9, { duration: calm ? 0 : 0.4, ease: 'easeIn' }).then(() => detach(1)); };
  const onKey = (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (sealed) slash(); else if (open) next(); };
  // the row's see-through layer: on the cards' layer at the end; nav: it selects (choose), and is also over the stage's tap layer while flipping (rowOk), the row's band only
  const rowLayer = <div data-haptic="" data-swoosh="" aria-hidden="true" onPointerDown={nav ? (e) => { rowOn.current = true; choose(e); } : scrub} onPointerMove={nav ? choose : scrub} onPointerUp={nav ? chosen : undefined} onPointerCancel={nav ? unchoose : undefined} onPointerLeave={nav ? unchoose : undefined} style={{ position: 'absolute', left: 0, right: 0, top: high / 2 + rowTop - 12, height: rowFoot - rowTop + 24, zIndex: 50, touchAction: 'none', pointerEvents: nav ? 'auto' : undefined }} />;

  return (
    <div ref={stage} className={onColour ? 'pk pk-on' : 'pk'} style={{ ...NO_SELECT, position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--page-bg)', fontFamily: FONT }}>
      <style>{THEME}</style>
      {/* light in the colour of the card that is face up */}
      {/* the whole stage takes the colour of the card that is face up (sets with no stage colours keep the dark stage and the glow alone) */}
      <AnimatePresence>
        {STAGE && shown && <motion.div key={shown.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.25 * SLOW }} style={{ ...fill, background: mesh(MESH[shown.id] || MESH.busy) }} />}
      </AnimatePresence>
      {STAGE && <motion.div animate={{ backgroundColor: shown ? shown.glow : '#2A0B3A', opacity: STAGE && shown ? 0.3 : 0 }} transition={{ duration: 0.5 }} style={{ position: 'absolute', right: -90, bottom: 40, width: 440, height: 440, borderRadius: '50%', filter: 'blur(70px)' }} />}
      <AnimatePresence>{I.dark && !done && <motion.div key="ground" exit={{ opacity: 0 }} transition={{ duration: 0.6 * SLOW, ease: [0.4, 0, 0.2, 1] }} style={{ ...fill, pointerEvents: 'none' }}>{(() => { const c = shown || picked; const g = c && !c.summary && CARD_SETS.cut.ground[c.face || c.id]; /* by its picture, as the card's own colour is (Card, pid): a card wearing another's picture has no ground under its own id */ return <Aurora kind={groundKind} drive={bendsDrive} push={bendsPush} turn={bendsTurn} id={g ? c.id : 'rest'} hex={g || REST} beat={step} />; })()}</motion.div>}</AnimatePresence> {/* the last page has no dark ground: it fades away and the page follows the app's light or dark theme (his note, 10 Dec: "the last page should follow light mode or dark mode norms.. should not have the funky BG") */}
      {/* the quiet wash, per card: on while a card is face up or picked out of the collection (light ground only) */}
      <AnimatePresence>
        {!I.dark && (shown || picked) && !(shown || picked).summary && <motion.div key={(shown || picked).id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, delay: 0.2 * SLOW }} style={{ ...fill, background: wash(WASH[(shown || picked).id] || WASH.busy), pointerEvents: 'none' }} />}
      </AnimatePresence>

      {/* the opening (INTROS): its colours at the top and bottom, and its words. They go when the box is opened; the card's own wash takes over */}
      <AnimatePresence>
        {hello && sealed && I.wash && [0, 1].map((k) => <motion.div key={`${introKind}${k}`} initial={calm ? false : intro === 'rest' ? { ...I.relax, opacity: 0 } : I.from} animate={intro === 'hold' ? I.bloom : I.relax} exit={LEAVE} transition={intro === 'hold' ? { duration: 1.2 * SLOW, ease: 'easeOut' } : { duration: SLOW, ease: GLIDE }} style={{ position: 'absolute', ...I.place, [k ? 'bottom' : 'top']: I.edge, background: I.wash[k], transformOrigin: k ? '50% 100%' : '50% 0%', pointerEvents: 'none', willChange: 'transform, opacity' }} />)}
        {hello && sealed /* two parts: "Let's see how you played it" stays and slides up like the one-screen words (his note, 10 Dec: "the second text should maintain on screen, just slide up") */ && (
          <motion.div key="hello" initial={intro === 'rest' && !calm ? { opacity: 0 } : false} animate={{ opacity: 1, y: intro === 'hold' ? travel : 0 }} exit={LEAVE} transition={{ opacity: GENTLE, y: intro === 'hold' ? { duration: 0 } : { duration: I.glide * SLOW, ease: GLIDE } }} style={{ position: 'absolute', left: 24, right: 24, top: under + 32 /* his frame "00 Opening" (279:12019, 10 Dec): 32 under the app bar */, textAlign: 'center', pointerEvents: 'none', willChange: 'transform, opacity' }}>
            <div ref={helloAt}>
              {hello2 ? (
                <AnimatePresence mode="wait">{/* the two parts: one heading that blurs out and back in as the other (see hello2) */}
                  <motion.h1 key={second ? 'line' : 'hey'} initial={intro === 'rest' ? false : { opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)', scale: intro === 'hold' ? 1 : 0.875 }} exit={{ opacity: 0, filter: 'blur(8px)', transition: { duration: 0.35 * SLOW, ease: 'easeIn' } }} transition={{ duration: 0.55 * SLOW, ease: 'easeOut', delay: second ? 0 : I.at[0] * SLOW, scale: { duration: I.glide * SLOW, ease: GLIDE } }} style={{ ...H1, transformOrigin: '50% 0', willChange: 'transform, opacity, filter' }}>{/* the line starts as big as "Hey Rahul" and shrinks to 28 as it slides up (his note, 10 Dec) */}{second ? hiParts[1] : hiParts[0]}</motion.h1>
                </AnimatePresence>
              ) : <>
              <motion.h1 initial={intro === 'rest' ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...LINE_IN, delay: I.at[0] * SLOW }} style={{ ...H1, willChange: 'transform, opacity' }}>{hi.heading}</motion.h1>
              <motion.p initial={intro === 'rest' ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...LINE_IN, delay: I.at[1] * SLOW }} style={{ ...BODY, textWrap: 'balance', willChange: 'transform, opacity' }}>{hi.subtext}</motion.p>
              </>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The words: top-left on every screen, 16 under the app bar, one pair of sizes throughout (H1 over Body, 8 apart).
          His note, 7 Dec, after they were moved under the pack and over the buttons: "I didn't mean its placement. The placement
          was good. The font size and spacing between were odd"; "the initial position was much better on the top left". */}
      {/* Back from a picked card, the end screen's words and buttons fade in where they stand: no rise, and a fade slow enough to read as one (his notes: "it should smoothly show up like the CTA does", and before that: "It should just appear rather than sliding in"). */}
      {/* In step with the card. A card's line starts as its face first shows (edge-on: 0.12s into the first card's flip, 0.3s
          for a card that crosses over from the deck) and is fully there just after the card lands (about 0.55s and 0.7s). */}
      <AnimatePresence>
        <motion.div key={sealed ? 'sealed' : shown ? shown.id : picked ? 'picked' : done ? 'done' : 'deck'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={LEAVE} transition={{ ...GENTLE, delay: calm ? 0 : (shown ? (step > 0 ? 0.3 : 0.12) : done && lastFocus == null ? 0.3 : 0) * SLOW }}
          style={{ position: 'absolute', pointerEvents: 'none', left: 24, right: 24, textAlign: layout === 'inside' && sealed ? 'center' : undefined, top: `calc(var(--status-reserve, 54px) + ${layout === 'inside' && sealed ? 88 : 80}px)` }}>
          {/* the first screen says what to do, not what this is (his note, 8 Dec: "more oriented with what I have to do on this page.. we don't have to be heavy on the upfront slice wrapped") */}
          {/* In 'Words in card' the first screen's words are centred, 24 under the app bar, as in his Figma frame (node 112:1223); the line under the heading has no full stop there, so it has none anywhere. */}
          {/* two versions (debug panel, Card pack: text): the quirk leads with the stat under it, or the stat leads and the quirk sits under it */}
          {shown && layout !== 'inside' && <div data-insight-copy={shown.id}><h1 style={H1}>{copyFor(shown, statFirst ? 'stat' : 'quirk').heading}</h1><p style={BODY}>{copyFor(shown, statFirst ? 'stat' : 'quirk').subtext}</p></div>}
        </motion.div>
      </AnimatePresence>


      {/* the tuck box's far half: under the cards, so they come up out of it in front of its open flap */}
      {tucked && (sealed || boxOn) && <TuckBack m={tuck} calm={calm} dy={sink} away={boxAway} rise={boxRise} />}
      {/* the cards: they are pulled up out of the open pack, then fan out */}
      {(!sealed || (lidded && dir !== 0) || tucked) && ( /* the box: the cards are already in it while its lid is being lifted, so their tops show under the lid */ /* the tuck box: the cards are there, unseen, from the start, so the tap that opens it only moves them. Mounting all of them in that tap's frame was 40 to 130ms (CPU 4x to 6x), the hitch at the start of the opening (his note, 10 Dec: "Card opening animation still drops frames") */
        <div ref={deck} className="pk-deck" onScroll={(e) => { scrollAt.current = performance.now(); setScrolled(e.currentTarget.scrollTop > 1); setMore(e.currentTarget.scrollTop + e.currentTarget.clientHeight < e.currentTarget.scrollHeight - 1); }} onClick={picked && !strip ? (e) => { if (!e.target.closest('[data-pick]')) { tick(BUZZ.home); setFocus(null); } } : undefined} /* a card picked: a tap anywhere off it goes back, not only the back button (his note, 10 Dec) */ style={{ ...fill, perspective: 1100, pointerEvents: 'none', opacity: sealed && tucked ? 0.001 : undefined /* painted, not hidden: so every face is decoded and drawn before the tap (iPhone Safari may not draw a hidden one, and then the picture came in late: his note, 10 Dec: "the image is not loaded, and then it suddenly loads, and it jerks in"). Too faint to see where the box does not cover them */, ...(done ? { overflowX: 'hidden', overflowY: focus == null ? 'auto' : 'hidden', overscrollBehavior: 'contain', pointerEvents: 'auto' } : null) }}>
          {/* on the last page: something as low as the page should scroll, so the last row can come up to the bottom margin */}
          {done && !summary && <div style={{ position: 'absolute', left: 0, width: 1, height: 1, top: `calc(50% + ${grid.end + grid.pad - 1}px + 64px + max(50px, calc(env(safe-area-inset-bottom, 0px) + 16px)))` /* and the Replay footer's height */ }} />}
          {/* the last page's heading, top-left, 16 under the app bar: his Figma frame of this page (node 112:1691; 8 Dec: "lets add a heading
              on the last page", after it had been taken out earlier that day). It is on the cards' layer, so where the page scrolls it
              goes up with the cards. It fades in as the cards start to gather (0.1s in, done by 0.55s), and the same on the way back from a
              card. It used to wait half a second for them: "last pages heading and subtext appear a little late, i feel". */}
          <AnimatePresence custom={rush.current || unswap /* the item leaving goes at once: it was only passing through, or the real card takes over from it */}>
            {done && !picked && summary && !strip && <SummaryCard key="summary" hand={hand} high={high} foot={foot} wide={wide} under={under} calm={calm} row={rowKind} name={(USERS[who] || USERS.heavy).first_name} line={togetherCopy(USERS[who] || USERS.heavy)} />}
            {/* the strip's end: the item shown (the summary, the deck's last card, when none is picked), big where the card in play
                was, coming and going with a small fade and scale. A copy, so its place in the row stays; it is put in place at once
                (move 0), so it neither flies in nor flips on arrival. The first time, it takes over from the summary that has just
                landed face up in that same place, so it does not fade in. While flipping, a switch in place shows the card in play
                the same way (middle). Items changing faster than RUSH come and go at once, so at most two are ever here. (nav: no copy at the end.) */}
            {middle && (() => { const { it, at } = middle; return (
              <motion.div key={`big-${it.id}`} initial={rush.current || (done && focus == null && lastFocus == null) ? false : { opacity: 0, scale: calm ? 1 : 0.96 }} animate={{ opacity: 1, scale: 1 }} exit="out" variants={{ out: (cut) => (cut ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: calm ? 1 : 0.96, transition: { duration: calm ? 0 : 0.28, ease: 'easeOut' } }) }} transition={{ duration: calm ? 0 : 0.28, ease: 'easeOut' }} style={{ ...fill, perspective: 1100, transformOrigin: `50% calc(50% + ${at.y}px)`, pointerEvents: 'none' }}>
                <Card ink={ink} card={it} lead={statFirst ? 'stat' : 'quirk'} set={set} back={backArtNow} from={at} pose={{ ...at, rotateY: 180, opacity: 1, zIndex: 30 }} move={{ duration: 0 }} tilt={tilt} active calm={calm} iris={iris} foil still={null} words={it.summary ? null : { lead: copyFor(it, statFirst ? 'stat' : 'quirk').heading, sub: copyFor(it, statFirst ? 'stat' : 'quirk').subtext, on: true }} />
              </motion.div>
            ); })()}
            {done && !picked && !summary && (
              <motion.div key="wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={LEAVE} transition={lastFocus != null ? { duration: 0.2, ease: 'easeOut' } /* back from a picked card: the page is just there again, like an overlay closing (his note, 10 Dec) */ : { duration: 0.45 * SLOW, ease: 'easeOut', delay: calm ? 0 : (stack ? 0.65 : 0.1) * SLOW }} style={{ position: 'absolute', left: 24, right: 24, top: under + 16, pointerEvents: 'none' }}>
                {/* measured here, not on the motion.div: a ref on AnimatePresence's own child makes React 18 warn */}
                <div ref={wrapUp} style={{ textAlign: 'center' }}><h1 style={H2}>That&apos;s a wrap on 2026</h1><p style={BODY}>{tie(`Tap any of your ${N} cards for a closer look`)}</p></div>
              </motion.div>
            )}
          </AnimatePresence>
          {hand.map((card, i) => {
            const at = !open ? { ...(tucked ? boxed(i, N, out, sink) : emerge(i, N, sink)), ...(stack ? { rotateY: 180 } : null) } /* the pile: the cards come out insight side up and are never turned (his note, 10 Dec: "the card should open with insight side up.. and they wont ever flip") */ : summary && done && !strip && focus !== i ? rowOf(i, N, high, foot, wide, focus, lastFocus, rowKind) : poseOf(i, pStep, pFlip, high, focus, lastFocus, vary, foot, layout, N, wide, under, words, cols, rowKind, strip, opened); // under the summary card the cards lie in a row; a picked card is placed as on the grid
            const tucked1 = !nav && strip && done && i === N - 1 && !lastHome && N > 1; // the last card's row card, not yet in the row: exactly behind the card before it
            const pose = stack && open && !done && !calm && growing && step === 0 && i > 0 ? { ...at, x: pitch + 24 + (i - 1) * 14, opacity: 1, zIndex: 20 - i } /* out of the box: every card slides off to the right, one after another, to just past the edge (the row's own places are a card apart, so the far ones crossed the screen in a frame, and only two were drawn); the ring takes them from there, unseen */ : stack && done && !calm && gin < 2 ? (gin === 0 ? { ...poseOf(i, N - 1, true, high, null, null, vary, foot, layout, N, wide, under, words, cols, rowKind, strip, opened), opacity: 0 } /* fades where it is; no shrink: the row's slide is divided by the scale, so a shrink made it jump */ : { ...at, y: at.y + 180, opacity: 0 }) /* see gin */ : tucked1 ? { ...at, ...(({ x, y }) => ({ x, y }))(poseOf(i - 1, step, flipped, high, 0, lastFocus, vary, foot, layout, N, wide, under, words, cols, rowKind, strip, opened)), zIndex: 0 } : strip && hover === i ? { ...at, y: at.y - 10 } /* nav: selected in the row, lifted 10, nothing else (10 Dec: "more of a select with haptics") */ : swapping && i === step ? { ...at, opacity: 0 } /* a switch in place: its copy shows it (middle) */ : done && solo === i ? { ...at, y: at.y + lift } : open && !done && !strip && i < step && sides.current[i] < 0 ? { ...at, x: -at.x, rotate: -(at.rotate || 0) } : at; // picked on a scrolled page: the middle of what is on screen, not of the page
            // Forming the collection: the cards fly in together, visible the whole way, each a beat after the last. (A version that
            // kept them hidden until they had spread out, to avoid any crossing, made them pop in near their places and read as a glitch.
            // A little crossing on the way is fine.) Out of the pack the whole stack comes forward as one: no card leads.
            // The 40ms stagger is for the collection forming, once. After a card has been picked there is none: picking a card and
            // sending it back start at once for every card. (With the stagger left on, only the top-left card, whose delay is 0,
            // came back cleanly; the others hung for up to 0.28s first.)
            const tiny = (k) => done && focus !== k && (!stack || gin > 0); // the grid's small words; in the row's end not before the cards have faded (gin), so nothing changes on a card that is going
            const gather = (k) => (done && focus == null && lastFocus == null ? (N - 1 - k) * 0.025 * SLOW : 0);
            const live = strip && open && !pDone ? (fresh ? i === step : i === lit) /* see lit */ : (open && !done && i >= step - 1 && i <= step + 1) || solo === i; // (the strip: around rest, see there) // the full film: the card in play, the one leaving (it must not lose its film as it goes) and the one coming; or the card picked on the last page
            // A card coming over from the small deck: one gesture in three overlapping beats. It leaves the deck and starts to
            // grow (0 to 0.18s, about a sixth of the way); it turns over through the middle of the move (0.18 to about 0.6s,
            // edge-on near the halfway point); it lands face up as the move ends (0.7s). The move starts and stops gently, so
            // the turn sits inside it rather than before or after it.
            const across = open && i === pStep && pFlip && (pStep > 0 || layout === 'inside'); // in 'Words in card' the first card, too, comes up and turns in one move
            const fan = (k) => ({ duration: 0.45 * SLOW, ease: [0.2, 0.8, 0.3, 1], delay: (dealt + (k - 1) * 0.012) * SLOW }); // the pile opening into the fan, once it has landed
            // In the strip a card seen keeps its words on it in the row, the same face as in the middle (his note, 10 Dec: "The bottom
            // card should also have the same layout as the card above when it goes down. The layout should be maintained so that it looks consistent.").
            const row = layout === 'inside' && open && !pDone && !fresh && i !== pStep; // 'Words in card': the cards of the row, and the one leaving, move on one smooth curve, not a spring (his note: cards "should come and go at the bottom elegantly")
            const move = stack && open && !done && !calm && growing && step === 0 ? { duration: (0.9 - Math.min(i, 8) * 0.04) * SLOW, delay: Math.min(i, 8) * 0.04 * SLOW, ease: [0.22, 1, 0.36, 1] } /* one after another, all landed by 0.9s */ /* out of the box: one long, soft glide to full size, not the swipe's quick spring (his note, 10 Dec: "the card coming out of the deck and opening up is not smooth") */ : stack && done && !calm && gin < 2 ? (gin === 0 ? { duration: 0.65 * SLOW, ease: [0.4, 0, 0.2, 1], opacity: { duration: 0.6 * SLOW } } : { duration: 0 }) : stack && done && !calm && focus == null && lastFocus == null ? { duration: 0.8 * SLOW, ease: [0.22, 1, 0.36, 1], delay: Math.max(0, at.y) * 0.0004 * SLOW, opacity: { duration: 0.45 * SLOW, delay: Math.max(0, at.y) * 0.0004 * SLOW } } /* a row at a time, top first, by where it sits */ /* see gin */ : stack && open && !done && !calm ? STACK_MOVE /* the pile: every card on one spring, so a card interrupted mid-move carries on from where it is */ : swapping ? { duration: 0, snap: true } /* a switch in place: every card is at once where it belongs, turned at once */ : calm || (strip && done && card.summary && focus == null && lastFocus == null) ? { duration: 0 } : !open ? /* the strip's end begins: the summary, landed big, hands over at once to its copy in the same place, and is at once in its row place */ (tucked ? { duration: 0.56 * SLOW, ease: [0.3, 0.9, 0.3, 1] } : { duration: 0.2 }) : fresh ? { duration: 0.8 * SLOW, ease: [0.25, 0.9, 0.3, 1] } : open && !done && !strip && i < step ? { duration: EXIT * SLOW, ease: [0.5, 0, 0.9, 0.6], opacity: { delay: 0.03 * SLOW } } : across ? { duration: (backing ? BACK_IN : 0.7) * SLOW, ease: [0.45, 0, 0.3, 1], delay: hold * SLOW, opacity: { duration: 0.25 * SLOW, delay: hold * SLOW }, skewX: { duration: 0.2 * SLOW, delay: hold * SLOW }, scaleY: { duration: 0.2 * SLOW, delay: hold * SLOW } } : strip && row && !dealt && (Math.abs(i - step) === 1 || (nav && i === wasStep.current)) /* nav: or the one leaving after a jump (go) */ ? { duration: (backing ? 0.35 : 0.4) * SLOW, ease: [0.4, 0, 0.2, 1] } /* the strip: the card leaving slides down into its place at once, ahead of the one coming up (see hold) */ : row && dealt ? { duration: dealt * SLOW, ease: [0.45, 0, 0.3, 1], x: fan(i), rotate: fan(i), skewX: fan(i), scaleY: fan(i) } : row ? { duration: (backing ? 0.35 : 0.6) * SLOW, ease: [0.45, 0, 0.3, 1], delay: (i > step ? (i - step - 1) * 0.02 : 0) * SLOW, opacity: { duration: 0.3 * SLOW, delay: 0.1 * SLOW } } : done ? { duration: 0.5 * SLOW, ease: [0.22, 1, 0.36, 1], delay: gather(i), opacity: { duration: 0.25 * SLOW, delay: gather(i) } } : { ...MOVE, delay: gather(i), opacity: { duration: 0.25 * SLOW, delay: gather(i) } }; // the last page: one short glide each, 25ms apart, no spring (twelve springs at once were the slow part)
            return <Card key={card.id} ink={ink} card={card} lead={statFirst ? 'stat' : 'quirk'} set={set} back={backArtNow} from={tucked ? boxed(i, N, false, sink) : undefined} pose={pose} move={!nav && strip && done && i === N - 1 ? (tucked1 || calm ? { duration: 0 } : { duration: 0.5 * SLOW, ease: [0.3, 0, 0.2, 1] }) : rowOk && !calm && i === liftedAt.current && i !== pStep && i !== wasStep.current ? { duration: 0.5 * SLOW, ease: [0.22, 1, 0.36, 1] } /* a row card lifting or settling as it is selected, the end's lift glide as before */ : unswap && i === wasStep.current ? { ...move, opacity: { duration: 0 } } : move} tilt={tilt} pull={stack && open && (!done || gin === 0) ? rowX : open && !done && i === step ? pull : null} rowAt={stack && open && (!done || gin === 0) && !(growing && step === 0 && i > 0) /* out of the box the others are flat, not turned round the ring, so each is seen sliding off to the right (his note, 10 Dec: "I can see the second card come out of the first card and not any of the others.. just slide all of them to the right"); they are off screen when the ring takes them */ ? i * pitch : null} pitch={pitch} sway={stack && open && (!done || gin === 0) ? rowSway : null} sharp={stack && (done || growing)} /* growing: the ring blur is keyed to a card's row place, not where it is, so the cards gliding out of the box wore their full 10px blur across the screen (his note, 10 Dec: "there is a weird blur when they pan out"); they are off screen by the time it comes on */ still={live ? null : i} zWait={strip && across && !calm ? (hold + 0.26) * SLOW : 0} shine={strip && open ? { at: i, on: true } : undefined} active={(open && !pDone && (i === pStep || fresh || (strip && i === rest))) || solo === i} wait={across ? 180 + hold * 1000 : 0} calm={calm} onPick={done && focus == null && !strip && (!stack || landed) ? () => pick(i) : undefined} loose={done && solo === i} onDismiss={done && solo === i && !strip ? () => { tick(BUZZ.home); setFocus(null); } : null} onLean={lean} flip={vary ? FLIPS[i % FLIPS.length] : FLIP} iris={iris} words={layout === 'inside' && !card.summary ? { lead: copyFor(card, statFirst ? 'stat' : 'quirk').heading, small: tiny(i), sub: tiny(i) ? null /* the last page's small grid: the line only, no subtext, and smaller (small) (his notes, 10 Dec); a picked card has both */ : copyFor(card, statFirst ? 'stat' : 'quirk').subtext, on: (stack && !(done && focus !== i && gridFace === 'name')) /* on the grid only the name (below) */ /* the row: every card carries its words from the moment it leaves the box (his note, 10 Dec: "the cards coming out of the pack should be the same cards.. they dont have the text on them") */ || (open && !done && i === step && flipped) || solo === i || (strip && open && (i < step || i <= opened || done)) } : null} foil={strip && open ? true /* every card of the strip is a layer of its own for good: switching that on a card in the row redrew it, which showed */ : done ? solo === i : i === step || i === step + 1} title={done && cols === 2 && !summary && focus !== i && (!stack || gridFace === 'name') ? grid.size : 0} /* the grid: each card with just its name (his note, 10 Dec: "the 2 columns structure cards should only have the name of the card and not the whole thing") */ />;
          })}
          {/* the strip's end, two see-through layers: over the middle (a swipe or a tap goes to the next or the one before) and over
              the row (a finger down shows the nearest place, and dragging along scrubs through them, like the Photos strip) */}
          {done && strip && <div role="button" tabIndex={0} data-haptic="off" data-swoosh="" aria-label={picked ? `${picked.name}: swipe or tap for the next` : 'Summary: swipe or tap the left side to go back'} onPointerDown={(e) => { swipe.current = local(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* still a tap */ } }} onPointerMove={tip} onPointerUp={(e) => { untip(); flick(e); }} onPointerCancel={() => { swipe.current = null; untip(); }} onKeyDown={(e) => { const at = seen.current ?? N - 1; if (e.key === 'ArrowLeft') page(at - 1); else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); page(at + 1); } }} style={{ position: 'absolute', left: 0, right: 0, top: under, height: Math.max(0, high / 2 + rowTop - 12 - under), zIndex: 50, touchAction: 'none', outline: 'none' }} />}
          {done && strip && rowLayer}
        </div>
      )}

      {tucked && (sealed || boxOn) && <TuckFront m={tuck} count={N} calm={calm} dy={sink} away={boxAway} rise={boxRise} />}
      <AnimatePresence>{(sealed || phase === 'cut') && art && !tucked && <Pack key="pack" art={art} kind={packNow} count={N} calm={calm} tear={tear} dir={dir} off={!sealed} cut={freeCut && !lidded ? cut : null} tilt={tilt} away={boxAway} rise={boxRise} k={packK} dy={packY} />}</AnimatePresence>
      {phase === 'cut' && !tucked && <Sparks y={lidded ? packNow.lid : freeCut ? cut.line.slice(K_L, K_R + 1).reduce((a, b) => a + b, 0) / (K_R - K_L + 1) : TEAR_Y} />}

      {/* the slash: a short blade behind the finger, magenta with a white core, widest at the finger and a point at its tail. No blur, no glow. */}
      {trail.length > 1 && sealed && (
        <svg style={{ ...fill, width: '100%', height: '100%', zIndex: 7, pointerEvents: 'none' }}>
          {[[MAGENTA, 6], [WHITE, 2.5]].map(([colour, wide]) => trail.slice(1).map((q, i) => (
            <line key={`${colour}${q[2]}`} x1={trail[i][0]} y1={trail[i][1]} x2={q[0]} y2={q[1]} stroke={colour} strokeWidth={wide * (i + 1) / (trail.length - 1)} strokeLinecap="round" />
          )))}
        </svg>
      )}

      {/* the whole stage takes the gesture: a slide to tear the top off, then taps to flip and a drag to lean the card */}
      {!done && <div role="button" data-haptic="off" data-swoosh={sealed ? undefined : ''} tabIndex={0} aria-label={sealed ? (tucked ? 'Tap the box to open it' : lidded ? 'Lift the lid of the box to open it' : 'Slash across the top of the pack to open it') : hint} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { if (!press.current && sealed) { rawX.set(0); rawY.set(0); } }} onClick={clicked} onKeyDown={onKey} style={{ ...NO_SELECT, ...fill, zIndex: 8, cursor: sealed ? 'grab' : 'pointer', touchAction: 'none' }}><Feel box={rattle} /></div>}
      {!done && rowOk && rowLayer}

      {/* what to do next, shown rather than said: a fingertip slashes the pack's top, or taps. With reduced motion it is a line of text (below). */}
      <AnimatePresence>
        {!calm && nudge && sealed && !dir && (tucked ? <Touch key="open" kind="tap" at={[TUCK_NOTCH[0], TUCK_NOTCH[1] + sink]} /> : lidded ? <Touch key="lift" kind="lift" at={[0, -PACK_H / 2 + PACK_DY + packNow.lid - 30]} /> : <Touch key="slash" kind="slash" at={[0, (TEAR_Y - PACK_H / 2) * packK + PACK_DY + packY]} span={SPAN * packK} />)}
        {/* the first screen has no heading. If nothing happens for a moment, one line under the pack says what to do, with the finger
            (his notes, 8 Dec: "heading subtext can be removed.. the subtext can appear below the card if user is not swiping") */}
        {nudge && sealed && !dir && <motion.p key="how" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={LEAVE} transition={GENTLE} style={{ ...text(14, 20, 400, 'var(--text-tertiary)'), letterSpacing: '0.28px', position: 'absolute', left: 24, right: 24, bottom: 'max(60px, calc(env(safe-area-inset-bottom, 0px) + 26px))', margin: 0, textAlign: 'center', pointerEvents: 'none' }}>{tucked ? 'Tap the box to open' : lidded ? 'Lift the lid or tap the box to open' : 'Slash or tap the pack to open'}</motion.p>} {/* Body Small, tertiary, 60 off the bottom: his frame. Its words there are "Slash to tap the pack to open", read as "or". */}
        {!calm && nudge && open && !done && <Touch key={fresh ? 'flip' : 'next'} kind="tap" at={fresh ? [0, 72] : [layout === 'inside' && !strip ? 0 : upAt.x /* that row slides as one (rowX), so its card in play is at the middle; upAt.x is its place along the row */, upAt.y]} />} {/* the tap hint sits on the middle of the card in play, not out on the small deck */}
      </AnimatePresence>

      {/* under a picked card, with room to breathe: two small lines saying what it was earned for */}
      <AnimatePresence>
        {picked && layout !== 'inside' && ( // in 'Words in card' the card carries its own words, so nothing is said under it (his note: "we dont need the text below the card in this case")
          <motion.div key={picked.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={LEAVE} transition={{ ...GENTLE, delay: calm ? 0 : 0.25 * SLOW }} style={{ position: 'absolute', left: 24, right: 24, top: 'calc(50% + 270px)', textAlign: 'center', pointerEvents: 'none' }}>
            <p style={{ ...text(14, 20, 400, 'var(--text-secondary)'), letterSpacing: '0.28px' }}>You earned this one for</p>
            <p style={{ ...text(16, 24, 500, 'var(--text-primary)'), letterSpacing: '0.32px', marginTop: 2 }}>{picked.award}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the app's spec: 16 above the iPhone's safe area (34), so 50 off the bottom; where there is no inset (the desktop preview) it is 50 as well, so the preview looks like the phone. His note, 8 Dec: "CTA is too close to the bottom.. match app spec.. ios safe area + 16". */}
      <div ref={bar} style={{ position: 'absolute', left: 24, right: 24, bottom: 'max(50px, calc(env(safe-area-inset-bottom, 0px) + 16px))', zIndex: 9, display: 'flex', flexDirection: 'column', alignItems: !open || fresh ? 'center' : 'flex-start', gap: 16, pointerEvents: done ? 'auto' : 'none' }}>
        {calm && nudge && (sealed || (open && !done)) && <motion.p key={sealed ? 'slide' : hint} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="pk-pill" style={{ ...text(12, 16, 500), letterSpacing: '0.24px', height: 36, padding: '0 16px', borderRadius: 18, display: 'flex', alignItems: 'center' }}>{sealed ? (tucked ? 'Tap the box to open' : lidded ? 'Lift the lid to open' : 'Slash across the top to open') : hint}</motion.p>}
      </div>
      {/* Replay: the DLS Button group, one Primary, on the page colour with its 'Above' shadow, 16 over the button and the bar's
          distance off the bottom (16 above the iPhone's safe area). It comes up with the grid. His note, 10 Dec: "add a primary
          CTA Replay on the bottom of the last screen, with elevation.. maintain distance from the bottom as well like the DLS". */}
      <AnimatePresence>
        {done && !picked && !summary && (
          <motion.div key="replay" initial={calm ? false : lastFocus != null ? { opacity: 0 } : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={lastFocus != null ? { duration: 0.2, ease: 'easeOut' } /* back from a picked card: fades in place, no slide (his note, 10 Dec) */ : { duration: 0.5 * SLOW, ease: [0.22, 1, 0.36, 1], delay: calm ? 0 : 0.9 * SLOW }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10, background: 'var(--page-bg)', boxShadow: more ? '0px -6px 8px rgba(0,0,0,0.05)' : 'none', transition: 'box-shadow 200ms ease', padding: '16px 24px max(50px, calc(env(safe-area-inset-bottom, 0px) + 16px))' }}>
            <button type="button" onClick={() => (onReplay ? onReplay() : again())} style={{ ...NO_SELECT, ...text(16, 24, 500, WHITE), letterSpacing: '0.32px', width: '100%', height: 48, padding: '12px 24px', border: 'none', borderRadius: 100, background: MAGENTA, cursor: 'pointer' }}>Replay</button>
          </motion.div>
        )}
      </AnimatePresence>

{/* the standard app bar, see-through: close, and share where there is something to share. With a card picked out of the
    collection it is the way back: the default back chevron returns to the collection, share shares that card. His note, 7 Dec:
    "Maintain the back and the share, but we should not have the go-back CTA." */}
      <div ref={head} className="pk-bar" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9, background: lifted ? 'var(--page-bg)' : undefined }}>
        <div style={{ height: 'var(--status-reserve, 54px)' }} />
        {/* No title in the bar on any screen. 'Words in card' had "Year in slice" there until 10 Dec, when the opening's own heading
            took its place (his note: "we need to remove the title from the cards one"). The other layouts have the dots in the middle of the bar. */}
        <AppBar variant="standard" scroll={lifted} title={null} leading={picked && !strip ? undefined : <CloseGlyph />} onBack={picked && !strip ? () => { tick(BUZZ.home); setFocus(null); } : onClose} actions={[<Swap key="a" calm={calm}>{shown && !done ? <ShareAction key="share" onShare={share} copied={copied} /> : null}</Swap>, <Swap key="b" calm={calm}>{done ? <ShareAction key="share-end" onShare={share} copied={copied} /> : <MuteButton key="mute" style={onColour ? { color: '#FFFFFF' } : undefined} />}</Swap>]} /* share left of mute (his note, 10 Dec); on the last page share takes the speaker's place */ />
        <AnimatePresence>
          {/* only once a card is face up: not over the sealed pack or the face-down stack (his note: "should start after all the cards have flipped ... not before") */}
          {shown && progress && (layout !== 'inside' || stack) && ( /* the pile has no row under it, so it has the dots */ // in 'Words in card' the row of cards under the card is the pagination
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={LEAVE} transition={GENTLE} style={{ position: 'absolute', left: 68, right: 68, top: stack ? high - 64 - 27 /* the row: the dots 64 off the bottom of the screen (the 48 box centres them). His notes, 10 Dec: "add our standard pagination below the cards", then "the pagination needs to be lower, 64 from the bottom" */ : 'calc(var(--status-reserve, 54px) + 8px)', height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
              <Progress at={step + 1} total={N} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// For the passbook game (PassbookGame.jsx): its pages are the cut-out cards laid as pages, under the same film.
export { CARD_SETS, CUT_LOOKS, CloseGlyph, IRIS, IRIS_LIGHT, ShareAction, WASH, cutBox, wash };

export function packAssets(opts, hand) {
  const set = CARD_SETS[opts.cardSet] || CARD_SETS.named;
  const pack = PACKS[opts.packLook] || PACKS.lockup;
  return [
    ...[...hand, { id: 'summary', art: 'summary' }].map((card) => faceOf(set, card)), // and the summary card's: it is not dealt, PackGame adds it
    ...hand.flatMap((card) => card.logos.map((brand) => brand.logo)),
    ...(pack.tuck ? ['/recap/box/front-wrapped.webp', '/recap/box/inside.webp'] : [pack.src]),
    opts.cardBack === 'simple' ? null : BACKS[opts.cardBack] || BACK_ART,
    '/assets/gen_hand.svg',
    '/recap/summary-characters-mirrored.svg', // the last card's picture: it was fetched only when that card first showed
  ].filter(Boolean);
}
