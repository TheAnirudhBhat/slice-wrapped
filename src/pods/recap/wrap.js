// slice wrapped 2026: the card templates, and the user data that fills them.
//
// A user's year arrives as ONE record, the way last year's did (table `yearly_rewind`: user_uuid plus one JSON column of
// flat snake_case keys). USERS holds three made-up records in that shape, so the same templates can be seen on a heavy,
// a middling and a light user (debug panel, Card pack: user). Every number in them is invented.
//
// TEMPLATES is the set. A template says who gets the card (`when`) and what it says (`say`, `data`, `award`), each a
// function of the record: nothing about a person is written into a template. deal(user) gives that user's pack: only the
// cards they qualify for, in order. So a pack is 3 cards for a light user and 12 for a heavy one, and every screen has to
// work at any count. (Twelve templates since 8 Dec, on his word: "make it for 12 cards min".)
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
  out_of_office: { name: 'Out of office', line: 'Your auto-reply worked harder than you did.' },
  add_to_cart: { name: 'Add to cart', line: 'Your cart was never empty for long.' },
  ordering_in: { name: 'Ordering in', line: 'Your kitchen saw you twice. Maybe.' },
  build_mode: { name: 'Build mode', line: 'Three AIs on your payroll. Zero HR.' },
};

export const USERS = {
  // pays with slice every day: qualifies for everything
  heavy: {
    first_name: 'Anirudh', // the reader's own first name, for the passbook summary's line
    payments: 1284, payment_days: 318,
    top_brand: 'Starbucks', top_brand_logo: '/assets/brand_c.png', top_brand_visits: 214, top_brand_percentile: 1, top_brand_slicers: 4200, // a brand the proto has a logo for (it was Third Wave), so the logo slot shows a real one
    sparks_brands: [{ name: 'Nike', logo: '/assets/brand_d.png' }, { name: 'Flipkart', logo: '/assets/brand_b.png' }, { name: 'Nykaa', logo: '/assets/brand_e.png' }], quick_app_logo: '/assets/brand_b.png', // every sample brand is one the proto has an official logo for (he: "dont use the dummy avatar. Use the proper official logo in a circle")
    top_person: 'Rahul', top_person_payments: 86, top_person_paid_back: 12, people_paid: 23,
    longest_streak_days: 41, longest_streak_from: '2026-09-09', longest_streak_to: '2026-10-19',
    interest_earned: 6940, interest_covers_units: 17, interest_covers_what: 'Rapido rides',
    sparks_paid: 14, sparks_cashback: 1120, sparks_best_brand: 'Nike',
    fire_games: 212, fire_wins: 31, fire_best_win: 9000, fire_best_day: '2026-03-14', fire_luck_percentile: 90,
    merchant_payments: 940, mood: 'out_of_office',
    milestone_date: '2026-09-03', quick_app: 'Flipkart', quick_orders: 120, // it was Blinkit; the proto has no Blinkit logo yet
    monies_slab_from: 1, monies_slab_to: 2, monies_earned: 12400, rewards_2025: 1240, rewards_2026: 4588,
  },
  // a few payments a week: misses the brand rank and the Spark haul
  regular: {
    first_name: 'Anirudh',
    payments: 312, payment_days: 141,
    top_brand: 'Zepto', top_brand_visits: 38, top_brand_percentile: 12, top_brand_slicers: 310000,
    top_person: 'Priya', top_person_payments: 24, top_person_paid_back: 6, people_paid: 11,
    longest_streak_days: 9, longest_streak_from: '2026-06-02', longest_streak_to: '2026-06-10',
    interest_earned: 840, interest_covers_units: 4, interest_covers_what: 'Swiggy orders',
    sparks_paid: 2, sparks_cashback: 90, sparks_best_brand: 'Swiggy',
    fire_games: 46, fire_wins: 5, fire_best_win: 1200, fire_best_day: '2026-08-02', fire_luck_percentile: 62,
    merchant_payments: 240, mood: 'add_to_cart',
    milestone_date: '2026-10-12', quick_app: 'Flipkart', quick_app_logo: '/assets/brand_b.png', quick_orders: 38,
    monies_slab_from: 1, monies_slab_to: 1, monies_earned: 2100, rewards_2025: 600, rewards_2026: 780,
  },
  // just inside the wrap: a thin pack
  light: {
    first_name: 'Anirudh', // the reader's own first name, for the passbook summary's line
    payments: 34, payment_days: 21,
    top_brand: 'Swiggy', top_brand_visits: 6, top_brand_percentile: 48, top_brand_slicers: 520000,
    top_person: 'Amma', top_person_payments: 6, top_person_paid_back: 0, people_paid: 4,
    longest_streak_days: 3, longest_streak_from: '2026-04-11', longest_streak_to: '2026-04-13',
    interest_earned: 64, interest_covers_units: 0, interest_covers_what: '',
    sparks_paid: 0, sparks_cashback: 0, sparks_best_brand: '',
    fire_games: 14, fire_wins: 2, fire_best_win: 320, fire_best_day: '2026-06-21', fire_luck_percentile: 38,
    merchant_payments: 22, mood: 'ordering_in',
    milestone_date: '', quick_app: '', quick_orders: 4,
    monies_slab_from: 1, monies_slab_to: 1, monies_earned: 120, rewards_2025: 0, rewards_2026: 60,
  },
};

// id: also the card's art file (public/recap/cards*/<id>.jpg). art: the file where the art carries the card's name and the
// name depends on the person (the mood card: one picture per mood); left out, it is the id. name: the card's own name, printed on it (a string, or a
// function of the record). say: the quirky line, in the voice of a friend who has the receipts; it never carries the
// number. hero: the header of the 'Personal headline' art set, [big, rest]: a quirky line about this person, its first part
// set large (often their own thing: the friend's name, the number, the date) and the rest small under it. It need not be
// the stat. On a brand card it says what the brand is to them ("Your favourite brand") and the logo is the picture.
// logos: the brands in the picture, each { name, logo }. foot: the two lines at the card's foot in that set, [lead, sub];
// left out, they are the stat and the second fact. On a brand card the lead is the brand's name. stat: the core stat, short, on its own. more: a second fact, printed small at the foot of the card; it may be
// empty. award: what the card was earned for, read under a picked card. short: the stat as one number and one label, [big, label],
// for the summary card on the last page (SummaryCard.jsx).
// at: which part of a tall image the card shows, % from the top. glow: the light behind the card.
const stone = (u) => [5000, 2500, 2000, 1500, 1000, 500, 250, 100].find((m) => u.payments >= m); // #2: the highest milestone crossed
const times = (u) => +(u.rewards_2026 / u.rewards_2025).toFixed(1); // #21: this year's rewards over last year's
export const TEMPLATES = [
  { // #1 your year in numbers: everyone in the wrap
    id: 'busy', name: 'Serial tapper', at: 50, glow: '#C13BE0',
    short: (u) => [num(u.payments), 'payments'],
    hero: () => ['QRs are scared of you', 'the way you be scanning'],
    when: (u) => u.payments >= 10,
    say: () => 'Your thumb wants a raise. And a day off.',
    stat: (u) => `${num(u.payments)} payments on ${u.payment_days} days`,
    more: (u) => (u.payments < 300 ? '' : (334 * 24) / u.payments < 20 ? `One payment every ${Math.round((334 * 24) / u.payments)} hours` : 'About one payment a day'), // the rate line needs 300+ payments
    award: (u) => `${num(u.payments)} payments on ${u.payment_days} days`,
  },
  { // #2 your milestone payment: crossed 100 or more payments. Every milestone ends in 0, so 'th' is always right
    id: 'milestone', name: 'History maker', at: 50, glow: '#E0A23B',
    short: (u) => [`${num(stone(u))}th`, 'payment'],
    hero: (u) => [`${num(stone(u))}th`, 'payment. Frame the receipt.'],
    when: (u) => u.payments >= 100 && !!u.milestone_date,
    say: () => 'This one made history. Frame the receipt.',
    stat: (u) => `Your ${num(stone(u))}th payment`,
    more: (u) => `Landed on ${day(u.milestone_date)}`,
    award: (u) => `your ${num(stone(u))}th payment`,
  },
  { // #5 top fan of a brand: top 5% at a brand with 1,000+ slicers, and 10+ visits
    id: 'regular', name: 'The usual', at: 30, glow: '#D9418F',
    short: (u) => [num(u.top_brand_visits), `${u.top_brand} visits`],
    hero: () => ['Your favourite brand', ''], logos: (u) => [{ name: u.top_brand, logo: u.top_brand_logo }], foot: (u) => [u.top_brand, `${num(u.top_brand_visits)} visits. Top ${u.top_brand_percentile}% of their fans`],
    when: (u) => u.top_brand_percentile <= 5 && u.top_brand_slicers >= 1000 && u.top_brand_visits >= 10,
    say: (u) => `At this point, ${u.top_brand} owes you equity.`,
    stat: (u) => `${num(u.top_brand_visits)} visits to ${u.top_brand}`,
    more: (u) => `Top ${u.top_brand_percentile}% of their fans`,
    award: (u) => `${num(u.top_brand_visits)} visits to ${u.top_brand}`,
  },
  { // #6 how often, quick commerce: 24+ orders at one app
    id: 'quick', name: 'Rush order', at: 50, glow: '#2FBF8F',
    short: (u) => [num(u.quick_orders), `${u.quick_app} orders`],
    hero: () => ['Your favourite place to order from', ''], logos: (u) => [{ name: u.quick_app, logo: u.quick_app_logo }], foot: (u) => [u.quick_app, `${num(u.quick_orders)} orders this year`],
    when: (u) => u.quick_orders >= 24,
    say: () => 'Planning ahead was never the plan.',
    stat: (u) => `${num(u.quick_orders)} ${u.quick_app} orders`,
    more: (u) => (334 / u.quick_orders < 1.5 ? 'Almost one a day' : `One every ${Math.round(334 / u.quick_orders)} days`),
    award: (u) => `${num(u.quick_orders)} ${u.quick_app} orders`,
  },
  { // #7 your #1 person: 10+ payments to them and at least 1 back. First name only.
    id: 'bestie', name: 'Ride or die', at: 30, glow: '#E0569B',
    short: (u) => [num(u.top_person_payments), `payments to ${u.top_person}`],
    hero: (u) => [u.top_person, 'is your partner in crime'],
    when: (u) => u.top_person_payments >= 10 && u.top_person_paid_back >= 1,
    say: () => "Friendship isn't about keeping score. We kept it anyway.",
    stat: (u) => `${num(u.top_person_payments)} payments to ${u.top_person}`,
    more: (u) => `You paid ${u.people_paid} people in all`,
    award: (u) => `${num(u.top_person_payments)} payments to ${u.top_person}`,
  },
  { // payment streak (on the must-do list; the shortlist gives no cut). mine: a week or more
    id: 'streak', name: 'Hot streak', at: 26, glow: '#7A3BFF',
    short: (u) => [`${u.longest_streak_days} days`, 'longest streak'],
    hero: (u) => [`${u.longest_streak_days} days`, 'straight. Your gym could never.'],
    when: (u) => u.longest_streak_days >= 7,
    say: () => 'You showed up every single day. Your gym could never.',
    stat: (u) => `${u.longest_streak_days} days in a row`,
    more: (u) => `${day(u.longest_streak_from, true)} to ${day(u.longest_streak_to, true)}`,
    award: (u) => `a ${u.longest_streak_days}-day streak`,
  },
  { // #19 interest earned: ₹100+. #20 what it paid for joins the stat when it covers 3+ of something the user buys often
    id: 'interest', name: 'Paid to sleep', at: 30, glow: '#3D5BFF',
    short: (u) => [inr(u.interest_earned), 'interest earned'],
    hero: (u) => [inr(u.interest_earned), 'made while you slept'],
    when: (u) => u.interest_earned >= 100,
    say: () => 'Your money went to work. You stayed in bed.',
    stat: (u) => `${inr(u.interest_earned)} in interest`,
    more: (u) => (u.interest_covers_units >= 3 ? `That is ${u.interest_covers_units} ${u.interest_covers_what}` : ''), // #20: only when it covers 3+
    award: (u) => `${inr(u.interest_earned)} in interest`,
  },
  { // #13 your Spark haul: 3+ Sparks that paid cashback
    id: 'catch', name: 'Deal hunter', at: 50, glow: '#B03BFF',
    short: (u) => [inr(u.sparks_cashback), 'back on sparks'],
    hero: () => ['Full price? Couldn\u2019t be you.', ''], logos: (u) => u.sparks_brands || [],
    when: (u) => u.sparks_paid >= 3,
    say: () => "Paying full price? Couldn't be you.",
    stat: (u) => `${u.sparks_paid} sparks, ${inr(u.sparks_cashback)} back`,
    more: (u) => `Best catch: ${u.sparks_best_brand}`,
    award: (u) => `${u.sparks_paid} sparks caught`,
  },
  { // #12 your luckiest game of fire: 10+ games and a win. The luck line only if luckier than half the players
    id: 'lucky', name: 'Lucky strike', at: 50, glow: '#D30AD7',
    short: (u) => [num(u.fire_best_win), 'monies won in one go'],
    hero: (u) => [day(u.fire_best_day), 'woke up and chose you'],
    when: (u) => u.fire_games >= 10 && u.fire_wins >= 1,
    say: (u) => `${day(u.fire_best_day)} woke up and chose you.`,
    stat: (u) => `${num(u.fire_best_win)} monies in one go`,
    more: (u) => (u.fire_luck_percentile > 50 ? `Luckier than ${u.fire_luck_percentile}% of players` : ''), // the luck line only if luckier than half
    award: (u) => `${num(u.fire_best_win)} monies won in one go`,
  },
  { // #14 monies slab jump: in a higher slab on 30 Nov than on 1 Jan
    id: 'slab', name: 'Level up', at: 50, glow: '#2FA7C9',
    short: (u) => [`${u.monies_slab_to}%`, 'monies slab'],
    hero: (u) => [`${u.monies_slab_to}%`, 'A hike with no appraisal meeting.'],
    when: (u) => u.monies_slab_to > u.monies_slab_from,
    say: () => 'A hike with no appraisal meeting. Unheard of.',
    stat: (u) => `${u.monies_slab_from}% slab to ${u.monies_slab_to}% slab`,
    more: (u) => `${num(u.monies_earned)} monies on the way`,
    award: (u) => `moving up to the ${u.monies_slab_to}% slab`,
  },
  { // #21 your rewards vs last year: ₹10+ of rewards in 2025, and 2026 at least 1.5x of that
    id: 'glowup', name: 'Glow up', at: 50, glow: '#8BC53F',
    short: (u) => [`${times(u)}x`, 'the rewards of 2025'],
    hero: (u) => [`${times(u)}x`, 'the rewards. Character development.'],
    when: (u) => u.rewards_2025 >= 10 && u.rewards_2026 >= 1.5 * u.rewards_2025,
    say: () => 'Same you. Character development.',
    stat: (u) => `${times(u)}x the rewards of 2025`,
    more: (u) => `${inr(u.rewards_2026)} in rewards this year`,
    award: (u) => `${times(u)}x the rewards of 2025`,
  },
  { // #9 mood of the year: 20+ merchant payments
    id: 'vibe', name: (u) => MOODS[u.mood].name, art: (u) => `vibe-${u.mood}`, at: 36, glow: '#6A7BFF',
    short: (u) => [MOODS[u.mood].name, 'mood of 2026'],
    hero: (u) => [MOODS[u.mood].name, MOODS[u.mood].line],
    when: (u) => u.merchant_payments >= 20 && !!MOODS[u.mood],
    say: (u) => MOODS[u.mood].line,
    stat: (u) => `Mood of 2026: ${MOODS[u.mood].name}`,
    more: (u) => `From ${num(u.merchant_payments)} payments`,
    award: (u) => `a year of ${MOODS[u.mood].name.toLowerCase()}`,
  },
];

// One user's pack: the cards they qualify for, with the words already filled in.
// No line of copy ends on one word by itself: the last two words are tied with a no-break space, so if the line wraps they go
// down together. His note, 9 Dec: "make sure that the copy never has orphan text, and there should never be one word hanging".
// Two-word lines are left alone (tied, they could not wrap at all).
export const tie = (s) => (typeof s === 'string' && s.trim().split(/\s+/).length > 2 ? s.replace(/\s+(\S+)\s*$/, '\u00A0$1') : s);
if (import.meta.env.DEV) console.assert(tie('Tap one for a closer look.') === 'Tap one for a closer\u00A0look.' && tie('Out of office') === 'Out of\u00A0office' && tie('Hot streak') === 'Hot streak' && tie('') === '', 'tie');

export function deal(user) {
  return TEMPLATES.filter((t) => t.when(user)).map(({ when, name, art, hero, logos, foot, say, stat, more, award, short, ...card }) => ({ ...card, short: short(user), art: art ? art(user) : card.id, hero: hero(user).map(tie), logos: logos ? logos(user) : [], foot: (foot ? foot(user) : [stat(user), more(user)]).map(tie), name: typeof name === 'function' ? name(user) : name, say: tie(say(user)), stat: tie(stat(user)), more: more(user), award: tie(award(user)) })); // every line that is shown is tied (tie, above); `more` is also read apart (the streak's dates), so it is tied only where it is shown, in foot
}

if (import.meta.env.DEV) { // the check: a heavy user gets every card, a light one a thin pack, and no template leaks a blank
  const sizes = Object.values(USERS).map((u) => deal(u).length).join(',');
  const blank = Object.values(USERS).flatMap(deal).some((c) => /undefined|NaN/.test(c.name + c.say + c.stat + c.more + c.award + c.short.join(' ') + c.hero.join(' ') + c.foot.join(' ') + c.logos.map((l) => l.name).join(' ')));
  console.assert(sizes === `${TEMPLATES.length},8,3` && TEMPLATES.length >= 12 && !blank, 'wrap.js deal()', sizes);
}
