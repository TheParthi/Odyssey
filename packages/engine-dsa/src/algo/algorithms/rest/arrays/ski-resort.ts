import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
  readonly q: number;
}

const MAX_N = 10;

const header = solveNote(
  'returns how many runs of consecutive days last at least k days with every day no warmer than q',
  'nums, k and q',
  'A plain function fits: the forecast is scanned and a single count comes back.',
  'Counting windows where every reading stays under a threshold: quiet hours, safe stretches, stable prices.',
);

export const skiResort = problem<In, number>({
  id: 'ski-resort',
  title: 'Ski Resort',
  source: restCredit(1181, 'Ski Resort', [
    tufPage('ski-resort', 'Ski Resort'),
    page('Codeforces 1840C "Ski Resort" (a similar problem)', 'https://codeforces.com/problemset/problem/1840/C', 'related'),
  ]),
  family: 'array',
  catalogueIds: ['t1181'],
  fields: [
    { name: 'nums', label: 'Daily temperatures', hint: '1 to 10 whole numbers from -50 to 50, separated by commas.' },
    { name: 'k', label: 'Shortest trip k', hint: 'A whole number from 1 to the number of days: the trip must last at least this many days.' },
    { name: 'q', label: 'Warmest allowed q', hint: 'A whole number from -50 to 50: no day of the trip may be warmer than this.' },
  ],
  limits: '1–10 days, temperatures −50 to 50; k from 1 to the number of days; q from −50 to 50. (The original allows 200,000 days and values up to ±10^9; ten days keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -50, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    const q = intValue(raw['q'], 'q', -50, 50);
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, k: k.input, q: q.input } };
  },
  oracle({ nums, k, q }) {
    let c = 0;
    for (let s = 0; s < nums.length; s++) {
      for (let e = s + k; e <= nums.length; e++) {
        if (nums.slice(s, e).every((t) => t <= q)) c++;
      }
    }
    return c;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    let range: [number, number] | null = null;
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) {
      marks['j'] = v['j'];
      if (typeof v['i'] === 'number' && v['i'] <= v['j']) range = [v['i'], v['j']];
    }
    if (typeof v['day'] === 'number' && v['day'] < input.nums.length) {
      marks['day'] = v['day'];
      if (typeof v['run'] === 'number' && v['run'] > 0) range = [v['day'] - v['run'] + 1, v['day']];
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow every window from every start',
    idea: 'From each start day, stretch the window one day at a time; stop as soon as a day is warmer than q, and count every window that has reached k days. Up to n²/2 windows are looked at.',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ nums, k, q }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i; j < nums.length; j++) {
      if (nums[j] > q) {
        break;
      }
      if (j - i + 1 >= k) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good trips at zero.', 'No window has been checked yet, so none has been counted.', 'It grows by one for every good window found.', 'Collecting the windows and taking the length stores far more.', 'Counting items that pass a test.'),
      N(3, 'Picks the first day of the trip, i.', 'Every day might start a good trip.', 'i runs over every index from 0 to the last day.', 'Starting only at cold days would skip work but adds a condition.', 'The outer loop of an all-windows search.'),
      N(4, 'Stretches the trip to end on day j.', 'Each end day gives one window starting at i.', 'j starts at i, so the one-day window is tried first.', 'Starting j at i + k - 1 would skip short windows but still needs the warm check.', 'Growing a window one element at a time.'),
      N(5, 'Checks whether day j is too warm.', 'A single day above q spoils this window and every longer one from i.', 'A strict comparison: a day equal to q is still allowed.', 'Using >= would wrongly reject days exactly at the limit.', 'Stopping a scan at the first bad element.'),
      N(6, 'Stops growing windows from this start day.', 'Any longer window from i would also contain the warm day.', 'break leaves only the inner loop; the next start day follows.', 'continue would keep counting windows that contain the warm day.', 'Pruning a search once it can no longer succeed.'),
      N(8, 'Checks that the window lasts at least k days.', 'Trips shorter than k days do not count.', 'Days i to j inclusive make j - i + 1 days.', 'Writing j - i >= k is off by one and misses the shortest trips.', 'Measuring an inclusive window.'),
      N(9, 'Counts this window as a good trip.', 'It is long enough and every day in it is cold enough.', 'count grows by one for this window.', 'Nothing simpler keeps a running total.', 'Counting items that pass a test.'),
      N(13, 'Returns the number of good trips.', 'Every start day has grown its windows until a warm day or the end.', 'count holds the total over all start days.', 'In the original limits the count needs a 64-bit integer.', 'The end of an exhaustive window search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each start day may grow its window to the end of the list, about n²/2 checks in total; only two indices and a counter are kept.' },
  },
  optimal: {
    name: 'Count by run length, one pass',
    idea: 'Track run, the number of cold days in a row ending today. A good trip ending today can start anywhere that leaves it at least k days long and inside the run, which gives run - k + 1 choices when run ≥ k. Add that every day.',
    watch: ['day', 'run', 'count'],
    listing: `function solve({ nums, k, q }) {
  let count = 0;
  let run = 0;
  for (let day = 0; day < nums.length; day++) {
    if (nums[day] <= q) {
      run++;
    } else {
      run = 0;
    }
    if (run >= k) {
      count += run - k + 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good trips at zero.', 'No day has been read yet, so no trip has been counted.', 'Each day adds the good trips that end on it.', 'Summing a per-day list at the end stores more.', 'Counting windows by where they end.'),
      N(3, 'Starts the current cold run at zero days.', 'Before the first day there is no run of cold days.', 'run will hold how many cold days in a row end at the current day.', 'Storing the run start index instead works with one subtraction.', 'Tracking the length of the current streak.'),
      N(4, 'Reads the forecast one day at a time, day.', 'Every trip is counted on the day it ends, so each day is visited once.', 'day runs from 0 to the last index.', 'for...of would do, but the index is handy for the picture.', 'A single pass over a sequence.'),
      N(5, 'Checks whether this day is cold enough.', 'Only days at or below q may be part of a trip.', 'Equal to q is allowed, so the test is <=.', 'Using < would wrongly drop days exactly at the limit.', 'Splitting a list into good and bad elements.'),
      N(6, 'Extends the cold run by this day.', 'The streak of usable days now ends one day later.', 'run grows by one for this cold day.', 'Recounting the streak from its start would be quadratic.', 'Lengthening a streak.'),
      N(8, 'Breaks the cold run on a warm day.', 'No trip can include this day, so nothing before it can join a later trip.', 'run goes back to zero days.', 'Setting it to -1 or keeping it would count trips across the warm day.', 'Resetting a streak at a breaking element.'),
      N(10, 'Checks whether the run is long enough to hold a trip.', 'A trip ending today needs at least k cold days ending today.', 'run >= k means at least one valid start exists.', 'Skipping the test would add negative counts for short runs.', 'Guarding a formula that only holds past a threshold.'),
      N(11, 'Adds the good trips that end today.', 'A trip ending today may start at any of run - k + 1 days and stay inside the run.', 'The earliest start uses the whole run; the latest leaves exactly k days.', 'Counting whole runs at their end with (L - k + 1)(L - k + 2) / 2 gives the same total.', 'Counting subarrays by their right end.'),
      N(14, 'Returns the number of good trips.', 'Every trip was counted once, on its last day.', 'count holds the total over all days.', 'In the original limits this needs a 64-bit integer: up to about 2·10^10 trips.', 'The end of a one-pass counting scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each day is read once and does a constant amount of work; only the run length and the count are stored.' },
  },
  teaching: {
    statement: 'You have a forecast of daily temperatures, nums. A ski trip is a stretch of consecutive days that lasts at least k days and on which no day is warmer than q (a day exactly at q is fine). Return how many different trips are possible; two trips differ when they start or end on different days.',
    inputFormat: 'nums: the temperatures, one per day (they may be negative). k: the shortest allowed trip. q: the warmest allowed temperature.',
    outputFormat: 'One number: how many trips are possible (it can need 64 bits in the original limits).',
    intuition: 'Warm days cut the forecast into separate cold runs; a trip lives entirely inside one run. Inside a run, count trips by their last day: with run cold days ending today, a trip ending today can start at any of run - k + 1 days.',
    bruteForce: 'From each start, grow the window until a warm day, counting windows of k days or more: O(n²) time, O(1) memory.',
    optimal: 'One pass keeping the current cold run length and adding run - k + 1 whenever run ≥ k: O(n) time, O(1) memory.',
    edgeCases: ['A single day: the answer is 1 if it is at most q (and k = 1), else 0.', 'Negative temperatures are ordinary values; only the comparison with q matters.', 'A day exactly equal to q is allowed.', 'With 200,000 days the O(n²) scan is too slow, and the count needs a 64-bit integer.'],
    mistakes: ['Using < q instead of <= q, which drops days at the limit.', 'Counting trips shorter than k: adding run instead of run - k + 1.', 'Not resetting the run on a warm day, so trips are counted across it.', 'Keeping the count in a 32-bit integer.'],
    hints: ['Can a trip ever contain a warm day? What does that do to the forecast?', 'Inside one cold run of length L, how many stretches of at least k days end at its last day?'],
    interview: 'Reduce to "count subarrays of length ≥ k inside each run of allowed elements", then count by right end in one pass. Mention the 64-bit count and that negative values need no special care.',
  },
  examples: [
    { name: 'Every stretch counts', raw: { nums: '-5, 0, -10', k: '1', q: '15' }, why: 'All three days are cold and k = 1, so all 6 stretches count.' },
    { name: 'One long-enough trip', raw: { nums: '12, 12, 10, 15', k: '3', q: '12' }, why: 'Days equal to 12 are allowed; only the first three days make a 3-day trip, and 15 breaks the run: answer 1.' },
    { name: 'One warm day', raw: { nums: '7', k: '1', q: '3' }, why: 'The smallest forecast, and its only day is too warm: answer 0.' },
    { name: 'Several runs', raw: { nums: '1, 9, 2, 3, 9, 4, 4, 4', k: '2', q: '5' }, why: 'Runs of 1, 2 and 3 cold days give 0 + 1 + 3 trips of at least 2 days: answer 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, () => randInt(rand, -20, 20));
    const k = randInt(rand, 1, rand() < 0.5 ? 1 : n);
    const q = randInt(rand, -20, 25);
    return { nums: nums.join(', '), k: S(k), q: S(q) };
  },
});
