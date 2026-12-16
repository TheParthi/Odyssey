import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the fewest +1 / -1 steps needed so that some k neighbouring entries all become equal',
  'nums and k',
  'A plain function with small helpers keeps each part (add, count below, find median) readable.',
  'Aligning a stretch of readings to one level at least cost: every stretch is pulled to its median.',
);

function picture(v: Vars, input: In): Viz {
  const end = typeof v['r'] === 'number' ? v['r'] : typeof v['i'] === 'number' ? v['i'] + input.k - 1 : null;
  if (end === null || end >= input.nums.length) return arrayViz(input.nums);
  const start = Math.max(0, end - input.k + 1);
  const marks: Record<string, number> = { end };
  return arrayViz(input.nums, { marks, highlight: [end], range: [start, end] });
}

export const minimumOperationsToMakeSubarrayElementsEqual = problem<In, number>({
  id: 'minimum-operations-to-make-subarray-elements-equal',
  title: 'Minimum Operations to Make Subarray Elements Equal',
  source: restCredit(990, 'Minimum Operations to Make Subarray Elements Equal', [
    tufPage('minimum-operations-to-make-subarray-elements-equal', 'Minimum Operations to Make Subarray Elements Equal'),
    doocs(3422, 'Minimum Operations to Make Subarray Elements Equal'),
    leetcode('minimum-operations-to-make-subarray-elements-equal', 3422, 'Minimum Operations to Make Subarray Elements Equal'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0990'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '2 to 10 whole numbers from -50 to 50, separated by commas. Negatives are allowed.' },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 2 up to how many numbers there are.' },
  ],
  limits: '2–10 numbers, each -50 to 50; 2 ≤ k ≤ number of entries. (The original allows 10⁵ numbers from -10⁶ to 10⁶; ten keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 10, lo: -50, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 2, 10);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k (${S(k.input)}) cannot be longer than the list (${S(a.input.length)} numbers).`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i + k <= nums.length; i++) {
      const w = nums.slice(i, i + k);
      for (const target of w) best = Math.min(best, w.reduce((acc, x) => acc + Math.abs(x - target), 0));
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Sort every window and pull it to its median',
    idea: 'For each window of k neighbours, sort a copy, take the middle value (the median) and add up how far each entry is from it. The median minimises the total distance. Each window costs a sort, so the whole thing is about n · k log k.',
    watch: ['i', 'w', 'med', 'j', 'cost', 'best'],
    listing: `function solve({ nums, k }) {
  let best = Infinity;
  for (let i = 0; i + k <= nums.length; i++) {
    const w = nums.slice(i, i + k).sort((x, y) => x - y);
    const med = w[(k - 1) >> 1];
    let cost = 0;
    for (let j = 0; j < k; j++) {
      cost += Math.abs(w[j] - med);
    }
    best = Math.min(best, cost);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at Infinity.', 'Any real window cost is smaller, so the first window replaces it.', 'Infinity compares larger than every number.', 'Starting with the first window\'s cost needs that window computed before the loop.', 'A running minimum with a sentinel.'),
      N(3, 'Visits each window start i.', 'The answer may come from any window of k neighbours.', 'i stops where a full window still fits: i + k <= n.', 'Looping over window ends instead is the same with shifted indices.', 'Enumerating all fixed-length windows.'),
      N(4, 'Copies the window and sorts it, w.', 'In sorted order the median is simply the middle entry.', 'slice copies k entries; sort with x - y orders by value, negatives included.', 'Quickselect finds the median without a full sort, in O(k) on average.', 'Finding an order statistic by sorting.'),
      N(5, 'Takes the median of the window, med.', 'Moving all entries to the median costs the least possible total distance.', 'Index (k - 1) >> 1 is the lower middle; for even k any value between the two middles costs the same.', 'Using the average instead is wrong: it minimises squared distance, not distance.', 'Minimising a sum of absolute differences.'),
      N(6, 'Starts this window\'s cost at 0.', 'The steps for each entry are added to it.', 'A fresh counter for each window.', 'Reusing a counter across windows would mix their costs.', 'Summing a per-item cost.'),
      N(7, 'Visits each entry of the sorted window.', 'Every entry has to be moved to the median.', 'j runs over the k entries.', 'reduce would hide the steps in one line.', 'Looping over a small group.'),
      N(8, 'Adds the steps to move w[j] to the median.', 'One operation changes an entry by 1, so the distance is the number of operations.', 'Math.abs gives the distance whether the entry is above or below.', 'Summing signed differences would let ups cancel downs.', 'Counting unit moves to a target.'),
      N(10, 'Keeps the smaller of best and this window\'s cost.', 'Only one window has to be made equal, so the cheapest wins.', 'Math.min returns the smaller value.', 'An if (cost < best) does the same.', 'Updating a running minimum.'),
      N(12, 'Returns the cheapest window cost.', 'Every window has been priced.', 'best holds the minimum over all windows.', 'Returning the window as well would need its start kept.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · k log k)', space: 'O(k)', reason: 'About n windows, each copied and sorted in O(k log k) and summed in O(k); one window copy is kept at a time.' },
  },
  optimal: {
    name: 'Slide the window over a Fenwick tree of counts and sums',
    idea: 'Number the distinct values in sorted order. Two Fenwick trees (binary indexed trees) hold, for the current window, how many entries have each value and their sum. Sliding the window is one add and one remove. The median is found by walking down the count tree, and the cost is read from the counts and sums below the median.',
    watch: ['r', 'total', 'j', 'step', 't', 'p', 'med', 'c', 's', 'cost', 'best'],
    listing: `function solve({ nums, k }) {
  const vals = [...new Set(nums)].sort((x, y) => x - y);
  const pos = new Map(vals.map((x, j) => [x, j + 1]));
  const m = vals.length;
  const cnt = new Array(m + 1).fill(0);
  const sum = new Array(m + 1).fill(0);
  function add(p, c) {
    for (let j = p; j <= m; j += j & -j) {
      cnt[j] += c;
      sum[j] += c * vals[p - 1];
    }
  }
  function below(p) {
    let c = 0;
    let s = 0;
    for (let j = p; j > 0; j -= j & -j) {
      c += cnt[j];
      s += sum[j];
    }
    return [c, s];
  }
  function kth(t) {
    let p = 0;
    for (let step = 1 << 4; step > 0; step >>= 1) {
      if (p + step <= m && cnt[p + step] < t) {
        p += step;
        t -= cnt[p];
      }
    }
    return p + 1;
  }
  let total = 0;
  let best = Infinity;
  for (let r = 0; r < nums.length; r++) {
    add(pos.get(nums[r]), 1);
    total += nums[r];
    if (r >= k) {
      add(pos.get(nums[r - k]), -1);
      total -= nums[r - k];
    }
    if (r >= k - 1) {
      const p = kth((k + 1) >> 1);
      const med = vals[p - 1];
      const [c, s] = below(p);
      const cost = med * c - s + (total - s) - med * (k - c);
      best = Math.min(best, cost);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct values in increasing order, vals.', 'The Fenwick trees are indexed by a value\'s rank, so ranks must be known first.', 'A Set drops repeats; sort with x - y orders numbers by value.', 'Indexing by the raw value would need room for -10⁶ to 10⁶ in the original.', 'Coordinate compression before a Fenwick tree.'),
      N(3, 'Maps each value to its rank, pos, counting from 1.', 'Fenwick trees are easiest with positions 1 to m.', 'map pairs each value with its index + 1, and Map turns the pairs into a lookup.', 'A binary search in vals each time would also find the rank.', 'Turning values into compact indices.'),
      N(4, 'Stores the number of distinct values, m.', 'It is the size of both trees and the bound of their loops.', 'vals.length after removing repeats.', 'Using nums.length would only waste a little room.', 'Sizing an index structure.'),
      N(5, 'Makes the count tree, cnt, all zeros.', 'It answers "how many window entries have rank ≤ p?" quickly.', 'Slot 0 is unused; slots 1..m each cover a block of ranks.', 'A plain count array would need O(m) to add up a prefix.', 'Fenwick tree storage.'),
      N(6, 'Makes the sum tree, sum, all zeros.', 'It answers "what do the window entries with rank ≤ p add up to?".', 'Same layout as cnt, holding sums instead of counts.', 'Keeping sorted window values and summing them costs O(k) per window.', 'A second Fenwick tree over the same positions.'),
      N(7, 'Declares add(p, c): adds c copies of the value of rank p to the window.', 'Sliding the window adds one entry (c = 1) and removes one (c = -1).', 'It updates every tree slot whose block covers rank p.', 'Rebuilding the trees per window would cost O(m) each time.', 'Point update in a Fenwick tree.'),
      N(8, 'Walks up the slots that cover rank p.', 'Every slot whose block includes p must change.', 'j & -j is the lowest set bit of j, the size of j\'s block; adding it jumps to the next covering slot.', 'Updating all slots from p to m would be O(m).', 'The update loop of a Fenwick tree.'),
      N(9, 'Changes the count in slot j by c.', 'The block of slot j now holds one more (or one fewer) entry.', 'c is +1 for an entry entering, -1 for one leaving.', 'Separate add and remove functions would repeat this loop.', 'Maintaining counts under insert and delete.'),
      N(10, 'Changes the sum in slot j by c times the value.', 'The block\'s total must follow the same entry in or out.', 'vals[p - 1] is the value of rank p.', 'Passing the value as an argument would work as well.', 'Maintaining sums alongside counts.'),
      N(13, 'Declares below(p): how many window entries have rank ≤ p, and their sum.', 'The cost formula needs both for the entries not above the median.', 'It reads the two trees over the prefix 1..p.', 'Walking a sorted window list would be O(k).', 'Prefix query in a Fenwick tree.'),
      N(14, 'Starts the count of the prefix at 0.', 'Slot counts are added to it as the walk goes down.', 'A fresh local counter for this query.', 'Reusing an outer variable would carry stale values.', 'Accumulating a prefix query.'),
      N(15, 'Starts the sum of the prefix at 0.', 'Slot sums are added to it alongside the counts.', 'A fresh local total for this query.', 'Two separate query functions would repeat the loop.', 'Accumulating a prefix query.'),
      N(16, 'Walks down through the slots that make up the prefix 1..p.', 'Their blocks are disjoint and together cover exactly 1..p.', 'Subtracting the lowest set bit j & -j jumps to the next block to the left.', 'Adding every rank from 1 to p one by one is O(p).', 'The query loop of a Fenwick tree.'),
      N(17, 'Adds this block\'s count.', 'The prefix count is the sum of its blocks\' counts.', 'cnt[j] is the count for the block ending at j.', 'Nothing simpler covers several ranks at once.', 'Summing disjoint blocks.'),
      N(18, 'Adds this block\'s sum.', 'The prefix total is the sum of its blocks\' totals.', 'sum[j] is the total for the block ending at j.', 'Nothing simpler covers several ranks at once.', 'Summing disjoint blocks.'),
      N(20, 'Returns the count and the sum of the prefix.', 'The caller needs both numbers for the cost.', 'A two-item array, destructured by the caller.', 'An object { c, s } reads the same.', 'Returning two results from one walk.'),
      N(22, 'Declares kth(t): the rank of the t-th smallest entry in the window.', 'The median is the ((k + 1) / 2)-th smallest, rounded down.', 'It descends the count tree by halving step sizes.', 'Binary searching a rank with below() each time costs O(log² m).', 'Order-statistic search in a Fenwick tree.'),
      N(23, 'Starts at position 0, before every rank.', 'p will become the largest position whose prefix still holds fewer than t entries.', 'Each accepted step moves p right.', 'Starting at m and moving left needs suffix counts.', 'Binary lifting from the left.'),
      N(24, 'Tries jump sizes 16, 8, 4, 2, 1.', 'Fenwick blocks have power-of-two sizes, so these jumps line up with single slots.', '16 is a power of two at least m (m ≤ 10 here); step halves each pass.', 'Starting at the highest power of two not above m saves a pass or two.', 'Descending by powers of two.'),
      N(25, 'Checks whether jumping by step stays inside and still holds fewer than t entries.', 'If so, the t-th smallest lies further right.', 'cnt[p + step] is exactly the count of ranks p + 1 .. p + step.', 'Using <= t would overshoot and land past the median.', 'The test of a binary-lifting search.'),
      N(26, 'Jumps right by step.', 'Every entry up to the new p is smaller than the one sought.', 'p grows by the step size.', 'Moving one rank at a time is O(m).', 'Advancing a binary-lifting search.'),
      N(27, 'Lowers t by the entries just skipped.', 'The search now looks for the t-th entry after p.', 'cnt[p] (after the jump) counts the skipped block.', 'Keeping a separate skipped counter works the same.', 'Keeping a relative target while descending.'),
      N(30, 'Returns the rank just after p.', 'p is the last position with fewer than t entries, so p + 1 holds the t-th.', 'Ranks start at 1, so this is a valid rank.', 'Returning p and adding 1 at the caller is the same.', 'Finishing an order-statistic search.'),
      N(32, 'Starts the window total at 0.', 'The cost needs the sum of the entries above the median, which is total minus the lower part.', 'It follows the entries entering and leaving.', 'Asking the sum tree for the whole prefix 1..m also gives it.', 'A running sum of a sliding window.'),
      N(33, 'Starts best at Infinity.', 'Any real window cost is smaller, so the first window replaces it.', 'Infinity compares larger than every number.', 'Starting with a huge number like 1e18 also works.', 'A running minimum with a sentinel.'),
      N(34, 'Moves the window\'s right end r across the array.', 'Each step adds one entry, and later removes one, keeping k entries.', 'r runs from 0 to the last index.', 'Rebuilding each window from scratch is the brute force.', 'A fixed-size sliding window.'),
      N(35, 'Adds nums[r] to the trees.', 'It has just entered the window.', 'pos gives its rank; add raises counts and sums by one copy.', 'Inserting into a sorted array would cost O(k).', 'Inserting into an ordered multiset.'),
      N(36, 'Adds nums[r] to the window total.', 'The total must match the entries in the trees.', 'A plain addition.', 'Recomputing the sum of the window each time is O(k).', 'Updating a running sum.'),
      N(37, 'Checks whether the window now has k + 1 entries.', 'Once r reaches k, the entry at r - k has fallen out.', 'r >= k is true from the (k + 1)-th step on.', 'Comparing a size counter with k says the same.', 'Detecting when a sliding window must shrink.'),
      N(38, 'Removes nums[r - k] from the trees.', 'It is no longer inside the window.', 'add with c = -1 lowers its count and sum.', 'Lazy deletion, as with two heaps, is needed only when removing is hard.', 'Deleting from an ordered multiset.'),
      N(39, 'Takes nums[r - k] out of the window total.', 'The total must match the entries in the trees.', 'A plain subtraction.', 'Recomputing the sum is O(k).', 'Updating a running sum.'),
      N(41, 'Checks whether the window is full.', 'Only windows of exactly k entries are candidates.', 'From r = k - 1 on, the window always has k entries.', 'Starting the main loop at k - 1 after a warm-up loop splits the code.', 'Waiting for the first full window.'),
      N(42, 'Finds the rank of the median, p.', 'The median is the value every entry should move to.', 'The ((k + 1) >> 1)-th smallest is the lower middle entry.', 'For even k the upper middle costs exactly the same.', 'Reading an order statistic of the window.'),
      N(43, 'Looks up the median value, med.', 'Costs are measured in values, not ranks.', 'Rank p is vals[p - 1].', 'Storing values in the trees directly would lose the compact indexing.', 'Translating a rank back to a value.'),
      N(44, 'Gets how many entries are ≤ med and their sum, c and s.', 'Those entries each move up to med; the rest move down.', 'below(p) reads both trees over ranks 1..p.', 'Summing the window entries one by one is O(k).', 'Splitting a window at its median.'),
      N(45, 'Computes the window\'s cost to reach med.', 'Entries ≤ med need med · c - s steps up; the others need (total - s) - med · (k - c) steps down.', 'Both parts come from counts and sums, with no loop.', 'Adding |x - med| per entry is the brute force.', 'Sum of distances to a point from prefix counts and sums.'),
      N(46, 'Keeps the smaller of best and this cost.', 'Only one window has to be made equal, so the cheapest wins.', 'Math.min returns the smaller value.', 'An if (cost < best) does the same.', 'Updating a running minimum.'),
      N(49, 'Returns the cheapest window cost.', 'Every full window has been priced.', 'best holds the minimum.', 'Returning the window start would need it recorded too.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the distinct values costs O(n log n); then each of the n steps does a constant number of Fenwick walks of O(log n). Two trees of size m ≤ n are kept. (Two heaps with lazy deletion reach O(n log k) time and O(k) space.)' },
  },
  teaching: {
    statement: 'You have a list of whole numbers (some may be negative) and a length k. One operation adds 1 to or subtracts 1 from a single entry. Find the fewest operations after which at least one run of k neighbouring entries has all its entries equal.',
    inputFormat: 'nums: the list of whole numbers. k: the length of the run, between 2 and the length of the list.',
    outputFormat: 'One number: the minimum number of operations.',
    intuition: 'For one fixed window the best common value is its median: moving the target past the median brings more entries further away than closer. So the answer is the cheapest window, where a window\'s cost is the total distance of its entries to its median. The work is in finding medians and distance sums quickly as the window slides.',
    bruteForce: 'For every window, sort a copy, take its median and add up the distances: O(n · k log k).',
    optimal: 'Slide the window over Fenwick trees of counts and sums indexed by value rank: add and remove in O(log n), find the median by binary lifting, and get the cost from the count and sum below the median. O(n log n) overall (O(n log k) with two balanced heaps or ordered sets).',
    edgeCases: ['Negative entries: distances still use absolute values, and the median may be negative.', 'k equal to the whole list → only one window.', 'A window that is already all equal costs 0.', 'Large inputs (10⁵ entries) make the brute force too slow; sliding updates are needed.'],
    mistakes: ['Using the average instead of the median: the average minimises squared distance, not total distance.', 'Sorting numbers with the default sort, which compares them as text, so 10 lands before 9.', 'Forgetting to remove the entry that leaves the window, so windows grow past k.'],
    hints: ['For a single window, which target value makes the total distance smallest?', 'If you knew how many entries are below the median and what they add up to, could you get the cost without a loop?'],
    interview: 'Prove the median claim first. Then present the sliding window with two heaps (lazy deletion) or an ordered multiset, keeping lower-half and upper-half sums; a Fenwick tree over compressed values is an equally valid structure. Note 64-bit sums in the original.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '4, -3, 2, 1, -4, 6', k: '3' }, why: 'The window -3, 2, 1 has median 1 and costs 4 + 1 + 0 = 5, the cheapest of the four windows.' },
    { name: 'Already equal', raw: { nums: '5, 5, 5, 9', k: '3' }, why: 'The first window is already equal, so the answer is 0.' },
    { name: 'Two entries', raw: { nums: '-7, 3', k: '2' }, why: 'The smallest case: the two entries must meet, 10 steps apart.' },
    { name: 'Window is the whole list', raw: { nums: '1, 10, 2, 9, 3', k: '5' }, why: 'One window; its median is 3 and the cost is 2 + 1 + 0 + 6 + 7 = 16.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const span = rand() < 0.4 ? 3 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    return { nums: nums.join(', '), k: S(randInt(rand, 2, n)) };
  },
});
