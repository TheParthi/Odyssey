import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly peaks: Array<[number, number]>;
}

const MAX_PEAKS = 8;
const INT = /^\d+$/;

const header = solveNote(
  'returns how many mountains have a peak that no other mountain covers',
  'peaks, a list of [x, y] peak positions',
  'A plain function fits: the peaks are read and one count comes back.',
  'Skyline and "which item is not dominated by another" questions, where each item is really an interval.',
);

function parsePeaks(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('peaks', 'Enter at least one peak as "x y", peaks separated by semicolons or new lines.');
  if (parts.length > MAX_PEAKS) return err('peaks', `${String(parts.length)} peaks is over the limit of ${String(MAX_PEAKS)}.`);
  const peaks: Array<[number, number]> = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('peaks', `"${part}" should be two whole numbers: x and y.`);
    const [xs, ys] = t as [string, string];
    if (!INT.test(xs) || !INT.test(ys)) return err('peaks', `"${part}" should be two whole numbers: x and y.`);
    const x = Number(xs);
    const y = Number(ys);
    if (x < 1 || x > 20) return err('peaks', `x = ${xs} is outside 1 to 20.`);
    if (y < 1 || y > 10) return err('peaks', `y = ${ys} is outside 1 to 10.`);
    peaks.push([x, y]);
  }
  return { ok: true, input: { peaks } };
}

/** Each mountain as its base [x - y, x + y] on the ground. */
function bases(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['spans'])) {
    const spans = v['spans'] as Array<[number, number]>;
    const items = spans.map(([l, r], id) => ({ id, start: l, end: r }));
    const i = typeof v['i'] === 'number' && v['i'] < items.length ? v['i'] : null;
    const reach = typeof v['reach'] === 'number' ? v['reach'] : null;
    return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: [], rejected: [], current: i, boundary: reach };
  }
  const items = input.peaks.map(([x, y], id) => ({ id, start: x - y, end: x + y }));
  const i = typeof v['i'] === 'number' && v['i'] < items.length ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < items.length ? v['j'] : null;
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: j === null || j === i ? [] : [j], rejected: [], current: i, boundary: null };
}

export const findingTheNumberOfVisibleMountains = problem<In, number>({
  id: 'finding-the-number-of-visible-mountains',
  title: 'Finding the Number of Visible Mountains',
  source: restCredit(506, 'Finding the Number of Visible Mountains', [
    tufPage('finding-the-number-of-visible-mountains', 'Finding the Number of Visible Mountains'),
    doocs(2345, 'Finding the Number of Visible Mountains'),
    leetcode('finding-the-number-of-visible-mountains', 2345, 'Finding the Number of Visible Mountains'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0506'],
  fields: [
    { name: 'peaks', label: 'Peaks', hint: 'Each peak as "x y" (x from 1 to 20, height y from 1 to 10), separated by semicolons or new lines. 1 to 8 peaks.' },
  ],
  limits: '1–8 peaks, x from 1 to 20, y from 1 to 10. (The original allows up to 100,000 peaks with coordinates up to 100,000.)',
  parse: (raw) => parsePeaks(raw['peaks']),
  oracle({ peaks }) {
    const sp = peaks.map(([x, y]) => [x - y, x + y] as const);
    return sp.filter((a, i) => !sp.some((b, j) => j !== i && b[0] <= a[0] && a[1] <= b[1])).length;
  },
  format: (o) => S(o),
  pic: bases,
  brute: {
    name: 'Check every peak against every mountain',
    idea: 'A peak (x, y) is covered by mountain (x2, y2) when it sits on or under that mountain\'s slopes: y <= y2 - |x - x2|. Test every peak against every other mountain and count the peaks nobody covers. About n² tests.',
    watch: ['i', 'j', 'hidden', 'count'],
    listing: `function solve({ peaks }) {
  let count = 0;
  let i = 0;
  let j = 0;
  let hidden = false;
  for (i = 0; i < peaks.length; i++) {
    hidden = false;
    for (j = 0; j < peaks.length; j++) {
      if (j !== i && Math.abs(peaks[i][0] - peaks[j][0]) <= peaks[j][1] - peaks[i][1]) {
        hidden = true;
      }
    }
    if (!hidden) {
      count += 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of visible mountains at zero.', 'No peak has been checked yet.', 'It grows by one for each peak found uncovered.', 'Collecting the visible peaks in a list would answer a bigger question than asked.', 'Counting items that pass a test.'),
      N(3, 'Declares i, the peak being tested.', 'Declaring the counters up front lets the panel show them from the first step.', 'The for loop below sets it.', 'A let inside the for header hides it before the loop starts.', 'Setting up a nested loop.'),
      N(4, 'Declares j, the mountain that might cover peak i.', 'The inner loop moves it over every mountain.', 'The inner for loop sets it.', 'Same reason as i: declared once, reused.', 'Setting up a nested loop.'),
      N(5, 'Declares hidden, whether some mountain covers peak i.', 'The decision for peak i is made only after looking at every other mountain.', 'It is reset to false for each new peak.', 'Breaking out on the first cover would be faster but the answer is the same.', 'A flag gathered over an inner loop.'),
      N(6, 'Picks the peak i to test.', 'Each mountain is visible or not on its own, so each needs a verdict.', 'i runs over every index.', 'Sorting first allows a single pass; this version stays plain.', 'The outer loop of an all-pairs check.'),
      N(7, 'Assumes peak i is visible until a cover is found.', 'Visible means "no mountain covers it", so the default is not hidden.', 'Resetting the flag drops the previous peak\'s verdict.', 'Forgetting the reset would mark every later peak hidden.', 'Resetting a flag per outer pass.'),
      N(8, 'Tries every mountain j as a possible cover.', 'Any other mountain, taller or not, could cover peak i.', 'j runs over every index, including i, which the test skips.', 'Starting j at i + 1 would miss covers that come earlier in the list.', 'The inner loop of an all-pairs check.'),
      N(9, 'Tests whether mountain j covers peak i.', 'Mountain j\'s slopes drop by 1 per step, so at x its height is y2 - |x - x2|; a peak at or below that is covered.', 'j must differ from i; equal peaks cover each other, so both end up hidden.', 'Converting to base intervals [x - y, x + y] gives the same test as containment.', 'Point-in-triangle tests for 45-degree triangles.'),
      N(10, 'Marks peak i as covered.', 'One covering mountain is enough to hide it.', 'The flag stays true for the rest of the inner loop.', 'A break here would skip the remaining j without changing the answer.', 'Recording that a witness was found.'),
      N(13, 'Checks whether peak i stayed uncovered.', 'Only peaks that no other mountain covers are visible.', 'hidden is still false when no j covered it.', 'Counting hidden peaks and subtracting from n gives the same answer.', 'Turning a gathered flag into a verdict.'),
      N(14, 'Counts peak i as visible.', 'No other mountain covers it.', 'count grows by one.', 'count++ is the same.', 'Tallying items that pass a test.'),
      N(17, 'Returns the number of visible mountains.', 'Every peak has a verdict.', 'count holds the total.', 'Returning the visible peaks themselves would be a different question.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every peak is tested against every mountain, n × n constant-time tests, with only a few counters kept.' },
  },
  optimal: {
    name: 'Sort the bases, sweep with the furthest reach',
    idea: 'Turn each mountain into its base [x - y, x + y]. A peak is covered exactly when its base lies inside another base. Sort by left end (ties: wider first), then sweep keeping the furthest right end seen: a base that does not pass it is nested and hidden. Identical bases hide each other.',
    watch: ['spans', 'i', 'same', 'dup', 'reach', 'count'],
    listing: `function solve({ peaks }) {
  const spans = peaks.map(([x, y]) => [x - y, x + y]);
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let count = 0;
  let reach = 0;
  let i = 0;
  let same = false;
  let dup = false;
  for (i = 0; i < spans.length; i++) {
    same = i > 0 && spans[i - 1][0] === spans[i][0] && spans[i - 1][1] === spans[i][1];
    dup = same || (i + 1 < spans.length && spans[i + 1][0] === spans[i][0] && spans[i + 1][1] === spans[i][1]);
    if (spans[i][1] > reach) {
      reach = spans[i][1];
      if (!dup) {
        count += 1;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Turns every peak into the base of its mountain on the ground.', 'Slopes of 1 mean the base runs from x - y to x + y, and covering a peak is the same as containing its base.', 'map builds one [left, right] pair per peak.', 'Working with triangles directly needs the absolute-value test for every pair.', 'Turning a geometry question into intervals.'),
      N(3, 'Sorts bases by left end, and wider first when left ends tie.', 'After this, any base that could contain the current one has already been seen.', 'Compare left ends; on a tie, the larger right end goes first.', 'Sorting ties narrower-first would let a nested base slip past the reach test.', 'The usual set-up for nested-interval detection.'),
      N(4, 'Starts the count of visible mountains at zero.', 'No base has been examined yet.', 'It grows by one per visible mountain.', 'Counting hidden ones and subtracting also works.', 'Counting during a sweep.'),
      N(5, 'Starts reach, the furthest right end seen so far, at 0.', 'A base whose right end does not pass reach sits inside an earlier base.', 'Every right end is at least 2, so 0 never blocks the first base.', '-Infinity would also work but shows oddly in the panel.', 'Tracking a running maximum in a sweep.'),
      N(6, 'Declares i, the base being examined.', 'Declared up front so the panel shows it from the first step.', 'The for loop below sets it.', 'A let in the for header would hide it before the loop.', 'Setting up the sweep counter.'),
      N(7, 'Declares same, whether the base equals the one before it.', 'Equal bases are the one case where the reach test alone is not enough.', 'Recomputed for each base.', 'A frequency map of bases would also find duplicates, at the cost of more memory.', 'Spotting repeats in sorted data.'),
      N(8, 'Declares dup, whether this base has a twin anywhere.', 'Twin mountains hide each other, so neither may be counted.', 'In sorted order a twin is always a neighbour.', 'Checking only the previous neighbour would count the first copy wrongly.', 'Flagging duplicates in sorted data.'),
      N(9, 'Sweeps the bases in sorted order.', 'Each base needs one verdict, and the order guarantees possible containers come first.', 'i runs over every index of the sorted list.', 'A second pass is not needed: one sweep decides everything.', 'The main loop of a sorted sweep.'),
      N(10, 'Checks whether the previous base is identical.', 'Sorted order puts identical bases next to each other.', 'Both ends must match; i > 0 guards the read.', 'Comparing only left ends would treat nested bases as twins.', 'Comparing neighbours in sorted data.'),
      N(11, 'Sets dup if either neighbour is identical.', 'The first copy of a twin pair has its twin after it, not before.', 'same covers the previous neighbour; the second part checks the next one.', 'Looking only backwards would count the first copy as visible.', 'Two-sided duplicate check in sorted data.'),
      N(12, 'Checks whether this base reaches past every earlier base.', 'Earlier bases start no later; if none reaches as far, none contains this one.', 'Strictly greater: reaching exactly as far means it is contained (peak on a slope).', 'Using >= would count peaks lying on another mountain\'s slope.', 'The nested-interval test of a sweep.'),
      N(13, 'Moves reach out to this base\'s right end.', 'Later bases must now pass this one too.', 'reach becomes the larger right end.', 'Updating reach only for counted bases would let a twin\'s copy slip through.', 'Updating a running maximum.'),
      N(14, 'Checks that this base has no twin.', 'An identical mountain covers it, even though no wider one does.', 'dup was set by the neighbour checks.', 'Skipping this would count both copies of twin mountains.', 'The duplicate rule of the problem.'),
      N(15, 'Counts this mountain as visible.', 'No earlier base contains it and it has no twin.', 'count grows by one.', 'count++ is the same.', 'Tallying sweep survivors.'),
      N(19, 'Returns the number of visible mountains.', 'Every base has been judged.', 'count holds the total.', 'Returning the visible peaks would need their original indices.', 'The end of a sorted sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n bases dominates; the sweep is one pass with O(1) work per base. The list of bases takes O(n) memory.' },
  },
  teaching: {
    statement: 'Each mountain is a right isosceles triangle standing on the ground: its peak is at (x, y) and both slopes fall by one unit per unit sideways. A mountain is visible when its peak is not inside another mountain and not on another mountain\'s slope. Two mountains with the same peak hide each other. Count the visible mountains.',
    inputFormat: 'peaks: a list of peaks, each written "x y", separated by semicolons or new lines.',
    outputFormat: 'One whole number: how many mountains can be seen.',
    intuition: 'A mountain\'s base on the ground is [x - y, x + y], and one peak is covered by another mountain exactly when its base fits inside that mountain\'s base. So the question is "how many intervals are not contained in another one", a classic sort-and-sweep.',
    bruteForce: 'Test every peak against every other mountain with y <= y2 - |x - x2|. O(n²) time, O(1) memory.',
    optimal: 'Map to bases, sort by left end (wider first on ties), sweep keeping the furthest right end; a base that does not pass it is nested. Exclude identical bases. O(n log n) time, O(n) memory.',
    edgeCases: ['A single peak → 1 visible mountain.', 'Two identical peaks → both hidden, even if nothing else covers them.', 'A peak exactly on another mountain\'s slope is hidden.', 'Bases sharing a left end: the wider one must come first in the sort.'],
    mistakes: ['Counting one copy of twin mountains as visible.', 'Using >= for the reach test, which counts peaks that lie on a slope.', 'Sorting ties by the narrower base first, so a nested base looks visible.', 'Comparing peak heights only: a taller mountain far away covers nothing.'],
    hints: ['Where does each mountain touch the ground?', 'When is a peak covered, in terms of the two bases?', 'After sorting by left end, what single number tells whether the current base is inside an earlier one?'],
    interview: 'Say the triangle-to-interval mapping first; it turns the problem into counting intervals not contained in another. Then the sort with tie-break and the reach sweep, and call out the duplicate rule explicitly. Mention the O(n²) check as the baseline.',
  },
  examples: [
    { name: 'One mountain hidden inside another', raw: { peaks: '3 2; 7 3; 6 1; 12 2' }, why: 'The small peak at (6, 1) sits under the mountain at (7, 3); the other three are visible.' },
    { name: 'Twin mountains', raw: { peaks: '5 3; 5 3; 9 1' }, why: 'The two identical peaks hide each other, so only the mountain at (9, 1) counts.' },
    { name: 'A single peak', raw: { peaks: '4 4' }, why: 'The smallest input: one mountain, nothing can hide it.' },
    { name: 'Slope and shared left end', raw: { peaks: '6 4; 8 2; 3 2; 4 3' }, why: '(8, 2) lies exactly on a slope of (6, 4), and (3, 2) shares its left end with the wider (4, 3); both are hidden.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_PEAKS);
    const out: string[] = [];
    for (let k = 0; k < n; k++) {
      if (k > 0 && rand() < 0.2) out.push(out[randInt(rand, 0, k - 1)] as string);
      else out.push(`${S(randInt(rand, 1, 20))} ${S(randInt(rand, 1, rand() < 0.5 ? 4 : 10))}`);
    }
    return { peaks: out.join('; ') };
  },
});
