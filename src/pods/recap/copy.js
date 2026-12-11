// Insight copy for the card pack and the two passbooks only.
// Based on slice-wrapped-2026-insights 1 (1).pdf, 9 Dec 2026.
// Each mode is written as one heading and one subtext. The card pack's lines (quirk) are his updated copy of 10 Dec, punctuation and all.
// Names and figures come from the user's record; no customer facts are baked into the artwork.
export const number = (value) => value.toLocaleString('en-IN'); // Indian grouping: ₹6,940, 1,00,000 (his note, 10 Dec: "Commas need to be added in numbers")
export const money = (value) => `₹${number(value)}`;
export const growth = (u) => Math.round(((u.rewards_2026 - u.rewards_2025) / u.rewards_2025) * 100);
export const milestone = (u) => u.milestone_n || [5000, 2500, 2000, 1500, 1000, 500, 250, 100].find((n) => u.payments >= n);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const date = (iso, short = false) => {
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${short ? (month === 9 ? 'Sept' : MONTHS[month - 1].slice(0, 3)) : MONTHS[month - 1]}`;
};
export const MOODS = {
  out_of_office: { name: 'Out of office', line: 'Your auto-reply earned its keep' },
  add_to_cart: { name: 'Add to cart', line: 'Your cart rarely caught a break' },
  ordering_in: { name: 'Ordering in', line: 'Your kitchen had a quiet year' },
  build_mode: { name: 'Build mode', line: 'Your AI tools were on speed dial' },
};
const pair = (heading, subtext) => ({ heading, subtext });
const every = (n) => Math.round(343 / n); // 1 Jan to 9 Dec, the grids' days (Satvik, 11 Dec)
const frequency = (orders) => orders > 334
  ? `About ${Math.round(orders / 334)} orders a day`
  : Math.round(334 / orders) === 1 ? 'An order almost every day' : `An order every ${Math.round(334 / orders)} days`;

const COPY = {
  busy: (u) => ({
    quirk: pair(`You made ${number(u.payments)} payments this year`, u.payments > 400 ? `That’s one payment every ${Math.round((334 * 24) / u.payments)} hours` : u.payments >= 365 ? 'That’s one payment every day!' : `That’s one every ${Math.round(365 / u.payments)} days`),
    stat: pair(`${number(u.payments)} payments this year`, `Your thumb clocked in on ${u.payment_days} days`),
  }),
  milestone: (u) => ({
    quirk: pair(`Welcome to the ${number(milestone(u))} Club`, `Your ${number(milestone(u))}th payment on slice landed on ${date(u.milestone_date, true)}`),
    stat: pair(`Your ${number(milestone(u))}th payment`, `A milestone moment on ${date(u.milestone_date)}`),
  }),
  regular: (u) => (u.top_brand_percentile ? { // with the top fan badge
    quirk: pair(`At this point, ${u.top_brands[0]} owes you equity!`, `You paid them ${number(u.top_brand_visits)} times, top ${u.top_brand_percentile}% of their fans on slice`),
    stat: pair(`Top ${u.top_brand_percentile}% at ${u.top_brands[0]}`, `${number(u.top_brand_visits)} visits made you one of their biggest fans on slice`),
  } : { // without it: their top 3
    quirk: pair('Your top 3 of 2026', `${u.top_brands[0]}, ${u.top_brands[1]} and ${u.top_brands[2]}`),
    stat: pair('Your top 3 of 2026', `${u.top_brands[0]}, ${u.top_brands[1]} and ${u.top_brands[2]}`),
  }),
  quick: (u) => ({
    quirk: pair('Planning ahead was never the plan', `${number(u.quick_orders)} quick commerce orders, one every ${every(u.quick_orders)} days`),
    stat: pair(`${number(u.quick_orders)} quick commerce orders`, frequency(u.quick_orders)),
  }),
  bestie: (u) => ({
    quirk: pair(`${u.top_person} was your #1 bestie this year`, `You paid them ${number(u.top_person_payments)} times`),
    stat: pair(`${number(u.top_person_payments)} payments to ${u.top_person}`, `${u.top_person_paid_back} payments back from your number one person`),
  }),
  streak: (u) => ({
    quirk: pair('You kept the streak alive', `${u.longest_streak_days} days of payments from ${date(u.longest_streak_from, true)} to ${date(u.longest_streak_to, true)}`),
    stat: pair(`${u.longest_streak_days} days in a row`, `Your longest payment streak ran from ${date(u.longest_streak_from, true)} to ${date(u.longest_streak_to, true)}`),
  }),
  interest: (u) => ({
    quirk: pair(u.interest_covers_units >= 3 ? `Your interest paid\u00a0for ${u.interest_covers_units}\u00a0${u.interest_covers_what.replace(' ', '\u00a0')}!` /* breaks as "Your interest / paid for / 14 Swiggy orders!", not with "for 14" alone (his note, 10 Dec) */ : 'Your money kept busy', `You earned ${money(u.interest_earned)} in interest while you slept`),
    stat: pair(`${money(u.interest_earned)} earned in interest`, u.interest_covers_units >= 3
      ? `Enough for ${u.interest_covers_units} of your ${u.interest_covers_what}`
      : 'Your money earned this while you got on with your year'),
  }),
  passport: (u) => ({
    quirk: pair(`You transacted in ${u.cities} cities across ${u.states} states`, `After ${u.home_city}, ${u.top_cities.join(' and ')} saw you most`),
    stat: pair(`${u.cities} cities, ${u.states} states`, u.top_traveller ? `Top traveller: after ${u.home_city}, ${u.top_cities[0]} saw you most` : `After ${u.home_city}, ${u.top_cities[0]} saw you most`),
  }),
  catch: (u) => ({
    quirk: pair('Full price missed you', `${u.sparks_paid} sparks activated with ${money(u.sparks_cashback)} cashback`),
    stat: pair(`${money(u.sparks_cashback)} back from sparks`, `${u.sparks_paid} sparks activated`),
  }),
  lucky: (u) => ({
    quirk: pair(`${date(u.fire_best_day)} was your luckiest day`, `You won ${number(u.fire_best_win)} monies that day`), // the grids give the day's winnings, not one win (11 Dec)
    stat: pair(`${number(u.fire_best_win)} monies in one day`, `Your luckiest fire day was ${date(u.fire_best_day)}`),
  }),
  slab: (u) => ({
    quirk: pair('A raise with no appraisal', `You moved up to the ${u.monies_slab_to}% slab and earned ${number(u.monies_earned)} monies`),
    stat: pair(`You reached the ${u.monies_slab_to}% slab`, `${number(u.monies_earned)} monies earned along the way`),
  }),
  glowup: (u) => ({
    quirk: pair('Same you with bigger rewards', `Your rewards grew ${growth(u)}% compared with 2025`),
    stat: pair(`${growth(u)}% more rewards`, `${money(u.rewards_2026)} this year compared with ${money(u.rewards_2025)} in 2025`),
  }),
  vibe: (u) => ({
    quirk: pair(MOODS[u.mood].line, `${MOODS[u.mood].name} was your mood for 2026, with ${u.mood_note}`),
    stat: pair(MOODS[u.mood].name, MOODS[u.mood].line),
  }),
  // the cards added on 11 Dec, from Satvik's grids
  payslip: (u) => ({
    quirk: pair('Your slice payslip is in', `${money(u.payslip_cash)} back this year, plus ${number(u.payslip_monies)} monies`),
    stat: pair(`${money(u.payslip_cash)} back this year`, `Plus ${number(u.payslip_monies)} monies`),
  }),
  triple: (u) => ({
    quirk: pair(`${number(u.triple_treats)} payments got all three`, 'A fire win, monies and spark cashback, all at once'),
    stat: pair(`${number(u.triple_treats)} triple treats`, 'A fire win, monies and spark cashback on one payment'),
  }),
  food: (u) => ({
    quirk: pair('Your kitchen took the year off', `You ordered food delivery ${number(u.food_orders)} times, mostly from ${u.food_app}`),
    stat: pair(`${number(u.food_orders)} food deliveries`, `Mostly from ${u.food_app}`),
  }),
  dineout: (u) => ({
    quirk: pair(`You ate out ${number(u.dineout_orders)} times this year`, `That’s a meal out every ${every(u.dineout_orders)} days`),
    stat: pair(`${number(u.dineout_orders)} meals out`, `One every ${every(u.dineout_orders)} days`),
  }),
  repeat: (u) => ({
    quirk: pair('You have a usual', `You paid ${money(u.repeat_amount)}, ${u.repeat_times} times, mostly around ${u.repeat_hour}`),
    stat: pair(`${money(u.repeat_amount)}, ${u.repeat_times} times`, `Mostly around ${u.repeat_hour}`),
  }),
  test: (u) => ({
    quirk: pair(`You sent ₹1, ${u.one_rupee_tests} times`, 'Just to check if UPI works'),
    stat: pair(`₹1, ${u.one_rupee_tests} times`, 'Just to check if UPI works'),
  }),
  credited: (u) => ({
    quirk: pair('We know your favourite notification', `Your account was credited ${number(u.credits)} times. ${u.credits_month} had the most`),
    stat: pair(`Credited ${number(u.credits)} times`, `${u.credits_month} had the most`),
  }),
  holders: (u) => ({
    quirk: pair('Your monies have monies', `Top ${u.holders_percentile}% of monies holders on slice, 1 in ${Math.round(100 / u.holders_percentile)}`),
    stat: pair(`Top ${u.holders_percentile}% of monies holders`, `1 in ${Math.round(100 / u.holders_percentile)} on slice`),
  }),
};
export const insightCopy = (id, user) => COPY[id](user);
export const copyFor = (card, lead = 'quirk') => card.copy[lead === 'stat' ? 'stat' : 'quirk'];
// The vertical passbook summary's line (his frames, 9 Dec, wrapped file 167:6621 and 167:6929): how long the person has been with
// slice, and a wink at when they came. The Ghibli line is his, for someone here since before that trend (late March 2025, about
// 615 days before the wrap's 30 November cut); the other two are stand-ins in the same voice until the PM writes them.
export const togetherCopy = (u) => pair(
  `We’ve spent ${u.days_together.toLocaleString('en-IN')} days together`, // the pack's card carries "Thank you" as its name (his note, 10 Dec)
  u.days_together >= 615 ? 'You were here before we became a bank' : u.days_together >= 365 ? 'Long enough to have a usual' : 'New here and already off to a good start',
);
// The card pack's opening words ('Words in card'), over the sealed box: hello by name, and how long they have been with slice.
// His note, 10 Dec: "It should say something like "Hey" and the name. The subtitle shouldn't be "Here's your 2026 recap." It
// should be something more insightful, like "It's been a while with us" or "Your time with Slice: it's been a year. Wow, didn't
// even notice."" Whole years, or whole months under a year; it does not repeat the summary card's days.
// The opening page. No years with slice here: it read as a recap of all of them (his note, 10 Dec: "Lets not add the 3 years with
// slice here bcz it feels like a 3 year recap then"). This year only, the same line for everyone.
// His note, 10 Dec: the line is "2026 dealt you a hand, lets see how you played it".
export const helloCopy = (u) => pair(`Hey ${u.first_name}`, '2026 dealt you a hand, let’s see how you played it');
if (import.meta.env.DEV) console.assert(helloCopy({ first_name: 'A' }).heading === 'Hey A' && !/year[s ]+with/.test(helloCopy({ first_name: 'A' }).subtext), 'helloCopy');
