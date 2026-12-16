import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly quality: number[];
  readonly wage: number[];
  readonly k: number;
}

const TITLE = 'Minimum Cost to Hire K Workers';

const header = solveNote(
  'returns the smallest total pay for a group of exactly k workers, where everyone is paid at the same rate per unit of quality and nobody gets less than their minimum wage',
  'quality, wage and k',
  'A plain function is enough; the group can be described by its quality total and its highest rate.',
  'Fair-pay group pricing: a shared rate per unit of work that must satisfy every member.',
);

function heapPic(v: Vars): Viz {
  const heap = Array.isArray(v['heap']) ? (v['heap'] as number[]) : [];
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const pending: string[] = [];
  if (typeof v['w'] === 'number') pending.push(`worker #${S(v['w'])}`);
  if (typeof v['ratio'] === 'number') pending.push(`rate ${v['ratio'].toFixed(3)}`);
  if (typeof v['sumQ'] === 'number') pending.push(`quality total ${S(v['sumQ'])}`);
  if (typeof v['best'] === 'number' && Number.isFinite(v['best'])) pending.push(`best ${v['best'].toFixed(3)}`);
  return { kind: 'heap', values: [...heap], highlight, pending, output: [] };
}

export const minimumCostToHireKWorkers = problem<In, number>({
  id: 'minimum-cost-to-hire-k-workers',
  title: TITLE,
  source: xCredit('x061', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-cost-to-hire-k-workers'),
    doocs(857, TITLE),
    leetcode('minimum-cost-to-hire-k-workers', 857, TITLE),
  ]),
  family: 'heap',
  catalogueIds: ['x061'],
  fields: [
    { name: 'quality', label: 'Quality', hint: 'Whole numbers from 1 to 10, separated by commas. 1 to 7 of them, one per worker.' },
    { name: 'wage', label: 'Minimum wage', hint: 'Whole numbers from 1 to 40, one per worker, in the same order as quality.' },
    { name: 'k', label: 'Workers to hire k', hint: 'A whole number from 1 up to the number of workers.' },
  ],
  limits: '1–7 workers; quality 1–10; wage 1–40; 1 ≤ k ≤ number of workers. (The original allows up to 10,000 workers with quality and wage up to 10,000; seven keeps the try-every-group search readable.)',
  parse(raw): Parsed<In> {
    const q = intList(raw['quality'], 'quality', { min: 1, max: 7, lo: 1, hi: 10 });
    if (!q.ok) return q;
    const w = intList(raw['wage'], 'wage', { min: 1, max: 7, lo: 1, hi: 40 });
    if (!w.ok) return w;
    if (w.input.length !== q.input.length) {
      return { ok: false, errors: [{ field: 'wage', message: `There are ${S(q.input.length)} quality values but ${S(w.input.length)} wages; give one of each per worker.` }] };
    }
    const k = intValue(raw['k'], 'k', 1, q.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { quality: q.input, wage: w.input, k: k.input } };
  },
  oracle({ quality, wage, k }) {
    const n = quality.length;
    let best = Infinity;
    for (let c = 0; c < n; c++) {
      const others: number[] = [];
      for (let j = 0; j < n; j++) {
        if (j !== c && (wage[j] ?? 0) * (quality[c] ?? 1) <= (wage[c] ?? 0) * (quality[j] ?? 1)) others.push(quality[j] ?? 0);
      }
      if (others.length < k - 1) continue;
      others.sort((x, y) => x - y);
      let total = quality[c] ?? 0;
      for (let t = 0; t < k - 1; t++) total += others[t] ?? 0;
      best = Math.min(best, ((wage[c] ?? 0) / (quality[c] ?? 1)) * total);
    }
    return best;
  },
  format: (o) => o.toFixed(5),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.quality.length) marks['i'] = v['i'];
    if (typeof v['start'] === 'number' && v['start'] < input.quality.length) marks['start'] = v['start'];
    return arrayViz(input.quality, { marks, highlight: typeof v['i'] === 'number' && v['i'] < input.quality.length ? [v['i']] : [] });
  },
  brute: {
    name: 'Try every group of k workers',
    idea: 'Build every group of exactly k workers. A group must be paid at the highest wage-per-quality rate among its members, so its cost is that rate times its total quality. Keep the cheapest. There are C(n, k) groups, up to 2^n.',
    watch: ['best', 'start', 'count', 'sumQ', 'ratio', 'i'],
    listing: `function solve({ quality, wage, k }) {
  let best = Infinity;
  function pick(start, count, sumQ, ratio) {
    if (count === k) {
      best = Math.min(best, ratio * sumQ);
      return;
    }
    for (let i = start; i < quality.length; i++) {
      pick(i + 1, count + 1, sumQ + quality[i], Math.max(ratio, wage[i] / quality[i]));
    }
  }
  pick(0, 0, 0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at Infinity, so any real group cost replaces it.', 'The answer is the minimum over all groups, and no group has been priced yet.', 'Infinity is larger than every finite number.', 'Starting at a huge number like 1e9 works too but is a guess about the limits.', 'A running minimum with a sentinel.'),
      N(3, 'Declares pick, which extends the current group with workers from index start on.', 'Choosing workers in increasing index order lists each group exactly once.', 'count is the group size so far, sumQ its total quality, ratio its highest wage/quality rate.', 'Passing the member list itself would work but the cost needs only these two numbers.', 'Enumerating combinations by recursion.'),
      N(4, 'Checks whether the group already has k workers.', 'A full group can be priced; adding more is not allowed.', 'A single comparison of count with k.', 'Checking at the loop instead would need the same test in two places.', 'The base case of a combination search.'),
      N(5, 'Prices the full group and keeps the cheaper of it and best.', 'Everyone is paid ratio per unit of quality, the smallest rate that meets every minimum wage.', 'ratio * sumQ is the group cost; Math.min keeps the smaller.', 'Paying each worker their own wage would break the equal-rate rule.', 'Scoring a finished candidate.'),
      N(6, 'Returns from a full group.', 'Nothing more can be added to it.', 'An empty return ends this call.', 'Letting the loop run would try to build groups larger than k.', 'Stopping recursion at a complete choice.'),
      N(8, 'Tries each worker from index start on as the next member.', 'Starting at start keeps the members in index order, so no group repeats.', 'i runs from start to the last index.', 'Starting at 0 would build each group in every order, k! times.', 'The choice loop of a combination search.'),
      N(9, 'Adds worker i and recurses for the rest of the group.', 'The group grows by one: its quality total rises and its rate may rise.', 'The next call starts after i, with count + 1, the new total, and the larger rate.', 'Pushing to a shared list and popping after the call works too, with more lines.', 'Branching on one more chosen item.'),
      N(12, 'Starts the search with an empty group.', 'Every group begins with no workers, no quality and no rate.', 'pick(0, 0, 0, 0) explores every combination.', 'A rate of 0 is safe because every real rate is positive.', 'The entry call of a recursive search.'),
      N(13, 'Returns the cheapest group cost found.', 'Every group of k workers has been priced.', 'best holds the minimum.', 'Returning the group itself would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(C(n,k)·k)', space: 'O(n)', reason: 'Every group of k is built once with O(k) calls on its path, at most 2^n groups in all; the recursion is at most k deep.' },
  },
  optimal: {
    name: 'Sort by rate, keep the k smallest qualities in a max-heap',
    idea: 'Visit workers by increasing wage/quality rate. When worker w is visited, every earlier worker has a rate no higher, so w\'s rate is enough for any group drawn from them. The best such group has the smallest total quality: keep the k smallest qualities in a max-heap and price them at w\'s rate.',
    watch: ['order', 'heap', 'sumQ', 'best', 'w', 'ratio', 'i', 'p', 'j', 'c'],
    pic: heapPic,
    listing: `function solve({ quality, wage, k }) {
  const order = quality.map((_, i) => i).sort((a, b) => wage[a] / quality[a] - wage[b] / quality[b]);
  const heap = [];
  let sumQ = 0;
  let best = Infinity;
  for (const w of order) {
    const ratio = wage[w] / quality[w];
    heap.push(quality[w]);
    sumQ += quality[w];
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1] < heap[i]) {
      const p = (i - 1) >> 1;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
    if (heap.length > k) {
      sumQ -= heap[0];
      heap[0] = heap[heap.length - 1];
      heap.pop();
      let j = 0;
      while (2 * j + 1 < heap.length) {
        let c = 2 * j + 1;
        if (c + 1 < heap.length && heap[c + 1] > heap[c]) c++;
        if (heap[j] >= heap[c]) break;
        [heap[j], heap[c]] = [heap[c], heap[j]];
        j = c;
      }
    }
    if (heap.length === k) {
      best = Math.min(best, ratio * sumQ);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Lists the worker indices sorted by wage per unit of quality, lowest first.', 'Visiting in rate order means the current worker\'s rate covers everyone seen before.', 'map makes the indices; sort compares wage/quality for each pair.', 'Sorting [rate, quality] pairs works too; indices keep the inputs untouched.', 'Fixing the "most demanding member" by sorting on it.'),
      N(3, 'Creates an empty max-heap of qualities.', 'The group should keep the k smallest qualities seen, and the largest of them must be easy to drop.', 'A plain array as a binary heap: the parent of slot x is slot (x - 1) >> 1.', 'A sorted list costs O(k) per insert; the heap costs O(log k).', 'Keeping the k smallest values of a stream.'),
      N(4, 'Starts the quality total of the heap at 0.', 'The group cost is the rate times this total, so it is kept up to date.', 'It rises on every push and falls on every pop.', 'Summing the heap each time would cost O(k) per worker.', 'A running sum beside a heap.'),
      N(5, 'Starts best at Infinity.', 'No group has been priced yet; the first real cost replaces it.', 'Infinity is larger than every finite cost.', 'A huge constant works but guesses at the limits.', 'A running minimum with a sentinel.'),
      N(6, 'Visits the workers in increasing rate order.', 'Each visited worker is tried as the member with the highest rate.', 'for-of hands each index from order to w.', 'An index loop over order does the same.', 'One pass over a sorted list.'),
      N(7, 'Works out worker w\'s rate, wage divided by quality.', 'Everyone in a group drawn from workers seen so far can be paid at this rate and meet their wage.', 'A plain division; it is the largest rate seen so far.', 'Comparing rates by cross-multiplication avoids decimals but the cost needs the rate anyway.', 'The pay rate a whole group must share.'),
      N(8, 'Pushes w\'s quality onto the heap.', 'w joins the candidate group.', 'push puts it in the last slot; it then sifts up.', 'Pushing the index would need quality[] lookups in every comparison.', 'The first half of a heap insert.'),
      N(9, 'Adds w\'s quality to the total.', 'The total must match what is in the heap.', 'sumQ grows by quality[w].', 'Recomputing from the heap later would be slower.', 'Keeping a sum in step with a heap.'),
      N(10, 'Points i at the new value\'s slot.', 'Sift-up starts where the value landed.', 'The last index of the heap.', 'A recursive sift-up works too.', 'Starting a sift-up.'),
      N(11, 'Keeps moving up while the parent is smaller.', 'In a max-heap every parent is at least its children.', 'Compares with the parent at (i - 1) >> 1 and stops at the root.', 'Using > instead would build a min-heap.', 'The loop of a heap sift-up.'),
      N(12, 'Works out the parent slot p.', 'The value swaps with its parent and continues from there.', '(i - 1) >> 1 halves i - 1, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Heap index arithmetic.'),
      N(13, 'Swaps the value with its parent.', 'The larger value must sit above.', 'Destructuring assignment swaps the two slots.', 'A temporary variable does the same in three lines.', 'The swap inside a sift.'),
      N(14, 'Moves i up to the parent slot.', 'The value may need to rise further.', 'i takes the value of p.', 'Recomputing the slot from scratch would be slower.', 'Advancing a sift-up.'),
      N(16, 'Checks whether the heap now holds more than k qualities.', 'A group has exactly k workers, so one must leave.', 'Compares the heap size with k.', 'Checking >= k would drop a worker the group still needs.', 'Capping a heap at size k.'),
      N(17, 'Takes the largest quality out of the total.', 'Dropping the largest quality makes the total, and so the cost, as small as possible.', 'heap[0] is the maximum of the max-heap.', 'Dropping the newest worker instead could keep a heavier one.', 'Evicting the worst member of a top-k set.'),
      N(18, 'Moves the last heap value into the root slot.', 'The root is being removed; the last value fills the gap.', 'A plain assignment from the final slot to slot 0.', 'shift() would break the heap layout.', 'The first half of a heap pop.'),
      N(19, 'Removes the duplicated last slot.', 'Its value now lives at the root.', 'pop drops the final element.', 'Splicing at 0 would shift every element.', 'Shrinking a heap after removing its top.'),
      N(20, 'Starts the sift-down at the root, j = 0.', 'The moved value may be smaller than its children.', 'j is the slot of the value being pushed down.', 'A recursive sift-down works too.', 'Starting a sift-down.'),
      N(21, 'Keeps going while slot j has at least one child.', 'A value with no children is already in place.', 'The left child of j is 2j + 1; it must be inside the heap.', 'Checking only the right child misses odd sizes.', 'The loop of a heap sift-down.'),
      N(22, 'Picks the left child as the first candidate c.', 'The value is compared with its larger child.', 'The left child of j is 2j + 1.', 'Starting with the right child would need its own bounds check.', 'Choosing a child during a sift-down.'),
      N(23, 'Switches to the right child when it exists and is larger.', 'Swapping with the larger child keeps both subtrees valid.', 'Bounds check, then comparison, then c moves by one.', 'Always using the left child can break the heap rule.', 'Picking the larger child in a max-heap.'),
      N(24, 'Stops once the value is at least its larger child.', 'The heap rule now holds below this slot.', 'One comparison with the chosen child.', 'Using > makes equal values keep swapping.', 'Ending a sift-down early.'),
      N(25, 'Swaps the value with its larger child.', 'The larger child must move above it.', 'Destructuring assignment swaps the two slots.', 'A temporary variable does the same in three lines.', 'The swap inside a sift-down.'),
      N(26, 'Moves j down to the child slot.', 'The value may need to sink further.', 'j takes the value of c.', 'Recomputing from scratch would be slower.', 'Advancing a sift-down.'),
      N(29, 'Checks whether the heap holds exactly k workers.', 'Only a full group can be priced.', 'Compares the heap size with k.', 'Pricing smaller groups would give costs for groups that are not allowed.', 'Acting only once a window is full.'),
      N(30, 'Prices the group at w\'s rate and keeps the cheaper cost.', 'Every member\'s rate is at most w\'s, so paying everyone at w\'s rate meets every wage.', 'ratio * sumQ; Math.min keeps the smaller of it and best.', 'Using each member\'s own rate would underpay the others.', 'Scoring the best group for a fixed captain.'),
      N(33, 'Returns the smallest group cost found.', 'Every worker has been tried as the highest-rate member.', 'best holds the minimum.', 'Returning the group needs the heap contents saved at the best moment.', 'The end of a sorted sweep with a heap.'),
    ],
    complexity: { time: 'O(n log n + n log k)', space: 'O(n + k)', reason: 'Sorting by rate costs O(n log n); each worker is pushed once and popped at most once from a heap of size k + 1. The order list takes O(n) and the heap O(k).' },
  },
  teaching: {
    statement: 'There are n workers. Worker i has a quality and a minimum wage. Hire exactly k of them. Inside the hired group, pay must be proportional to quality (everyone gets the same amount per unit of quality), and every worker must get at least their minimum wage. Return the smallest total pay possible (a decimal; answers within 10^-5 count).',
    inputFormat: 'quality and wage: two lists of the same length, one entry per worker. k: how many workers to hire.',
    outputFormat: 'One decimal number: the smallest total pay, shown with five digits after the point.',
    intuition: 'Fix the shared rate (pay per unit of quality). It must be at least wage/quality for every member, so the group is paid at the largest member rate. If worker w sets that rate, the best partners are the other workers with a rate no higher and the smallest qualities. Sorting by rate and keeping the k smallest qualities so far tries every w as the rate-setter.',
    bruteForce: 'Try every group of k workers, price it at its highest rate times its total quality: O(C(n,k)·k), up to O(2^n).',
    optimal: 'Sort by rate; sweep, pushing each quality into a max-heap of size k with a running sum; whenever the heap holds k values, price them at the current rate: O(n log n + n log k).',
    edgeCases: ['k = 1 → the cheapest single worker, which is the smallest wage.', 'k = n → everyone is hired at the highest rate.', 'Equal rates → any of them can set the rate; the cost is the same.', 'One worker with a huge rate → is only hired if k forces it.'],
    mistakes: ['Paying each worker their own wage, which breaks the same-rate rule.', 'Pricing the group at the lowest member rate, which underpays the others.', 'Dropping the newest worker instead of the largest quality when the heap overflows.', 'Comparing rates with integer division.'],
    hints: ['In a hired group, which member decides the rate everyone is paid?', 'If that member is fixed, which other workers can join, and which of them make the group cheapest?', 'How can you keep "the k smallest qualities so far" as you sweep?'],
    interview: 'Explain that the cost of a group is maxRate × totalQuality. Fix the max-rate worker by sorting, then minimise total quality with a size-k max-heap. Mention the floating-point output and the tolerance.',
  },
  examples: [
    { name: 'Two lowest-rate workers win', raw: { quality: '4, 8, 2, 5', wage: '20, 32, 6, 15', k: '2' }, why: 'The cheapest pair is the two lowest-rate workers, paid at the higher of their two rates.' },
    { name: 'Heap drops a heavy worker', raw: { quality: '9, 1, 6, 2, 3, 7', wage: '9, 4, 30, 6, 6, 21', k: '3' }, why: 'A low-rate but heavy worker is pushed out of the heap once lighter workers arrive.' },
    { name: 'k = 1 picks the smallest wage', raw: { quality: '3, 1, 4', wage: '10, 5, 2', k: '1' }, why: 'A group of one is paid exactly its own wage, so the answer is the smallest wage.' },
    { name: 'Hire everyone', raw: { quality: '2, 3', wage: '4, 9', k: '2' }, why: 'k equals n, so the whole team is paid at the highest rate.' },
    { name: 'Larger group with re-sifting', raw: { quality: '5, 2, 8, 3, 6, 1, 4', wage: '10, 8, 8, 9, 12, 5, 16', k: '4' }, why: 'Several overflows force the heap to sift down past both children.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 7);
    const quality = Array.from({ length: n }, (): number => randInt(rand, 1, 10));
    const wage = Array.from({ length: n }, (): number => randInt(rand, 1, rand() < 0.5 ? 12 : 40));
    return { quality: quality.join(', '), wage: wage.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
