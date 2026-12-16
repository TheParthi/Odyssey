import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly windows: number[];
  readonly h: number;
}

const header = solveNote(
  'returns the slowest whole cleaning speed (windows per hour) that still finishes every floor within h hours, or -1 if no speed can',
  'windows and h',
  'A plain function keeps the idea visible; the hours for a speed are counted inline.',
  'Choosing the lowest rate that still meets a deadline: machines, workers, download speeds.',
);

const hoursAt = (windows: ReadonlyArray<number>, k: number): number => windows.reduce((t, w) => t + Math.ceil(w / k), 0);

export const cleaningWindows = problem<In, number>({
  id: 'cleaning-windows',
  title: 'Cleaning Windows',
  source: restCredit(718, 'Cleaning Windows', [
    page('TakeUForward practice page: "Cleaning Windows"', 'https://takeuforward.org/practice/dsa/cleaning-windows'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0718'],
  fields: [
    { name: 'windows', label: 'Windows per floor', hint: 'Whole numbers from 1 to 30, separated by commas. 1 to 8 floors.' },
    { name: 'h', label: 'Hours h', hint: 'A whole number from 1 to 60: the total hours you have.' },
  ],
  limits: '1–8 floors, each with 1–30 windows; h from 1 to 60. (The original allows up to 100,000 floors with up to 5,000 windows each, h up to 500,000, and even zero floors; small values keep every speed readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['windows'], 'windows', { min: 1, max: 8, lo: 1, hi: 30 });
    if (!a.ok) return a;
    const h = intValue(raw['h'], 'h', 1, 60);
    if (!h.ok) return h;
    return { ok: true, input: { windows: a.input, h: h.input } };
  },
  oracle({ windows, h }) {
    const top = Math.max(...windows);
    const fits = Array.from({ length: top }, (_, i) => i + 1).filter((k) => hoursAt(windows, k) <= h);
    return fits.length === 0 ? -1 : Math.min(...fits);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['f'] === 'number' && v['f'] < input.windows.length) marks['f'] = v['f'];
    return arrayViz(input.windows, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every speed from 1 upward',
    idea: 'Start at speed 1 and count the hours each floor needs (rounded up). The first speed whose total fits in h is the answer. Up to max(windows) speeds, each costing a pass over all floors.',
    watch: ['top', 'k', 'f', 'hours'],
    listing: `function solve({ windows, h }) {
  if (windows.length > h) {
    return -1;
  }
  const top = Math.max(...windows);
  for (let k = 1; k < top; k++) {
    let hours = 0;
    for (let f = 0; f < windows.length; f++) {
      hours += Math.ceil(windows[f] / k);
    }
    if (hours <= h) {
      return k;
    }
  }
  return top;
}`,
    notes: [
      header,
      N(2, 'Checks whether there are more floors than hours.', 'Every floor costs at least one whole hour, so n floors need at least n hours whatever the speed.', 'Compares the number of floors with h.', 'Skipping this check would let the search run to the top speed and then report a wrong answer.', 'A quick impossibility test before any search.'),
      N(3, 'Returns -1 because no speed can finish in time.', 'Even the fastest useful speed still spends one hour per floor.', 'Leaves solve immediately with the "impossible" answer.', 'Throwing an error would not match the required output.', 'Reporting an impossible request.'),
      N(5, 'Finds the busiest floor, top.', 'At speed top every floor takes exactly one hour, so top always fits once the check above passed.', 'Math.max over the spread windows array.', 'Any larger speed would also give one hour per floor, so searching above top is waste.', 'Bounding the answer range of a search on speeds.'),
      N(6, 'Tries speed k, starting from 1.', 'The first speed that fits is the slowest one, which is what the problem asks for.', 'k climbs by one; the loop stops before top because top is the fallback answer.', 'Starting from top and going down would need to scan all the way to find the slowest.', 'A linear scan over candidate answers.'),
      N(7, 'Resets the hour count for this speed.', 'Each speed is judged on its own total.', 'hours starts at 0 before the floors are added.', 'Reusing the previous total would mix two speeds.', 'Starting a fresh sum per candidate.'),
      N(8, 'Visits floor f, one floor per pass.', 'Every floor adds its own whole hours to the total.', 'f runs from the first floor to the last.', 'A reduce call would hide the per-floor steps.', 'Summing a cost over all items.'),
      N(9, 'Adds the hours floor f needs at speed k.', 'A part-filled hour still counts as a full hour, so the division is rounded up.', 'Math.ceil(windows[f] / k).', 'Math.floor would undercount floors that leave a few windows over.', 'Ceiling division for "whole units of time".'),
      N(11, 'Checks whether speed k finishes in time.', 'The first speed that fits is the smallest that fits.', 'Compares the total hours with h.', 'Using < h would reject a speed that finishes exactly on time.', 'Testing a candidate against the limit.'),
      N(12, 'Returns k, the slowest speed that fits.', 'Every slower speed was tried and failed.', 'Leaves solve with k.', 'Continuing the loop would only find faster speeds.', 'Stopping a scan at the first success.'),
      N(15, 'Returns top when no slower speed fitted.', 'At speed top each floor takes one hour, and the first check guaranteed that is enough.', 'Leaves solve with the busiest floor\'s window count.', 'Letting the loop include top would make this line unreachable.', 'Falling back to the known safe upper bound.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(1)', reason: 'Up to m = max(windows) speeds are tried, each with a pass over n floors; only counters are stored.' },
  },
  optimal: {
    name: 'Binary search on the speed',
    idea: 'If a speed finishes in time, every faster speed does too. So the speeds split into "too slow" then "fast enough", and a binary search between 1 and max(windows) finds the first fast-enough one in about log m tries.',
    watch: ['lo', 'hi', 'mid', 'f', 'hours'],
    listing: `function solve({ windows, h }) {
  if (windows.length > h) {
    return -1;
  }
  let lo = 1;
  let hi = Math.max(...windows);
  let f = 0;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let hours = 0;
    for (f = 0; f < windows.length; f++) {
      hours += Math.ceil(windows[f] / mid);
    }
    if (hours <= h) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Checks whether there are more floors than hours.', 'Each floor needs at least one hour, so the search would have nothing valid to find.', 'Compares the floor count with h.', 'Without it the search would return the top speed even when it does not fit.', 'Ruling out the impossible case before a search.'),
      N(3, 'Returns -1: no speed can finish in time.', 'More floors than hours can never work.', 'Leaves solve with the "impossible" answer.', 'A sentinel like 0 would be confused with a speed.', 'Reporting an impossible request.'),
      N(5, 'Sets lo to 1, the slowest possible speed.', 'The answer is at least one window per hour.', 'lo is the left end of the range still in play.', 'Starting at 0 would divide by zero.', 'The lower bound of a search on answers.'),
      N(6, 'Sets hi to the busiest floor\'s count.', 'At that speed every floor takes one hour, which is known to fit.', 'Math.max over the windows.', 'A bigger hi works but wastes a few halvings.', 'The upper bound of a search on answers.'),
      N(7, 'Declares the floor index f before the loop.', 'Declaring it once keeps the step panel able to show it on every step.', 'f starts at 0 and is reused by every pass.', 'A let inside the for header would also work.', 'Sharing a loop counter across passes.'),
      N(8, 'Keeps halving while more than one speed is in play.', 'When lo meets hi, the range holds just the answer.', 'Each pass either moves hi down to mid or lo up past mid.', 'A while (lo <= hi) form needs a separate answer variable.', 'The loop of a "first value that works" binary search.'),
      N(9, 'Picks the middle speed, mid.', 'Testing the middle discards half of the range either way.', 'Floor of the average of lo and hi.', 'Rounding up would loop forever when lo + 1 = hi and mid fits.', 'Choosing the probe in a lower-bound search.'),
      N(10, 'Resets the hour count for this speed.', 'Each probe is judged on its own total.', 'hours starts at 0.', 'Keeping a running total across probes would be wrong.', 'Starting a fresh sum per probe.'),
      N(11, 'Visits every floor, f.', 'All floors add to the total time.', 'f runs from 0 to the last floor.', 'A reduce call would hide the per-floor steps.', 'Summing a cost over all items.'),
      N(12, 'Adds floor f\'s hours at speed mid, rounded up.', 'A part-filled hour is still a full hour on that floor.', 'Math.ceil(windows[f] / mid).', 'Integer floor division would undercount.', 'Ceiling division for whole time units.'),
      N(14, 'Checks whether speed mid finishes in time.', 'The answer decides which half can be thrown away.', 'Compares hours with h.', 'Using < h would wrongly reject an exact fit.', 'The test in a search over a yes/no condition.'),
      N(15, 'Moves hi down to mid.', 'mid fits, so the answer is mid or something slower.', 'hi keeps mid inside the range because it may be the answer.', 'hi = mid - 1 would lose mid when it is the answer.', 'Shrinking from the right in a lower-bound search.'),
      N(17, 'Moves lo up past mid.', 'mid is too slow, and so is every slower speed.', 'lo becomes mid + 1.', 'lo = mid would loop forever.', 'Shrinking from the left in a lower-bound search.'),
      N(20, 'Returns lo, the slowest speed that fits.', 'The range has narrowed to one speed, which is the first that fits.', 'lo equals hi here.', 'Returning hi gives the same value.', 'The end of a lower-bound binary search.'),
    ],
    complexity: { time: 'O(n log m)', space: 'O(1)', reason: 'About log m probes over the speeds 1..m, m = max(windows), each counting hours over n floors; only counters are kept.' },
  },
  teaching: {
    statement: 'A building has one entry per floor in windows: the number of windows on that floor. You clean at a fixed speed of k windows per hour and work floor by floor; when a floor is done part-way through an hour you still wait for the hour to end before moving on. Find the smallest whole speed k that gets every floor done within h hours, or -1 if no speed can.',
    inputFormat: 'windows: a list of positive whole numbers, one per floor. h: a positive whole number of hours.',
    outputFormat: 'One whole number: the slowest speed that finishes in time, or -1 when it is impossible.',
    intuition: 'Faster never hurts: if a speed fits, every faster speed fits too. That one-way switch from "too slow" to "fast enough" is exactly what binary search needs. The search only runs between 1 and the busiest floor, since beyond that each floor already takes one hour.',
    bruteForce: 'Try speeds 1, 2, 3, … and stop at the first one whose rounded-up hours fit: O(n · m) time for m = max(windows).',
    optimal: 'Binary search the speed between 1 and max(windows), counting hours for each probe: O(n log m) time and O(1) memory.',
    edgeCases: ['More floors than hours → -1, since each floor takes at least an hour.', 'Exactly as many floors as hours → the answer is the busiest floor\'s count.', 'Every floor has one window → speed 1 fits whenever the floors fit at all.', 'The original also allows zero floors; this version asks for at least one.'],
    mistakes: ['Rounding hours down instead of up.', 'Using hi = mid - 1 after a fitting probe, which can skip the answer.', 'Forgetting the -1 case and returning max(windows) when even that does not fit.'],
    hints: ['If speed 5 works, does speed 6 work too?', 'What is the most hours any single floor can take at the top useful speed?'],
    interview: 'Spot the monotone yes/no condition first ("fits at speed k"), state the search range 1..max, and handle the impossible case up front. This is the same pattern as minimum eating speed and ship-capacity problems.',
  },
  examples: [
    { name: 'Speed found in the middle', raw: { windows: '6, 3, 9, 2', h: '7' }, why: 'Speeds 1 and 2 are too slow, speed 3 needs exactly 7 hours; the search probes both sides.' },
    { name: 'More floors than hours', raw: { windows: '4, 4, 4', h: '2' }, why: 'Three floors need at least three hours, so the answer is -1.' },
    { name: 'Only the top speed works', raw: { windows: '2, 8', h: '2' }, why: 'With one hour per floor available, the speed must clear the busiest floor in one hour: 8.' },
    { name: 'One window per floor', raw: { windows: '1, 1', h: '3' }, why: 'The range starts as a single speed, so no probing is needed and the answer is 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const top = rand() < 0.5 ? 10 : 30;
    const windows = Array.from({ length: n }, () => randInt(rand, 1, top));
    const h = rand() < 0.2 ? randInt(rand, 1, 60) : randInt(rand, Math.max(1, n - 1), Math.min(60, n * 4));
    return { windows: windows.join(', '), h: S(h) };
  },
});
