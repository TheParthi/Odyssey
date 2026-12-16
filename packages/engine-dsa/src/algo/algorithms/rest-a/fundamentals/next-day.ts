import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly date: string;
}

const header = solveNote(
  'returns the calendar date one day after the given "YYYY-MM-DD" date, in the same format',
  'date',
  'A plain function is enough: the next day depends only on the date and the calendar rules.',
  'Billing cycles, due dates and schedules that step a date forward by one day.',
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function monthLengths(y: number): number[] {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
}

/** The twelve month lengths of the date's year, with the month in focus lit and months already summed settled. */
function calendarPic(date: string, focus: unknown, summed: unknown): Viz {
  const y = Number(date.slice(0, 4));
  const lens = monthLengths(y);
  const f = typeof focus === 'number' ? focus : Number(date.slice(5, 7));
  const k = typeof summed === 'number' ? summed : 0;
  return gridViz([lens.map((x) => S(x))], {
    rowLabels: [`days in ${S(y)}`],
    colLabels: MONTHS,
    tones: [lens.map((_, c) => (c === f - 1 ? ('on' as const) : c < k ? ('done' as const) : ('plain' as const)))],
    current: f >= 1 && f <= 12 ? [0, f - 1] : null,
    depsLabel: 'the month lengths the step reads',
  });
}

export const nextDay = problem<In, string>({
  id: 'next-day',
  title: 'Next Day',
  source: restCredit(1052, 'Next Day', [tufPage('next-day', 'Next Day'), doocs(2758, 'Next Day'), leetcode('next-day', 2758, 'Next Day')]),
  family: 'math',
  catalogueIds: ['t1052'],
  fields: [{ name: 'date', label: 'Date', hint: 'A real date written YYYY-MM-DD, with a year from 1600 to 2400, for example 2024-02-28.' }],
  limits: 'One valid date, years 1600–2400. (The original accepts any date a Date object can hold; this range still crosses the 1700, 1800, 1900 and 2100 non-leap centuries and the 2000 leap century.)',
  parse(raw): Parsed<In> {
    const t = (raw['date'] ?? '').trim();
    if (t === '') return err('date', 'Enter a date written YYYY-MM-DD.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return err('date', `"${t}" is not written YYYY-MM-DD (four-digit year, two-digit month and day).`);
    const y = Number(t.slice(0, 4));
    const m = Number(t.slice(5, 7));
    const d = Number(t.slice(8, 10));
    if (y < 1600 || y > 2400) return err('date', `The year ${S(y)} is outside 1600 to 2400.`);
    if (m < 1 || m > 12) return err('date', `The month ${S(m)} is not between 1 and 12.`);
    const len = monthLengths(y)[m - 1] ?? 31;
    if (d < 1 || d > len) return err('date', `${MONTHS[m - 1] ?? ''} ${S(y)} has days 1 to ${S(len)}; ${S(d)} is not one of them.`);
    return { ok: true, input: { date: t } };
  },
  oracle({ date }) {
    const t = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)) + 1));
    const two = (x: number): string => S(x).padStart(2, '0');
    return `${S(t.getUTCFullYear())}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}`;
  },
  format: (o) => o,
  pic(v, input) {
    return calendarPic(input.date, v['m'], null);
  },
  brute: {
    name: 'Day-of-year round trip',
    idea: 'Turn the date into its day number within the year by adding up the lengths of all earlier months, add one, and roll into the next year past day 365 or 366. Then turn the number back into a month and day by peeling off month lengths one by one.',
    watch: ['y', 'm', 'd', 'leap', 'days', 'k', 'dayOfYear', 'target', 'yearLength', 'month'],
    pic(v, input) {
      return calendarPic(input.date, v['month'] ?? v['m'], v['k']);
    },
    listing: `function solve({ date }) {
  let y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  const d = Number(date.slice(8, 10));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let dayOfYear = d;
  for (let k = 0; k < m - 1; k++) {
    dayOfYear += days[k];
  }
  let target = dayOfYear + 1;
  const yearLength = leap ? 366 : 365;
  if (target > yearLength) {
    y++;
    target = 1;
  }
  let month = 1;
  while (target > days[month - 1]) {
    target -= days[month - 1];
    month++;
  }
  return String(y) + '-' + String(month).padStart(2, '0') + '-' + String(target).padStart(2, '0');
}`,
    notes: [
      header,
      N(2, 'Reads the year from the first four characters.', 'The year decides leap years and may grow by one on 31 December.', 'slice(0, 4) cuts out "YYYY"; Number turns it into a number.', 'date.split(\'-\') would give all three parts at once.', 'Pulling fields out of a fixed-width date string.'),
      N(3, 'Reads the month from characters 5 and 6.', 'The month says how many earlier months to add up.', 'slice(5, 7) cuts out "MM"; Number drops a leading zero.', 'parseInt with base 10 gives the same number.', 'Pulling fields out of a fixed-width date string.'),
      N(4, 'Reads the day from characters 8 and 9.', 'The day is the starting point of the day-of-year count.', 'slice(8, 10) cuts out "DD".', 'A regular expression with three groups is another way to read all three.', 'Pulling fields out of a fixed-width date string.'),
      N(5, 'Decides whether the year is a leap year.', 'February has 29 days and the year 366 in a leap year.', 'Divisible by 4 but not by 100, or divisible by 400: 2000 is leap, 1900 is not.', 'Checking only y % 4 === 0 gets 1900 and 2100 wrong.', 'The Gregorian leap-year rule.'),
      N(6, 'Lists the twelve month lengths of this year.', 'Both conversions, to and from a day number, read these lengths.', 'An array of 12 numbers; February\'s entry depends on leap.', 'A function returning one month\'s length would avoid the array.', 'A lookup table for calendar arithmetic.'),
      N(7, 'Starts the day-of-year at the day of the month.', 'The full months before this one are added next.', 'dayOfYear = d; 1 January is day 1.', 'Starting at 0 and adding d after the loop is the same.', 'Starting an accumulator with the known part.'),
      N(8, 'Walks over every month before the given one.', 'Each full earlier month moves the date that many days further into the year.', 'k runs from 0 (January) to m - 2, so month m itself is not added.', 'A table of running totals per month would skip the loop.', 'Summing a prefix of a table.'),
      N(9, 'Adds the length of month k to the day-of-year.', 'All of month k lies before the given date.', 'days[k] is month k + 1\'s length, because the array starts at 0.', 'Using a prefix-sum table would replace the additions with one lookup.', 'Accumulating a prefix sum.'),
      N(11, 'Moves one day forward: target is the next day\'s number.', 'The question is about the following day.', 'target = dayOfYear + 1.', 'Adding one at the very end would need the overflow logic anyway.', 'Doing the arithmetic in a single counted unit.'),
      N(12, 'Works out how many days this year has.', 'A target past the last day belongs to the next year.', '366 in a leap year, else 365.', 'Summing the days array gives the same number.', 'Knowing the size of the range being counted in.'),
      N(13, 'Checks whether the next day falls past the end of the year.', 'Only 31 December rolls over into a new year.', 'target > yearLength happens exactly when the date was the last day.', 'Testing m === 12 && d === 31 says the same thing directly.', 'Detecting overflow of a counter.'),
      N(14, 'Moves to the next year.', 'The day after 31 December is in the following year.', 'y++ adds one to the year.', 'Building the string "YYYY+1-01-01" straight away would also work.', 'Carrying overflow into the next larger unit.'),
      N(15, 'Sets the next day to day 1 of the new year.', '1 January is the first day of every year.', 'target = 1; the loop below will leave month at 1.', 'Subtracting yearLength gives the same 1.', 'Resetting a counter after a carry.'),
      N(17, 'Starts converting back at month 1, January.', 'The day number is peeled month by month until it fits inside one.', 'month is counted from 1 like a calendar month.', 'A binary search over prefix sums is faster but pointless for 12 months.', 'Turning a single count back into units.'),
      N(18, 'Keeps going while the target is past the end of the current month.', 'If the day number is larger than this month, the date lies in a later month.', 'Compares target with days[month - 1], the current month\'s length.', 'A for loop over the months with a break works the same.', 'Peeling off whole units from a count.'),
      N(19, 'Removes the current month\'s days from the target.', 'Those days are used up; what remains counts from the start of the next month.', 'target -= days[month - 1].', 'Keeping a running total and comparing against it is the other way round.', 'Subtracting a whole unit during a conversion.'),
      N(20, 'Steps to the next month.', 'The remaining target is now counted from that month\'s first day.', 'month++ adds one.', 'Nothing simpler moves to the next month.', 'Advancing the unit counter.'),
      N(22, 'Returns the next day as "YYYY-MM-DD".', 'The answer must use the same format as the input.', 'padStart(2, \'0\') writes 3 as "03"; the parts are joined with dashes.', 'A template string gives the same text.', 'Formatting a date with fixed-width fields.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most 11 months are added and at most 11 peeled off, so the work is bounded by a constant; only a 12-entry table is stored.' },
  },
  optimal: {
    name: 'Add one, then carry',
    idea: 'Add one to the day like the units digit of a counter. If it passes the length of the month, it carries: day becomes 1 and the month goes up. If the month passes December, that carries too: month becomes 1 and the year goes up.',
    watch: ['y', 'm', 'd', 'leap', 'days'],
    listing: `function solve({ date }) {
  let y = Number(date.slice(0, 4));
  let m = Number(date.slice(5, 7));
  let d = Number(date.slice(8, 10));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  d++;
  if (d > days[m - 1]) {
    d = 1;
    m++;
  }
  if (m > 12) {
    m = 1;
    y++;
  }
  return String(y) + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}`,
    notes: [
      header,
      N(2, 'Reads the year from the first four characters.', 'It changes only when the date is 31 December.', 'slice(0, 4) cuts out "YYYY"; Number turns it into a number.', 'date.split(\'-\').map(Number) reads all three parts in one line.', 'Pulling fields out of a fixed-width date string.'),
      N(3, 'Reads the month from characters 5 and 6.', 'It changes when the day runs past the end of the month.', 'slice(5, 7) cuts out "MM".', 'parseInt with base 10 gives the same number.', 'Pulling fields out of a fixed-width date string.'),
      N(4, 'Reads the day from characters 8 and 9.', 'The day is the digit that moves first.', 'slice(8, 10) cuts out "DD".', 'A regular expression with three groups is another way.', 'Pulling fields out of a fixed-width date string.'),
      N(5, 'Decides whether the year is a leap year.', 'Only February\'s length depends on it.', 'Divisible by 4 but not by 100, or divisible by 400.', 'Asking the Date object would hide the rule this exercise is about.', 'The Gregorian leap-year rule.'),
      N(6, 'Lists the twelve month lengths of this year.', 'The carry test needs the length of the current month.', 'An array of 12 numbers; index m - 1 is month m.', 'A chain of ifs on the month would work but is longer.', 'A lookup table for calendar arithmetic.'),
      N(7, 'Moves the day one forward.', 'This is the whole point: the next day.', 'd++ adds one to the day number.', 'Checking for the month end first and then adding is equivalent but harder to read.', 'Incrementing the lowest unit of a counter.'),
      N(8, 'Checks whether the day ran past the end of the month.', 'Day 31 of April or day 30 of February does not exist; it must carry.', 'Compares d with days[m - 1], the current month\'s length.', 'Testing d === days[m - 1] before adding is the same idea one step earlier.', 'Detecting overflow of the lowest unit.'),
      N(9, 'Resets the day to 1.', 'The next day after a month\'s last day is the 1st.', 'd = 1 restarts the day count.', 'd -= days[m - 1] also gives 1 here.', 'Resetting a unit after it overflows.'),
      N(10, 'Moves the month one forward.', 'The overflow carries into the month.', 'm++ adds one to the month number.', 'Nothing simpler carries the overflow.', 'Carrying into the next unit.'),
      N(12, 'Checks whether the month ran past December.', 'Only the day after 31 December reaches month 13.', 'm > 12 after the carry above.', 'Nesting this test inside the first if is equivalent, since only that branch can raise m.', 'Detecting overflow of the middle unit.'),
      N(13, 'Resets the month to January.', 'A new year starts in January.', 'm = 1 restarts the month count.', 'm -= 12 gives the same 1.', 'Resetting a unit after it overflows.'),
      N(14, 'Moves the year one forward.', 'The overflow carries into the year.', 'y++ adds one to the year number.', 'Nothing simpler carries it.', 'Carrying into the top unit.'),
      N(16, 'Returns the next day as "YYYY-MM-DD".', 'The answer must use the same format as the input.', 'padStart(2, \'0\') keeps two digits for the month and the day.', 'A template string gives the same text.', 'Formatting a date with fixed-width fields.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed handful of reads, one addition and at most two carries, whatever the date; only a 12-entry table is stored.' },
  },
  teaching: {
    statement: 'Given a real calendar date written as "YYYY-MM-DD", produce the date of the following day in the same format. Use the Gregorian calendar: February has 29 days in a leap year, which is a year divisible by 4, except century years, which are leap only when divisible by 400. (In the original, this is a method added to JavaScript\'s Date objects.)',
    inputFormat: 'date: one valid date written YYYY-MM-DD, such as 2024-02-28.',
    outputFormat: 'The next day, written YYYY-MM-DD, with a two-digit month and day.',
    intuition: 'A date behaves like a counter with three digits of different sizes: the day rolls over after the month\'s length, the month after 12. Adding one day is adding one to the lowest digit and carrying when it overflows.',
    bruteForce: 'Convert the date to a day-of-year number by summing earlier month lengths, add one, handle the year end, then convert back by peeling off month lengths. Still constant time, but two loops and two conversions.',
    optimal: 'Add one to the day and carry into the month and then the year when they overflow. Constant time, no loops.',
    edgeCases: ['31 December → 1 January of the next year.', '28 February in a leap year → 29 February.', '28 February in 1900 or 2100 → 1 March, because those century years are not leap years.', '29 February 2000 → 1 March: 2000 is a leap year because it is divisible by 400.', 'The last day of a 30-day month, such as 30 April → 1 May.'],
    mistakes: ['Treating every year divisible by 4 as a leap year (1900 and 2100 are not).', 'Forgetting to pad: writing 2024-3-1 instead of 2024-03-01.', 'Using local-time Date arithmetic and getting the wrong day across a daylight-saving change or time zone.'],
    hints: ['Think of the date as an odometer: which part changes first, and when does it carry?', 'What extra information do you need to know the length of February?'],
    interview: 'In JavaScript the expected short answer creates a Date, adds one to its day and formats it; mention doing it in UTC to avoid time-zone shifts. Be ready to implement the calendar rules by hand, including the century exception to leap years.',
  },
  examples: [
    { name: 'Ordinary day', raw: { date: '2024-05-14' }, why: 'Nothing overflows: the answer is simply 2024-05-15.' },
    { name: 'Year end', raw: { date: '1999-12-31' }, why: 'Both the day and the month overflow, so the year carries: 2000-01-01.' },
    { name: 'Leap February', raw: { date: '2024-02-28' }, why: '2024 is a leap year, so 28 February is followed by 2024-02-29.' },
    { name: 'Century that is not leap', raw: { date: '1900-02-28' }, why: '1900 is divisible by 100 but not by 400, so February has 28 days: 1900-03-01.' },
    { name: 'End of a 30-day month', raw: { date: '2023-04-30' }, why: 'April has 30 days, so the month carries: 2023-05-01.' },
  ],
  generate(rand) {
    const y = rand() < 0.3 ? [1700, 1800, 1900, 2000, 2100, 2400][randInt(rand, 0, 5)] ?? 2000 : randInt(rand, 1600, 2400);
    const m = randInt(rand, 1, 12);
    const len = monthLengths(y)[m - 1] ?? 28;
    const d = rand() < 0.5 ? len : randInt(rand, 1, len);
    const two = (x: number): string => S(x).padStart(2, '0');
    return { date: `${S(y)}-${two(m)}-${two(d)}` };
  },
});
