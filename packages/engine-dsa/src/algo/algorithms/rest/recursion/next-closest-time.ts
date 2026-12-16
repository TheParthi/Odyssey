import type { Parsed } from '../../../types.js';
import { type TextRow, textViz } from '../../basics/kit.js';
import { N, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly time: string;
}

const header = solveNote(
  'returns the soonest later time (wrapping past midnight) written only with the digits of time',
  'time, a "HH:MM" string',
  'A plain function; the time is small enough to handle as text.',
  'Clock puzzles and "next valid value from limited symbols" questions, such as next valid code or plate.',
);

const pad = (x: number): string => String(x).padStart(2, '0');

export const nextClosestTime = problem<In, string>({
  id: 'next-closest-time',
  title: 'Next Closest Time',
  source: restCredit(583, 'Next Closest Time', [
    page('TakeUForward practice page: "Next Closest Time"', 'https://takeuforward.org/practice/dsa/next-closest-time'),
    doocs(681, 'Next Closest Time'),
    leetcode('next-closest-time', 681, 'Next Closest Time'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0583'],
  fields: [{ name: 'time', label: 'Time', hint: 'A 24-hour time written as HH:MM, from 00:00 to 23:59.' }],
  limits: 'One valid 24-hour time "HH:MM" (00 ≤ HH ≤ 23, 00 ≤ MM ≤ 59), the same as the original.',
  parse(raw): Parsed<In> {
    const s = (raw['time'] ?? '').trim();
    if (s === '') return err('time', 'Enter a time as HH:MM, for example 09:41.');
    if (!/^\d\d:\d\d$/.test(s)) return err('time', `"${s}" is not in the form HH:MM with two digits on each side.`);
    if (Number(s.slice(0, 2)) > 23) return err('time', `Hour ${s.slice(0, 2)} is over 23.`);
    if (Number(s.slice(3)) > 59) return err('time', `Minute ${s.slice(3)} is over 59.`);
    return { ok: true, input: { time: s } };
  },
  oracle({ time }) {
    const allowed = new Set(time.replace(':', ''));
    const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    for (let k = 1; k <= 1440; k++) {
      const t = (start + k) % 1440;
      const s = `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
      if ([...s.replace(':', '')].every((c) => allowed.has(c))) return s;
    }
    return time;
  },
  format: (o) => o,
  pic(v, input) {
    const cur = Array.isArray(v['t']) ? (v['t'] as string[]).join('') : typeof v['best'] === 'string' ? v['best'] : input.time;
    const hot = typeof v['pos'] === 'number' ? [v['pos']] : [];
    const digits = Array.isArray(v['digits']) ? (v['digits'] as string[]).join(' ') : [...new Set(input.time.replace(':', ''))].sort().join(' ');
    const rows: TextRow[] = [{ label: 'start time', text: input.time }, { label: Array.isArray(v['t']) ? 'time being changed' : 'best time so far', text: cur, hot }, { label: 'digits allowed', text: digits }];
    if (typeof v['a'] === 'string' && typeof v['d'] === 'string') rows.push({ label: 'candidate', text: `${String(v['a'])}${String(v['b'])}:${String(v['c'])}${String(v['d'])}`, hot: [] });
    return textViz(rows, 'characters');
  },
  brute: {
    name: 'Build every time from the digits, keep the nearest later one',
    idea: 'With at most four distinct digits there are at most 4⁴ = 256 ways to fill HH:MM. Try them all, drop the invalid ones (hour over 23, minute over 59), and measure how many minutes ahead of the start each one is, wrapping past midnight. Keep the smallest positive gap.',
    watch: ['a', 'b', 'c', 'd', 'h', 'm', 'gap', 'bestGap', 'best'],
    listing: `function solve({ time }) {
  const digits = [...new Set(time.replace(':', ''))].sort();
  const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  let best = time;
  let bestGap = 1440;
  let h = 0;
  let m = 0;
  let gap = 0;
  for (const a of digits) {
    for (const b of digits) {
      for (const c of digits) {
        for (const d of digits) {
          h = Number(a + b);
          m = Number(c + d);
          if (h >= 24 || m >= 60) {
            continue;
          }
          gap = (h * 60 + m - start + 1440) % 1440;
          if (gap > 0 && gap < bestGap) {
            bestGap = gap;
            best = a + b + ':' + c + d;
          }
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Collects the distinct digits of the time, sorted.', 'Only these digits may be used, each as often as wanted.', 'Drop the colon, keep unique characters with a Set, then sort.', 'Keeping repeats would try the same candidate several times.', 'Reducing an input to its allowed symbols.'),
      N(3, 'Converts the start time to minutes after midnight.', 'Gaps between times are easiest to compare as plain minute counts.', 'Hours times 60 plus minutes.', 'Comparing HH:MM strings cannot handle the wrap past midnight.', 'Turning a clock time into a number.'),
      N(4, 'Starts best at the time itself.', 'If no other valid time exists, the answer is the same time a full day later.', 'best is replaced by any candidate with a smaller gap.', 'Starting with "" would need a special case at the end.', 'A default answer for the "nothing else" case.'),
      N(5, 'Starts the best gap at a full day, 1440 minutes.', 'Any other valid time is less than a day ahead, so it will win.', 'bestGap holds the smallest gap found so far.', 'Infinity works too; 1440 is the natural upper bound.', 'Keeping a running minimum with a sentinel.'),
      N(6, 'Declares h, the candidate hour.', 'It is recomputed for every candidate; declaring it once keeps it in view.', 'A number set from the first two digits.', 'A const inside the loop is equally correct.', 'Holding a value derived from the loop variables.'),
      N(7, 'Declares m, the candidate minute.', 'It is recomputed for every candidate.', 'A number set from the last two digits.', 'A const inside the loop is equally correct.', 'Holding a value derived from the loop variables.'),
      N(8, 'Declares gap, minutes from the start to the candidate.', 'The candidate with the smallest positive gap is the answer.', 'A number from 0 to 1439.', 'Storing every candidate and sorting would cost more.', 'Scoring candidates in a search.'),
      N(9, 'Chooses the first hour digit, a.', 'Every allowed digit may sit in each of the four positions.', 'a takes each allowed digit.', 'Restricting a to 0–2 here would prune early; the check below catches it anyway.', 'The outer loop of a fixed-depth enumeration.'),
      N(10, 'Chooses the second hour digit, b.', 'Every allowed digit may sit here.', 'b takes each allowed digit.', 'Recursion over four positions does the same as four nested loops.', 'A nested loop of an enumeration.'),
      N(11, 'Chooses the first minute digit, c.', 'Every allowed digit may sit here.', 'c takes each allowed digit.', 'Restricting c to 0–5 would prune early.', 'A nested loop of an enumeration.'),
      N(12, 'Chooses the second minute digit, d.', 'Every allowed digit may sit here.', 'd takes each allowed digit.', 'With four nested loops the depth is fixed, so no recursion is needed.', 'The innermost loop of an enumeration.'),
      N(13, 'Reads the candidate hour from a and b.', 'The hour must be checked and measured.', 'Concatenate the two digit characters and convert to a number.', 'Number(a) * 10 + Number(b) is the same value.', 'Turning digits into a value.'),
      N(14, 'Reads the candidate minute from c and d.', 'The minute must be checked and measured.', 'Concatenate the two digit characters and convert to a number.', 'Number(c) * 10 + Number(d) is the same value.', 'Turning digits into a value.'),
      N(15, 'Checks whether the candidate is not a real time.', 'Hours run 0–23 and minutes 0–59; anything else is not a time.', 'h >= 24 or m >= 60.', 'Pruning in the outer loops would skip invalid candidates sooner.', 'Filtering invalid candidates.'),
      N(16, 'Skips this candidate.', 'An invalid time cannot be the answer.', 'continue moves to the next d.', 'Nesting the rest inside an else is the same logic.', 'Skipping a rejected candidate.'),
      N(18, 'Measures how many minutes ahead the candidate is, wrapping past midnight.', 'A smaller time is still ahead, on the next day.', 'Difference plus 1440, then modulo 1440, gives 0 to 1439.', 'Adding 1440 only when negative is the same with an extra if.', 'Distance on a circular clock.'),
      N(19, 'Checks whether this candidate is later and nearer than the best so far.', 'A gap of 0 is the start time itself, which only counts if nothing else exists.', 'gap > 0 and gap < bestGap.', 'Allowing gap 0 would always return the start time.', 'Keeping the best candidate.'),
      N(20, 'Records the new smallest gap.', 'Later candidates must beat this distance.', 'A plain assignment.', 'Tracking only best and recomputing its gap would repeat work.', 'Updating a running minimum.'),
      N(21, 'Records the candidate as the best time so far.', 'It is the nearest later time found yet.', 'Builds "HH:MM" from the four digit characters.', 'Formatting from h and m with padding gives the same text.', 'Keeping the argument of a running minimum.'),
      N(27, 'Returns the nearest later time.', 'Every candidate has been measured.', 'best is still the start time if no other valid time exists.', 'Returning bestGap would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(k⁴)', space: 'O(k)', reason: 'With k ≤ 4 distinct digits there are k⁴ ≤ 256 candidates, each checked in constant time; only the k digits are stored. Both are bounded by constants, so this is O(1) in practice.' },
  },
  optimal: {
    name: 'Bump the rightmost digit that can grow',
    idea: 'Like adding one to a number: the next later time changes the rightmost digit that can be raised to a larger allowed digit within its limit, and resets every digit to its right to the smallest allowed digit. If no digit can grow, every digit is the smallest one: the earliest time of the next day.',
    watch: ['digits', 't', 'pos', 'limit', 'next'],
    listing: `function solve({ time }) {
  const digits = [...new Set(time.replace(':', ''))].sort();
  const t = time.split('');
  const order = [4, 3, 1, 0];
  let pos = 0;
  let limit = '';
  let next = '';
  for (pos of order) {
    limit = pos === 0 ? '2' : pos === 1 ? (t[0] === '2' ? '3' : '9') : pos === 3 ? '5' : '9';
    next = digits.find((d) => d > t[pos] && d <= limit) ?? '';
    if (next !== '') {
      t[pos] = next;
      return t.join('');
    }
    t[pos] = digits[0];
  }
  return t.join('');
}`,
    notes: [
      header,
      N(2, 'Collects the distinct digits of the time, sorted.', 'Only these digits may be used; sorted, the first is the smallest and find returns the next larger one.', 'Drop the colon, keep unique characters with a Set, then sort.', 'Keeping all four digits with repeats works but searches duplicates.', 'Reducing an input to its allowed symbols.'),
      N(3, 'Splits the time into characters so single digits can be replaced.', 'Strings cannot be changed in place; an array can.', 'split("") gives ["H", "H", ":", "M", "M"].', 'Rebuilding the string with slices on every change is clumsier.', 'Editing a fixed-format string digit by digit.'),
      N(4, 'Lists the digit positions from rightmost to leftmost, skipping the colon.', 'The nearest later time changes the rightmost digit possible, like counting.', 'Index 2 is the colon, so the order is 4, 3, 1, 0.', 'A loop from 4 down to 0 with a skip for 2 is the same.', 'Visiting positions least significant first.'),
      N(5, 'Declares pos, the digit position being tried.', 'Declared once so the loop can assign it and the trace can show it.', 'Set by the for…of loop.', 'A const in the loop header is the same logic.', 'Keeping the loop position visible.'),
      N(6, 'Declares limit, the largest digit allowed at pos.', 'Each position has its own ceiling: hours ≤ 23 and minutes ≤ 59.', 'A one-character string, compared as text with digits.', 'Validating whole candidate times instead is the brute approach.', 'Per-position bounds in a "next value" search.'),
      N(7, 'Declares next, the digit that will replace the one at pos.', 'It is empty when no allowed digit can grow this position.', 'A one-character string, or "" for none.', 'Using undefined for "none" works but prints less clearly.', 'Holding the result of a search with a "none" value.'),
      N(8, 'Tries positions from the minute units leftwards.', 'Changing a digit further left would jump further ahead in time.', 'for…of assigns each entry of order to pos.', 'Trying the left digits first would find a later time, not the nearest.', 'Least-significant-first scan, as when adding one.'),
      N(9, 'Works out the largest allowed digit at this position.', 'Hour tens ≤ 2; hour units ≤ 3 if the hour starts with 2, else ≤ 9; minute tens ≤ 5; minute units ≤ 9.', 'A chained conditional on pos (and on t[0] for the hour units).', 'A lookup table cannot express the hour-units rule without a special case.', 'Position-dependent limits on a digit.'),
      N(10, 'Finds the smallest allowed digit above the current one and within the limit.', 'That is the smallest step forward at this position.', 'digits is sorted, so find returns the first digit that is larger and not over the limit; ?? gives "" if none.', 'A loop with a break does the same over at most four digits.', 'Finding the successor of a value in a sorted list.'),
      N(11, 'Checks whether this position can grow.', 'If it can, the answer is found: everything to its right is already reset.', 'next is "" exactly when no digit fitted.', 'Checking next !== undefined would need find without ??.', 'The stop test of a carry-style scan.'),
      N(12, 'Raises the digit at pos to next.', 'This is the smallest increase possible.', 'Writes next into the array.', 'Building a new string here works too.', 'Applying the increment.'),
      N(13, 'Returns the new time as a string.', 'Digits to the right were reset to the smallest digit, making this the nearest later time.', 'join("") puts the characters back together with the colon.', 'Formatting from numbers would need zero padding.', 'Returning as soon as the answer is known.'),
      N(15, 'Resets this position to the smallest allowed digit and carries left.', 'This position cannot grow, so the next time must grow a digit further left with this one as small as possible.', 'digits[0] is the smallest allowed digit; it is always valid here because the hour\'s first digit is at most 2.', 'Leaving the digit unchanged would skip earlier times.', 'The carry step when counting.'),
      N(17, 'Returns the time made only of the smallest digit.', 'No digit could grow: the nearest later time is the earliest one tomorrow (the start time itself if all digits are equal).', 'Every position now holds digits[0].', 'Returning the start time is wrong when the digits differ, e.g. 23:59 gives 22:22.', 'Wrapping around after a full carry.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Four positions, each searched among at most four allowed digits: a fixed amount of work and memory whatever the time.' },
  },
  teaching: {
    statement: 'You are given a 24-hour time "HH:MM". Using only the digits that appear in it (each as many times as you like), find the time that comes soonest after it, wrapping past midnight to the next day if needed. If no other time can be made, the answer is the same time again, a full day later.',
    inputFormat: 'time: a valid 24-hour time written as HH:MM, from 00:00 to 23:59.',
    outputFormat: 'One time written as HH:MM: the nearest later time that uses only the allowed digits.',
    intuition: 'A clock time is a four-digit number with limits per digit. The next valid time is found like adding one: raise the rightmost digit that can grow to the next allowed digit and reset every digit to its right to the smallest allowed digit.',
    bruteForce: 'Fill the four positions with every combination of allowed digits (at most 256), drop invalid times, and keep the one with the smallest positive gap in minutes, measured around the clock.',
    optimal: 'Scan positions right to left; at each, look for the next larger allowed digit within that position\'s limit. The first position that can grow gives the answer; positions that cannot are reset to the smallest digit. Constant time.',
    edgeCases: ['All digits equal (00:00, 11:11) → the answer is the same time.', 'Late times like 23:59 wrap to the next day (22:22).', 'Hour 00 and minute 00 are valid times and valid digits.', 'The hour units limit depends on the hour tens digit: 2 allows only 0–3.'],
    mistakes: ['Not wrapping past midnight, so 23:59 has no answer.', 'Returning the start time when other times exist (gap 0 must not count).', 'Allowing hours like 24–29 because the hour tens digit is 2.', 'Using each digit only once; digits may repeat.'],
    hints: ['How many candidate times can four allowed digits make at most?', 'When you count up by one, which digit changes, and what happens to the digits to its right?'],
    interview: 'Confirm digits may be reused and that the answer may be on the next day. The 256-candidate enumeration (or a minute-by-minute walk) is already constant time; the digit-bump scan shows you can reason about the ordering directly.',
  },
  examples: [
    { name: 'Carry into the hour', raw: { time: '13:58' }, why: 'Neither minute digit can grow, so both reset to 1 and the hour units rises: 15:11.' },
    { name: 'Midnight, one digit', raw: { time: '00:00' }, why: 'Hour 0 and minute 0 with a single digit: no other time exists, so the answer is 00:00 again.' },
    { name: 'Wrap to tomorrow', raw: { time: '23:59' }, why: 'No digit can grow, so every position takes the smallest digit, 2: 22:22 on the next day.' },
    { name: 'Last digit grows', raw: { time: '07:04' }, why: 'The minute units can rise from 4 to 7 at once: 07:07.' },
  ],
  generate(rand) {
    if (rand() < 0.35) {
      const pool = [String(randInt(rand, 0, 2)), String(randInt(rand, 0, 9))];
      for (let k = 0; k < 30; k++) {
        const s = `${pool[randInt(rand, 0, 1)] ?? '0'}${pool[randInt(rand, 0, 1)] ?? '0'}:${pool[randInt(rand, 0, 1)] ?? '0'}${pool[randInt(rand, 0, 1)] ?? '0'}`;
        if (Number(s.slice(0, 2)) <= 23 && Number(s.slice(3)) <= 59) return { time: s };
      }
    }
    return { time: `${pad(randInt(rand, 0, 23))}:${pad(randInt(rand, 0, 59))}` };
  },
});
