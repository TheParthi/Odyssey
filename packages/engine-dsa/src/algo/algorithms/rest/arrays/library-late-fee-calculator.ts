import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly daysLate: number[];
}

const header = solveNote(
  'returns the total late fee for all the returned books',
  'daysLate',
  'A plain function is enough: the delays are only read and one total comes back.',
  'Tiered charges: fines, shipping bands or overtime rates that depend on a range.',
);

export const libraryLateFeeCalculator = problem<In, number>({
  id: 'library-late-fee-calculator',
  title: 'Library Late Fee Calculator',
  source: restCredit(1077, 'Library Late Fee Calculator', [
    tufPage('library-late-fee-calculator', 'Library Late Fee Calculator'),
    page('TakeUForward article: "Library Late Fee Calculator"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/library-late-fee-calculator'),
  ]),
  family: 'array',
  catalogueIds: ['t1077'],
  fields: [{ name: 'daysLate', label: 'Days late per book', hint: 'Whole numbers from 1 to 30, separated by commas. 1 to 8 of them.' }],
  limits: '1–8 books, each 1–30 days late. (The original allows up to 10,000 books, each up to 10,000 days late; small delays keep the day-by-day version readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['daysLate'], 'daysLate', { min: 1, max: 8, lo: 1, hi: 30 });
    if (!a.ok) return a;
    return { ok: true, input: { daysLate: a.input } };
  },
  oracle({ daysLate }) {
    const fee = (d: number): number => (d > 5 ? 3 * d : d > 1 ? 2 * d : 1);
    return daysLate.map(fee).reduce((s, x) => s + x, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const d = v['d'];
    const same = input.daysLate.flatMap((x, k) => (x === d ? [k] : []));
    return arrayViz(input.daysLate, { highlight: same });
  },
  brute: {
    name: 'Charge day by day',
    idea: 'For each book, pick its daily rate from its delay (1 for one day, 2 for 2–5 days, 3 for more than 5), then add that rate once for every late day. It is how a clerk might count by hand; the work grows with the total number of late days instead of the number of books.',
    watch: ['d', 'rate', 'day', 'total'],
    listing: `function solve({ daysLate }) {
  let total = 0;
  for (const d of daysLate) {
    let rate = 3;
    if (d === 1) {
      rate = 1;
    } else if (d <= 5) {
      rate = 2;
    }
    for (let day = 1; day <= d; day++) {
      total += rate;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the total fee at 0.', 'Each book\'s fee is added to it.', 'total grows one rate at a time below.', 'Keeping a per-book fee first and adding it later also works.', 'Accumulating a sum.'),
      N(3, 'Takes each book\'s delay d in turn.', 'Every returned book adds its own fee.', 'A for...of loop reads the delays in order.', 'An index loop works equally well.', 'A pass over a list of records.'),
      N(4, 'Assumes the highest rate, 3 per day, to begin with.', 'Delays over 5 days pay 3 per day; the checks below lower it for shorter delays.', 'rate is reset for every book.', 'Setting the rate in three explicit branches is equally clear.', 'A default value refined by conditions.'),
      N(5, 'Checks whether the book is exactly one day late.', 'A one-day delay has its own flat fee of 1.', 'A strict equality with 1.', 'Testing d < 2 is the same, as delays are at least 1.', 'The first tier of a tiered rule.'),
      N(6, 'Uses a rate of 1 for the single late day.', '1 day times 1 gives the flat fee of 1.', 'rate becomes 1; the loop below adds it once.', 'Adding 1 to total directly would skip the day loop.', 'Choosing a tier\'s rate.'),
      N(7, 'Otherwise checks for a delay of 2 to 5 days.', 'That middle band costs 2 per day.', 'Reached only when d is not 1, so d <= 5 means 2 to 5.', 'Writing d >= 2 && d <= 5 states both ends explicitly.', 'The middle tier of a tiered rule.'),
      N(8, 'Uses a rate of 2 per day.', 'Delays of 2 to 5 days are charged twice their length.', 'rate becomes 2 for this book.', 'Nothing simpler sets the tier\'s rate.', 'Choosing a tier\'s rate.'),
      N(10, 'Counts the late days one by one.', 'This version charges each day separately, like a tally.', 'day runs from 1 to d, so the body runs d times.', 'Multiplying rate by d does the same in one step: the optimal idea.', 'Repeated addition standing in for multiplication.'),
      N(11, 'Adds one day\'s rate to the total.', 'Every late day of this book costs rate.', 'total grows by rate on each pass.', 'Adding rate * d once would save d - 1 additions.', 'Accumulating a sum.'),
      N(14, 'Returns the total fee for all books.', 'Every book and every late day has been charged.', 'total holds the sum of all the books\' fees.', 'Returning each book\'s fee would be a list, not the asked total.', 'The end of an accumulating pass.'),
    ],
    complexity: { time: 'O(n + D)', space: 'O(1)', reason: 'Each of the n books is visited once and each of the D late days in total adds one rate; only the total and the rate are kept.' },
  },
  optimal: {
    name: 'Multiply once per book',
    idea: 'Decide the book\'s tier and compute its whole fee in one step: 1 for one day, 2 × days for 2–5 days, 3 × days beyond that. One step per book, O(n) in all. For small delays the gain over day-by-day counting is small; for delays near 10,000 it is large.',
    watch: ['d', 'total'],
    listing: `function solve({ daysLate }) {
  let total = 0;
  for (const d of daysLate) {
    if (d === 1) {
      total += 1;
    } else if (d <= 5) {
      total += 2 * d;
    } else {
      total += 3 * d;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the total fee at 0.', 'Each book\'s fee is added to it.', 'total grows once per book below.', 'A reduce call over the delays gives the same total.', 'Accumulating a sum.'),
      N(3, 'Takes each book\'s delay d in turn.', 'Every returned book adds its own fee.', 'A for...of loop reads the delays in order.', 'An index loop works equally well.', 'A pass over a list of records.'),
      N(4, 'Checks whether the book is exactly one day late.', 'A one-day delay has a flat fee of 1.', 'A strict equality with 1.', 'Testing d < 2 is the same, as delays are at least 1.', 'The first tier of a tiered rule.'),
      N(5, 'Adds the flat fee of 1.', 'One late day costs exactly 1.', 'total grows by 1.', 'Writing total += 1 * d would be the same here, as d is 1.', 'Charging a flat fee.'),
      N(6, 'Otherwise checks for a delay of 2 to 5 days.', 'That middle band costs 2 per day.', 'Reached only when d is not 1, so d <= 5 means 2 to 5.', 'Writing d >= 2 && d <= 5 states both ends explicitly.', 'The middle tier of a tiered rule.'),
      N(7, 'Adds twice the delay.', 'Delays of 2 to 5 days cost 2 per day.', 'One multiplication instead of d additions.', 'A loop adding 2 d times is the slower brute force.', 'Charging a per-day rate in one step.'),
      N(9, 'Adds three times the delay.', 'Delays over 5 days cost 3 per day.', 'Reached when neither tier above matched.', 'A lookup table of rates would help if there were many tiers.', 'Charging the top tier in one step.'),
      N(12, 'Returns the total fee for all books.', 'Every book has been charged once.', 'total holds the sum of all the books\' fees.', 'Rounding is not needed: every fee is a whole number.', 'The end of an accumulating pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One constant-time fee calculation per book over n books; only the running total is kept.' },
  },
  teaching: {
    statement: 'A library charges a fee for every book returned late. A book 1 day late costs 1. A book 2 to 5 days late costs 2 for each day. A book more than 5 days late costs 3 for each day. Given how many days late each returned book was, return the total fee.',
    inputFormat: 'daysLate: a list of positive whole numbers, one per returned book.',
    outputFormat: 'One number: the total fee.',
    intuition: 'Each book\'s fee depends only on its own delay: find its band, multiply, and add it to the total.',
    bruteForce: 'For each book, add its daily rate once per late day: O(n + total late days) time, O(1) memory.',
    optimal: 'Compute each book\'s fee with one multiplication: O(n) time, O(1) memory.',
    edgeCases: ['A single book → its own fee is the answer.', 'Exactly 5 days is still the middle band (2 per day = 10); 6 days jumps to 3 per day (18).', 'Exactly 1 day costs 1, not 2.', 'With 10,000 books of 10,000 days the total reaches 3 × 10^8, which still fits in a 32-bit int.'],
    mistakes: ['Putting the 5-day boundary in the wrong band (using < 5 instead of <= 5).', 'Charging tiers progressively (first days at a lower rate) when the rule applies one rate to all days of a book.'],
    hints: ['Does one book\'s fee depend on any other book?', 'Which band does a delay of exactly 5 days fall into?'],
    interview: 'Restate the bands with their exact boundaries, ask whether rates apply to all days or only to the days inside each band, then give the O(n) pass and test the boundaries 1, 5 and 6.',
  },
  examples: [
    { name: 'One book in each band', raw: { daysLate: '3, 7, 1' }, why: '3 days → 6, 7 days → 21, 1 day → 1: total 28.' },
    { name: 'Band boundary', raw: { daysLate: '5, 6' }, why: '5 days is still 2 per day (10), 6 days is 3 per day (18): total 28.' },
    { name: 'Single book, one day', raw: { daysLate: '1' }, why: 'The smallest case: a flat fee of 1.' },
    { name: 'Long delay', raw: { daysLate: '2, 2, 30' }, why: '4 + 4 + 90 = 98: the long delay dominates.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 7 : 30;
    return { daysLate: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
