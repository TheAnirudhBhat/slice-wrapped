// slice wrapped 2026: the card templates, and the user data that fills them.
//
// A user's year arrives as ONE record, the way last year's did (table `yearly_rewind`: user_uuid plus one JSON column of
// flat snake_case keys). USERS holds three made-up records in that shape, so the same templates can be seen on a heavy,
// a middling and a light user. Every number in the last two is invented; heavy is Rajan's real year (10 Dec).
//
// TEMPLATES is the set. A template says who gets the card (`when`) and which visual it uses, each a
// function of the record: nothing about a person is written into a template. deal(user) gives that user's pack: only the
// cards they qualify for, in order. So a pack is 3 cards for a light user and 12 for a heavy one, and every screen has to
// work at any count. (Twelve templates since 8 Dec, on his word: "make it for 12 cards min".)
//
// The `when` rules are the "Shown to" lines of the shortlist in #slice-wrapped-2026 (6 Dec 2026); the number after # is
// the slide in that list. Where the shortlist gives no cut, the rule is marked "mine" and needs the PM's call.
// The wrap itself is for users with 10+ successful payments, 1 Jan to 30 Nov 2026.

import { number as num, money as inr, date as day, milestone as stone, growth, MOODS, insightCopy } from './copy.js';

export const USERS = {
  // Rajan's real year, from his table (10 Dec: "update to these insights"). One number is faked: he paid Samarth, his #1, only 6
  // times, under the card's 10, so it says 12 (his note: "we can fake the 6 payments to 10ish"). Not shown for him: the cards his
  // table leaves out (Rush order, Level up, Glow up, mood).
  heavy: {
    days_together: 2003, // with slice since 1 Jul 2021: the Thank you card's line
    first_name: 'Rajan',
    payments: 579, payment_days: 168, milestone_n: 500, milestone_date: '2026-11-18', // 500th, not 1,000th: he hasn't reached 1,000
    top_brand: 'Instamart', top_brand_visits: 34, top_brand_percentile: 1, top_brand_slicers: 4200, // no Instamart logo in the proto yet (the Starbucks one stood in for Swiggy)
    sparks_brands: [{ name: 'Nike', logo: '/assets/brand_d.png' }, { name: 'Flipkart', logo: '/assets/brand_b.png' }, { name: 'Nykaa', logo: '/assets/brand_e.png' }],
    top_person: 'Samarth', top_person_payments: 12, top_person_paid_back: 3, people_paid: 132,
    longest_streak_days: 41, longest_streak_from: '2026-09-09', longest_streak_to: '2026-10-19',
    cities: 21, states: 8, home_city: 'Bengaluru', top_cities: ['Doddaballapura', 'Mumbai'], top_traveller: true, // the passport: Doddaballapura 37 payments, Mumbai 35
    interest_earned: 93014, interest_covers_units: 0, interest_covers_what: '', // his total interest for the year (10 Dec: "Total interest earned is 93,014 for the year")
    sparks_paid: 26, sparks_cashback: 3953, sparks_best_brand: 'Nike',
    fire_games: 731, fire_wins: 413, fire_best_win: 5860, fire_best_day: '2026-06-18', fire_luck_percentile: 99,
    merchant_payments: 0, mood: '', quick_app: '', quick_orders: 0,
    monies_slab_from: 1, monies_slab_to: 1, monies_earned: 0, rewards_2025: 0, rewards_2026: 0,
  },
  // a few payments a week: misses the brand rank and the Spark haul
  regular: {
    days_together: 486, // days with slice, to the wrap's 30 November cut: the vertical passbook summary's line (copy.js, togetherCopy)
    first_name: 'Rajan',
    payments: 312, payment_days: 141,
    top_brand: 'Zepto', top_brand_visits: 38, top_brand_percentile: 12, top_brand_slicers: 310000,
    top_person: 'Priya', top_person_payments: 24, top_person_paid_back: 6, people_paid: 11,
    longest_streak_days: 9, longest_streak_from: '2026-06-02', longest_streak_to: '2026-06-10',
    cities: 6, states: 3, home_city: 'Pune', top_cities: ['Mumbai', 'Lonavala'], top_traveller: false,
    interest_earned: 840, interest_covers_units: 4, interest_covers_what: 'Swiggy orders',
    sparks_paid: 2, sparks_cashback: 90, sparks_best_brand: 'Swiggy',
    fire_games: 46, fire_wins: 5, fire_best_win: 1200, fire_best_day: '2026-08-02', fire_luck_percentile: 62,
    merchant_payments: 240, mood: 'add_to_cart',
    milestone_date: '2026-10-12', quick_app: 'Flipkart', quick_app_logo: '/assets/brand_b.png', quick_orders: 38,
    monies_slab_from: 1, monies_slab_to: 1, monies_earned: 2100, rewards_2025: 600, rewards_2026: 780,
  },
  // just inside the wrap: a thin pack
  light: {
    days_together: 112, // days with slice, to the wrap's 30 November cut: the vertical passbook summary's line (copy.js, togetherCopy)
    first_name: 'Rajan', // the reader's own first name, for the passbook summary's line
    payments: 34, payment_days: 21,
    top_brand: 'Swiggy', top_brand_visits: 6, top_brand_percentile: 48, top_brand_slicers: 520000,
    top_person: 'Amma', top_person_payments: 6, top_person_paid_back: 0, people_paid: 4,
    longest_streak_days: 3, longest_streak_from: '2026-04-11', longest_streak_to: '2026-04-13',
    cities: 2, states: 1, home_city: 'Chennai', top_cities: [], top_traveller: false,
    interest_earned: 64, interest_covers_units: 0, interest_covers_what: '',
    sparks_paid: 0, sparks_cashback: 0, sparks_best_brand: '',
    fire_games: 14, fire_wins: 2, fire_best_win: 320, fire_best_day: '2026-06-21', fire_luck_percentile: 38,
    merchant_payments: 22, mood: 'ordering_in',
    milestone_date: '', quick_app: '', quick_orders: 4,
    monies_slab_from: 1, monies_slab_to: 1, monies_earned: 120, rewards_2025: 0, rewards_2026: 60,
  },
};

// Visual metadata, eligibility and small graphic labels stay independent of the two copy modes.
// The authored heading/subtext pairs live in copy.js and are filled from the same user record.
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
    when: (u) => u.payments >= 100 && !!u.milestone_date,
    more: (u) => `Landed on ${day(u.milestone_date)}`,
  },
  {
    id: 'regular', name: (u) => `${u.top_brand} Fan club`, at: 30, glow: '#D9418F',
    short: (u) => [num(u.top_brand_visits), `${u.top_brand} visits`],
    logos: (u) => [{ name: u.top_brand, logo: u.top_brand_logo }],
    when: (u) => u.top_brand_percentile <= 5 && u.top_brand_slicers >= 1000 && u.top_brand_visits >= 10,
    more: (u) => `Top ${u.top_brand_percentile}% of their fans on slice`,
  },
  {
    id: 'quick', name: 'Rush order', at: 50, glow: '#2FBF8F',
    short: (u) => [num(u.quick_orders), `${u.quick_app} orders`],
    logos: (u) => [{ name: u.quick_app, logo: u.quick_app_logo }],
    when: (u) => u.quick_orders >= 24,
    more: () => '',
  },
  {
    id: 'bestie', name: 'Ride or die', at: 30, glow: '#E0569B',
    short: (u) => [num(u.top_person_payments), `payments to ${u.top_person}`],
    when: (u) => u.top_person_payments >= 10 && u.top_person_paid_back >= 1,
    more: (u) => `You paid ${u.people_paid} people in all`,
  },
  {
    id: 'streak', name: 'Hot streak', at: 26, glow: '#7A3BFF',
    short: (u) => [`${u.longest_streak_days} days`, 'longest streak'],
    when: (u) => u.longest_streak_days >= 7,
    more: (u) => `${day(u.longest_streak_from, true)} to ${day(u.longest_streak_to, true)}`,
  },
  // the fire card comes before interest and sparks: his order of the insights, 10 Dec
  {
    id: 'lucky', name: 'Fire catcher', at: 50, glow: '#D30AD7',
    short: (u) => [num(u.fire_best_win), 'monies won in one go'],
    when: (u) => u.fire_games >= 10 && u.fire_wins >= 1,
    more: (u) => u.fire_luck_percentile > 50 ? `Luckier than ${u.fire_luck_percentile}% of players` : '',
  },
  {
    id: 'interest', name: 'Side hustle', at: 30, glow: '#3D5BFF',
    short: (u) => [inr(u.interest_earned), 'interest earned'],
    when: (u) => u.interest_earned >= 100,
    more: (u) => u.interest_covers_units >= 3 ? `Enough for ${u.interest_covers_units} ${u.interest_covers_what}` : '',
  },
  {
    id: 'catch', name: 'Deal hunter', at: 50, glow: '#B03BFF',
    short: (u) => [inr(u.sparks_cashback), 'back on sparks'],
    logos: (u) => u.sparks_brands || [],
    when: (u) => u.sparks_paid >= 3,
    more: (u) => `Best catch from ${u.sparks_best_brand}`,
  },
  // slice passport: the cities paid in (his pick of three Figma styles, 10 Dec: 308:4411, the frosted glass passport)
  {
    id: 'passport', name: 'slice passport', at: 50, glow: '#3D7BFF',
    short: (u) => [num(u.cities), 'cities'],
    when: (u) => u.cities >= 5 && u.top_cities.length >= 2, // mine: 5 cities, the PM's call
    more: (u) => (u.top_traveller ? 'Top traveller' : `${u.states} states`),
  },
  {
    id: 'slab', name: 'Level up', at: 50, glow: '#2FA7C9',
    short: (u) => [`${u.monies_slab_to}%`, 'monies slab'],
    when: (u) => u.monies_slab_to > u.monies_slab_from,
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
    when: (u) => u.merchant_payments >= 20 && !!MOODS[u.mood],
    more: (u) => `From ${num(u.merchant_payments)} payments`,
  },
];

// One user's pack: the cards they qualify for, with the words already filled in.
// No line of copy ends on one word by itself: the last two words are tied with a no-break space, so if the line wraps they go
// down together. His note, 9 Dec: "make sure that the copy never has orphan text, and there should never be one word hanging".
// Two-word lines are left alone (tied, they could not wrap at all).
export const tie = (s) => (typeof s === 'string' && s.trim().split(/\s+/).length > 2 ? s.replace(/\s+(\S+)\s*$/, '\u00A0$1') : s);
if (import.meta.env.DEV) console.assert(tie('Tap one for a closer look') === 'Tap one for a closer\u00A0look' && tie('Out of office') === 'Out of\u00A0office' && tie('Hot streak') === 'Hot streak' && tie('') === '', 'tie');

// Cards out of every pack for now, their templates kept for when they come back. His note, 9 Dec: "lets remove the streak card for now..."
const OFF = new Set(['streak']);
// slice's own insights come first (payments, the fire game, interest, sparks, monies, rewards), then the ones about other
// brands, people and moods (his note, 10 Dec: "we should also show slice specific insights first.. and then the Zepto, Swiggy ones").
const OUTSIDE = new Set(['regular', 'quick', 'bestie', 'vibe']);
export function deal(user) {
  return TEMPLATES.filter((t) => !OFF.has(t.id) && t.when(user)).sort((a, b) => OUTSIDE.has(a.id) - OUTSIDE.has(b.id)).map(({ when, name, art, logos, short, more, ...card }) => {
    const copy = Object.fromEntries(Object.entries(insightCopy(card.id, user)).map(([mode, pair]) => [
      mode, { heading: tie(pair.heading), subtext: tie(pair.subtext) },
    ]));
    return {
      ...card, copy, short: short(user), art: art ? art(user) : card.id,
      logos: logos ? logos(user) : [],
      name: typeof name === 'function' ? name(user) : name,
      hero: [copy.quirk.heading, ''], foot: [copy.quirk.heading, copy.quirk.subtext],
      say: copy.quirk.heading, stat: copy.quirk.subtext, more: more(user),
      award: copy.stat.heading,
    };
  });
}

if (import.meta.env.DEV) { // the check: a heavy user gets every card, a light one a thin pack, and no template leaks a blank
  const sizes = Object.values(USERS).map((u) => deal(u).length).join(',');
  const blank = Object.values(USERS).flatMap(deal).some((c) => /undefined|NaN/.test(c.name + c.say + c.stat + c.more + c.award + c.short.join(' ') + c.hero.join(' ') + c.foot.join(' ') + c.logos.map((l) => l.name).join(' ')));
  console.assert(sizes === '8,8,3' && TEMPLATES.length >= 12 && !blank, 'wrap.js deal()', sizes);
}
