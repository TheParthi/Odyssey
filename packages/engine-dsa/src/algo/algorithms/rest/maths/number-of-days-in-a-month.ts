import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly year: number;
  readonly month: number;
}

const header = solveNote(
  'returns how many days the given month of the given year has in the Gregorian calendar',
  'year and month',
  'A plain function: the answer depends only on two small numbers.',
  'Date pickers, billing periods, calendars and any code that steps through dates.',
);

export const numberOfDaysInAMonth = problem<In, number>({
  id: 'number-of-days-in-a-month',
  title: 'Number of Days in a Month',
  source: restCredit(585, 'Number of Days in a Month', [
    tufPage('number-of-days-in-a-month', 'Number of Days in a Month'),
    doocs(1118, 'Number of Days in a Month'),
    leetcode('number-of-days-in-a-month', 1118, 'Number of Days in a Month'),
  ]),
  family: 'math',
  catalogueIds: ['t0585'],
  fields: [
    { name: 'year', label: 'Year', hint: 'A whole number from 1583 to 2100, for example 2024.' },
    { name: 'month', label: 'Month', hint: 'A whole number from 1 (January) to 12 (December).' },
  ],
  limits: '1583 ≤ year ≤ 2100 and 1 ≤ month ≤ 12, the same as the original (the Gregorian calendar is in use for all those years).',
  parse(raw): Parsed<In> {
    const y = intValue(raw['year'], 'year', 1583, 2100);
    if (!y.ok) return y;
    const m = intValue(raw['month'], 'month', 1, 12);
    if (!m.ok) return m;
    return { ok: true, input: { year: y.input, month: m.input } };
  },
  oracle({ year, month }) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  },
  format: (o) => S(o),
  pic(v, input) {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const at = typeof v['m'] === 'number' && v['m'] >= 1 && v['m'] <= 12 ? v['m'] : input.month;
    const rows = [
      { label: 'year', text: S(input.year), hot: [] as number[], done: [] as number[] },
      { label: 'month', text: names[at - 1] ?? '', hot: [] as number[], done: [] as number[] },
    ];
    if (typeof v['days'] === 'number') rows.push({ label: 'days', text: S(v['days']), hot: [], done: [] });
    if (typeof v['leap'] === 'boolean') rows.push({ label: 'leap', text: S(v['leap']), hot: [], done: [] });
    return textViz(rows, 'the year, the month being looked at, its length and whether the year is a leap year');
  },
  brute: {
    name: 'Walk the months, then test leap rules one by one',
    idea: 'Walk the "knuckle" rhythm from January: month lengths alternate 31, 30, 31, … and the rhythm restarts at 31 in August. Stepping month by month up to the asked month gives its length. If it is February, check the three leap-year rules in turn (divisible by 4 → leap, by 100 → not, by 400 → leap again).',
    watch: ['m', 'days', 'leap'],
    listing: `function solve({ year, month }) {
  let days = 31;
  let m = 1;
  for (m = 2; m <= month; m++) {
    if (m === 8) {
      days = 31;
    } else {
      days = days === 31 ? 30 : 31;
    }
  }
  if (month !== 2) {
    return days;
  }
  let leap = false;
  if (year % 4 === 0) {
    leap = true;
  }
  if (year % 100 === 0) {
    leap = false;
  }
  if (year % 400 === 0) {
    leap = true;
  }
  return leap ? 29 : 28;
}`,
    notes: [
      header,
      N(2, 'Starts with January\'s length, 31 days.', 'The walk begins in January and updates the length month by month.', 'A let that changes as the walk moves on.', 'A table of twelve lengths skips the walk entirely.', 'Simulating a repeating pattern from its start.'),
      N(3, 'Declares m, the month the walk has reached.', 'Declared before the loop so each step can show it.', 'It starts at 1 (January) and the loop moves it on.', 'A let inside the for header works the same.', 'Loop counters shown in a step-by-step trace.'),
      N(4, 'Steps from February up to the asked month.', 'Each step works out the next month\'s length from the one before.', 'm runs from 2 to month; January needs no step.', 'Looking the month up directly takes one step instead of up to eleven.', 'Walking a sequence to the item you need.'),
      N(5, 'Checks whether the walk has reached August.', 'July and August both have 31 days, so the alternation restarts there.', 'A single comparison with 8.', 'Two knuckle runs (Jan–Jul, Aug–Dec) could be separate loops.', 'Handling the one break in a repeating pattern.'),
      N(6, 'Sets August to 31 days.', 'August repeats July\'s 31 instead of alternating.', 'A plain assignment.', 'Nothing simpler expresses the break in the rhythm.', 'Restarting a pattern.'),
      N(8, 'Flips the length between 31 and 30.', 'Outside the August restart, month lengths alternate.', 'A conditional expression picks the other value.', 'Computing it from m being odd or even works but needs the August shift.', 'Alternating between two values.'),
      N(11, 'Checks whether the asked month is not February.', 'Only February depends on the year; every other month is fixed.', 'A single comparison with 2.', 'Checking the leap year first would do needless work for other months.', 'Handling the common case first.'),
      N(12, 'Returns the walked length for a month other than February.', 'Its length does not depend on the year.', 'days holds the value the walk reached.', 'Nothing else is needed.', 'Early return for the fixed case.'),
      N(14, 'Starts by assuming the year is not a leap year.', 'Three rules below can switch the answer, each overriding the one before.', 'A boolean that later rules overwrite.', 'One combined condition does the same in a single line.', 'Applying a chain of rules where later ones win.'),
      N(15, 'Checks whether the year divides by 4.', 'The basic rule: every fourth year is a leap year.', 'year % 4 === 0 means no remainder.', '(year & 3) === 0 tests the same with bits.', 'The first leap-year rule.'),
      N(16, 'Marks the year as a leap year.', 'Divisible by 4 makes it a leap year unless a later rule says otherwise.', 'A plain assignment.', 'Nothing simpler records the rule.', 'Recording the result of a rule.'),
      N(18, 'Checks whether the year divides by 100.', 'Century years are not leap years, an exception to the first rule.', 'year % 100 === 0.', 'Folding this into one expression with && is the optimal version.', 'The century exception.'),
      N(19, 'Marks the year as not a leap year.', 'A century year overrides the every-fourth-year rule.', 'A plain assignment.', 'Nothing simpler records the exception.', 'Recording an exception.'),
      N(21, 'Checks whether the year divides by 400.', 'Every fourth century is a leap year again, an exception to the exception.', 'year % 400 === 0.', 'Testing 400 first would let it return immediately.', 'The 400-year exception.'),
      N(22, 'Marks the year as a leap year again.', 'Years such as 1600 and 2000 are leap years.', 'A plain assignment.', 'Nothing simpler records the rule.', 'Recording an exception to an exception.'),
      N(24, 'Returns 29 for a leap-year February, 28 otherwise.', 'That is the only month whose length depends on the year.', 'A conditional expression on leap.', 'Adding leap (as 0 or 1) to 28 works too.', 'Choosing between two results.'),
    ],
    complexity: { time: 'O(m)', space: 'O(1)', reason: 'The walk takes one step per month up to the asked month m (at most 11 steps), then three remainder tests; only two numbers and a flag are kept.' },
  },
  optimal: {
    name: 'Table lookup plus one leap-year expression',
    idea: 'Store the twelve month lengths of a common year in a table and read the asked month directly. The only exception is February in a leap year, and the leap rule fits one expression: divisible by 4 and not by 100, or divisible by 400.',
    watch: ['lengths', 'leap'],
    listing: `function solve({ year, month }) {
  const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  if (month === 2 && leap) {
    return 29;
  }
  return lengths[month - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the length of every month of a common year.', 'Eleven months never change, so reading the answer is one step.', 'Index 0 is January, so month - 1 is the index.', 'Walking the knuckle pattern computes the same values one by one.', 'Replacing a computation with a constant table.'),
      N(3, 'Decides whether the year is a leap year in one expression.', 'February\'s length is the only thing that depends on the year.', 'Divisible by 4 but not by 100, or divisible by 400.', 'Three separate if statements apply the same rules in sequence.', 'The Gregorian leap-year rule.'),
      N(4, 'Checks for February in a leap year.', 'That is the single case the table does not cover.', 'Both conditions must hold; && stops at the first false one.', 'A second table for leap years works but repeats eleven values.', 'Handling the one exception to a lookup.'),
      N(5, 'Returns 29 for a leap-year February.', 'A leap year adds one day to February.', 'A constant return.', 'lengths[1] + 1 gives the same value less directly.', 'Returning the exception\'s value.'),
      N(7, 'Returns the month\'s length from the table.', 'Every other case is fixed.', 'lengths[month - 1] turns the 1-based month into a 0-based index.', 'Indexing with month and a dummy first entry also works.', 'Direct table lookup.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One fixed-size table of 12 entries, one leap test and one lookup, whatever the input.' },
  },
  teaching: {
    statement: 'Given a year and a month number (1 for January up to 12 for December), return how many days that month has in the Gregorian calendar. February has 29 days in a leap year and 28 otherwise; a year is a leap year when it divides by 4, except century years, which are leap years only when they divide by 400.',
    inputFormat: 'year: a whole number from 1583 to 2100. month: a whole number from 1 to 12.',
    outputFormat: 'One number: 28, 29, 30 or 31, the length of that month.',
    intuition: 'Only February ever changes, and only because of the leap-year rule. So store the fixed lengths once, and work out the leap year only when February is asked for.',
    bruteForce: 'Walk the months from January with the 31/30 alternation (restarting in August), then apply the three leap rules one after another: O(m) steps.',
    optimal: 'A twelve-entry table plus one leap-year expression: O(1).',
    edgeCases: ['A century year that is not a leap year, such as 2100: February has 28 days.', 'A century year divisible by 400, such as 1600: February has 29 days.', 'December, the last month of the walk: 31 days.', 'An ordinary leap year such as 2028: February has 29 days.'],
    mistakes: ['Treating every year divisible by 4 as a leap year, which gets 1700, 1800, 1900 and 2100 wrong.', 'Forgetting that July and August both have 31 days.', 'Indexing the table with month instead of month - 1.'],
    hints: ['Which months can ever change length from one year to the next?', 'Write the leap-year rule as one boolean expression: what must hold, and what is the exception to the exception?'],
    interview: 'State the Gregorian leap rule precisely and use a lookup table. Mention that real code should call the platform\'s date library, and that the rule only applies from 1582 onwards, which is why the range starts at 1583.',
  },
  examples: [
    { name: 'Century year, not leap', raw: { year: '2100', month: '2' }, why: '2100 divides by 4 and by 100 but not by 400, so February has 28 days.' },
    { name: 'Divisible by 400', raw: { year: '1600', month: '2' }, why: '1600 divides by 400, so it is a leap year after all: 29 days.' },
    { name: 'Ordinary leap year', raw: { year: '2028', month: '2' }, why: '2028 divides by 4 and is not a century year: 29 days.' },
    { name: 'A 30-day month', raw: { year: '1983', month: '9' }, why: 'September has 30 days whatever the year; the walk passes the August restart on the way.' },
    { name: 'December', raw: { year: '2011', month: '12' }, why: 'The longest walk: December has 31 days.' },
  ],
  generate(rand) {
    const r = rand();
    const year = r < 0.2 ? randInt(rand, 16, 21) * 100 : randInt(rand, 1583, 2100);
    const month = rand() < 0.4 ? 2 : randInt(rand, 1, 12);
    return { year: S(year), month: S(month) };
  },
});
