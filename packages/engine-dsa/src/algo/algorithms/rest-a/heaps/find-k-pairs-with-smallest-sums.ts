import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
  readonly k: number;
}

const MAX = 5;
const LO = -20;
const HI = 20;

const header = solveNote(
  'returns the k pairs (one value from nums1, one from nums2) with the smallest sums, smallest first',
  'nums1, nums2 and k',
  'A plain function; the heap versions keep their push and pop helpers inside it so each listing stands alone.',
  'Merging sorted streams: cheapest combinations of two menus, nearest pairs, k-best suggestions.',
);

function parseSorted(raw: string | undefined, field: string): Parsed<number[]> {
  const a = intList(raw, field, { min: 1, max: MAX, lo: LO, hi: HI });
  if (!a.ok) return a;
  for (let i = 1; i < a.input.length; i++) {
    if ((a.input[i] ?? 0) < (a.input[i - 1] ?? 0)) return { ok: false, errors: [{ field, message: `${field} must be sorted from smallest to largest; ${S(a.input[i])} comes after ${S(a.input[i - 1])}.` }] };
  }
  return a;
}

function pairsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n2 = input.nums2.length;
  const cells = input.nums1.map((a) => input.nums2.map((b) => S(a + b)));
  const tones = input.nums1.map(() => input.nums2.map((): 'plain' | 'on' | 'done' => 'plain'));
  const cellOf = (e: unknown): [number, number] | null => {
    if (!Array.isArray(e)) return null;
    if (e.length === 3 && typeof e[1] === 'number' && typeof e[2] === 'number') return [e[1], e[2]];
    if (e.length === 2 && typeof e[1] === 'number' && e[1] >= 0) return [Math.floor(e[1] / n2), e[1] % n2];
    return null;
  };
  const deps: Array<readonly [number, number]> = [];
  for (const list of ['pairs', 'heap']) {
    const arr = v[list];
    if (!Array.isArray(arr)) continue;
    for (const e of arr) {
      const at = cellOf(e);
      const row = at === null ? undefined : tones[at[0]];
      if (at !== null && row !== undefined && at[1] < row.length) {
        row[at[1]] = list === 'pairs' ? 'done' : 'on';
        deps.push(at);
      }
    }
  }
  let current: readonly [number, number] | null = cellOf(v['item']);
  if (current === null && typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['i'] < input.nums1.length && v['j'] < n2) current = [v['i'], v['j']];
  return gridViz(cells, {
    tones,
    current,
    deps,
    rowLabels: input.nums1.map((a, i) => `nums1[${S(i)}] = ${S(a)}`),
    colLabels: input.nums2.map((b, j) => `nums2[${S(j)}] = ${S(b)}`),
    depsLabel: 'pairs held (listed or in the heap)',
  });
}

/** Notes for the shared heap helper lines; `dir` says which end the heap keeps on top. */
function heapNotes(dir: 'max' | 'min', keyText: string): LineNote[] {
  const top = dir === 'max' ? 'largest' : 'smallest';
  const before = dir === 'max' ? 'comes after (is larger than)' : 'comes before (is smaller than)';
  return [
    N(5, `Defines push, which adds an entry v to the ${dir}-heap.`, 'Pairs enter the heap one at a time and the heap rule must hold after each.', 'A nested function that changes heap from solve.', 'A class with push and pop methods is the same thing with more ceremony.', 'Inserting into a binary heap.'),
    N(6, 'Appends v at the next free leaf.', 'The tree stays complete; only the path to the root may be out of order.', 'Array push puts it at the last index.', 'Inserting at the front would break the shape of the tree.', 'The first half of a heap insert.'),
    N(7, 'Points c at the new leaf.', 'c is the position of the entry that may need to rise.', 'The last index of the array.', 'Tracking the value alone would lose where to swap.', 'Starting a sift-up.'),
    N(8, 'Points p at the parent of c.', `In a ${dir}-heap every parent holds a ${top === 'largest' ? 'larger' : 'smaller'} key than its children.`, '(c - 1) >> 1 is the parent index, rounding down.', 'Math.floor((c - 1) / 2) gives the same index for c > 0.', 'Moving from a child to its parent in an array heap.'),
    N(9, `Keeps rising while c is not the root and ${before} its parent.`, `The key is ${keyText}; an entry that should be nearer the top swaps upward.`, 'Compares the sums first and the tie-breaker second.', 'Comparing sums only would let tied pairs come out in an unpredictable order.', 'The loop of a sift-up with a two-part key.'),
    N(10, 'Swaps the entry with its parent.', 'The entry moves up one level, fixing this parent-child pair.', 'Destructuring assignment swaps two cells in one line.', 'A temporary variable swap does the same in three lines.', 'Repairing heap order along a path.'),
    N(11, 'Moves c up to where the entry now sits.', 'It may still need to pass its new parent.', 'c takes the old parent index.', 'Restarting from the leaf would repeat finished comparisons.', 'Climbing one level in a sift-up.'),
    N(12, 'Recomputes the parent of the new c.', 'The next comparison is with the next ancestor.', 'The same halving formula on the new c.', 'Computing it inside the condition would repeat the formula there.', 'Climbing one level in a sift-up.'),
    N(15, `Defines pop, which removes and returns the ${top} entry.`, `The algorithm repeatedly needs the ${top} pair held.`, 'A nested function working on the same heap.', 'Sorting the held pairs every time would cost O(k log k) per removal.', `Removing the ${dir === 'max' ? 'maximum' : 'minimum'} from a binary heap.`),
    N(16, 'Saves the root entry as top.', 'The root is overwritten below, so it must be kept first.', `heap[0] is the ${top} entry.`, 'Returning heap[0] at the end would return the wrong entry.', 'The first step of a heap pop.'),
    N(17, 'Removes the last leaf and keeps it as last.', 'Only the last cell can go without leaving a hole in the tree.', 'Array pop removes and returns the final cell.', 'splice(0, 1) would shift every cell and break the layout.', 'Shrinking a heap from the end.'),
    N(18, 'Checks whether entries remain in the heap.', 'If it is now empty, the removed leaf was the root and nothing needs fixing.', 'Tests the length after the removal.', 'Without the check, an empty heap would get the entry back.', 'Guarding the sift-down of a heap pop.'),
    N(19, 'Moves the last leaf into the root slot.', 'The root is free; the last leaf fills it and keeps the tree complete.', 'A plain assignment to index 0.', 'Promoting children one by one would leave a hole to fill.', 'The classic heap delete-top step.'),
    N(20, 'Starts c at the root.', 'The new root is probably out of place and must sink.', 'c is the index of the sinking entry.', 'Starting elsewhere would skip the cell that broke the rule.', 'Starting a sift-down.'),
    N(21, 'Points l at the left child of c.', 'The loop runs only while c still has a child.', 'For c = 0 the left child is index 1.', 'Computing 2 * c + 1 in the condition would repeat the formula.', 'Moving from a parent to its children in an array heap.'),
    N(22, 'Prepares m, the child that belongs higher.', 'The entry swaps with that child so both children stay valid.', 'A let that each pass overwrites.', 'Declaring it inside the loop hides it between passes.', 'Choosing the child to swap with.'),
    N(23, 'Keeps sinking while c has at least a left child.', 'A leaf has no children and cannot break the rule.', 'l < heap.length means the left child exists.', 'A while (true) with an inner break says the same thing less plainly.', 'The loop of a sift-down.'),
    N(24, `Picks the child with the ${top} key as m.`, 'Swapping with the other child would put it above a sibling that belongs higher.', 'Uses the right child only if it exists and its key wins; otherwise the left child.', 'Two ifs would do the same in more lines.', 'Choosing the child to swap with, by a two-part key.'),
    N(25, 'Stops if the entry already beats that child.', 'Then the entry is in a valid place and the heap is repaired.', 'Compares keys; the tie-breakers differ, so there is never a full tie.', 'Comparing sums only would stop too early on equal sums.', 'The stopping rule of a sift-down.'),
    N(26, 'Swaps the entry with that child.', 'The child moves up, fixing this parent-child pair.', 'Destructuring assignment swaps the two cells.', 'A temporary variable swap is equivalent.', 'Repairing heap order along a path.'),
    N(27, 'Moves c down to where the entry now sits.', 'It may still be out of order with its new children.', 'c takes the child index m.', 'Restarting from the root would repeat finished work.', 'Descending one level in a sift-down.'),
    N(28, 'Points l at the left child of the new c.', 'The loop condition needs the next child index.', '2 * c + 1 is the left child in an array heap.', 'Computing it inside the condition would need c twice there.', 'Descending one level in a sift-down.'),
    N(31, 'Returns the saved top entry.', 'The caller asked for the entry that was at the root.', 'top was read before the root was overwritten.', 'Returning heap[0] now would give the new root instead.', 'The end of a heap pop.'),
  ];
}

const startNotes = (what: string): LineNote[] => [
  N(2, 'Creates the empty heap array.', what, 'Index 0 is the root; the children of index i sit at 2i + 1 and 2i + 2.', 'JavaScript has no built-in priority queue, so the listing carries its own.', 'Keeping a changing set of candidates ordered by priority.'),
  N(3, 'Starts the answer list, out.', 'The chosen pairs are collected here as [value from nums1, value from nums2].', 'An empty array that grows to k pairs.', 'Returning indices instead of values would answer a different question.', 'Collecting the result of a selection.'),
  N(4, 'Prepares item, the entry being looked at.', 'Declaring it once keeps it visible in every step of the loops below.', 'A let starting at null, meaning "nothing yet".', 'A const inside each loop would hide it between passes.', 'Holding the current candidate of a search.'),
];

const HEAP_MAX = `  function push(v) {
    heap.push(v);
    let c = heap.length - 1;
    let p = (c - 1) >> 1;
    while (c > 0 && (heap[c][0] > heap[p][0] || (heap[c][0] === heap[p][0] && heap[c][1] > heap[p][1]))) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let c = 0;
      let l = 1;
      let m = 1;
      while (l < heap.length) {
        m = l + 1 < heap.length && (heap[l + 1][0] > heap[l][0] || (heap[l + 1][0] === heap[l][0] && heap[l + 1][1] > heap[l][1])) ? l + 1 : l;
        if (heap[c][0] > heap[m][0] || (heap[c][0] === heap[m][0] && heap[c][1] > heap[m][1])) break;
        [heap[c], heap[m]] = [heap[m], heap[c]];
        c = m;
        l = 2 * c + 1;
      }
    }
    return top;
  }`;

const HEAP_MIN = `  function push(v) {
    heap.push(v);
    let c = heap.length - 1;
    let p = (c - 1) >> 1;
    while (c > 0 && (heap[c][0] < heap[p][0] || (heap[c][0] === heap[p][0] && heap[c][1] < heap[p][1]))) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let c = 0;
      let l = 1;
      let m = 1;
      while (l < heap.length) {
        m = l + 1 < heap.length && (heap[l + 1][0] < heap[l][0] || (heap[l + 1][0] === heap[l][0] && heap[l + 1][1] < heap[l][1])) ? l + 1 : l;
        if (heap[c][0] < heap[m][0] || (heap[c][0] === heap[m][0] && heap[c][1] < heap[m][1])) break;
        [heap[c], heap[m]] = [heap[m], heap[c]];
        c = m;
        l = 2 * c + 1;
      }
    }
    return top;
  }`;

export const findKPairsWithSmallestSums = problem<In, number[][]>({
  id: 'find-k-pairs-with-smallest-sums',
  title: 'Find K Pairs with Smallest Sums',
  source: xCredit('x055', 'Find K Pairs with Smallest Sums', [
    page('TakeUForward article: "Find K Pairs with Smallest Sums"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/find-k-pairs-with-smallest-sums'),
    doocs(373, 'Find K Pairs with Smallest Sums'),
    leetcode('find-k-pairs-with-smallest-sums', 373, 'Find K Pairs with Smallest Sums'),
  ]),
  family: 'heap',
  catalogueIds: ['x055'],
  fields: [
    { name: 'nums1', label: 'nums1 (sorted)', hint: `Whole numbers from ${S(LO)} to ${S(HI)}, smallest first, separated by commas. 1 to ${S(MAX)} of them.` },
    { name: 'nums2', label: 'nums2 (sorted)', hint: `Whole numbers from ${S(LO)} to ${S(HI)}, smallest first, separated by commas. 1 to ${S(MAX)} of them.` },
    { name: 'k', label: 'k', hint: 'How many pairs to return: from 1 up to (length of nums1) × (length of nums2).' },
  ],
  limits: `1–${S(MAX)} values in each list, each from ${S(LO)} to ${S(HI)}, both sorted; 1 ≤ k ≤ len(nums1) × len(nums2). (The original allows 100,000 values per list from -10^9 to 10^9 and k up to 10^4; sums can then pass the 32-bit range.) Pairs with equal sums are listed by their index in nums1, then in nums2, so the answer is one fixed list.`,
  parse(raw): Parsed<In> {
    const a = parseSorted(raw['nums1'], 'nums1');
    if (!a.ok) return a;
    const b = parseSorted(raw['nums2'], 'nums2');
    if (!b.ok) return b;
    const k = intValue(raw['k'], 'k', 1, a.input.length * b.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums1: a.input, nums2: b.input, k: k.input } };
  },
  oracle({ nums1, nums2, k }) {
    const used = new Set<string>();
    const out: number[][] = [];
    for (let t = 0; t < k; t++) {
      let bi = -1;
      let bj = -1;
      for (let i = 0; i < nums1.length; i++) {
        for (let j = 0; j < nums2.length; j++) {
          if (used.has(`${S(i)},${S(j)}`)) continue;
          const s = (nums1[i] ?? 0) + (nums2[j] ?? 0);
          if (bi === -1 || s < (nums1[bi] ?? 0) + (nums2[bj] ?? 0)) {
            bi = i;
            bj = j;
          }
        }
      }
      used.add(`${S(bi)},${S(bj)}`);
      out.push([nums1[bi] ?? 0, nums2[bj] ?? 0]);
    }
    return out;
  },
  format: (o) => `[${o.map((p) => `[${p.join(', ')}]`).join(', ')}]`,
  pic: pairsPic,
  brute: {
    name: 'List every pair, sort, take k',
    idea: 'Write down all len(nums1) × len(nums2) pairs with their sums, sort them by sum (then by position), and keep the first k. Correct and easy to trust, but it builds and sorts every pair even when k is tiny.',
    watch: ['i', 'j', 'pairs'],
    listing: `function solve({ nums1, nums2, k }) {
  const pairs = [];
  for (let i = 0; i < nums1.length; i++) {
    for (let j = 0; j < nums2.length; j++) {
      pairs.push([nums1[i] + nums2[j], i, j]);
    }
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return pairs.slice(0, k).map((p) => [nums1[p[1]], nums2[p[2]]]);
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of every pair.', 'The brute force looks at all pairs before choosing.', 'Each entry will be [sum, i, j].', 'Storing the two values instead of i and j would lose the tie order by position.', 'Exhaustive enumeration before selection.'),
      N(3, 'Picks the nums1 position i.', 'Every value of nums1 can be the first half of a pair.', 'A counting loop over nums1.', 'Starting from the end would build the same pairs in another order.', 'The outer loop of an all-pairs enumeration.'),
      N(4, 'Picks the nums2 position j.', 'Every value of nums2 can be the second half, so all m × n pairs are built.', 'A counting loop over nums2 inside the first.', 'Stopping early is impossible here: the list is sorted only after this.', 'The inner loop of an all-pairs enumeration.'),
      N(5, 'Records the pair as [sum, i, j].', 'The sum decides the order; i and j break ties and find the values later.', 'Pushes a three-number array.', 'Recomputing the sum inside the sort comparator would repeat the work.', 'Scoring candidates before sorting them.'),
      N(8, 'Sorts all pairs by sum, then by i, then by j.', 'After sorting, the k smallest pairs are the first k entries.', 'The comparator falls through to i and j only when sums tie.', 'Sorting by sum alone would let the engine choose the order of ties.', 'Ranking candidates with a tie-break.'),
      N(9, 'Returns the first k pairs as their values.', 'Those are the k smallest by the agreed order.', 'slice keeps k entries; map turns [sum, i, j] into [nums1[i], nums2[j]].', 'Returning the sums alone would drop which values were paired.', 'Selecting the top k after a sort.'),
    ],
    complexity: { time: 'O(m·n log(m·n))', space: 'O(m·n)', reason: 'All m·n pairs are built and stored, and sorting them costs O(m·n log(m·n)); m and n are the two lengths.' },
  },
  better: {
    name: 'Keep the k best in a max-heap',
    idea: 'Walk all pairs but hold only k of them, in a max-heap whose root is the worst of the k kept. A new pair that beats the root replaces it. At the end the heap holds the k smallest pairs; popping gives them largest first, so the list is reversed.',
    watch: ['i', 'j', 'item', 'heap', 'out', 'v', 'c', 'p', 'top', 'last', 'l', 'm'],
    listing: `function solve({ nums1, nums2, k }) {
  const heap = [];
  const out = [];
  let item = null;
${HEAP_MAX}
  for (let i = 0; i < nums1.length; i++) {
    for (let j = 0; j < nums2.length; j++) {
      item = [nums1[i] + nums2[j], i * nums2.length + j];
      if (heap.length < k) {
        push(item);
      } else if (item[0] < heap[0][0] || (item[0] === heap[0][0] && item[1] < heap[0][1])) {
        pop();
        push(item);
      }
    }
  }
  while (heap.length > 0) {
    item = pop();
    out.push([nums1[Math.floor(item[1] / nums2.length)], nums2[item[1] % nums2.length]]);
  }
  return out.reverse();
}`,
    notes: [
      header,
      ...startNotes('A max-heap of at most k pairs keeps the worst kept pair at the root, ready to be replaced.'),
      ...heapNotes('max', '[sum, position], where position = i × len(nums2) + j orders pairs by i and then j'),
      N(33, 'Picks the nums1 position i.', 'This version still looks at every pair once.', 'A counting loop over nums1.', 'The optimal version avoids most of these pairs entirely.', 'The outer loop of an all-pairs scan.'),
      N(34, 'Picks the nums2 position j.', 'Together with i it names one pair.', 'A counting loop over nums2 inside the first.', 'Breaking out once the sum beats nothing is a possible extra speed-up.', 'The inner loop of an all-pairs scan.'),
      N(35, 'Builds the entry [sum, position] for this pair.', 'The position i × len(nums2) + j orders tied sums by i, then j, with one number.', 'An array of two numbers; the position can be split back into i and j.', 'Storing [sum, i, j] would need a three-part comparison in every sift.', 'Packing a two-level tie-break into one key.'),
      N(36, 'Checks whether the heap still has room.', 'Until k pairs are held, every pair is a candidate.', 'Compares the heap size with k.', 'Pushing everything and trimming later would hold all m·n pairs.', 'Filling a bounded heap.'),
      N(37, 'Pushes the pair while the heap is not full.', 'Any of the first k pairs might stay in the answer.', 'push places it by the max-heap rule.', 'Appending without sifting would break the heap.', 'Filling a bounded heap.'),
      N(38, 'Otherwise checks whether this pair beats the worst kept pair.', 'Only a smaller pair (or an equal sum at an earlier position) can enter a full heap.', 'Compares with heap[0], the worst pair kept.', 'Comparing sums only would let a later tied pair push out an earlier one.', 'Gatekeeping a bounded heap.'),
      N(39, 'Removes the worst kept pair.', 'Room is needed, and the root is the pair to give up.', 'pop discards the returned entry.', 'Overwriting heap[0] and sifting down would save one step.', 'Evicting from a bounded heap.'),
      N(40, 'Pushes the better pair in its place.', 'The heap keeps exactly k of the best pairs seen so far.', 'push restores the max-heap rule.', 'Pushing before popping would briefly hold k + 1 pairs.', 'Replacing in a bounded heap.'),
      N(44, 'Empties the heap.', 'The k kept pairs are the answer, but they come out largest first.', 'Loops while entries remain.', 'Sorting the heap array would also work, at the same cost.', 'Draining a priority queue.'),
      N(45, 'Pops the largest kept pair into item.', 'Each pop gives the next pair in descending order.', 'pop returns the root and repairs the heap.', 'Reading the array directly would give heap order, not sorted order.', 'Draining a priority queue.'),
      N(46, 'Turns the entry back into its two values.', 'The answer lists the values, not sums or positions.', 'i = floor(position / len(nums2)) and j = position % len(nums2).', 'Storing i and j separately would avoid the division.', 'Unpacking a combined key.'),
      N(48, 'Returns the pairs, smallest first.', 'They were collected largest first, so the list is reversed.', 'reverse flips the array in place and returns it.', 'Using unshift while draining would cost O(k) per pair.', 'Turning descending output into ascending order.'),
    ],
    complexity: { time: 'O(m·n log k)', space: 'O(k)', reason: 'Each of the m·n pairs costs at most one pop and one push on a heap of k entries; only k pairs are ever held.' },
  },
  optimal: {
    name: 'Min-heap frontier over the sorted rows',
    idea: 'Because both lists are sorted, the pairs of row i (nums1[i] with nums2[0], nums2[1], …) come in non-decreasing sum order. Start a min-heap with the first pair of each of the first min(k, m) rows. Pop the smallest k times; after popping (i, j), push its row neighbour (i, j + 1). Only about k pairs are ever looked at.',
    watch: ['i', 'item', 'heap', 'out', 'v', 'c', 'p', 'top', 'last', 'l', 'm'],
    listing: `function solve({ nums1, nums2, k }) {
  const heap = [];
  const out = [];
  let item = null;
${HEAP_MIN}
  for (let i = 0; i < Math.min(k, nums1.length); i++) {
    push([nums1[i] + nums2[0], i, 0]);
  }
  while (out.length < k) {
    item = pop();
    out.push([nums1[item[1]], nums2[item[2]]]);
    if (item[2] + 1 < nums2.length) {
      push([nums1[item[1]] + nums2[item[2] + 1], item[1], item[2] + 1]);
    }
  }
  return out;
}`,
    notes: [
      header,
      ...startNotes('A min-heap of at most min(k, m) pairs holds the next candidate of each row, smallest on top.'),
      ...heapNotes('min', '[sum, i, j]; one entry per row is held, so (sum, i) never fully ties'),
      N(33, 'Seeds one pair per row, for the first min(k, m) rows.', 'Pair (i, 0) is the smallest pair of row i; a row past k cannot be needed, since k earlier rows each give a pair no larger.', 'Loops i from 0 to min(k, m) - 1.', 'Seeding all m rows also works but wastes space when k is small.', 'Starting a k-way merge.'),
      N(34, 'Pushes [nums1[i] + nums2[0], i, 0].', 'This is the front of row i.', 'The sum first, then the row and column.', 'Seeding by columns instead would work symmetrically.', 'Seeding a priority queue with one head per stream.'),
      N(36, 'Repeats until k pairs are chosen.', 'Each pass chooses exactly one pair.', 'Compares the answer size with k.', 'Looping while the heap is non-empty would take more than k pairs.', 'The main loop of a k-way merge.'),
      N(37, 'Pops the smallest held pair into item.', 'Every pair not yet held is at least as large as some held pair in its row, so this is the next smallest overall.', 'pop returns the root and repairs the heap.', 'Scanning all rows for the smallest head is the slower version of this step.', 'Taking the next item of a k-way merge.'),
      N(38, 'Adds the pair\'s two values to the answer.', 'It is the next pair in the agreed order.', 'Reads nums1[i] and nums2[j] using the stored indices.', 'Storing values in the heap entry would also work but hides the position.', 'Emitting merged output.'),
      N(39, 'Checks whether row i has a next pair.', 'Pair (i, j + 1) is the only new candidate this pop opens up.', 'j + 1 must still be inside nums2.', 'Also pushing (i + 1, j) would create duplicates that need a visited set.', 'Advancing one stream of a k-way merge.'),
      N(40, 'Pushes the row neighbour (i, j + 1).', 'It becomes row i\'s new head in the heap.', 'Builds [sum, i, j + 1] and calls push.', 'Pushing it before popping would compare it with its own predecessor needlessly.', 'Advancing one stream of a k-way merge.'),
      N(43, 'Returns the k chosen pairs, smallest first.', 'They were added in increasing order.', 'out holds exactly k pairs.', 'Reversing is not needed: a min-heap pops in ascending order.', 'The end of a k-way merge.'),
    ],
    complexity: { time: 'O(k log min(k, m))', space: 'O(min(k, m))', reason: 'The heap holds one entry per seeded row, at most min(k, m); seeding plus k pops and at most k pushes each cost O(log min(k, m)).' },
  },
  teaching: {
    statement: 'You are given two lists of whole numbers, nums1 and nums2, each sorted from smallest to largest, and a number k. A pair takes one value from nums1 and one from nums2. Return the k pairs with the smallest sums, in increasing order of sum. When two pairs have the same sum, the one whose nums1 position is smaller comes first, then the one whose nums2 position is smaller.',
    inputFormat: 'nums1, nums2: sorted lists of whole numbers (negatives allowed). k: a whole number from 1 to len(nums1) × len(nums2).',
    outputFormat: 'A list of k pairs [value from nums1, value from nums2].',
    intuition: 'Lay the sums out as a grid: row i is nums1[i] added to every value of nums2. Because nums2 is sorted, every row increases left to right. So picking the k smallest is a merge of m sorted rows: keep the head of each row in a min-heap and repeatedly take the smallest head, replacing it with the next cell of its row.',
    bruteForce: 'Build all m·n pairs, sort them, keep k: O(m·n log(m·n)) time and O(m·n) memory. A middle step keeps only the best k in a max-heap while walking all pairs: O(m·n log k) time, O(k) memory.',
    optimal: 'A min-heap frontier of one candidate per row, seeded with the first column of the first min(k, m) rows; k pops, each followed by pushing the next cell of that row: O(k log min(k, m)).',
    edgeCases: ['Both lists of length 1 and k = 1: the only pair is the answer.', 'k equal to every pair: the answer is the whole sorted grid.', 'Negative values: sums can be negative; nothing in the method assumes otherwise.', 'Equal sums: the position order decides; in the original, values up to 10^9 make sums pass the 32-bit range in Java or C++.', 'k smaller than len(nums1): rows past k are never seeded.'],
    mistakes: ['Pushing both (i + 1, j) and (i, j + 1) after a pop without a visited set, which adds duplicates.', 'Seeding all m rows when k is small, which wastes O(m) work.', 'Forgetting that a max-heap drains largest first, so the better approach must reverse its list.'],
    hints: ['Draw the sums as a grid. What do you know about each row?', 'If you know the smallest unused cell of every row, which one is the next answer?'],
    interview: 'Start with the sort-everything baseline, improve memory with a size-k max-heap, then use sortedness: the grid rows are sorted, so a k-way merge with a min-heap visits only about k cells. Mention 64-bit sums and the duplicate trap of pushing two neighbours.',
  },
  examples: [
    { name: 'Rows overtake each other', raw: { nums1: '1, 3, 8', nums2: '2, 5, 6', k: '4' }, why: 'The answer jumps between rows: sums 3, 5, 6, 7 give [[1, 2], [3, 2], [1, 5], [1, 6]].' },
    { name: 'Negatives and tied sums', raw: { nums1: '-3, 0, 0', nums2: '-1, 2', k: '4' }, why: 'Three pairs share the sum -1; position order lists them as (0, 1), (1, 0), (2, 0). The max-heap must evict the sum-2 pair.' },
    { name: 'Smallest case', raw: { nums1: '5', nums2: '7', k: '1' }, why: 'One value in each list and k = 1: the only pair, [[5, 7]].' },
    { name: 'k smaller than nums1', raw: { nums1: '0, 1, 2, 3', nums2: '0, 10', k: '2' }, why: 'Only rows 0 and 1 are seeded; the answer is [[0, 0], [1, 0]].' },
    { name: 'Every pair', raw: { nums1: '1, 2', nums2: '1, 2, 3', k: '6' }, why: 'k covers the whole grid, so all six pairs come out in sum order.' },
  ],
  generate(rand) {
    const m = rand() < 0.3 ? 1 : randInt(rand, 1, MAX);
    const n = rand() < 0.3 ? 1 : randInt(rand, 1, MAX);
    const span = rand() < 0.5 ? 4 : HI;
    const list = (len: number): number[] => Array.from({ length: len }, (): number => randInt(rand, -span, span)).sort((a, b) => a - b);
    const k = rand() < 0.3 ? 1 : randInt(rand, 1, m * n);
    return { nums1: list(m).join(', '), nums2: list(n).join(', '), k: S(k) };
  },
});
