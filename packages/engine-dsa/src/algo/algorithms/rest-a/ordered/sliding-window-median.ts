import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the lower median of every window of k neighbouring entries, from left to right',
  'nums and k',
  'A plain function with two small helpers (add and kth) keeps each part readable.',
  'Smoothing a noisy signal: a running median ignores single spikes better than a running average.',
);

function picture(v: Vars, input: In): Viz {
  const end = typeof v['r'] === 'number' ? v['r'] : typeof v['i'] === 'number' ? v['i'] + input.k - 1 : null;
  if (end === null || end >= input.nums.length) return arrayViz(input.nums);
  const start = Math.max(0, end - input.k + 1);
  return arrayViz(input.nums, { marks: { end }, highlight: [end], range: [start, end] });
}

export const slidingWindowMedian = problem<In, number[]>({
  id: 'sliding-window-median',
  title: 'Sliding Window Median',
  source: restCredit(1108, 'Sliding Window Median', [
    page('TakeUForward practice page: "Sliding Window Median"', 'https://takeuforward.org/practice/dsa/sliding-window-median'),
    doocs(480, 'Sliding Window Median'),
    page('CSES 1076 (a similar task)', 'https://cses.fi/problemset/task/1076', 'related'),
    leetcode('sliding-window-median', 480, 'Sliding Window Median'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t1108'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from 1 to 50, separated by commas.' },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: '1–10 numbers, each 1–50; 1 ≤ k ≤ number of entries. (The original allows 2 × 10⁵ numbers up to 10⁹; ten keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 50 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k (${S(k.input)}) cannot be longer than the list (${S(a.input.length)} numbers).`);
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const want = (k - 1) >> 1;
    const res: number[] = [];
    for (let i = 0; i + k <= nums.length; i++) {
      const w = nums.slice(i, i + k);
      const pick = w.find((x) => w.filter((y) => y < x).length <= want && w.filter((y) => y <= x).length > want);
      res.push(pick ?? Number.NaN);
    }
    return res;
  },
  format: (o) => o.join(', '),
  pic: picture,
  brute: {
    name: 'Sort every window',
    idea: 'For each window of k neighbours, copy it, sort the copy and read the middle entry (the lower one when k is even). Each window costs a full sort, so the whole run is about n · k log k.',
    watch: ['out', 'i', 'w'],
    listing: `function solve({ nums, k }) {
  const out = [];
  for (let i = 0; i + k <= nums.length; i++) {
    const w = nums.slice(i, i + k).sort((x, y) => x - y);
    out.push(w[(k - 1) >> 1]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list of medians, out, empty.', 'One median is added per window, in window order.', 'A plain array that grows with push.', 'Pre-sizing it to n - k + 1 slots also works.', 'Collecting one answer per window.'),
      N(3, 'Visits each window start i.', 'Every window of k neighbours needs its own median.', 'i stops where a full window still fits: i + k <= n.', 'Looping over window ends instead shifts the indices by k - 1.', 'Enumerating all fixed-length windows.'),
      N(4, 'Copies the window and sorts the copy, w.', 'In sorted order the median is simply the middle entry.', 'slice copies k entries; sort with x - y orders by value, not as text.', 'Quickselect finds the middle in O(k) on average without a full sort.', 'Finding an order statistic by sorting.'),
      N(5, 'Adds the lower middle entry of w to out.', 'For odd k it is the exact middle; for even k the problem asks for the smaller of the two.', 'Index (k - 1) >> 1 halves k - 1 and rounds down.', 'Averaging the two middles answers a different version of the problem.', 'Reading the median of a sorted list.'),
      N(7, 'Returns the medians of all windows.', 'Every window has been handled from left to right.', 'out holds n - k + 1 values.', 'Printing them one by one would serve a stream instead.', 'The end of a per-window scan.'),
    ],
    complexity: { time: 'O(n · k log k)', space: 'O(k)', reason: 'About n windows, each copied and sorted in O(k log k); only one window copy is alive at a time, besides the output.' },
  },
  optimal: {
    name: 'Ordered multiset on a Fenwick tree',
    idea: 'Number the distinct values in sorted order. A Fenwick tree (binary indexed tree) counts how many window entries have each value. Sliding the window is one add and one remove, and the median is found by walking down the tree by powers of two to the ((k + 1) / 2)-th smallest entry.',
    watch: ['r', 'p', 'c', 'j', 'step', 't', 'out'],
    listing: `function solve({ nums, k }) {
  const vals = [...new Set(nums)].sort((x, y) => x - y);
  const pos = new Map(vals.map((x, j) => [x, j + 1]));
  const m = vals.length;
  const cnt = new Array(m + 1).fill(0);
  function add(p, c) {
    for (let j = p; j <= m; j += j & -j) {
      cnt[j] += c;
    }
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
  for (let r = 0; r < nums.length; r++) {
    add(pos.get(nums[r]), 1);
    if (r >= k) {
      add(pos.get(nums[r - k]), -1);
    }
    if (r >= k - 1) {
      out.push(vals[kth((k + 1) >> 1) - 1]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct values in increasing order, vals.', 'The tree is indexed by a value\'s rank, so the ranks must be fixed first.', 'A Set drops repeats; sort with x - y orders numbers by value.', 'Indexing by the raw value would need 10⁹ slots in the original.', 'Coordinate compression before a Fenwick tree.'),
      N(3, 'Maps each value to its rank, pos, counting from 1.', 'Fenwick trees are simplest with positions 1 to m.', 'map pairs each value with index + 1; Map turns the pairs into a lookup table.', 'A binary search in vals each time would also find the rank.', 'Turning large values into small indices.'),
      N(4, 'Stores the number of distinct values, m.', 'It is the size of the tree and the bound of its loops.', 'vals.length after repeats were removed.', 'Using nums.length would only waste a few slots.', 'Sizing an index structure.'),
      N(5, 'Makes the count tree, cnt, filled with zeros.', 'It answers "how many window entries have rank ≤ p?" in O(log m).', 'Slot 0 is unused; slot j covers a block of ranks ending at j.', 'A plain count per rank would need O(m) to add up a prefix.', 'Storage of a Fenwick tree.'),
      N(6, 'Declares add(p, c): changes the count of rank p by c.', 'Sliding the window adds one entry (c = 1) and removes one (c = -1).', 'It updates every slot whose block covers rank p.', 'Separate insert and erase helpers would repeat the same loop.', 'Point update in a Fenwick tree.'),
      N(7, 'Walks up the slots whose blocks cover rank p.', 'All of them must reflect the changed count.', 'j & -j is the lowest set bit of j, the size of its block; adding it reaches the next covering slot.', 'Touching every slot from p to m would cost O(m).', 'The update loop of a Fenwick tree.'),
      N(8, 'Changes the count stored in slot j by c.', 'Slot j\'s block now holds one entry more or one fewer.', 'c is +1 when an entry enters and -1 when it leaves.', 'Rebuilding the tree each window would cost O(m) per step.', 'Keeping counts right under insert and delete.'),
      N(11, 'Declares kth(t): the rank of the t-th smallest entry in the window.', 'The lower median is the ((k + 1) >> 1)-th smallest entry.', 'It descends the tree with halving jump sizes.', 'Binary searching a rank with prefix sums costs O(log² m).', 'Order-statistic search in a Fenwick tree.'),
      N(12, 'Starts the search at position 0, before every rank.', 'p grows to the last position whose prefix holds fewer than t entries.', 'Each accepted jump moves p to the right.', 'Starting from m and moving left would need suffix counts.', 'Binary lifting from the left end.'),
      N(13, 'Tries jump sizes 16, 8, 4, 2 and 1.', 'Fenwick blocks have power-of-two sizes, so each jump lands on one slot covering exactly the skipped ranks.', '16 is a power of two at least m (m ≤ 10 here); step halves each pass.', 'Starting at the highest power of two not above m saves a pass.', 'Descending by powers of two.'),
      N(14, 'Checks whether the jump stays inside and still skips fewer than t entries.', 'If so, the t-th smallest lies to the right of p + step.', 'cnt[p + step] counts exactly ranks p + 1 to p + step at this point.', 'Using <= t would jump past the entry being looked for.', 'The test of a binary-lifting search.'),
      N(15, 'Jumps right by step.', 'Every entry up to the new p is smaller than the one sought.', 'p grows by the step size.', 'Moving one rank at a time would cost O(m).', 'Advancing a binary-lifting search.'),
      N(16, 'Lowers t by the entries just skipped.', 'The search now wants the t-th entry after p.', 'cnt[p] (after the jump) holds the size of the skipped block.', 'Keeping a separate skipped-so-far counter works the same.', 'Keeping a relative target while descending.'),
      N(19, 'Returns the rank just after p.', 'p is the last position with fewer than t entries, so rank p + 1 holds the t-th one.', 'Ranks start at 1, so p + 1 is always a valid rank.', 'Returning p and adding 1 at the caller is the same.', 'Finishing an order-statistic search.'),
      N(21, 'Starts the list of medians, out, empty.', 'One median is added for each full window.', 'A plain array that grows with push.', 'Pre-sizing it to n - k + 1 slots also works.', 'Collecting one answer per window.'),
      N(22, 'Moves the window\'s right end r across the array.', 'Each step lets one entry in and, once the window is full, one entry out.', 'r runs from 0 to the last index.', 'Rebuilding each window from scratch is the brute force.', 'A fixed-size sliding window.'),
      N(23, 'Adds nums[r] to the tree.', 'It has just entered the window.', 'pos gives its rank; add raises that rank\'s count by one.', 'Inserting into a sorted array would cost O(k) for the shift.', 'Inserting into an ordered multiset.'),
      N(24, 'Checks whether the window now holds k + 1 entries.', 'From r = k on, the entry at r - k has fallen out of the window.', 'r >= k is true from the (k + 1)-th step.', 'Tracking a size counter and comparing it with k says the same.', 'Detecting when a sliding window must drop its oldest entry.'),
      N(25, 'Removes nums[r - k] from the tree.', 'It is no longer inside the window.', 'add with c = -1 lowers the count of its rank.', 'Two heaps need lazy deletion here; a counting tree removes directly.', 'Deleting from an ordered multiset.'),
      N(27, 'Checks whether the window is full.', 'Only windows of exactly k entries have a median to report.', 'From r = k - 1 on, the window always holds k entries.', 'A warm-up loop for the first k - 1 entries would split the code in two.', 'Waiting for the first full window.'),
      N(28, 'Finds the median and adds it to out.', 'kth gives the rank of the lower middle entry, and vals turns the rank back into a value.', '(k + 1) >> 1 is the position of the lower median counting from 1.', 'Asking for (k >> 1) + 1 would give the upper median for even k.', 'Reading an order statistic of a sliding window.'),
      N(31, 'Returns the medians of all windows.', 'Every full window has reported its median.', 'out holds n - k + 1 values, left to right.', 'Yielding each median as found would suit a stream.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the distinct values costs O(n log n); each of the n steps then does at most two updates and one descent of O(log n). The tree and rank map take O(n). (Two heaps with lazy deletion also reach O(n log n).)' },
  },
  teaching: {
    statement: 'You have a list of positive whole numbers and a window length k. Slide a window of k neighbouring entries from the left end to the right end, one step at a time. For each position, report the median of the window: the middle value once the window is sorted, or the smaller of the two middle values when k is even.',
    inputFormat: 'nums: the list of whole numbers. k: the window length, from 1 up to the length of the list.',
    outputFormat: 'A list of n - k + 1 numbers: the median of each window, from left to right.',
    intuition: 'Neighbouring windows share k - 1 entries, so sorting each one from scratch repeats work. Keep the window in an ordered structure that supports insert, delete and "find the t-th smallest"; then each slide is a few cheap operations.',
    bruteForce: 'Sort a copy of every window and read its middle: O(n · k log k).',
    optimal: 'Keep counts per value rank in a Fenwick tree, add the new entry and remove the old one per slide, and find the lower median with a binary-lifting descent: O(n log n). Two heaps with lazy deletion, or an ordered multiset, give the same bound.',
    edgeCases: ['k = 1 → every entry is its own median.', 'k equal to the list length → one window, one median.', 'Even k → take the smaller middle value, not the average.', 'Repeated values → counts above 1 in one slot; the median may be a repeated value.'],
    mistakes: ['Averaging the two middle values when k is even, which this version does not ask for.', 'Sorting numbers with the default sort, which compares them as text (10 before 9).', 'Forgetting to remove the entry that leaves the window, so later windows grow past k.'],
    hints: ['Two neighbouring windows differ by just one entry in and one entry out. What structure supports that cheaply?', 'If you can count how many window entries are at most some value, how do you find the middle one?'],
    interview: 'Start with the sort-per-window baseline, then the classic two-heap answer (lower half in a max-heap, upper half in a min-heap, lazy deletion of leaving entries). Mention that an ordered multiset or a Fenwick tree over compressed values also works, and ask whether even k means lower median or average.',
  },
  examples: [
    { name: 'Odd window', raw: { nums: '7, 2, 9, 4, 4, 1', k: '3' }, why: 'Four windows; their sorted middles are 7, 4, 4 and 4.' },
    { name: 'Even window takes the lower middle', raw: { nums: '5, 1, 8, 3, 6', k: '4' }, why: 'Window 5, 1, 8, 3 sorts to 1, 3, 5, 8: the lower middle is 3, not 4.' },
    { name: 'k = 1', raw: { nums: '6, 2, 6', k: '1' }, why: 'Each entry is its own window, so the answer is the list itself.' },
    { name: 'One window', raw: { nums: '12, 3, 30, 9, 21', k: '5' }, why: 'The whole list is the only window; its median is 12.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 4 : 50;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, n)) };
  },
});
