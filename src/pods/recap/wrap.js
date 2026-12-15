// slice wrapped 2026: the card templates, and the user data that fills them.
//
// A user's year arrives as ONE record, the way last year's did (table `yearly_rewind`: user_uuid plus one JSON column of
// flat snake_case keys). USERS holds one made-up record in that shape (below).
//
// TEMPLATES is the set. A template says who gets the card (`when`) and which visual it uses, each a
// function of the record: nothing about a person is written into a template. deal(user) gives that user's pack: only the
// cards they qualify for, in order. Pack sizes differ from person to person, so every screen has to work at any count. (Twelve templates since 8 Dec, on his word: "make it for 12 cards min".)
//
// The `when` rules are the "Shown to" lines of the shortlist in #slice-wrapped-2026 (6 Dec 2026); the number after # is
// the slide in that list. Where the shortlist gives no cut, the rule is marked "mine" and needs the PM's call.
// The wrap itself is for users with 10+ successful payments, 1 Jan to 30 Nov 2026.

import { number as num, money as inr, date as day, milestone as stone, growth, MOODS, insightCopy } from './copy.js';

// One made-up year (mock data, no real person's numbers). A card shows only when its fields are here.
export const USERS = {
  heavy: {
    first_name: 'Rahul', days_together: 2190,
    payments: 1284, payment_days: 296, milestone_n: 1000, milestone_date: '2026-09-12',
    top_brands: ['Swiggy', 'Amazon', 'BookMyShow'], top_brand_visits: 198, top_brand_percentile: 1,
    top_person: 'Aditi', top_person_payments: 18, top_person_paid_back: 2, people_paid: 96,
    fire_games: 640, fire_wins: 452, fire_best_win: 1500, fire_best_day: '2026-03-14', fire_luck_percentile: 94,
    interest_earned: 48250,
    payslip_cash: 1840, payslip_monies: 412500,
    triple_treats: 7,
    food_orders: 198, food_app: 'Swiggy',
    cities: 12, states: 6, home_city: 'Bengaluru', top_cities: ['Mysuru', 'Mumbai'], top_traveller: true,
    holders_percentile: 1,
  },
};

// Visual metadata, eligibility and small graphic labels stay independent of the two copy modes.
// The authored heading/subtext pairs live in copy.js and are filled from the same user record.
// face: the pictures the card can wear (public/recap/cards-cut), in order of fit. deal() gives each card the first one not
// already in that person's pack, so no object shows twice in a pack (the new cards of 11 Dec have no pictures of their own yet).
// when: since 11 Dec, who gets a card is decided in the data grids, so a card shows when the record has its fields.
export const TEMPLATES = [
  {
    id: 'busy', name: 'Serial tapper', at: 50, glow: '#C13BE0',
    short: (u) => [num(u.payments), 'payments'],
    when: (u) => u.payments >= 10,
    more: (u) => u.payments >= 300 ? `One payment every ${Math.round((334 * 24) / u.payments)} hours` : '',
  },
  {
    // the name is the club of the milestone the card marks (his note, 9 Dec: "Update name History Maker to 1000 club"; it was History maker)
    id: 'milestone', name: (u) => `${num(stone(u))} club`, at: 50, glow: '#E0A23B',
    short: (u) => [`${num(stone(u))}th`, 'payment'],
    when: (u) => !!u.milestone_date,
    more: (u) => `Landed on ${day(u.milestone_date)}`,
  },
  {
    // fav brand, with the top fan badge when they have it (top 2% of the brand's payers on slice); without it, their top 3
    id: 'regular', name: (u) => (u.top_brand_percentile ? `${u.top_brands[0]} Fan club` : 'Top 3 of 2026'), at: 30, glow: '#D9418F',
    short: (u) => (u.top_brand_percentile ? [num(u.top_brand_visits), `${u.top_brands[0]} visits`] : ['Top 3', 'brands of 2026']),
    logos: (u) => [{ name: u.top_brands[0] }],
    when: (u) => !!u.top_brands,
    more: (u) => (u.top_brand_percentile ? `Top ${u.top_brand_percentile}% of their fans on slice` : u.top_brands.join(', ')),
  },
  {
    id: 'quick', name: 'Rush order', at: 50, glow: '#2FBF8F',
    short: (u) => [num(u.quick_orders), 'quick orders'],
    when: (u) => u.quick_orders >= 24,
    more: () => '',
  },
  {
    id: 'bestie', name: 'Ride or die', at: 30, glow: '#E0569B',
    short: (u) => [num(u.top_person_payments), `payments to ${u.top_person}`],
    when: (u) => !!u.top_person,
    more: (u) => `You paid ${u.people_paid} people in all`,
  },
  {
    id: 'streak', name: 'Hot streak', at: 26, glow: '#7A3BFF',
    short: (u) => [`${u.longest_streak_days} days`, 'longest streak'],
    when: (u) => u.longest_streak_days >= 7,
    more: (u) => `${day(u.longest_streak_from, true)} to ${day(u.longest_streak_to, true)}`,
  },
  {
    id: 'lucky', name: 'Fire catcher', at: 50, glow: '#D30AD7',
    short: (u) => [num(u.fire_best_win), 'monies in one day'],
    when: (u) => u.fire_wins >= 1 && !!u.fire_best_day,
    more: (u) => u.fire_luck_percentile > 50 ? `Luckier than ${u.fire_luck_percentile}% of players` : '',
  },
  {
    id: 'interest', name: 'Side hustle', at: 30, glow: '#3D5BFF',
    short: (u) => [inr(u.interest_earned), 'interest earned'],
    when: (u) => u.interest_earned >= 100,
    more: () => '',
  },
  {
    id: 'catch', name: 'Deal hunter', at: 50, glow: '#B03BFF',
    short: (u) => [inr(u.sparks_cashback), 'back on sparks'],
    when: (u) => u.sparks_paid >= 3,
    more: (u) => `${num(u.sparks_paid)} sparks activated`,
  },
  // slice passport: the cities paid in (his pick of three Figma styles, 10 Dec: 308:4411, the frosted glass passport)
  {
    id: 'passport', name: 'slice passport', at: 50, glow: '#3D7BFF',
    short: (u) => [num(u.cities), 'cities'],
    when: (u) => u.cities >= 4 && u.top_cities?.length >= 2, // the grid's cut: 4 cities
    more: (u) => (u.top_traveller ? 'Top traveller' : `${u.states} states`),
  },
  {
    id: 'slab', name: 'Level up', at: 50, glow: '#2FA7C9',
    short: (u) => [`${u.monies_slab_to}%`, 'monies slab'],
    when: (u) => !!u.monies_slab_to,
    more: (u) => `${num(u.monies_earned)} monies on the way`,
  },
  {
    id: 'glowup', name: 'Glow up', at: 50, glow: '#8BC53F',
    short: (u) => [`${growth(u)}%`, 'more rewards than 2025'],
    when: (u) => u.rewards_2025 >= 10 && u.rewards_2026 >= 1.5 * u.rewards_2025,
    more: (u) => `${inr(u.rewards_2026)} in rewards this year`,
  },
  {
    id: 'vibe', name: (u) => MOODS[u.mood].name, art: (u) => `vibe-${u.mood}`, at: 36, glow: '#6A7BFF',
    short: (u) => [MOODS[u.mood].name, 'mood of 2026'],
    when: (u) => !!MOODS[u.mood],
    more: (u) => u.mood_note || '',
  },
  // the cards added on 11 Dec, from the data grids
  {
    id: 'payslip', name: 'slice payslip', face: ['glowup', 'interest'], at: 50, glow: '#8BC53F',
    short: (u) => [inr(u.payslip_cash), 'back this year'],
    when: (u) => !!u.payslip_cash,
    more: (u) => `Plus ${num(u.payslip_monies)} monies`,
  },
  {
    // a payment that got a fire win, monies and spark cashback at once. Its own object is on its way (triple.webp); the streak's
    // row of spheres stands in, as the streak card is out of every pack
    id: 'triple', name: 'Triple treat', face: ['triple'], at: 50, glow: '#3D9BE0', // its own picture (11 Dec): a glass gift box, a flame, a coin and a bolt rising out of it
    short: (u) => [num(u.triple_treats), 'triple treats'],
    when: (u) => u.triple_treats >= 2,
    more: () => 'Fire win, monies and spark cashback',
  },
  {
    id: 'food', name: 'Doorstep regular', face: ['quick', 'glowup'], at: 50, glow: '#2FBF8F',
    short: (u) => [num(u.food_orders), 'food deliveries'],
    when: (u) => !!u.food_orders,
    more: (u) => `Mostly ${u.food_app}`,
  },
  {
    id: 'dineout', name: 'Table for you', face: ['quick', 'bestie'], at: 50, glow: '#2FBF8F',
    short: (u) => [num(u.dineout_orders), 'meals out'],
    when: (u) => !!u.dineout_orders,
    more: () => '',
  },
  {
    id: 'repeat', name: 'Your usual', face: ['quick', 'bestie', 'milestone'], at: 50, glow: '#2FBF8F',
    short: (u) => [inr(u.repeat_amount), `${u.repeat_times} times`],
    when: (u) => !!u.repeat_amount,
    more: (u) => `Mostly around ${u.repeat_hour}`,
  },
  {
    id: 'test', name: 'Just checking', face: ['catch', 'quick', 'bestie', 'milestone'], at: 50, glow: '#B03BFF',
    short: (u) => [`${u.one_rupee_tests} times`, '₹1 sent'],
    when: (u) => u.one_rupee_tests >= 4,
    more: () => '',
  },
  {
    id: 'credited', name: 'Money in', face: ['glowup', 'quick', 'milestone', 'bestie', 'passport'], at: 50, glow: '#8BC53F',
    short: (u) => [num(u.credits), 'credits'],
    when: (u) => !!u.credits,
    more: (u) => `${u.credits_month} had the most`,
  },
  {
    id: 'holders', name: (u) => `Top ${u.holders_percentile}%`, face: ['slab', 'milestone', 'glowup'], at: 50, glow: '#2FA7C9',
    short: (u) => [`Top ${u.holders_percentile}%`, 'monies holders'],
    when: (u) => !!u.holders_percentile,
    more: (u) => `1 in ${Math.round(100 / u.holders_percentile)}`,
  },
];

// One user's pack: the cards they qualify for, with the words already filled in.
// No line of copy ends on one word by itself: the last two words are tied with a no-break space, so if the line wraps they go
// down together. His note, 9 Dec: "make sure that the copy never has orphan text, and there should never be one word hanging".
// Two-word lines are left alone (tied, they could not wrap at all).
export const tie = (s) => (typeof s === 'string' && s.trim().split(/\s+/).length > 2 ? s.replace(/\s+(\S+)\s*$/, ' $1') : s);
if (import.meta.env.DEV) console.assert(tie('Tap one for a closer look') === 'Tap one for a closer look' && tie('Out of office') === 'Out of office' && tie('Hot streak') === 'Hot streak' && tie('') === '', 'tie');

// Cards out of every pack for now, their templates kept for when they come back. His note, 9 Dec: "lets remove the streak card for now..."
const OFF = new Set(['streak']);
// The order of a pack: the must-haves first, in the agreed order (9 Dec), then the optional cards in the grids' order. (Before,
// 10 Dec: slice's own insights first, then the ones about other brands and people.) The Thank you card comes last (PackGame).
const ORDER = ['busy', 'regular', 'bestie', 'lucky', 'interest', 'vibe', 'milestone', 'payslip', 'triple', 'quick', 'food', 'dineout', 'passport', 'catch', 'slab', 'repeat', 'test', 'credited', 'holders', 'glowup', 'streak'];
export function deal(user) {
  const worn = new Set();
  return TEMPLATES.filter((t) => !OFF.has(t.id) && t.when(user)).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)).map(({ when, name, art, logos, short, more, face: faces = [], ...card }) => {
    const copy = Object.fromEntries(Object.entries(insightCopy(card.id, user)).map(([mode, pair]) => [
      mode, { heading: tie(pair.heading), subtext: tie(pair.subtext) },
    ]));
    const face = faces.length ? faces.find((f) => !worn.has(f)) || faces[0] : card.id;
    worn.add(face);
    return {
      ...card, copy, face, short: short(user), art: art ? art(user) : card.id,
      logos: logos ? logos(user) : [],
      name: typeof name === 'function' ? name(user) : name,
      hero: [copy.quirk.heading, ''], foot: [copy.quirk.heading, copy.quirk.subtext],
      say: copy.quirk.heading, stat: copy.quirk.subtext, more: more(user),
      award: copy.stat.heading,
    };
  });
}

if (import.meta.env.DEV) { // the check: every person gets 11 cards (12 with the Thank you), no picture twice in a pack, and no template leaks a blank
  const packs = Object.values(USERS).map(deal);
  const blank = packs.flat().some((c) => /undefined|NaN/.test(c.name + c.say + c.stat + c.more + c.award + c.short.join(' ') + c.hero.join(' ') + c.foot.join(' ') + c.logos.map((l) => l.name).join(' ') + Object.values(c.copy).map((p) => p.heading + p.subtext).join(' ')));
  console.assert(packs.every((p) => p.length === 11 && new Set(p.map((c) => c.face)).size === p.length) && !blank, 'wrap.js deal()', packs.map((p) => p.map((c) => `${c.id}:${c.face}`).join(' ')));
}
