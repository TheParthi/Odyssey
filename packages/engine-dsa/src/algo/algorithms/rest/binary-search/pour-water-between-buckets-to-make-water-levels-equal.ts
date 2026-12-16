import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly buckets: number[];
  readonly loss: number;
}

const MAX = 6;
const HI = 30;

const header = solveNote(
  'returns the highest water level every bucket can reach once water is poured between them, with loss percent spilled on every pour',
  'buckets and loss',
  'A plain function is enough: the buckets are only read and one level comes back.',
  'Levelling with transfer losses: moving stock between depots, balancing charge between batteries.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/**
 * Rounds to three decimals. The tiny 4e-4 nudge (a small fraction of the last digit) makes an
 * answer that sits exactly on a rounding boundary round the same way whether it was computed
 * exactly or approached from below by bisection; with these limits no true answer lies that close
 * to a boundary without being on it, so the nudge never changes a correct digit.
 */
const three = (o: number): string => (Math.floor(o * 1000 + 0.5 + 4e-4) / 1000).toFixed(3);

export const pourWaterBetweenBucketsToMakeWaterLevelsEqual = problem<In, number>({
  id: 'pour-water-between-buckets-to-make-water-levels-equal',
  title: 'Pour Water Between Buckets to Make Water Levels Equal',
  source: restCredit(598, 'Pour Water Between Buckets to Make Water Levels Equal', [
    tufPage('pour-water-between-buckets-to-make-water-levels-equal', 'Pour Water Between Buckets to Make Water Levels Equal'),
    doocs(2137, 'Pour Water Between Buckets to Make Water Levels Equal'),
    leetcode('pour-water-between-buckets-to-make-water-levels-equal', 2137, 'Pour Water Between Buckets to Make Water Levels Equal'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0598'],
  fields: [
    { name: 'buckets', label: 'Water in each bucket', hint: '1 to 6 whole numbers from 0 to 30 (gallons), separated by commas.' },
    { name: 'loss', label: 'Loss percent', hint: 'A whole number from 0 to 99: the share of every pour that is spilled.' },
  ],
  limits: '1–6 buckets holding 0–30 gallons each; loss 0–99 percent. Answers are shown to 3 decimals. (The original allows 100,000 buckets of up to 100,000 gallons and accepts answers within 10⁻⁵; six small buckets keep every round visible.)',
  parse(raw): Parsed<In> {
    const b = intList(raw['buckets'], 'buckets', { min: 1, max: MAX, lo: 0, hi: HI });
    if (!b.ok) return b;
    const l = intValue(raw['loss'], 'loss', 0, 99);
    if (!l.ok) return l;
    return { ok: true, input: { buckets: b.input, loss: l.input } };
  },
  oracle({ buckets, loss }) {
    const fits = (v: number): boolean => {
      let give = 0;
      let take = 0;
      for (const w of buckets) {
        if (w > v) give += w - v;
        else take += v - w;
      }
      return give * (100 - loss) >= take * 100;
    };
    const top = Math.max(...buckets);
    let v = Math.min(...buckets);
    for (let step = 10; step > 1e-10; step /= 10) {
      while (v + step <= top && fits(v + step)) v += step;
    }
    return v;
  },
  format: three,
  pic(v, input) {
    const mid = at(v['mid']);
    if (mid === null) return arrayViz(input.buckets, {});
    const givers = input.buckets.flatMap((w, k) => (w > mid ? [k] : []));
    return arrayViz(input.buckets, { highlight: givers });
  },
  brute: {
    name: 'Try every split into givers and receivers',
    idea: 'Sort the buckets. At the final level, the k lowest buckets receive water and the rest give. For a fixed k the balance "what the givers keep after spilling = what the receivers need" is one linear equation in the level, so solve it, and accept it if the level really lies between the k-th and (k+1)-th smallest bucket. Each k re-adds both sides, so this is O(n²).',
    watch: ['b', 'keep', 'k', 'i', 'below', 'above', 'level'],
    pic(v, input) {
      const b = Array.isArray(v['b']) ? (v['b'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
      if (b.length === 0) return arrayViz(input.buckets, {});
      const k = at(v['k']);
      return arrayViz(b, { marks: k !== null && k < b.length ? { k } : {}, range: k !== null && k <= b.length ? [0, k - 1] : null });
    },
    listing: `function solve({ buckets, loss }) {
  const b = buckets.slice().sort((x, y) => x - y);
  const keep = 100 - loss;
  for (let k = 1; k < b.length; k++) {
    let below = 0;
    for (let i = 0; i < k; i++) {
      below += b[i];
    }
    let above = 0;
    for (let i = k; i < b.length; i++) {
      above += b[i];
    }
    const level = (above * keep + below * 100) / ((b.length - k) * keep + k * 100);
    if (level >= b[k - 1] && level <= b[k]) {
      return level;
    }
  }
  return b[0];
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the buckets, b.', 'Sorted, the receivers are always a run at the front and the givers the rest.', 'slice copies; sort with x - y orders by value, not as text.', 'Sorting buckets itself would change the caller\'s data.', 'Sorting so a split point describes a whole partition.'),
      N(3, 'Works out keep, the percent of each pour that arrives.', 'Every gallon a giver pours delivers only keep / 100 gallons.', '100 minus the loss percent.', 'Working with fractions like 0.7 would add rounding at every step.', 'Turning a loss rate into a delivery rate.'),
      N(4, 'Tries k receivers: the k lowest buckets.', 'The final level splits the sorted buckets into a low run that receives and a high run that gives.', 'k runs from 1 to n - 1, every split with at least one bucket on each side.', 'Binary searching on k works because the equation\'s fit changes monotonically.', 'Enumerating split points of a sorted list.'),
      N(5, 'Starts the total of the receivers, below, at 0.', 'The receivers\' water decides how much they still need.', 'below grows by one bucket per pass of the next loop.', 'Prefix sums would give this in O(1) and make the whole method O(n log n).', 'Summing the left part of a split.'),
      N(6, 'Walks the k receiving buckets.', 'Every receiver\'s water counts towards below.', 'i runs from 0 to k - 1.', 'A running total kept across k would avoid this loop.', 'Visiting the left part of a split.'),
      N(7, 'Adds bucket i to below.', 'below is the water the receivers already hold.', 'b[i] is added to the total.', 'Counting buckets instead of water would lose the amounts.', 'Accumulating a running sum.'),
      N(9, 'Starts the total of the givers, above, at 0.', 'The givers\' water decides how much they can pour.', 'above grows by one bucket per pass of the next loop.', 'Total minus below would give it without a loop.', 'Summing the right part of a split.'),
      N(10, 'Walks the giving buckets from position k to the end.', 'Every giver\'s water counts towards above.', 'i runs from k to n - 1.', 'Reusing the first loop with a different range would save lines.', 'Visiting the right part of a split.'),
      N(11, 'Adds bucket i to above.', 'above is the water the givers start with.', 'b[i] is added to the total.', 'Subtracting from a grand total would do the same.', 'Accumulating a running sum.'),
      N(13, 'Solves the balance for the level with this split.', 'Givers pour (above - (n - k)·level), keep% of it arrives, and it must equal k·level - below.', 'Rearranged: level = (above·keep + below·100) / ((n - k)·keep + k·100).', 'Searching for the level numerically would also work; here the equation is linear, so it solves exactly.', 'Solving a linear balance equation for one unknown.'),
      N(14, 'Checks that the level fits this split.', 'The solution only counts if the receivers are really at or below it and the givers at or above it.', 'It must lie between b[k - 1] and b[k].', 'Skipping the check would accept a level from the wrong split.', 'Validating a candidate against the assumption that produced it.'),
      N(15, 'Returns the level that fits.', 'Exactly one split\'s solution lies in its own range (or two agree at a shared end).', 'The first fitting k wins.', 'Collecting every candidate and taking the max would also work, at more cost.', 'Ending a search over cases at the consistent one.'),
      N(18, 'Returns the only bucket\'s level.', 'With one bucket there is no split to try and nothing to pour.', 'b[0] is the single bucket.', 'Starting k at 0 would divide by the givers alone and still need a special case.', 'The one-element base case.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Sorting costs O(n log n); each of the n - 1 splits then re-adds all n buckets, which is O(n²). The sorted copy takes O(n) memory.' },
  },
  optimal: {
    name: 'Bisect on the level',
    idea: 'A level is reachable when the water above it, after the spill, covers the water missing below it. Raising the level shrinks the first and grows the second, so reachable levels form a range starting at the lowest bucket. Bisect between the lowest and highest bucket a fixed 27 times; the range then is narrower than 3·10⁻⁷ and its low end is the answer.',
    watch: ['keep', 'lo', 'hi', 'round', 'mid', 'b', 'gap'],
    listing: `function solve({ buckets, loss }) {
  const keep = 100 - loss;
  let lo = Math.min(...buckets);
  let hi = Math.max(...buckets);
  for (let round = 0; round < 27; round++) {
    const mid = (lo + hi) / 2;
    let gap = 0;
    for (const b of buckets) {
      gap += b > mid ? (b - mid) * keep : (b - mid) * 100;
    }
    if (gap >= 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Works out keep, the percent of each pour that arrives.', 'Every gallon poured delivers only keep / 100 gallons.', '100 minus the loss percent.', 'Multiplying by a fraction like 0.7 works but adds rounding.', 'Turning a loss rate into a delivery rate.'),
      N(3, 'Starts lo at the lowest bucket.', 'Every bucket already reaches that level, so it is always reachable.', 'Math.min over the spread buckets.', 'Starting at 0 also works but wastes rounds.', 'The low end of a binary search on a real-valued answer.'),
      N(4, 'Starts hi at the highest bucket.', 'Pouring can never raise every bucket above the fullest one.', 'Math.max over the spread buckets.', 'The average is a tighter bound, but the maximum is simpler to justify.', 'The high end of a binary search on a real-valued answer.'),
      N(5, 'Runs a fixed 27 rounds of bisection.', 'Each round halves the range; 30 / 2²⁷ is about 2·10⁻⁷, finer than the 3 decimals shown.', 'round counts from 0 to 26.', 'Looping while hi - lo > 1e-7 works too, but a fixed count cannot spin forever on rounding.', 'Bisection on real numbers with a known precision.'),
      N(6, 'Tests the middle level, mid.', 'Whether mid is reachable tells which half of the range holds the answer.', 'The exact average of lo and hi, no rounding.', 'Rounding mid would make the search stall on whole numbers.', 'The midpoint of a real-valued bisection.'),
      N(7, 'Starts gap, the water balance at level mid, at 0.', 'A positive balance means the poured water, after the spill, covers what the low buckets need.', 'gap collects arriving water as plus and missing water as minus, both scaled by 100.', 'Two totals, spare and need, compared at the end say the same with one more line per bucket.', 'Summing a signed surplus.'),
      N(8, 'Takes the next bucket, b.', 'Every bucket either has extra or needs some at this level.', 'for...of walks the buckets in input order.', 'An index loop is the same walk.', 'Visiting every item once per test.'),
      N(9, 'Adds the share of bucket b to the balance.', 'Above mid, only keep% of the extra arrives; below mid, the full shortfall is needed.', '(b - mid) · keep when b is above mid, otherwise (b - mid) · 100, which is zero or negative.', 'Dividing by 100 instead of scaling the shortfall would add rounding.', 'Weighing surplus and shortfall at different rates.'),
      N(11, 'Checks whether the balance is not negative.', 'Then the arriving water covers every shortfall, so mid is reachable.', 'gap >= 0 compares keep · spare with 100 · need in one test.', 'Testing gap > 0 would reject a level that is exactly reachable.', 'The feasibility test of a binary search on the answer.'),
      N(12, 'Raises lo to mid.', 'mid is reachable, so the answer is at least mid.', 'lo becomes mid, a reachable level.', 'Remembering mid as "best" separately is the same thing.', 'Keeping the feasible half.'),
      N(14, 'Lowers hi to mid.', 'mid is out of reach, so the answer is below it.', 'hi becomes mid, an unreachable level.', 'There is no mid - 1 on real numbers; the range just halves.', 'Discarding the infeasible half.'),
      N(17, 'Returns lo, the highest level known to be reachable.', 'After 27 rounds the true answer is within about 2·10⁻⁷ above lo.', 'lo is always a reachable level.', 'Returning (lo + hi) / 2 is equally close.', 'Reading the answer of a real-valued bisection.'),
    ],
    complexity: { time: 'O(n log(M/ε))', space: 'O(1)', reason: 'Each of the 27 rounds (log₂ of the range M over the precision ε) walks all n buckets once; only a few totals are kept.' },
  },
  teaching: {
    statement: 'Several buckets hold some gallons of water each. You may pour any amount from one bucket into another, but every time you pour, loss percent of the poured water spills and is gone. Find the highest level that all buckets can be brought to at the same time, and return it as a real number.',
    inputFormat: 'buckets: the gallons in each bucket. loss: the percent spilled from every pour (0 to 99).',
    outputFormat: 'One real number: the highest common level, rounded to 3 decimals here (the original accepts answers within 10⁻⁵).',
    intuition: 'Pick a target level. Buckets above it have extra; buckets below it need water. The target works if the extra, after the spill, is enough. Higher targets mean less extra and more need, so the targets that work are everything up to one cut-off, and you can bisect to find it.',
    bruteForce: 'Sort, try every split into k receivers and n - k givers, solve the balance equation for the level, and keep the split whose level fits between its neighbours: O(n²) with plain re-adding.',
    optimal: 'Bisect on the level between the lowest and highest bucket, a fixed number of rounds, checking feasibility in O(n) each time: O(n log(M/ε)) time, O(1) memory.',
    edgeCases: ['One bucket → nothing to pour; its own level is the answer.', 'loss = 0 → the answer is the plain average.', 'All buckets equal → the answer is that level, with no pouring.', 'High loss (99%) with one big bucket → the level barely rises above the lowest bucket.'],
    mistakes: ['Applying the loss to the receivers\' side instead of to the water poured.', 'Rounding mid to a whole number, which stalls the bisection.', 'Looping "while hi - lo > ε" with too small an ε, which can spin forever on floating-point rounding; a fixed round count is safer.'],
    hints: ['If a level is reachable, is every lower level reachable too?', 'For a target level, how much water must be poured out, and how much of it arrives?'],
    interview: 'Explain the feasibility test first, then why it is monotone, then bisect on a real number with a fixed number of rounds. Mention the exact alternative: sort, and the level solves a linear equation once you know which buckets give and which receive.',
  },
  examples: [
    { name: 'Half of every pour is lost', raw: { buckets: '2, 8, 5', loss: '50' }, why: 'With the lowest bucket receiving and the other two giving, 13 - 2·L poured with half arriving must equal L - 2, so L = 4.25.' },
    { name: 'One bucket', raw: { buckets: '7', loss: '30' }, why: 'Nothing to pour: the answer is the bucket\'s own 7 gallons.' },
    { name: 'No loss gives the average', raw: { buckets: '1, 9, 3, 3', loss: '0' }, why: 'Without spilling, the level is the average 4; the first two splits give 4 too, but 4 is above their receivers\' range, so only k = 3 fits.' },
    { name: 'Almost everything spills', raw: { buckets: '0, 0, 30, 10', loss: '99' }, why: 'Only 1% of each pour arrives, so the two empty buckets rise to only about 0.198 gallons.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.5 ? 3 : MAX);
    const top = rand() < 0.3 ? 5 : HI;
    const buckets = Array.from({ length: n }, () => randInt(rand, 0, top));
    const pick = rand();
    const loss = pick < 0.2 ? 0 : pick < 0.3 ? 99 : randInt(rand, 0, 99);
    return { buckets: buckets.join(', '), loss: S(loss) };
  },
});
