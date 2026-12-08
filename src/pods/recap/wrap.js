// slice wrapped 2026: the card templates, and the user data that fills them.
//
// A user's year arrives as ONE record, the way last year's did (table `yearly_rewind`: user_uuid plus one JSON column of
// flat snake_case keys). USERS holds three made-up records in that shape, so the same templates can be seen on a heavy,
// a middling and a light user (debug panel, Card pack: user). Every number in them is invented.
//
// TEMPLATES is the set. A template says who gets the card (`when`) and what it says (`say`, `data`, `award`), each a
// function of the record: nothing about a person is written into a template. deal(user) gives that user's pack: only the
// cards they qualify for, in order. So a pack is 3 cards for a light user and 8 for a heavy one, and every screen has to
// work at any count.
//
// The `when` rules are the "Shown to" lines of the shortlist in #slice-wrapped-2026 (6 Dec 2026); the number after # is
// the slide in that list. Where the shortlist gives no cut, the rule is marked "mine" and needs the PM's call.
// The wrap itself is for users with 10+ successful payments, 1 Jan to 30 Nov 2026.

const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
const num = (n) => n.toLocaleString('en-IN');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (iso, short) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]}`; };

// The mood buckets (#9): the user's own merchant payments sorted by category; the biggest bucket is the mood.
const MOODS = {
  out_of_office: { name: 'Out of office', line: 'Out of office. Emotionally too.' },
  add_to_cart: { name: 'Add to cart', line: 'Add to cart was a personality.' },
  ordering_in: { name: 'Ordering in', line: 'The kitchen was a rumour.' },
  build_mode: { name: 'Build mode', line: 'Your AIs are on the payroll.' },
};

export const USERS = {
  // pays with slice every day: qualifies for everything
  heavy: {
    payments: 1284, payment_days: 318,
    top_brand: 'Third Wave', top_brand_visits: 214, top_brand_percentile: 1, top_brand_slicers: 4200,
    top_person: 'Rahul', top_person_payments: 86, top_person_paid_back: 12,
    longest_streak_days: 41, longest_streak_from: '2026-09-09', longest_streak_to: '2026-10-19',
    interest_earned: 6940, interest_covers_units: 17, interest_covers_what: 'Rapido rides',
    sparks_paid: 14, sparks_cashback: 1120, sparks_best_brand: 'Myntra',
    fire_games: 212, fire_wins: 31, fire_best_win: 9000, fire_best_day: '2026-03-14', fire_luck_percentile: 90,
    merchant_payments: 940, mood: 'out_of_office',
  },
  // a few payments a week: misses the brand rank and the Spark haul
  regular: {
    payments: 312, payment_days: 141,
    top_brand: 'Zepto', top_brand_visits: 38, top_brand_percentile: 12, top_brand_slicers: 310000,
    top_person: 'Priya', top_person_payments: 24, top_person_paid_back: 6,
    longest_streak_days: 9, longest_streak_from: '2026-06-02', longest_streak_to: '2026-06-10',
    interest_earned: 840, interest_covers_units: 4, interest_covers_what: 'Swiggy orders',
    sparks_paid: 2, sparks_cashback: 90, sparks_best_brand: 'Swiggy',
    fire_games: 46, fire_wins: 5, fire_best_win: 1200, fire_best_day: '2026-08-02', fire_luck_percentile: 62,
    merchant_payments: 240, mood: 'add_to_cart',
  },
  // just inside the wrap: a thin pack
  light: {
    payments: 34, payment_days: 21,
    top_brand: 'Swiggy', top_brand_visits: 6, top_brand_percentile: 48, top_brand_slicers: 520000,
    top_person: 'Amma', top_person_payments: 6, top_person_paid_back: 0,
    longest_streak_days: 3, longest_streak_from: '2026-04-11', longest_streak_to: '2026-04-13',
    interest_earned: 64, interest_covers_units: 0, interest_covers_what: '',
    sparks_paid: 0, sparks_cashback: 0, sparks_best_brand: '',
    fire_games: 14, fire_wins: 2, fire_best_win: 320, fire_best_day: '2026-06-21', fire_luck_percentile: 38,
    merchant_payments: 22, mood: 'ordering_in',
  },
};

// id: also the card's art file (public/recap/cards*/<id>.jpg). name: the card's own name, printed on it.
// say: the quirky line. data: the stat that backs it. award: what the card was earned for, read under a picked card.
// at: which part of a tall image the card shows, % from the top. glow: the light behind the card.
export const TEMPLATES = [
  { // #1 your year in numbers: everyone in the wrap
    id: 'busy', name: 'Thumb of steel', at: 50, glow: '#C13BE0',
    when: (u) => u.payments >= 10,
    say: () => 'Your thumb has filed a complaint.',
    data: (u) => `${num(u.payments)} payments on ${u.payment_days} days`,
    award: (u) => `${num(u.payments)} payments on ${u.payment_days} days`,
  },
  { // #5 top fan of a brand: top 5% at a brand with 1,000+ slicers, and 10+ visits
    id: 'regular', name: "Regular's nod", at: 30, glow: '#D9418F',
    when: (u) => u.top_brand_percentile <= 5 && u.top_brand_slicers >= 1000 && u.top_brand_visits >= 10,
    say: (u) => `${u.top_brand} thinks you two are dating.`,
    data: (u) => `${num(u.top_brand_visits)} visits. Top ${u.top_brand_percentile}% of their fans`,
    award: (u) => `${num(u.top_brand_visits)} visits to ${u.top_brand}`,
  },
  { // #7 your #1 person: 10+ payments to them and at least 1 back. First name only.
    id: 'bestie', name: 'Tag team', at: 30, glow: '#E0569B',
    when: (u) => u.top_person_payments >= 10 && u.top_person_paid_back >= 1,
    say: (u) => `${u.top_person} is basically on your payroll.`,
    data: (u) => `${num(u.top_person_payments)} payments to ${u.top_person}`,
    award: (u) => `${num(u.top_person_payments)} payments to ${u.top_person}`,
  },
  { // payment streak (on the must-do list; the shortlist gives no cut). mine: a week or more
    id: 'streak', name: 'Unbroken', at: 26, glow: '#7A3BFF',
    when: (u) => u.longest_streak_days >= 7,
    say: (u) => `${u.longest_streak_days} days straight. Absolutely unhinged.`,
    data: (u) => `Longest streak: ${day(u.longest_streak_from, true)} to ${day(u.longest_streak_to, true)}`,
    award: (u) => `a ${u.longest_streak_days}-day streak`,
  },
  { // #19 interest earned: ₹100+. #20 what it paid for joins the stat when it covers 3+ of something the user buys often
    id: 'interest', name: 'Earn while asleep', at: 30, glow: '#3D5BFF',
    when: (u) => u.interest_earned >= 100,
    say: () => 'Your money has a job. You nap.',
    data: (u) => (u.interest_covers_units >= 3 ? `${inr(u.interest_earned)} in interest. That is ${u.interest_covers_units} ${u.interest_covers_what}` : `${inr(u.interest_earned)} in interest this year`),
    award: (u) => `${inr(u.interest_earned)} in interest`,
  },
  { // #13 your Spark haul: 3+ Sparks that paid cashback
    id: 'catch', name: 'Snap catch', at: 50, glow: '#B03BFF',
    when: (u) => u.sparks_paid >= 3,
    say: () => 'Full price has you blocked.',
    data: (u) => `${u.sparks_paid} sparks caught, ${inr(u.sparks_cashback)} back`,
    award: (u) => `${u.sparks_paid} sparks caught`,
  },
  { // #12 your luckiest game of fire: 10+ games and a win. The luck line only if luckier than half the players
    id: 'lucky', name: 'Jackpot', at: 50, glow: '#D30AD7',
    when: (u) => u.fire_games >= 10 && u.fire_wins >= 1,
    say: (u) => `${day(u.fire_best_day)} chose you. No notes.`,
    data: (u) => (u.fire_luck_percentile > 50 ? `${num(u.fire_best_win)} monies in one go. Luckier than ${u.fire_luck_percentile}% of players` : `${num(u.fire_best_win)} monies won in one go`),
    award: (u) => `${num(u.fire_best_win)} monies won in one go`,
  },
  { // #9 mood of the year: 20+ merchant payments
    id: 'vibe', name: 'Auto-reply', at: 36, glow: '#6A7BFF',
    when: (u) => u.merchant_payments >= 20 && !!MOODS[u.mood],
    say: (u) => MOODS[u.mood].line,
    data: (u) => `Your mood for 2026: ${MOODS[u.mood].name}`,
    award: (u) => `a year of ${MOODS[u.mood].name.toLowerCase()}`,
  },
];

// One user's pack: the cards they qualify for, with the words already filled in.
export function deal(user) {
  return TEMPLATES.filter((t) => t.when(user)).map(({ when, say, data, award, ...card }) => ({ ...card, say: say(user), data: data(user), award: award(user) }));
}

if (import.meta.env.DEV) { // the check: a heavy user gets every card, a light one a thin pack, and no template leaks a blank
  const sizes = Object.values(USERS).map((u) => deal(u).length).join(',');
  const blank = Object.values(USERS).flatMap(deal).some((c) => /undefined|NaN/.test(c.say + c.data + c.award));
  console.assert(sizes === `${TEMPLATES.length},6,3` && !blank, 'wrap.js deal()', sizes);
}
