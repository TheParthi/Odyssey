import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns, for every window of k neighbouring entries, the fewest +1 / -1 steps that make the whole window equal',
  'nums and k',
  'A plain function with small helpers (add, below, kth) keeps each part readable.',
  'Levelling a moving group of readings or stock piles to one common value at the least total effort.',
);

function picture(v: Vars, input: In): Viz {
  const end = typeof v['r'] === 'number' ? v['r'] : typeof v['i'] === 'number' ? v['i'] + input.k - 1 : null;
  if (end === null || end >= input.nums.length) return arrayViz(input.nums);
  const start = Math.max(0, end - input.k + 1);
  return arrayViz(input.nums, { marks: { end }, highlight: [end], range: [start, end] });
}

export const slidingWindowCost = problem<In, number[]>({
  id: 'sliding-window-cost',
  title: 'Sliding Window Cost',
  source: restCredit(1109, 'Sliding Window Cost', [
    page('TakeUForward practice page: "Sliding Window Cost"', 'https://takeuforward.org/practice/dsa/sliding-window-cost'),
    page('CSES 1077 (a similar task)', 'https://cses.fi/problemset/task/1077', 'related'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t1109'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from 1 to 50, separated by commas.' },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: '1–10 numbers, each 1–50; 1 ≤ k ≤ number of entries. (The original allows 2 × 10⁵ numbers up to 10⁹, so costs need 64-bit integers; ten keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k (${S(k.input)}) cannot be longer than the list (${S(a.input.length)} numbers).`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const res: number[] = [];
    for (let i = 0; i + k <= nums.length; i++) {
      const w = nums.slice(i, i + k);
      const lo = Math.min(...w);
      const hi = Math.max(...w);
      let least = Number.POSITIVE_INFINITY;
      for (let target = lo; target <= hi; target++) least = Math.min(least, w.reduce((acc, x) => acc + Math.abs(x - target), 0));
      res.push(least);
    }
    return res;
  },
  format: (o) => o.join(', '),
  pic: picture,
  brute: {
    name: 'Sort every window and pull it to its median',
    idea: 'For each window, sort a copy, take its middle entry (the median) and add up how far every entry is from it. The median is the target with the least total distance. Each window costs a sort plus a sum, about n · k log k overall.',
    watch: ['out', 'i', 'w', 'med', 'j', 'cost'],
    listing: `function solve({ nums, k }) {
  const out = [];
  for (let i = 0; i + k <= nums.length; i++) {
    const w = nums.slice(i, i + k).sort((x, y) => x - y);
    const med = w[(k - 1) >> 1];
    let cost = 0;
    for (let j = 0; j < k; j++) {
      cost += Math.abs(w[j] - med);
    }
    out.push(cost);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list of window costs, out, empty.', 'One cost is added per window, in window order.', 'A plain array that grows with push.', 'Pre-sizing it to n - k + 1 slots also works.', 'Collecting one answer per window.'),
      N(3, 'Visits each window start i.', 'Every window has its own cost to report.', 'i stops where a full window still fits: i + k <= n.', 'Looping over window ends instead shifts the indices by k - 1.', 'Enumerating all fixed-length windows.'),
      N(4, 'Copies the window and sorts the copy, w.', 'In sorted order the median is just the middle entry.', 'slice copies k entries; sort with x - y orders by value, not as text.', 'Quickselect finds the median in O(k) on average without sorting.', 'Finding an order statistic by sorting.'),
      N(5, 'Takes the median of the window, med.', 'Moving every entry to the median costs the least possible total.', 'Index (k - 1) >> 1 is the lower middle; for even k any value between the two middles costs the same.', 'The average is wrong here: it minimises squared distance, not plain distance.', 'Minimising a sum of absolute differences.'),
      N(6, 'Starts this window\'s cost at 0.', 'Each entry\'s steps are added to it.', 'A fresh counter for every window.', 'Sharing one counter across windows would mix their costs.', 'Summing a per-item cost.'),
      N(7, 'Visits each entry j of the sorted window.', 'Every entry has to be moved to the median.', 'j runs over the k entries.', 'reduce would fold this into one line but hide the steps.', 'Looping over a small group.'),
      N(8, 'Adds the steps to move w[j] to med.', 'One operation changes an entry by 1, so the distance is the number of operations.', 'Math.abs gives the distance whether the entry is above or below.', 'Summing signed differences would let ups cancel downs.', 'Counting unit moves to a target.'),
      N(10, 'Records this window\'s cost in out.', 'The answer lists one cost per window, left to right.', 'push appends at the end.', 'Writing into out[i] works the same.', 'Emitting a per-window result.'),
      N(12, 'Returns the costs of all windows.', 'Every window has been priced.', 'out holds n - k + 1 values.', 'Printing each cost as found would suit a stream.', 'The end of a per-window scan.'),
    ],
    complexity: { time: 'O(n · k log k)', space: 'O(k)', reason: 'About n windows, each copied and sorted in O(k log k) and summed in O(k); one window copy is alive at a time besides the output.' },
  },
  optimal: {
    name: 'Slide over Fenwick trees of counts and sums',
    idea: 'Number the distinct values in sorted order. Two Fenwick trees hold, for the current window, how many entries have each value and what they add up to. Each slide is one add and one remove; the median comes from a descent of the count tree, and the cost from the count and sum of the entries not above the median.',
    watch: ['r', 'p', 'c', 's', 'j', 'step', 't', 'total', 'med', 'lowCount', 'lowSum', 'out'],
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
    for (let step = 16; step > 0; step >>= 1) {
      if (p + step <= m && cnt[p + step] < t) {
        p += step;
        t -= cnt[p];
      }
    }
    return p + 1;
  }
  const out = [];
  let total = 0;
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
      const [lowCount, lowSum] = below(p);
      out.push(med * lowCount - lowSum + (total - lowSum) - med * (k - lowCount));
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct values in increasing order, vals.', 'Both trees are indexed by a value\'s rank, so the ranks come first.', 'A Set drops repeats; sort with x - y orders numbers by value.', 'Indexing by raw value would need 10⁹ slots in the original.', 'Coordinate compression before a Fenwick tree.'),
      N(3, 'Maps each value to its rank, pos, counting from 1.', 'Fenwick trees are simplest with positions 1 to m.', 'map pairs each value with index + 1; Map makes a lookup table of the pairs.', 'A binary search in vals each time would also find the rank.', 'Turning large values into small indices.'),
      N(4, 'Stores the number of distinct values, m.', 'It sizes both trees and bounds their loops.', 'vals.length after repeats were removed.', 'Using nums.length would only waste a few slots.', 'Sizing an index structure.'),
      N(5, 'Makes the count tree, cnt, all zeros.', 'It answers "how many window entries have rank ≤ p?" quickly.', 'Slot 0 is unused; slot j covers a block of ranks ending at j.', 'A plain count per rank needs O(m) to add up a prefix.', 'Storage of a Fenwick tree.'),
      N(6, 'Makes the sum tree, sum, all zeros.', 'It answers "what do the window entries with rank ≤ p add up to?".', 'Same layout as cnt, holding totals instead of counts.', 'Summing a sorted window list each time costs O(k).', 'A second Fenwick tree over the same positions.'),
      N(7, 'Declares add(p, c): puts c copies of the value of rank p into the window.', 'A slide adds one entry (c = 1) and removes one (c = -1).', 'It updates every slot of both trees whose block covers rank p.', 'Separate insert and erase helpers would repeat the loop.', 'Point update in a Fenwick tree.'),
      N(8, 'Walks up the slots whose blocks cover rank p.', 'Each of them must reflect the change.', 'j & -j is the lowest set bit of j; adding it reaches the next covering slot.', 'Touching every slot from p to m would cost O(m).', 'The update loop of a Fenwick tree.'),
      N(9, 'Changes the count in slot j by c.', 'Slot j\'s block now holds one entry more or one fewer.', 'c is +1 for an entering entry, -1 for a leaving one.', 'Rebuilding the counts per window would cost O(m) each time.', 'Keeping counts right under insert and delete.'),
      N(10, 'Changes the total in slot j by c times the value.', 'The block\'s total must follow the same entry in or out.', 'vals[p - 1] is the value that has rank p.', 'Passing the value in as a third argument works too.', 'Keeping sums next to counts.'),
      N(13, 'Declares below(p): how many window entries have rank ≤ p, and their total.', 'The cost formula needs both numbers for the entries not above the median.', 'It reads both trees over ranks 1 to p.', 'Walking a sorted copy of the window would cost O(k).', 'Prefix query in a Fenwick tree.'),
      N(14, 'Starts the prefix count c at 0.', 'Block counts are added to it during the walk.', 'A fresh local counter for this query.', 'Reusing an outer variable would carry stale values.', 'Accumulating a prefix query.'),
      N(15, 'Starts the prefix total s at 0.', 'Block totals are added to it next to the counts.', 'A fresh local total for this query.', 'A second query function for sums would repeat the loop.', 'Accumulating a prefix query.'),
      N(16, 'Walks down through the blocks that make up ranks 1 to p.', 'These blocks do not overlap and together cover exactly 1 to p.', 'Subtracting the lowest set bit j & -j jumps to the next block on the left.', 'Adding ranks one at a time costs O(p).', 'The query loop of a Fenwick tree.'),
      N(17, 'Adds this block\'s count to c.', 'The prefix count is the sum of its blocks\' counts.', 'cnt[j] counts the entries of the block ending at j.', 'Nothing simpler covers several ranks in one read.', 'Summing disjoint blocks.'),
      N(18, 'Adds this block\'s total to s.', 'The prefix total is the sum of its blocks\' totals.', 'sum[j] is the total of the block ending at j.', 'Nothing simpler covers several ranks in one read.', 'Summing disjoint blocks.'),
      N(20, 'Returns the count and the total of the prefix.', 'The caller needs both to price the window.', 'A two-item array that the caller destructures.', 'An object { c, s } reads the same.', 'Returning two results from one walk.'),
      N(22, 'Declares kth(t): the rank of the t-th smallest entry in the window.', 'The median is the ((k + 1) >> 1)-th smallest entry.', 'It descends the count tree with halving jumps.', 'Binary searching with below() each time costs O(log² m).', 'Order-statistic search in a Fenwick tree.'),
      N(23, 'Starts the search at position 0, before every rank.', 'p grows to the last position whose prefix holds fewer than t entries.', 'Each accepted jump moves p right.', 'Starting at m and moving left would need suffix counts.', 'Binary lifting from the left end.'),
      N(24, 'Tries jump sizes 16, 8, 4, 2 and 1.', 'Fenwick blocks have power-of-two sizes, so each jump lands on one slot covering exactly the skipped ranks.', '16 is a power of two at least m (m ≤ 10 here); step halves each pass.', 'Starting at the highest power of two not above m saves a pass.', 'Descending by powers of two.'),
      N(25, 'Checks whether the jump stays inside and still skips fewer than t entries.', 'If so, the t-th smallest lies further right.', 'cnt[p + step] counts exactly ranks p + 1 to p + step at this point.', 'Using <= t would jump past the entry being looked for.', 'The test of a binary-lifting search.'),
      N(26, 'Jumps right by step.', 'Every entry up to the new p is smaller than the one sought.', 'p grows by the step size.', 'Moving one rank at a time would cost O(m).', 'Advancing a binary-lifting search.'),
      N(27, 'Lowers t by the entries just skipped.', 'The search now wants the t-th entry after p.', 'cnt[p] (after the jump) is the size of the skipped block.', 'Keeping a separate skipped-so-far counter works the same.', 'Keeping a relative target while descending.'),
      N(30, 'Returns the rank just after p.', 'p is the last position with fewer than t entries, so rank p + 1 holds the t-th.', 'Ranks start at 1, so p + 1 is always valid.', 'Returning p and adding 1 at the caller is the same.', 'Finishing an order-statistic search.'),
      N(32, 'Starts the list of window costs, out, empty.', 'One cost is added for each full window.', 'A plain array that grows with push.', 'Pre-sizing it to n - k + 1 slots also works.', 'Collecting one answer per window.'),
      N(33, 'Starts the window total at 0.', 'The entries above the median add up to total minus the lower part.', 'It follows every entry that enters or leaves.', 'Asking the sum tree for ranks 1 to m gives the same number.', 'A running sum of a sliding window.'),
      N(34, 'Moves the window\'s right end r across the array.', 'Each step lets one entry in and, once full, one entry out.', 'r runs from 0 to the last index.', 'Rebuilding each window from scratch is the brute force.', 'A fixed-size sliding window.'),
      N(35, 'Adds nums[r] to both trees.', 'It has just entered the window.', 'pos gives its rank; add raises the count and total for that rank.', 'Inserting into a sorted array costs O(k) for the shift.', 'Inserting into an ordered multiset.'),
      N(36, 'Adds nums[r] to the window total.', 'The total must match what the trees hold.', 'A plain addition.', 'Recomputing the window sum each time costs O(k).', 'Updating a running sum.'),
      N(37, 'Checks whether the window now holds k + 1 entries.', 'From r = k on, the entry at r - k has fallen out.', 'r >= k is true from the (k + 1)-th step.', 'A size counter compared with k says the same.', 'Detecting when a sliding window must drop its oldest entry.'),
      N(38, 'Removes nums[r - k] from both trees.', 'It is no longer inside the window.', 'add with c = -1 lowers its count and its total.', 'Two heaps need lazy deletion here; counting trees remove directly.', 'Deleting from an ordered multiset.'),
      N(39, 'Takes nums[r - k] out of the window total.', 'The total must match what the trees hold.', 'A plain subtraction.', 'Recomputing the window sum costs O(k).', 'Updating a running sum.'),
      N(41, 'Checks whether the window is full.', 'Only windows of exactly k entries are priced.', 'From r = k - 1 on, the window always holds k entries.', 'A warm-up loop for the first k - 1 entries would split the code.', 'Waiting for the first full window.'),
      N(42, 'Finds the rank of the median, p.', 'The median is the value every entry should move to.', 'The ((k + 1) >> 1)-th smallest is the lower middle entry.', 'For even k the upper middle gives exactly the same cost.', 'Reading an order statistic of the window.'),
      N(43, 'Looks up the median\'s value, med.', 'Distances are measured in values, not in ranks.', 'Rank p belongs to vals[p - 1].', 'Storing raw values in the trees would lose the compact indexing.', 'Translating a rank back to a value.'),
      N(44, 'Gets how many entries are ≤ med and their total, lowCount and lowSum.', 'Those entries move up to med; all the others move down to it.', 'below(p) reads both trees over ranks 1 to p.', 'Summing the window entry by entry costs O(k).', 'Splitting a window at its median.'),
      N(45, 'Adds the window\'s cost to out.', 'Entries ≤ med need med · lowCount - lowSum steps up; the rest need (total - lowSum) - med · (k - lowCount) steps down.', 'Both parts come from counts and totals, with no loop.', 'Adding |x - med| per entry is the brute force.', 'Sum of distances to a point from prefix counts and sums.'),
      N(48, 'Returns the costs of all windows.', 'Every full window has been priced.', 'out holds n - k + 1 values, left to right.', 'Yielding each cost as found would suit a stream.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the distinct values costs O(n log n); each of the n steps then does a constant number of Fenwick walks of O(log n). Two trees and a rank map take O(n). (Two heaps with running half-sums reach the same bound.)' },
  },
  teaching: {
    statement: 'You have a list of positive whole numbers and a window length k. One operation adds 1 to or subtracts 1 from one entry. For every window of k neighbouring entries, from left to right, report the fewest operations that would make all entries of that window equal. Each window is priced on its own; nothing is actually changed.',
    inputFormat: 'nums: the list of whole numbers. k: the window length, from 1 up to the length of the list.',
    outputFormat: 'A list of n - k + 1 numbers: the cost of each window, from left to right.',
    intuition: 'For one window, the best common value is its median: moving the target past the median brings more entries further away than closer. So each window\'s cost is the total distance to its median, and that total splits into "below the median" and "above the median" parts that only need a count and a sum each.',
    bruteForce: 'Sort a copy of every window, take its median and add up the distances: O(n · k log k).',
    optimal: 'Slide the window over Fenwick trees of counts and sums indexed by value rank. Find the median by binary lifting and price the window as med · (count below) - (sum below) + (sum above) - med · (count above): O(n log n).',
    edgeCases: ['k = 1 → every window is a single entry and costs 0.', 'A window whose entries are already equal costs 0.', 'Even k → either middle value gives the same cost.', 'k equal to the list length → one window, one cost.'],
    mistakes: ['Using the average as the target: it minimises squared distance, not total distance.', 'Using 32-bit integers in the original: k · 10⁹ overflows, so costs need 64 bits.', 'Forgetting to update the running total when an entry leaves the window.'],
    hints: ['For one window, which target value makes the total distance smallest?', 'If you knew how many entries are below the median and what they add up to, could you price the window without a loop?'],
    interview: 'Prove the median claim, then reuse the sliding-median structure (two heaps with lazy deletion, an ordered multiset, or a Fenwick tree) while also keeping the sums of the lower and upper halves. Mention the 64-bit result type.',
  },
  examples: [
    { name: 'Odd window', raw: { nums: '2, 4, 3, 5, 8, 1, 2, 1', k: '3' }, why: 'Six windows with mixed spreads; the window 5, 8, 1 costs 7 (all moved to 5).' },
    { name: 'Even window', raw: { nums: '1, 10, 2, 9', k: '2' }, why: 'With two entries the cost is just their gap: 9, 8, 7.' },
    { name: 'k = 1', raw: { nums: '6, 3, 6', k: '1' }, why: 'Single-entry windows are already equal, so every cost is 0.' },
    { name: 'One window, repeats', raw: { nums: '4, 4, 7, 4, 20', k: '5' }, why: 'The only window has median 4 and costs 3 + 16 = 19.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.4 ? 4 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
