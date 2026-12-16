import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';
import type { Pic } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly K: number;
}

const TITLE = 'Possible Medians After K Deletions';

const header = solveNote(
  'returns, in increasing order, every distinct value that can be the median of what is left after deleting exactly K entries',
  'nums and K',
  'A plain function; the list is copied before it is sorted, so the caller\'s data stays as it was.',
  'Asking which typical value a sample can be made to show by dropping a fixed number of readings.',
);

const brutePic: Pic<In> = (v, input) => {
  const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
  const highlight: number[] = [];
  for (let i = 0; i < input.nums.length; i++) if ((mask >> i) & 1) highlight.push(i);
  return arrayViz(input.nums, { highlight });
};

const sortedPic: Pic<In> = (v, input) => {
  const a = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
  const m = typeof v['m'] === 'number' ? v['m'] : null;
  const marks: Record<string, number> = {};
  if (typeof v['p'] === 'number' && v['p'] < a.length) marks['p'] = v['p'];
  const range: readonly [number, number] | null = m === null ? null : [m - 1, Math.min(a.length - 1, m - 1 + input.K)];
  return arrayViz(a, { marks, highlight: Object.values(marks), range });
};

export const possibleMediansAfterKDeletions = problem<In, number[]>({
  id: 'possible-medians-after-k-deletions',
  title: TITLE,
  source: restCredit(1357, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/possible-medians-after-k-deletions')]),
  family: 'search-sort',
  catalogueIds: ['t1357'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '2 to 8 whole numbers from 1 to 1000000000, separated by commas.' },
    { name: 'K', label: 'Deletions K', hint: 'A whole number from 1 up to one less than the count of numbers.' },
  ],
  limits: '2–8 numbers, each 1 to 10^9; 1 ≤ K < count. (The original allows up to 100 numbers; eight keep the brute force over every subset short.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 8, lo: 1, hi: 1_000_000_000 });
    if (!a.ok) return a;
    const k = intValue(raw['K'], 'K', 1, 7);
    if (!k.ok) return k;
    if (k.input >= a.input.length) return err('K', `K must be smaller than the count of numbers (${S(a.input.length)}), so at least one stays.`);
    return { ok: true, input: { nums: a.input, K: k.input } };
  },
  oracle({ nums, K }) {
    const M = nums.length - K;
    const want = Math.ceil(M / 2);
    const values = [...new Set(nums)].sort((x, y) => x - y);
    return values.filter((v) => {
      const less = nums.filter((x) => x < v).length;
      const same = nums.filter((x) => x === v).length;
      const more = nums.filter((x) => x > v).length;
      const needBelow = Math.max(0, want - 1 - less);
      const needAbove = Math.max(0, M - want - more);
      return needBelow + needAbove <= same - 1;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: brutePic,
  brute: {
    name: 'Try every set of kept entries',
    idea: 'Each bitmask over the n positions says which entries are kept. For every mask that keeps exactly n - K entries, sort them and read the median at position ceil(M / 2). Gather the medians in a set. There are 2^n masks, so this only works for tiny inputs.',
    watch: ['n', 'keep', 'found', 'mask', 'kept'],
    pic: brutePic,
    listing: `function solve({ nums, K }) {
  const n = nums.length;
  const keep = n - K;
  const found = new Set();
  for (let mask = 0; mask < (1 << n); mask++) {
    const kept = nums.filter((_, i) => (mask >> i) & 1);
    if (kept.length !== keep) {
      continue;
    }
    kept.sort((x, y) => x - y);
    found.add(kept[Math.ceil(keep / 2) - 1]);
  }
  return [...found].sort((x, y) => x - y);
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers as n.', 'The masks have one bit per position, so n sets their range.', 'A plain read of nums.length.', 'Reading nums.length each time works too; n keeps lines short.', 'Naming the input size before enumerating.'),
      N(3, 'Works out how many entries stay, keep = n - K.', 'Only selections of exactly this size are legal.', 'Exactly K entries are deleted, so n - K remain.', 'Counting deletions per mask instead is the same test turned around.', 'Fixing the size of the subsets to look at.'),
      N(4, 'Starts an empty set of medians found.', 'Several selections can give the same median, and each value should be reported once.', 'A Set ignores repeats automatically.', 'An array with an includes check works but is slower.', 'Collecting distinct results.'),
      N(5, 'Walks through every bitmask over the positions.', 'Each mask is one way to choose which entries stay.', 'mask runs from 0 to 2^n - 1; bit i set means entry i is kept.', 'Recursive choose/skip generates the same subsets.', 'Enumerating all subsets of a small list.'),
      N(6, 'Collects the kept entries for this mask, kept.', 'The median is read from what stays.', 'filter keeps entry i when bit i of mask is 1.', 'A loop with push is the same in more lines.', 'Turning a bitmask into the subset it names.'),
      N(7, 'Checks whether this mask keeps the wrong number of entries.', 'Exactly K deletions are required, no more and no fewer.', 'Compares the subset size with keep.', 'Generating only masks with keep bits avoids the check but is harder to write.', 'Filtering subsets by size.'),
      N(8, 'Skips this mask.', 'It does not describe a legal set of K deletions.', 'continue goes straight to the next mask.', 'Wrapping the rest in an if block is equivalent.', 'Guard clauses inside an enumeration.'),
      N(10, 'Sorts the kept entries in increasing order.', 'The median is defined by position in sorted order.', 'The comparator x - y orders numbers by value, not as text.', 'A selection algorithm could find the one position without a full sort.', 'Preparing to read an order statistic.'),
      N(11, 'Adds the median of the kept entries to the set.', 'Every legal selection contributes one possible median.', 'Position ceil(keep / 2), counted from 1, is index ceil(keep / 2) - 1; for an even count this is the lower middle.', 'Using floor(keep / 2) would pick the upper middle for even counts.', 'Reading a median by index.'),
      N(13, 'Returns the distinct medians in increasing order.', 'Every legal selection has been examined.', 'The set is spread into an array and sorted by value.', 'Keeping a sorted structure all along would skip the final sort.', 'Formatting a set of results deterministically.'),
    ],
    complexity: { time: 'O(2^n · n log n)', space: 'O(n)', reason: 'There are 2^n masks; each builds a subset in O(n) and the legal ones are sorted in O(n log n). One subset and the result set are held at a time.' },
  },
  optimal: {
    name: 'Sort, then read a window of K + 1 positions',
    idea: 'With M = n - K kept and the median at position m = ceil(M / 2), the median needs m - 1 kept entries below it and M - m above it. In sorted order, index p can play that role exactly when m - 1 ≤ p ≤ m - 1 + K. So the answer is the distinct values in that window.',
    watch: ['a', 'm', 'out', 'p'],
    pic: sortedPic,
    listing: `function solve({ nums, K }) {
  const a = nums.slice().sort((x, y) => x - y);
  const m = Math.ceil((a.length - K) / 2);
  const out = [];
  for (let p = m - 1; p <= m - 1 + K; p++) {
    if (out.length === 0 || out[out.length - 1] !== a[p]) {
      out.push(a[p]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'Which entries can be the median depends only on their rank in sorted order.', 'slice copies; sort with x - y orders by value.', 'Sorting nums itself would change the caller\'s list.', 'Rank questions about a multiset.'),
      N(3, 'Works out the median rank m among the kept entries.', 'It fixes how many kept entries sit below the median (m - 1) and above it.', 'M = n - K kept; m = ceil(M / 2), counted from 1.', 'Handling odd and even M separately gives the same m.', 'Turning a median rule into a rank.'),
      N(4, 'Starts an empty answer list, out.', 'It will receive each possible median once, in increasing order.', 'Values are appended as the window is walked left to right.', 'A Set followed by a sort also works, with an extra pass.', 'Building a sorted, de-duplicated list in one pass.'),
      N(5, 'Walks the window of sorted positions p that can hold the median.', 'Position p needs m - 1 entries before it to keep (p ≥ m - 1) and enough after it; deleting all K elsewhere gives p ≤ m - 1 + K.', 'p runs from m - 1 to m - 1 + K inclusive: K + 1 positions.', 'Testing every position against both bounds is the same with more checks.', 'Turning feasibility bounds into a loop range.'),
      N(6, 'Checks whether a[p] is a new value.', 'Equal values are the same median and must be reported once.', 'The window is sorted, so a repeat can only equal the last value added.', 'Checking out.includes(a[p]) works but scans the list each time.', 'De-duplicating a sorted sequence.'),
      N(7, 'Adds a[p] to the answer.', 'Some set of K deletions makes this value the median.', 'push keeps the list in increasing order because the window is sorted.', 'Storing positions instead would allow showing the deletions too.', 'Appending to a sorted result.'),
      N(10, 'Returns the possible medians in increasing order.', 'Every feasible position has been read.', 'out is already sorted and free of repeats.', 'Returning only the count would answer a different question.', 'The end of a single scan over a window.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n) and the window walk is O(K); the sorted copy and the answer need O(n) memory.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers and a count K smaller than the list length. Delete exactly K entries. Among the M entries left, sorted in increasing order, the median is the one at position ceil(M / 2), counting from 1 (for an even M that is the lower of the two middle entries). List every distinct value that can end up as the median, in increasing order.',
    inputFormat: 'nums: positive whole numbers. K: how many entries to delete, at least 1 and less than the count of nums.',
    outputFormat: 'The distinct possible medians, in increasing order, written like [3, 5].',
    intuition: 'Sort the numbers. For the entry at sorted index p to be the median, there must be at least m - 1 entries before it to keep, and the M - m entries after it can be kept only if enough remain once deletions are spent. Both limits together give a window of K + 1 sorted positions.',
    bruteForce: 'Try every subset of kept entries of size n - K, sort it and read its median: O(2^n · n log n).',
    optimal: 'Sort once, then report the distinct values at sorted positions m - 1 to m - 1 + K: O(n log n).',
    edgeCases: ['K = n - 1 keeps one entry, so every value can be the median.', 'All entries equal: the only possible median is that value.', 'Even M uses the lower middle entry, so the window shifts left compared with picking the upper one.', 'Repeated values inside the window are reported once.'],
    mistakes: ['Using floor(M / 2) as a 0-based index, which picks the upper middle for even M.', 'Reporting repeated values more than once.', 'Sorting numbers with the default sort, which compares them as text.'],
    hints: ['After sorting, how many entries must be kept below the median, and how many above?', 'If you delete only entries from the right end, where does the median land? And only from the left end?'],
    interview: 'Pin down the median rule for even counts first. Then argue the two extremes (delete all K from one end, or all from the other) and that every position between them is reachable, which gives the window.',
  },
  examples: [
    { name: 'Four numbers, one deletion', raw: { nums: '8, 2, 6, 4', K: '1' }, why: 'Three stay, so the median is the 2nd smallest; it can be 4 or 6.' },
    { name: 'Repeats inside the window', raw: { nums: '5, 1, 5, 5, 2, 5', K: '3' }, why: 'The window holds 2 and several 5s; 5 is reported once.' },
    { name: 'Even count left', raw: { nums: '3, 9, 6, 1, 12, 4, 7', K: '3' }, why: 'Four stay, so the lower middle (2nd smallest) is the median: 3, 4, 6 or 7.' },
    { name: 'Only one stays', raw: { nums: '4, 2, 7', K: '2' }, why: 'With a single entry left, it is its own median, so every value is possible.' },
    { name: 'All equal', raw: { nums: '6, 6, 6, 6', K: '2' }, why: 'Whatever is deleted, the median is 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 8);
    const hi = rand() < 0.5 ? 6 : rand() < 0.8 ? 50 : 1_000_000_000;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const K = randInt(rand, 1, n - 1);
    return { nums: nums.join(', '), K: S(K) };
  },
});
