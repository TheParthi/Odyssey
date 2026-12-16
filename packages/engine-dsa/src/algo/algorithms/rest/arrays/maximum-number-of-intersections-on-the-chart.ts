import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly y: number[];
}

const MAX_N = 10;
const MAX_Y = 20;

const header = solveNote(
  'returns the most points at which one horizontal line can cross the chart drawn through the heights in y',
  'y',
  'A plain function is enough: the heights are only read and one count comes back.',
  'Asking how many times a price, a temperature or any zigzag series passes one level.',
);

export const maximumNumberOfIntersectionsOnTheChart = problem<In, number>({
  id: 'maximum-number-of-intersections-on-the-chart',
  title: 'Maximum Number of Intersections on the Chart',
  source: restCredit(720, 'Maximum Number of Intersections on the Chart', [
    tufPage('maximum-number-of-intersections-on-the-chart', 'Maximum Number of Intersections on the Chart'),
    doocs(3009, 'Maximum Number of Intersections on the Chart'),
    leetcode('maximum-number-of-intersections-on-the-chart', 3009, 'Maximum Number of Intersections on the Chart'),
  ]),
  family: 'array',
  catalogueIds: ['t0720'],
  fields: [{ name: 'y', label: 'Heights', hint: '2 to 10 whole numbers from 1 to 20, separated by commas. Neighbours must differ.' }],
  limits: '2–10 heights, each 1 to 20, neighbours different. (The original allows 100,000 heights up to 1,000,000,000; ten points keep the chart and every candidate line readable.)',
  parse(raw): Parsed<In> {
    const y = intList(raw['y'], 'y', { min: 2, max: MAX_N, lo: 1, hi: MAX_Y });
    if (!y.ok) return y;
    for (let i = 0; i + 1 < y.input.length; i++) {
      if (y.input[i] === y.input[i + 1]) return err('y', `Neighbouring heights must differ, but positions ${S(i + 1)} and ${S(i + 2)} are both ${S(y.input[i])}.`);
    }
    return { ok: true, input: { y: y.input } };
  },
  oracle({ y }) {
    let top = 0;
    for (let h = 0.5; h <= MAX_Y + 0.5; h += 0.5) {
      let n = y.filter((v) => v === h).length;
      for (let i = 0; i + 1 < y.length; i++) {
        const p = y[i] ?? 0;
        const q = y[i + 1] ?? 0;
        if ((p - h) * (q - h) < 0) n++;
      }
      top = Math.max(top, n);
    }
    return top;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.y.length;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    const i = marks['i'];
    return arrayViz(input.y, { marks, highlight: Object.values(marks), range: i !== undefined && i + 1 < n ? [i, i + 1] : null });
  },
  brute: {
    name: 'Try every useful height and count crossings',
    idea: 'The crossing count only changes at the heights of the points, so it is enough to try each point height and the height just above it (half a unit up). Work with doubled heights to keep everything whole. For each candidate, count the points lying exactly on the line, plus the segments the line passes strictly through. That is about 2n candidates, each checked against n points and segments.',
    watch: ['v', 'h', 'i', 'lo', 'hi', 'hits', 'best'],
    listing: `function solve({ y }) {
  let best = 0;
  for (const v of y) {
    for (let h = 2 * v; h <= 2 * v + 1; h++) {
      let hits = 0;
      for (let i = 0; i < y.length; i++) {
        if (2 * y[i] === h) {
          hits++;
        }
      }
      for (let i = 0; i + 1 < y.length; i++) {
        const lo = 2 * Math.min(y[i], y[i + 1]);
        const hi = 2 * Math.max(y[i], y[i + 1]);
        if (lo < h && h < hi) {
          hits++;
        }
      }
      if (hits > best) {
        best = hits;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best count at 0.', 'A line above the whole chart crosses nothing, so 0 is always possible.', 'best only grows from here.', 'Starting at 1 would also be safe, since any point height gives a crossing.', 'A running maximum over candidates.'),
      N(3, 'Takes each point height v in turn.', 'The crossing count can only change at a point height.', 'Repeated heights are tried again, which is wasteful but harmless.', 'A Set of distinct heights would skip the repeats.', 'Generating candidate answers from the data itself.'),
      N(4, 'Tries the doubled height of v, then half a unit above it.', 'Between two point heights the count is constant, so one height just above v stands for the whole gap.', 'Doubling turns v and v + 0.5 into the whole numbers 2v and 2v + 1.', 'Using real numbers like v + 0.5 works but floating point is easy to get wrong.', 'Scaling coordinates to avoid fractions.'),
      N(5, 'Starts the crossing count for this line at 0.', 'Each candidate line is counted from nothing.', 'hits will hold points on the line plus segments crossed.', 'Reusing a count from the previous candidate would mix two lines.', 'Fresh per-candidate state.'),
      N(6, 'Visits every point of the chart.', 'A point lying exactly on the line is one crossing.', 'i runs over every index of y.', 'Counting points via the segments would count shared points twice.', 'Scanning a list for exact matches.'),
      N(7, 'Checks whether point i lies exactly on the line.', 'A line through a corner touches the chart there exactly once.', 'The point height is doubled to match the doubled h.', 'Comparing y[i] with h / 2 would bring back fractions.', 'Testing a candidate against the data.'),
      N(8, 'Counts that point as a crossing.', 'The chart and the line meet at that point.', 'hits grows by one.', 'Collecting the points would let you draw them; a count is enough here.', 'Counting matches.'),
      N(11, 'Visits every segment between neighbouring points.', 'A line strictly between a segment\'s ends crosses it once.', 'Segment i joins point i and point i + 1.', 'Looping to y.length would read past the last point.', 'Walking consecutive pairs.'),
      N(12, 'Takes the lower end of segment i, doubled.', 'The line must be above this end to cross the segment.', 'Math.min picks the lower of the two neighbours.', 'An if on which end is lower says the same in more lines.', 'Normalising an interval to low and high ends.'),
      N(13, 'Takes the upper end of segment i, doubled.', 'The line must be below this end to cross the segment.', 'Math.max picks the higher of the two neighbours.', 'An if on which end is higher says the same in more lines.', 'Normalising an interval to low and high ends.'),
      N(14, 'Checks whether the line passes strictly through the segment.', 'End points were already counted as points, so the ends are left out here.', 'Both comparisons are strict.', 'Using <= would count a corner twice: once as a point and once here.', 'Testing whether a value lies inside an open interval.'),
      N(15, 'Counts that segment as a crossing.', 'The line cuts the segment at one inner point.', 'hits grows by one.', 'No other bookkeeping is needed for the count.', 'Counting matches.'),
      N(18, 'Checks whether this line beats the best so far.', 'Only the most crossings matters.', 'A plain comparison of two counts.', 'Math.max(best, hits) would do the same in one line.', 'Keeping a running maximum.'),
      N(19, 'Records this line\'s count as the new best.', 'It crosses the chart more often than any line tried before.', 'best is simply overwritten.', 'Storing h too would tell you where the best line is.', 'Updating a running maximum.'),
      N(23, 'Returns the most crossings any line achieves.', 'Every height where the count could change has been tried.', 'Reached after all candidates.', 'Returning the height would answer a different question.', 'The end of a search for a maximum.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About 2n candidate lines, each compared with n points and n - 1 segments; only a few counters are kept.' },
  },
  optimal: {
    name: 'Each segment covers a range of heights: sweep them',
    idea: 'With doubled heights, segment i covers every whole height from one end to the other. To count each shared corner once, every segment except the first leaves out its starting end. Mark +1 where a range starts and -1 just after it ends, sort the marked heights, and sweep upward with a running total. The largest running total is the most ranges any one height lies in.',
    watch: ['i', 'a', 'b', 'lo', 'hi', 'diff', 'keys', 'h', 'run', 'best'],
    pic(v, input) {
      if (Array.isArray(v['keys'])) {
        const keys = v['keys'] as number[];
        const at = typeof v['h'] === 'number' ? keys.indexOf(v['h']) : -1;
        return arrayViz(keys, { marks: at >= 0 ? { h: at } : {}, highlight: at >= 0 ? [at] : [], range: at >= 0 ? [0, at] : null });
      }
      const n = input.y.length;
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] + 1 < n) {
        marks['i'] = v['i'];
        marks['i+1'] = v['i'] + 1;
      }
      return arrayViz(input.y, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ y }) {
  const diff = new Map();
  for (let i = 0; i + 1 < y.length; i++) {
    const a = 2 * y[i];
    const b = 2 * y[i + 1];
    let lo = Math.min(a, b);
    let hi = Math.max(a, b);
    if (i > 0 && a < b) {
      lo = a + 1;
    } else if (i > 0) {
      hi = a - 1;
    }
    diff.set(lo, (diff.get(lo) || 0) + 1);
    diff.set(hi + 1, (diff.get(hi + 1) || 0) - 1);
  }
  const keys = [...diff.keys()].sort((p, q) => p - q);
  let run = 0;
  let best = 0;
  for (const h of keys) {
    run += diff.get(h);
    if (run > best) {
      best = run;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes the change map diff.', 'It records, for each doubled height, how many ranges start minus how many have just ended.', 'Keys are heights, values are net changes.', 'An array would need one slot per height, up to 2 × 10^9 in the real limits.', 'A difference map for overlapping ranges.'),
      N(3, 'Visits every segment between neighbouring points.', 'Each segment turns into one range of heights.', 'Segment i joins point i and point i + 1.', 'Looping to y.length would read past the last point.', 'Walking consecutive pairs.'),
      N(4, 'Doubles the starting height a of segment i.', 'Doubling makes the half-way heights between points whole numbers.', 'a is twice y[i].', 'Working with real numbers would need care with floating point.', 'Scaling coordinates to avoid fractions.'),
      N(5, 'Doubles the ending height b of segment i.', 'The range of the segment runs between a and b.', 'b is twice y[i + 1].', 'Reading y[i + 1] each time would repeat the doubling.', 'Scaling coordinates to avoid fractions.'),
      N(6, 'Takes the lower end of the range.', 'A range is easiest to mark from low to high.', 'Math.min of the two doubled ends.', 'An if on direction would set both ends in one branch.', 'Normalising an interval.'),
      N(7, 'Takes the upper end of the range.', 'The range is closed: both ends count for now.', 'Math.max of the two doubled ends.', 'An if on direction would set both ends in one branch.', 'Normalising an interval.'),
      N(8, 'Checks for a rising segment that is not the first one.', 'Its starting corner already belongs to the previous segment and must not count twice.', 'A rising segment starts at its low end, a.', 'Leaving the end instead of the start out would need the last segment treated specially.', 'Making touching intervals half-open.'),
      N(9, 'Moves the low end up by one, past the shared corner.', 'The corner at height a is counted by the previous segment.', 'In doubled units one step is half a real unit, so no real crossing is lost.', 'Skipping 0.5 in real units is exactly this step.', 'Excluding a shared end point.'),
      N(10, 'Handles a falling segment that is not the first one.', 'Its starting corner is its high end, shared with the previous segment.', 'Reached when i > 0 and a > b.', 'A separate if would also need a > b written out.', 'Making touching intervals half-open.'),
      N(11, 'Moves the high end down by one, past the shared corner.', 'The corner at height a is counted by the previous segment.', 'In doubled units one step is half a real unit.', 'Leaving it would count a line through the corner twice.', 'Excluding a shared end point.'),
      N(13, 'Marks +1 at the low end of the range.', 'From this height up, one more segment is crossed.', 'A missing key reads as 0 before adding.', 'Pushing [height, +1] pairs into a list and sorting works too.', 'Recording the start of a range in a difference map.'),
      N(14, 'Marks -1 just above the high end of the range.', 'Above hi this segment is no longer crossed.', 'hi + 1 is the first height outside the closed range.', 'Marking at hi itself would drop the top height from the range.', 'Recording the end of a range in a difference map.'),
      N(16, 'Sorts the marked heights from low to high.', 'The sweep must meet the changes in height order.', 'The comparator sorts numbers by value, not as text.', 'A sorted map (a tree) would keep them in order as they arrive.', 'Ordering events for a sweep line.'),
      N(17, 'Starts the running total at 0.', 'Below every range, no segment is crossed.', 'run will be the number of ranges containing the current height.', 'A prefix-sum array over all heights needs too much memory.', 'Sweeping a difference map.'),
      N(18, 'Starts the best count at 0.', 'A line away from the chart crosses nothing.', 'best only grows from here.', 'Taking the maximum of a list afterwards needs the list kept.', 'A running maximum over the sweep.'),
      N(19, 'Visits each marked height h in increasing order.', 'The running total only changes at marked heights.', 'Between two marks every height has the same count.', 'Visiting every whole height would be far too many steps.', 'A sweep over sorted events.'),
      N(20, 'Applies the change at height h.', 'Ranges starting here are added, ranges just ended are removed.', 'run now counts the ranges containing h.', 'Recomputing from all segments is the brute force again.', 'Prefix-summing a difference map.'),
      N(21, 'Checks whether height h is crossed more often than any before.', 'Only the largest count matters.', 'A plain comparison of two counts.', 'Math.max(best, run) would do the same in one line.', 'Keeping a running maximum.'),
      N(22, 'Records the new best count.', 'A line at height h / 2 crosses the chart run times.', 'best is simply overwritten.', 'Storing h too would tell you where to draw the line.', 'Updating a running maximum.'),
      N(25, 'Returns the most crossings any line achieves.', 'The sweep has passed every height where the count changes.', 'Reached after the sweep ends.', 'Returning run would only give the count above the chart, which is 0.', 'The end of a sweep line.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n - 1 segments adds two marks, sorting the marks takes O(n log n), and the map holds at most 2n heights.' },
  },
  teaching: {
    statement: 'A chart is drawn by placing point i at x = i and height y[i], then joining each point to the next with a straight segment. Neighbouring heights always differ, so no segment is flat. You may draw one horizontal line at any height, whole or not. Return the largest number of points where such a line meets the chart, counting a shared corner once.',
    inputFormat: 'y: the heights of the points from left to right (2 or more, neighbours different).',
    outputFormat: 'One whole number: the most crossings a single horizontal line can make.',
    intuition: 'A horizontal line at height h meets a segment exactly when h lies between the segment\'s two end heights. So each segment is a range of heights, and the question becomes: which height lies inside the most ranges? Shared corners must be counted once, so all segments but the first leave out their starting end.',
    bruteForce: 'Try each point height and the height half a unit above it, counting points on the line and segments crossed: O(n²) time.',
    optimal: 'Turn segments into half-open height ranges in doubled units, mark +1/-1 in a map, sort and sweep for the deepest overlap: O(n log n) time, O(n) memory.',
    edgeCases: [
      'Two points → one segment, so the best is 1.',
      'A line through a corner where the chart turns back touches it once, not twice.',
      'The best line is often between point heights, such as 1.5 in a 1-2-1-2 zigzag.',
      'Heights near 10^9 doubled reach 2 × 10^9, past a 32-bit int: use 64-bit numbers in typed languages.',
      'With 100,000 points the O(n²) candidate check is too slow.',
    ],
    mistakes: [
      'Counting a corner once for each of its two segments.',
      'Trying only whole-number heights, which misses lines strictly between point heights.',
      'Sorting the marked heights as text instead of by value.',
    ],
    hints: [
      'For one segment, which heights of horizontal line cross it?',
      'Once every segment is a range of heights, what classic question are you answering?',
      'How can you avoid both segments at a corner counting the same point?',
    ],
    interview: 'Turn the geometry into intervals first, then say how corners are made half-open, and why doubling avoids fractions. Present the O(n²) candidate check, then the difference map and sweep. Test a zigzag, a corner that turns back, and two points.',
  },
  examples: [
    { name: 'Rising zigzag', raw: { y: '1, 4, 2, 5, 3, 6' }, why: 'A line at 3.5 crosses all five segments; both rising and falling segments trim a shared corner.' },
    { name: 'Tight zigzag', raw: { y: '3, 1, 3, 1, 3, 1, 3' }, why: 'A line at 2 crosses all six segments, once each.' },
    { name: 'Two points', raw: { y: '5, 9' }, why: 'One segment, so the best is 1.' },
    { name: 'Corners on the line', raw: { y: '2, 6, 4, 8, 4, 6, 2' }, why: 'The best line passes through some corners, which must be counted once each: answer 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const hi = rand() < 0.5 ? 5 : MAX_Y;
    const y: number[] = [randInt(rand, 1, hi)];
    for (let i = 1; i < n; i++) {
      const prev = y[i - 1] ?? 1;
      let v = randInt(rand, 1, hi - 1);
      if (v >= prev) v++;
      y.push(v);
    }
    return { y: y.join(', ') };
  },
});
