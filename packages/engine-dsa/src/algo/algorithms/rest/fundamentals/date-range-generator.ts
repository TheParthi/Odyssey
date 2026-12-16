import type { Parsed } from '../../../types.js';
import { type TextRow, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly start: string;
  readonly end: string;
  readonly step: number;
}

const header = solveNote(
  'lists every date the generator would yield, from start to end inclusive, step days apart',
  'start, end (YYYY-MM-DD text) and step (days between yielded dates)',
  'A plain function returns the whole sequence as a list, which is what draining the generator with [...gen] gives.',
  'Calendars, billing cycles, reminders every k days, report dates.',
);

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function monthLength(y: number, m: number): number {
  if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

/** A valid calendar date as [year, month, day], or an error naming the field. */
function readDate(raw: string | undefined, field: string): Parsed<[number, number, number]> {
  const text = (raw ?? '').trim();
  const m = DATE.exec(text);
  if (m === null) return err(field, `Enter a date as YYYY-MM-DD${text === '' ? '' : `; "${text}" is not one`}.`);
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1000) return err(field, 'Use a year from 1000 to 9999.');
  if (mo < 1 || mo > 12) return err(field, `${S(mo)} is not a month; use 01 to 12.`);
  if (d < 1 || d > monthLength(y, mo)) return err(field, `${text} does not exist: that month has ${S(monthLength(y, mo))} days.`);
  return { ok: true, input: [y, mo, d] };
}

/** Days since 1970-01-01 by plain calendar arithmetic (no Date object). */
function dayNumber(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** The calendar date of a day number, as YYYY-MM-DD. */
function dateOf(z0: number): string {
  const z = z0 + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${S(y).padStart(4, '0')}-${S(m).padStart(2, '0')}-${S(d).padStart(2, '0')}`;
}

export const dateRangeGenerator = problem<In, string[]>({
  id: 'date-range-generator',
  title: 'Date Range Generator',
  source: restCredit(869, 'Date Range Generator', [
    page('TakeUForward practice page: "Date Range Generator"', 'https://takeuforward.org/practice/dsa/date-range-generator'),
    doocs(2777, 'Date Range Generator'),
    leetcode('date-range-generator', 2777, 'Date Range Generator'),
  ]),
  family: 'math',
  catalogueIds: ['t0869'],
  fields: [
    { name: 'start', label: 'Start date', hint: 'A date as YYYY-MM-DD, for example 2031-07-14.' },
    { name: 'end', label: 'End date', hint: 'A date as YYYY-MM-DD, not before the start and at most 60 days after it.' },
    { name: 'step', label: 'Step (days)', hint: 'A whole number from 1 to 100: the days between two yielded dates.' },
  ],
  limits: 'Years 1000–9999; end is 0 to 60 days after start; step 1–100. All dates are calendar dates in UTC. (The original allows a gap of up to 1500 days and a step up to 1000.)',
  parse(raw): Parsed<In> {
    const a = readDate(raw['start'], 'start');
    if (!a.ok) return a;
    const b = readDate(raw['end'], 'end');
    if (!b.ok) return b;
    const step = intValue(raw['step'], 'step', 1, 100);
    if (!step.ok) return step;
    const gap = dayNumber(...b.input) - dayNumber(...a.input);
    if (gap < 0) return err('end', 'The end date must not be before the start date.');
    if (gap > 60) return err('end', `The end is ${S(gap)} days after the start; keep it within 60 days.`);
    const fmt = (p: [number, number, number]): string => `${S(p[0])}-${S(p[1]).padStart(2, '0')}-${S(p[2]).padStart(2, '0')}`;
    return { ok: true, input: { start: fmt(a.input), end: fmt(b.input), step: step.input } };
  },
  oracle({ start, end, step }) {
    const part = (s: string): [number, number, number] => [Number(s.slice(0, 4)), Number(s.slice(5, 7)), Number(s.slice(8, 10))];
    const from = dayNumber(...part(start));
    const to = dayNumber(...part(end));
    const out: string[] = [];
    for (let z = from; z <= to; z += step) out.push(dateOf(z));
    return out;
  },
  format: (o) => o.join(', '),
  pic(v) {
    const out = Array.isArray(v['out']) ? (v['out'] as string[]) : [];
    const rows: TextRow[] = out.slice(-5).map((s, k) => ({ label: `yielded #${S(out.length - Math.min(5, out.length) + k + 1)}`, text: s, done: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }));
    if (typeof v['cur'] === 'string') rows.push({ label: 'current', text: v['cur'], hot: [8, 9] });
    if (rows.length === 0) rows.push({ label: 'yielded', text: '(none yet)', off: [] });
    return textViz(rows, 'dates as text');
  },
  brute: {
    name: 'Walk the calendar one day at a time',
    idea: 'Keep year, month and day as numbers and add one day at a time by hand, rolling over at the end of each month and year with the leap-year rule. Count the days walked and yield the date whenever the count is a multiple of step. Every day in the range is visited, even the skipped ones.',
    watch: ['y', 'm', 'd', 'gap', 'cur', 'leap', 'len', 'out'],
    listing: `function solve({ start, end, step }) {
  const out = [];
  let y = Number(start.slice(0, 4));
  let m = Number(start.slice(5, 7));
  let d = Number(start.slice(8, 10));
  let gap = 0;
  let cur = start;
  while (cur <= end) {
    if (gap % step === 0) {
      out.push(cur);
    }
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const len = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    d++;
    if (d > len) {
      d = 1;
      m++;
    }
    if (m > 12) {
      m = 1;
      y++;
    }
    gap++;
    cur = String(y).padStart(4, '0') + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list of yielded dates.', 'Each date the generator would yield is collected here in order.', 'An empty array that grows with push.', 'A real generator would yield each date instead of storing it.', 'Collecting a lazy sequence into a list.'),
      N(3, 'Reads the start year as a number.', 'The calendar is walked with plain numbers, not a Date object.', 'Characters 0–3 of YYYY-MM-DD, converted by Number.', 'Splitting on "-" gives the same three parts.', 'Parsing a fixed-width date string.'),
      N(4, 'Reads the start month, 1 to 12.', 'The month decides how many days pass before it rolls over.', 'Characters 5–6, converted by Number (a leading 0 is fine).', 'parseInt with base 10 would do the same.', 'Parsing a fixed-width date string.'),
      N(5, 'Reads the start day of the month.', 'The walk adds 1 to it each day.', 'Characters 8–9, converted by Number.', 'parseInt with base 10 would do the same.', 'Parsing a fixed-width date string.'),
      N(6, 'Starts the count of days walked at 0.', 'A date is yielded when the count is a multiple of step.', 'gap grows by one per day.', 'A countdown from step to 0 works as well.', 'Sampling every k-th item of a walk.'),
      N(7, 'Starts the current date text at the start date.', 'The loop compares it with end and yields it.', 'cur always holds the date as YYYY-MM-DD.', 'Comparing year, month and day as numbers also works but needs three tests.', 'Keeping a value in the output format.'),
      N(8, 'Keeps walking while the current date is not after the end.', 'The end date is included if the walk lands on it.', 'YYYY-MM-DD text with fixed widths sorts like the dates themselves, so <= on strings is correct.', 'Comparing day numbers would avoid relying on the text format.', 'Looping over a closed range.'),
      N(9, 'Checks whether this day is a multiple of step from the start.', 'Only every step-th day is yielded; the others are just walked past.', 'gap % step is 0 on day 0, step, 2·step, …', 'Jumping step days at once skips this test; that is the optimal method.', 'Sampling every k-th element.'),
      N(10, 'Yields the current date by adding it to the list.', 'It is step days after the previous one (or the start itself).', 'push appends the text cur.', 'A generator would write yield cur here.', 'Emitting an element of a sequence.'),
      N(12, 'Works out whether the current year is a leap year.', 'February has 29 days in a leap year.', 'Divisible by 4 but not by 100, or divisible by 400 (1900 is not leap, 2000 is).', 'Testing new Date(Date.UTC(y, 1, 29)).getUTCDate() === 29 hands the rule to the Date object.', 'The Gregorian leap-year rule.'),
      N(13, 'Looks up how many days the current month has.', 'The day rolls over to 1 after the last day of the month.', 'A table of month lengths indexed by m - 1, with February set by leap.', 'A switch on m would be longer.', 'Month lengths from a lookup table.'),
      N(14, 'Moves to the next day of the month.', 'The walk advances one calendar day at a time.', 'd grows by one; it may now be past the end of the month.', 'Adding a whole step at once would need the roll-over done in a loop.', 'Incrementing a mixed-radix counter (day, month, year).'),
      N(15, 'Checks whether the day ran past the end of the month.', 'Day len + 1 does not exist; it is day 1 of the next month.', 'd is compared with the month length.', 'Using >= would roll over one day too early.', 'Carrying in a mixed-radix counter.'),
      N(16, 'Sets the day back to 1.', 'The new month starts on its first day.', 'A plain assignment.', 'd - len gives 1 as well here.', 'The carry step of a counter.'),
      N(17, 'Moves to the next month.', 'The carry from the day goes into the month.', 'm grows by one; it may now be 13.', 'Taking m % 12 + 1 would fold the year carry in, but hide it.', 'The carry step of a counter.'),
      N(19, 'Checks whether the month ran past December.', 'Month 13 does not exist; it is January of the next year.', 'm is compared with 12.', 'Testing inside the day roll-over block would also work, with deeper nesting.', 'Carrying in a mixed-radix counter.'),
      N(20, 'Sets the month back to January.', 'The new year starts in month 1.', 'A plain assignment.', 'm - 12 gives 1 as well here.', 'The carry step of a counter.'),
      N(21, 'Moves to the next year.', 'The carry from the month goes into the year.', 'y grows by one; the leap test then uses the new year.', 'There is no simpler way to cross New Year.', 'The carry step of a counter.'),
      N(23, 'Counts one more day walked.', 'The yield test uses the distance from the start.', 'gap grows by one.', 'Comparing dates instead of counting would need date subtraction.', 'Tracking the distance from the start.'),
      N(24, 'Writes the new date back as YYYY-MM-DD text.', 'Both the loop test and the output need the text form.', 'padStart adds leading zeros: month 3 becomes "03".', 'Building the text only when yielding would need a numeric loop test instead.', 'Formatting a date with fixed widths.'),
      N(26, 'Returns all yielded dates.', 'The walk passed the end date, so the sequence is complete.', 'out holds the dates in order.', 'A generator would simply finish here.', 'The end of a range walk.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D / step)', reason: 'Every one of the D days between start and end is walked, even the ones that are skipped; the list holds about D / step dates.' },
  },
  optimal: {
    name: 'Jump step days at a time in UTC milliseconds',
    idea: 'Turn both dates into UTC timestamps with Date.UTC, then add step days\' worth of milliseconds per jump and format each timestamp back with toISOString. UTC days are always exactly 86,400,000 ms long, so no time zone or daylight-saving change can shift a date, and the skipped days are never visited.',
    watch: ['dayMs', 't', 'last', 'cur', 'out'],
    listing: `function solve({ start, end, step }) {
  const out = [];
  const dayMs = 24 * 60 * 60 * 1000;
  let t = Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1, Number(start.slice(8, 10)));
  const last = Date.UTC(Number(end.slice(0, 4)), Number(end.slice(5, 7)) - 1, Number(end.slice(8, 10)));
  while (t <= last) {
    const cur = new Date(t).toISOString().slice(0, 10);
    out.push(cur);
    t += step * dayMs;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list of yielded dates.', 'Each date the generator would yield is collected here in order.', 'An empty array that grows with push.', 'A real generator would yield each date instead of storing it.', 'Collecting a lazy sequence into a list.'),
      N(3, 'Computes the length of one day in milliseconds.', 'Timestamps count milliseconds, so a step of k days is k times this.', '24 hours × 60 minutes × 60 seconds × 1000 ms = 86,400,000.', 'Writing 86400000 directly is shorter but hides where it comes from.', 'Converting a calendar unit to a timestamp unit.'),
      N(4, 'Turns the start date into a UTC timestamp t.', 'Arithmetic on one number is simpler than on year, month and day.', 'Date.UTC takes the year, the month counted from 0, and the day; it ignores the machine\'s time zone.', 'new Date(start) also reads YYYY-MM-DD as UTC, but new Date(y, m, d) would use local time and can drift.', 'Moving dates onto a number line.'),
      N(5, 'Turns the end date into a UTC timestamp last.', 'The loop stops once t passes it.', 'The same Date.UTC conversion as for the start.', 'Comparing the text forms would need formatting on every pass.', 'Moving dates onto a number line.'),
      N(6, 'Keeps going while t has not passed the end.', 'The end date is included if a jump lands on it exactly.', 'Both are UTC midnights, so <= compares whole days.', 'Counting the jumps in advance ((last - t) / (step · dayMs)) works too.', 'Looping over a closed range with a stride.'),
      N(7, 'Formats t back into YYYY-MM-DD text.', 'The output is dates in the same format as the input.', 'toISOString prints the UTC date and time; the first 10 characters are the date.', 'getUTCFullYear, getUTCMonth and getUTCDate with padding do the same in more code.', 'Formatting a timestamp as a UTC date.'),
      N(8, 'Yields the date by adding it to the list.', 'It is step days after the previous one (or the start itself).', 'push appends cur.', 'A generator would write yield cur here.', 'Emitting an element of a sequence.'),
      N(9, 'Jumps step days ahead.', 'The days in between are never visited.', 't grows by step × 86,400,000 ms; UTC has no daylight-saving gaps.', 'setUTCDate(getUTCDate() + step) on a Date object also handles month ends.', 'Striding along a number line.'),
      N(11, 'Returns all yielded dates.', 'The next jump would pass the end date, so the sequence is complete.', 'out holds the dates in order.', 'A generator would simply finish here.', 'The end of a strided range.'),
    ],
    complexity: { time: 'O(D / step)', space: 'O(D / step)', reason: 'Only the yielded dates are visited: about D / step + 1 jumps for a range of D days, each with O(1) work; the list holds those dates.' },
  },
  teaching: {
    statement: 'A generator takes a start date, an end date (both YYYY-MM-DD) and a step in days. It yields the start date, then the date step days later, and so on, as long as the date is not after the end date; the end date is yielded only if a step lands exactly on it. Modelled as data: return the full list of dates the generator yields, in order. All dates are calendar dates in UTC.',
    inputFormat: 'start and end: dates as YYYY-MM-DD with end not before start (here at most 60 days apart). step: a whole number of days, 1 to 100.',
    outputFormat: 'The yielded dates in order, each as YYYY-MM-DD, separated by commas.',
    intuition: 'Dates are awkward to add to (months have different lengths, leap years), but a timestamp is a single number. Convert to UTC milliseconds, add step days at a time, and convert back. In UTC every day has the same length, so the arithmetic never slips.',
    bruteForce: 'Walk the calendar one day at a time with your own month-length and leap-year rules, yielding every step-th day: O(D) time for a range of D days.',
    optimal: 'Convert to UTC timestamps, jump step × 86,400,000 ms at a time and format with toISOString: O(D / step) time.',
    edgeCases: ['Start equals end: the single date is yielded.', 'A step longer than the whole range: only the start is yielded.', 'Ranges over 29 February, a non-leap century year such as 2100, or New Year.', 'The end date is skipped when the steps jump over it.'],
    mistakes: ['Using local time (new Date(y, m, d) or setDate): on a daylight-saving change a day lasts 23 or 25 hours and dates can repeat or vanish.', 'Forgetting that Date.UTC counts months from 0.', 'Treating every year divisible by 4 as a leap year (1900 and 2100 are not).'],
    hints: ['How could you turn a date into a single number so that adding days is plain addition?', 'Why does it matter whether that number is in UTC or local time?'],
    interview: 'Ask whether the end is inclusive and how time zones should behave. Mention that a real answer is a generator function (function* with yield) and that working in UTC avoids daylight-saving bugs; the calendar walk shows you know the leap-year rule.',
  },
  examples: [
    { name: 'Across a leap day', raw: { start: '2032-02-25', end: '2032-03-05', step: '2' }, why: '2032 is a leap year, so 29 February is one of the dates; the end date 03-05 is not yielded because the steps land on 03-04 and then jump past it.' },
    { name: 'Across New Year', raw: { start: '2029-12-20', end: '2030-01-19', step: '6' }, why: 'The month and the year both roll over; the last step lands exactly on the end date.' },
    { name: 'A single day', raw: { start: '2044-06-09', end: '2044-06-09', step: '3' }, why: 'Start equals end (a gap of 0 days): only that date is yielded.' },
    { name: 'Century year, not leap', raw: { start: '2100-02-26', end: '2100-03-02', step: '1' }, why: '2100 is divisible by 100 but not by 400, so February has 28 days; every day is yielded.' },
    { name: 'Step longer than the range', raw: { start: '2027-08-30', end: '2027-09-12', step: '40' }, why: 'The first jump already passes the end, so only the start date is yielded.' },
  ],
  generate(rand) {
    const y = rand() < 0.2 ? [1900, 2000, 2100][randInt(rand, 0, 2)] ?? 2000 : randInt(rand, 1000, 9998);
    const m = randInt(rand, 1, 12);
    const d = randInt(rand, 1, monthLength(y, m));
    const from = dayNumber(y, m, d);
    const gap = rand() < 0.15 ? 0 : randInt(rand, 0, 60);
    const step = rand() < 0.5 ? randInt(rand, 1, 7) : randInt(rand, 1, 100);
    const fmt = (z: number): string => dateOf(z);
    return { start: fmt(from), end: fmt(from + gap), step: S(step) };
  },
});
