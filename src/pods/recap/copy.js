// Insight copy for the card pack and the two passbooks only.
// Based on slice-wrapped-2026-insights 1 (1).pdf, 9 Dec 2026.
// Each mode is written as one heading and one subtext, with no sentence stops or commas.
// Names and figures come from the user's record; no customer facts are baked into the artwork.
export const number = (value) => value.toLocaleString('en-IN', { useGrouping: false });
export const money = (value) => `₹${number(value)}`;
export const growth = (u) => Math.round(((u.rewards_2026 - u.rewards_2025) / u.rewards_2025) * 100);
export const milestone = (u) => [5000, 2500, 2000, 1500, 1000, 500, 250, 100].find((n) => u.payments >= n);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const date = (iso, short = false) => {
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${short ? MONTHS[month - 1].slice(0, 3) : MONTHS[month - 1]}`;
};
export const MOODS = {
  out_of_office: { name: 'Out of office', line: 'Your auto-reply earned its keep' },
  add_to_cart: { name: 'Add to cart', line: 'Your cart rarely caught a break' },
  ordering_in: { name: 'Ordering in', line: 'Your kitchen had a quiet year' },
  build_mode: { name: 'Build mode', line: 'Your AI tools were on speed dial' },
};
const pair = (heading, subtext) => ({ heading, subtext });
const frequency = (orders) => orders > 334
  ? `About ${Math.round(orders / 334)} orders a day`
  : Math.round(334 / orders) === 1 ? 'An order almost every day' : `An order every ${Math.round(334 / orders)} days`;

const COPY = {
  busy: (u) => ({
    quirk: pair('Your thumb deserves a raise', `${number(u.payments)} payments across ${u.payment_days} days`),
    stat: pair(`${number(u.payments)} payments this year`, `Your thumb clocked in on ${u.payment_days} days`),
  }),
  milestone: (u) => ({
    quirk: pair('This one deserves a frame', `Your ${number(milestone(u))}th payment landed on ${date(u.milestone_date)}`),
    stat: pair(`Your ${number(milestone(u))}th payment`, `A milestone moment on ${date(u.milestone_date)}`),
  }),
  regular: (u) => ({
    quirk: pair(`${u.top_brand} owes you a fan badge`, `${number(u.top_brand_visits)} visits put you in their top ${u.top_brand_percentile}% on slice`),
    stat: pair(`Top ${u.top_brand_percentile}% at ${u.top_brand}`, `${number(u.top_brand_visits)} visits made you one of their biggest fans on slice`),
  }),
  quick: (u) => ({
    quirk: pair('Something was always missing', `${number(u.quick_orders)} orders from ${u.quick_app} this year`),
    stat: pair(`${number(u.quick_orders)} ${u.quick_app} orders`, frequency(u.quick_orders)),
  }),
  bestie: (u) => ({
    quirk: pair(`${u.top_person} was your financial bestie`, `You paid them ${u.top_person_payments} times and they paid you ${u.top_person_paid_back} times`),
    stat: pair(`${number(u.top_person_payments)} payments to ${u.top_person}`, `${u.top_person_paid_back} payments back from your number one person`),
  }),
  streak: (u) => ({
    quirk: pair('You kept the streak alive', `${u.longest_streak_days} days of payments from ${date(u.longest_streak_from, true)} to ${date(u.longest_streak_to, true)}`),
    stat: pair(`${u.longest_streak_days} days in a row`, `Your longest payment streak ran from ${date(u.longest_streak_from, true)} to ${date(u.longest_streak_to, true)}`),
  }),
  interest: (u) => ({
    quirk: pair('Your money kept busy', u.interest_covers_units >= 3
      ? `${money(u.interest_earned)} in interest could cover ${u.interest_covers_units} ${u.interest_covers_what}`
      : `${money(u.interest_earned)} in interest earned this year`),
    stat: pair(`${money(u.interest_earned)} earned in interest`, u.interest_covers_units >= 3
      ? `Enough for ${u.interest_covers_units} of your ${u.interest_covers_what}`
      : 'Your money earned this while you got on with your year'),
  }),
  catch: (u) => ({
    quirk: pair('Full price missed you', `${u.sparks_paid} sparks brought ${money(u.sparks_cashback)} back`),
    stat: pair(`${money(u.sparks_cashback)} back from sparks`, `${u.sparks_paid} catches with ${u.sparks_best_brand} as your best one`),
  }),
  lucky: (u) => ({
    quirk: pair(`${date(u.fire_best_day)} was your lucky day`, `Your biggest fire win landed ${number(u.fire_best_win)} monies`),
    stat: pair(`${number(u.fire_best_win)} monies in one go`, `Your biggest fire win was on ${date(u.fire_best_day)}`),
  }),
  slab: (u) => ({
    quirk: pair('A raise with no appraisal', `You moved from the ${u.monies_slab_from}% slab to the ${u.monies_slab_to}% slab`),
    stat: pair(`You reached the ${u.monies_slab_to}% slab`, `${number(u.monies_earned)} monies earned along the way`),
  }),
  glowup: (u) => ({
    quirk: pair('Same you with bigger rewards', `Your rewards grew ${growth(u)}% compared with 2025`),
    stat: pair(`${growth(u)}% more rewards`, `${money(u.rewards_2026)} this year compared with ${money(u.rewards_2025)} in 2025`),
  }),
  vibe: (u) => ({
    quirk: pair(MOODS[u.mood].line, `${MOODS[u.mood].name} was your mood for 2026`),
    stat: pair(MOODS[u.mood].name, MOODS[u.mood].line),
  }),
};
export const insightCopy = (id, user) => COPY[id](user);
export const copyFor = (card, lead = 'quirk') => card.copy[lead === 'stat' ? 'stat' : 'quirk'];
// The vertical passbook summary's line (his frames, 9 Dec, wrapped file 167:6621 and 167:6929): how long the person has been with
// slice, and a wink at when they came. The Ghibli line is his, for someone here since before that trend (late March 2025, about
// 615 days before the wrap's 30 November cut); the other two are stand-ins in the same voice until the PM writes them.
export const togetherCopy = (u) => pair(
  `We’ve spent ${u.days_together.toLocaleString('en-IN')} days together`,
  u.days_together >= 615 ? 'You were here before everyone turned their photos into Ghibli art' : u.days_together >= 365 ? 'Long enough to have a usual' : 'New here and already off to a good start',
);
// The card pack's opening words ('Words in card'), over the sealed box: hello by name, and how long they have been with slice.
// His note, 10 Dec: "It should say something like "Hey" and the name. The subtitle shouldn't be "Here's your 2026 recap." It
// should be something more insightful, like "It's been a while with us" or "Your time with Slice: it's been a year. Wow, didn't
// even notice."" Whole years, or whole months under a year; it does not repeat the summary card's days.
export const helloCopy = (u) => {
  const d = u.days_together; const years = Math.floor(d / 365); const months = Math.max(1, Math.floor(d / 30.4));
  return pair(`Hey ${u.first_name}`, d >= 730 ? `It’s been ${years} years with slice. Wow, didn’t even notice`
    : d >= 365 ? 'It’s been a year with slice. Wow, didn’t even notice'
      : `It’s been ${months === 1 ? 'a month' : `${months} months`} with slice. Feels like we go way back`);
};
if (import.meta.env.DEV) { const s = (d) => helloCopy({ first_name: 'A', days_together: d }).subtext; console.assert(helloCopy({ first_name: 'A', days_together: 1 }).heading === 'Hey A' && s(1240).startsWith('It’s been 3 years') && s(730).startsWith('It’s been 2 years') && s(486).startsWith('It’s been a year') && s(112).startsWith('It’s been 3 months') && s(10).startsWith('It’s been a month'), 'helloCopy'); }
