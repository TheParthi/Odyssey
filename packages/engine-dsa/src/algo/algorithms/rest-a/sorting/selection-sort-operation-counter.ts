import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns [comparisons, swaps] made by selection sort on arr, under the stated counting rules',
  'arr, the numbers to sort',
  'A plain function that sorts a copy, so the caller\'s array is untouched while the counts are found.',
  'Measuring an algorithm\'s real work, as profilers and textbook exercises do.',
);

const MAX_N = 8;
const LIM = 1_000_000_000;

function picture(v: Vars, input: In): Viz {
  const a = Array.isArray(v['a']) ? (v['a'] as number[]) : input.arr;
  const marks: Record<string, number> = {};
  for (const k of ['i', 'j', 'minIndex']) {
    const x = v[k];
    if (typeof x === 'number' && x >= 0 && x < a.length) marks[k] = x;
  }
  const i = typeof v['i'] === 'number' ? v['i'] : 0;
  const settled = Array.from({ length: Math.min(i, a.length) }, (_, k): number => k);
  return arrayViz(a, { marks, highlight: Object.values(marks), settled });
}

export const selectionSortOperationCounter = problem<In, number[]>({
  id: 'selection-sort-operation-counter',
  title: 'Selection Sort Operation Counter',
  source: restCredit(1472, 'Selection Sort Operation Counter', [tufPage('selection-sort-operation-counter', 'Selection Sort Operation Counter')]),
  family: 'search-sort',
  catalogueIds: ['t1472'],
  fields: [{ name: 'arr', label: 'Array', hint: `0 to ${S(MAX_N)} whole numbers from -1000000000 to 1000000000, separated by commas. Leave empty for an empty array.` }],
  limits: `0–${S(MAX_N)} numbers, each from -10^9 to 10^9, so every comparison stays readable. The original allows up to 10,000 numbers.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 0, max: MAX_N, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const a = arr.slice();
    const n = a.length;
    let comparisons = 0;
    let swaps = 0;
    for (let i = 0; i + 1 < n; i++) {
      comparisons += n - 1 - i;
      const m = Math.min(...a.slice(i));
      const at = a.indexOf(m, i);
      if (at !== i) {
        a[at] = a[i] ?? 0;
        a[i] = m;
        swaps += 1;
      }
    }
    return [comparisons, swaps];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Run selection sort with counters',
    idea: 'Sort a copy with selection sort exactly as stated, adding one to a counter each time arr[j] < arr[minIndex] is tested and one to another each time a real swap happens. Every pair (i, j) is compared, so the work is quadratic.',
    watch: ['a', 'i', 'j', 'minIndex', 'comparisons', 'swaps'],
    listing: `function solve({ arr }) {
  const a = arr.slice();
  let comparisons = 0;
  let swaps = 0;
  let minIndex = 0;
  for (let i = 0; i < a.length - 1; i++) {
    minIndex = i;
    for (let j = i + 1; j < a.length; j++) {
      comparisons++;
      if (a[j] < a[minIndex]) {
        minIndex = j;
      }
    }
    if (minIndex !== i) {
      [a[i], a[minIndex]] = [a[minIndex], a[i]];
      swaps++;
    }
  }
  return [comparisons, swaps];
}`,
    notes: [
      header,
      N(2, 'Copies the input into a.', 'Selection sort rearranges its array; the copy keeps the input intact for the picture and the caller.', 'slice() with no arguments returns a shallow copy.', 'Sorting arr itself is what the original does by reference; a copy is safer here.', 'Any algorithm that works in place on data it does not own.'),
      N(3, 'Starts the comparison counter at 0.', 'Every evaluation of the less-than test will add one.', 'A plain number variable.', 'An object of counters would work but adds noise.', 'Instrumenting an algorithm.'),
      N(4, 'Starts the swap counter at 0.', 'Only swaps that really move two elements will add one.', 'A plain number variable.', 'Counting every pass of the outer loop would overcount.', 'Instrumenting an algorithm.'),
      N(5, 'Declares minIndex, where the smallest unsorted value sits.', 'Each pass finds the minimum of the unsorted part and remembers its index.', 'Declared once, outside the loop, so it is visible at every step.', 'Remembering the value instead would lose where to swap from.', 'Tracking the best candidate in a scan.'),
      N(6, 'Picks position i, the next place to fill.', 'Everything left of i is already sorted and final.', 'i runs from 0 to n - 2; for n of 0 or 1 the loop never runs.', 'Running i to n - 1 would add an empty pass with no comparisons.', 'The outer loop of selection sort.'),
      N(7, 'Assumes the value at i is the smallest so far.', 'The scan needs a starting candidate to compare against.', 'Assigns i to minIndex.', 'Starting from i + 1 would skip comparing with a[i].', 'Starting a running minimum.'),
      N(8, 'Walks j over the rest of the unsorted part.', 'Every unsorted element must be checked to find the minimum.', 'j runs from i + 1 to the last index.', 'Starting at i would compare a[i] with itself, one extra comparison per pass.', 'The inner scan of selection sort.'),
      N(9, 'Counts this comparison.', 'Each evaluation of the test counts, whatever its result.', 'Adds one before the test runs.', 'Counting only true results would count minimum updates instead.', 'Instrumenting a comparison.'),
      N(10, 'Tests whether a[j] is strictly smaller than the current minimum.', 'Only a strictly smaller value becomes the new candidate; ties keep the earlier index.', 'A strict < comparison.', 'Using <= would pick the later of equal values and can change the swap count.', 'The heart of a minimum search.'),
      N(11, 'Moves minIndex to j.', 'a[j] is the new smallest value of the unsorted part.', 'Assigns j to minIndex.', 'Swapping right away (exchange sort) would make many more swaps.', 'Updating a running minimum.'),
      N(14, 'Checks whether the minimum is already in place.', 'A swap is only made, and counted, when it moves something.', 'Compares minIndex with i.', 'Always swapping would count self-swaps the rules exclude.', 'Avoiding a useless swap.'),
      N(15, 'Swaps the minimum into position i.', 'Position i now holds its final value.', 'Destructuring assignment exchanges the two entries.', 'A temporary variable does the same in three lines.', 'The placement step of selection sort.'),
      N(16, 'Counts the swap.', 'A real exchange happened.', 'Adds one to swaps.', 'Counting element writes (two per swap) would double the number.', 'Instrumenting a swap.'),
      N(19, 'Returns the pair [comparisons, swaps].', 'The array is sorted and both counters are final.', 'Builds a two-number array in the required order.', 'Returning the sorted array would answer a different question.', 'Reporting measured work.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Pass i compares n - 1 - i pairs, n(n - 1)/2 in all. The copy of the array takes O(n) memory (O(1) if sorting in place).' },
  },
  optimal: {
    name: 'Formula for comparisons, segment tree for swaps',
    idea: 'The comparison count never depends on the values: it is n(n - 1)/2. For swaps, simulate only the choices: a segment tree over positions answers "where is the first smallest value from i onward" in O(log n), and a swap updates two leaves.',
    watch: ['a', 'i', 'minIndex', 'comparisons', 'swaps', 'tree', 'p', 'best', 'l', 'r', 'x', 'y', 'pos'],
    listing: `function solve({ arr }) {
  const a = arr.slice();
  const n = a.length;
  const comparisons = n * (n - 1) / 2;
  const tree = new Array(2 * n).fill(-1);
  for (let p = 0; p < n; p++) {
    tree[n + p] = p;
  }
  for (let p = n - 1; p >= 1; p--) {
    tree[p] = pick(a, tree[2 * p], tree[2 * p + 1]);
  }
  let swaps = 0;
  let minIndex = 0;
  for (let i = 0; i < n - 1; i++) {
    minIndex = firstMin(a, tree, n, i);
    if (minIndex !== i) {
      [a[i], a[minIndex]] = [a[minIndex], a[i]];
      swaps++;
      refresh(a, tree, n, i);
      refresh(a, tree, n, minIndex);
    }
  }
  return [comparisons, swaps];
}
function pick(a, x, y) {
  if (x === -1) return y;
  if (y === -1) return x;
  if (a[y] < a[x] || (a[y] === a[x] && y < x)) return y;
  return x;
}
function firstMin(a, tree, n, from) {
  let best = -1;
  let l = from + n;
  let r = 2 * n;
  while (l < r) {
    if (l % 2 === 1) {
      best = pick(a, best, tree[l]);
      l++;
    }
    if (r % 2 === 1) {
      r--;
      best = pick(a, best, tree[r]);
    }
    l = Math.floor(l / 2);
    r = Math.floor(r / 2);
  }
  return best;
}
function refresh(a, tree, n, pos) {
  let p = Math.floor((pos + n) / 2);
  while (p >= 1) {
    tree[p] = pick(a, tree[2 * p], tree[2 * p + 1]);
    p = Math.floor(p / 2);
  }
}`,
    notes: [
      header,
      N(2, 'Copies the input into a.', 'Swaps change the array, and the input must stay as given.', 'slice() returns a shallow copy.', 'Working on arr directly would change the caller\'s data.', 'Any in-place algorithm on borrowed data.'),
      N(3, 'Stores n, the number of elements.', 'The tree size and the formula both use it.', 'Reads a.length once.', 'Reading a.length everywhere works but is noisier.', 'Naming a size used many times.'),
      N(4, 'Computes the comparison count as n(n - 1)/2.', 'Pass i always tests n - 1 - i pairs, whatever the values, and those add up to n(n - 1)/2.', 'One multiplication and a halving; n(n - 1) is always even.', 'Counting in nested loops gives the same number in O(n²) time.', 'Replacing a counted loop with its closed form.'),
      N(5, 'Creates the segment tree array of size 2n.', 'Leaves n..2n-1 hold positions; inner nodes hold the winning position of their range.', 'Filled with -1, meaning "no position".', 'A recursive tree with 4n slots works too but needs more code.', 'An iterative (bottom-up) segment tree.'),
      N(6, 'Visits every position p.', 'Each position becomes one leaf.', 'p runs from 0 to n - 1.', 'Building leaves inside the next loop would mix two jobs.', 'Filling the leaves of a segment tree.'),
      N(7, 'Puts position p in its leaf.', 'Leaves store positions, so a swap only needs the values in a to change.', 'tree[n + p] = p.', 'Storing values would need both value and position for ties.', 'Leaf initialisation.'),
      N(9, 'Visits inner nodes from the last one up to the root.', 'Each inner node is computed from its two children, which must be ready.', 'p runs from n - 1 down to 1.', 'Going upward from 1 would read children before they are built.', 'Building a segment tree bottom-up.'),
      N(10, 'Stores the better of the two children\'s positions.', 'Each node knows the first smallest value in its range.', 'pick compares the values in a and breaks ties by the smaller position.', 'Comparing values only would lose the "first occurrence" tie rule.', 'Combining children in a segment tree.'),
      N(12, 'Starts the swap counter at 0.', 'Swaps must be simulated because they depend on the values.', 'A plain counter.', 'No formula gives swaps when equal values are present.', 'Instrumenting an algorithm.'),
      N(13, 'Declares minIndex, the chosen position for each pass.', 'It is the position selection sort would pick.', 'Declared once outside the loop.', 'Declaring it in the loop would hide it at loop-top steps.', 'Tracking the chosen element.'),
      N(14, 'Picks position i, the next place to fill.', 'Selection sort fills positions left to right.', 'i runs from 0 to n - 2.', 'Running to n - 1 adds a pass that can never swap.', 'The outer loop of selection sort.'),
      N(15, 'Asks the tree for the first smallest value at or after i.', 'That is exactly the index the strict < scan would end on.', 'firstMin queries the range [i, n) in O(log n).', 'A plain scan gives the same answer in O(n).', 'A range-minimum query.'),
      N(16, 'Checks whether the minimum is already in place.', 'Only real swaps are counted.', 'Compares minIndex with i.', 'Always swapping would count self-swaps.', 'Avoiding a useless swap.'),
      N(17, 'Swaps the minimum into position i.', 'The array must change so later passes see the same values selection sort would.', 'Destructuring assignment exchanges the two entries.', 'Skipping the real swap would make later queries wrong.', 'The placement step of selection sort.'),
      N(18, 'Counts the swap.', 'A real exchange happened.', 'Adds one to swaps.', 'Counting writes instead would double the number.', 'Instrumenting a swap.'),
      N(19, 'Repairs the tree above position i.', 'The value at i changed, so its ancestors may have a new winner.', 'refresh recomputes each ancestor from its children.', 'Rebuilding the whole tree would cost O(n) per swap.', 'A point update in a segment tree.'),
      N(20, 'Repairs the tree above position minIndex.', 'The value at minIndex changed too.', 'A second refresh on the other swapped leaf.', 'Doing only one refresh leaves stale winners on the other path.', 'A point update in a segment tree.'),
      N(23, 'Returns the pair [comparisons, swaps].', 'Both numbers are final.', 'A two-number array in the required order.', 'Returning the sorted array would answer another question.', 'Reporting measured work.'),
      N(25, 'Enters pick, which chooses the better of two positions.', 'Both building and querying need the same "first smallest" rule.', 'Takes the array and two positions, either of which may be -1.', 'Inlining this test in three places would invite mistakes.', 'The combine step of a segment tree.'),
      N(26, 'Returns y when x is missing.', 'A missing position loses to any real one.', 'Checks x === -1.', 'Using Infinity as a value would also work but needs a value array.', 'Identity element of a combine.'),
      N(27, 'Returns x when y is missing.', 'Same rule the other way round.', 'Checks y === -1.', 'Leaving this out would read a[-1], which is undefined.', 'Identity element of a combine.'),
      N(28, 'Prefers y if its value is smaller, or equal with an earlier position.', 'Selection sort with strict < keeps the first position of the smallest value.', 'Compares values, then positions on a tie.', 'Ignoring the position on ties picks a later duplicate and changes swaps.', 'A lexicographic minimum.'),
      N(29, 'Otherwise keeps x.', 'x is at least as good as y.', 'Returns the position x unchanged.', 'An else branch would say the same thing.', 'The default branch of a combine.'),
      N(31, 'Enters firstMin, the range query over positions from..n-1.', 'It finds where selection sort\'s scan would end, in O(log n).', 'Takes the array, the tree, n and the start position.', 'A recursive query works too but needs 4n space here.', 'A range-minimum query.'),
      N(32, 'Starts best as "no position yet".', 'Nodes are folded into it one by one.', 'Assigns -1, the empty position.', 'Starting from tree[from + n] would need an extra step.', 'Starting a fold.'),
      N(33, 'Sets l to the leaf of position from.', 'The query walks up from the two range ends.', 'Leaves start at index n.', 'Starting at the root is the top-down style.', 'Iterative segment tree query.'),
      N(34, 'Sets r just past the last leaf.', 'The range is half-open [l, r).', 'Assigns 2n, one past the last leaf.', 'A closed range would change the parity tests.', 'Iterative segment tree query.'),
      N(35, 'Loops while the two ends have not met.', 'Each pass moves both ends one level up.', 'Checks l < r before each pass.', 'Recursion is the alternative.', 'Iterative segment tree query.'),
      N(36, 'Checks whether l is a right child.', 'A right child\'s parent would cover too much, so it is used alone.', 'l % 2 === 1 means odd index, a right child.', 'Checking bits with l & 1 is the same test.', 'Iterative segment tree query.'),
      N(37, 'Folds node l into best.', 'Its whole range lies inside the query.', 'pick keeps the better position.', 'Collecting nodes and comparing later costs memory.', 'Combining a covered node.'),
      N(38, 'Moves l one node to the right.', 'Node l is used; the walk continues after it.', 'Increments l by one node.', 'Forgetting this would use the node twice.', 'Iterative segment tree query.'),
      N(40, 'Checks whether r is a right child.', 'Then the node just left of r is wholly inside the range.', 'r % 2 === 1 for an odd index.', 'Checking r & 1 is the same test.', 'Iterative segment tree query.'),
      N(41, 'Moves r one node to the left.', 'r is exclusive, so the node to use is r - 1.', 'Decrements r by one node.', 'Using tree[r - 1] and then decrementing is the same.', 'Iterative segment tree query.'),
      N(42, 'Folds node r into best.', 'Its whole range lies inside the query.', 'pick keeps the better position.', 'The order of folding does not matter for this combine.', 'Combining a covered node.'),
      N(44, 'Moves l up to its parent.', 'The next level covers ranges twice as wide.', 'Halves l, rounding down.', 'A right shift by one is the same.', 'Climbing a segment tree.'),
      N(45, 'Moves r up to its parent.', 'Both ends climb together.', 'Halves r, rounding down.', 'A right shift by one is the same.', 'Climbing a segment tree.'),
      N(47, 'Returns the first position of the smallest value in the range.', 'That is the index selection sort picks this pass.', 'best holds the winner of all folded nodes.', 'Returning the value would lose where to swap.', 'The end of a range query.'),
      N(49, 'Enters refresh, which repairs ancestors of one leaf.', 'After a swap, nodes above the changed position may have a new winner.', 'Takes the array, the tree, n and the changed position.', 'Rebuilding everything is O(n) per swap.', 'A point update in a segment tree.'),
      N(50, 'Starts at the parent of the leaf.', 'The leaf itself still holds the right position.', 'Leaf index pos + n, halved.', 'Starting at the leaf would recompute a leaf from non-existent children.', 'Point update in an iterative tree.'),
      N(51, 'Climbs while a node remains.', 'Every ancestor up to the root may change.', 'Checks p >= 1; node 0 is unused.', 'Stopping early when nothing changes is a possible speed-up.', 'Point update in an iterative tree.'),
      N(52, 'Recomputes this node from its two children.', 'Its winner may change because a value below it changed.', 'pick on tree[2p] and tree[2p + 1].', 'Comparing only with the changed leaf would miss cases where it got worse.', 'Combining children in a segment tree.'),
      N(53, 'Moves to the parent.', 'The next ancestor must be repaired too.', 'Halves p, rounding down.', 'A right shift by one is the same.', 'Climbing a segment tree.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Building the tree is O(n); each of the n - 1 passes makes one O(log n) query and at most two O(log n) updates. The tree and the copy take O(n) memory.' },
  },
  teaching: {
    statement: 'Sort an array with selection sort and report how much work it did. For each position i from the first to the second-to-last, scan every later position j, testing whether a[j] is strictly smaller than the smallest value found so far; each test counts as one comparison. After the scan, if the smallest value is not already at i, swap it there and count one swap. Return [comparisons, swaps].',
    inputFormat: 'arr: a list of whole numbers (may be empty; duplicates allowed).',
    outputFormat: 'Two numbers: [comparisons, swaps].',
    intuition: 'The scan for pass i always looks at all n - 1 - i later elements, so comparisons never depend on the values: n(n - 1)/2. Swaps do depend on the values, so they must be simulated, but only the choice of the minimum matters, and a segment tree makes that choice fast.',
    bruteForce: 'Run selection sort with two counters: O(n²) time.',
    optimal: 'comparisons = n(n - 1)/2 directly; simulate the swaps with a segment tree that finds the first smallest value from i onward in O(log n): O(n log n) time, O(n) space.',
    edgeCases: ['Empty array or one element → [0, 0]: the outer loop never runs.', 'Already sorted → comparisons n(n - 1)/2 and 0 swaps.', 'All values equal → no swaps, because strict < never moves the minimum.', 'Negative values and values near ±10^9 are only compared, never added, so nothing overflows.'],
    mistakes: ['Counting only the comparisons that succeed.', 'Counting a swap even when the minimum is already at i.', 'Using <= in the scan, which picks the last of equal values and can add swaps.'],
    hints: ['Does the number of comparisons in pass i depend on the values at all?', 'When values repeat, which of the equal minimums does a strict < scan end on?'],
    interview: 'Say n(n - 1)/2 for comparisons at once; it shows you understand the loop structure. Then explain that swaps need simulation; mention the segment tree as the way past O(n²), while noting that for n ≤ 10,000 the plain simulation is also fine.',
  },
  examples: [
    { name: 'Mixed order with a duplicate', raw: { arr: '4, -2, 4, 0, 9, -2' }, why: 'Equal values: the scan must keep the first -2 and the first 4, which decides the swaps.' },
    { name: 'Empty array', raw: { arr: '' }, why: 'No passes at all: [0, 0].' },
    { name: 'Already sorted', raw: { arr: '-5, 1, 2, 8' }, why: 'Every comparison happens, but no swap is needed.' },
    { name: 'Reversed, large values', raw: { arr: '1000000000, 70, 3, -1000000000' }, why: 'Values at the limits; a reversed array needs only two swaps here.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_N);
    const hi = rand() < 0.4 ? 3 : 50;
    return { arr: Array.from({ length: n }, (): number => randInt(rand, -hi, hi)).join(', ') };
  },
});
