import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly arr: number[];
  readonly k: number;
  readonly x: number;
}

const MAX = 10;
const LIM = 10000;

const isEntry = (e: unknown): e is [number, number] => Array.isArray(e) && typeof e[0] === 'number' && typeof e[1] === 'number';

/** The heap of [distance, value] entries (the farthest kept value on top), or the array with the scan's pointers. */
function picture(v: Vars, input: In, line: number): Viz {
  if (Array.isArray(v['heap'])) {
    const heap = (v['heap'] as unknown[]).filter(isEntry);
    const at = (name: string): number[] => {
      const x = v[name];
      return typeof x === 'number' && x < heap.length ? [x] : [];
    };
    const highlight = line >= 11 && line <= 17 ? [...at('i'), ...at('p')] : line >= 21 && line <= 35 ? [...at('i'), ...at('c')] : [];
    return {
      kind: 'heap',
      values: heap.map((e) => e[1]),
      highlight,
      pending: heap.map((e) => `${S(e[1])}: distance ${S(e[0])}`),
      output: Array.isArray(v['out']) ? (v['out'] as number[]) : [],
    };
  }
  const marks: Record<string, number> = {};
  if (typeof v['j'] === 'number' && v['j'] < input.arr.length) marks['j'] = v['j'];
  if (typeof v['best'] === 'number' && v['best'] >= 0) marks['best'] = v['best'];
  const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
  return arrayViz(input.arr, { marks, highlight: Object.values(marks), settled: used.flatMap((u, k) => (u ? [k] : [])) });
}

const header = solveNote(
  'returns the k values of arr nearest to x, in increasing order, preferring the smaller of two equally near values',
  'arr (the integers, in any order), k (how many to pick) and x (the reference point)',
  'A plain function; the heap is a plain array with its operations written out.',
  'Picking the k delivery slots, prices or sensor readings closest to a requested value.',
);

export const kNearestIntegers = problem<In, number[]>({
  id: 'k-nearest-integers',
  title: 'K Nearest Integers',
  source: restCredit(282, 'K Nearest Integers', [tufPage('k-nearest-integers', 'K Nearest Integers')]),
  family: 'heap',
  catalogueIds: ['t0282'],
  fields: [
    { name: 'arr', label: 'Integers', hint: `Whole numbers from -${S(LIM)} to ${S(LIM)}, separated by commas, in any order. 1 to ${S(MAX)} of them; repeats allowed.` },
    { name: 'k', label: 'How many, k', hint: 'A whole number from 1 up to the number of integers.' },
    { name: 'x', label: 'Reference point x', hint: `A whole number from -${S(LIM)} to ${S(LIM)}.` },
  ],
  limits: `1–${S(MAX)} integers, each from -${S(LIM)} to ${S(LIM)}; 1 ≤ k ≤ that count; x from -${S(LIM)} to ${S(LIM)}. (The original allows up to 10⁴ integers; ten keep every heap step readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    const x = intValue(raw['x'], 'x', -LIM, LIM);
    if (!x.ok) return x;
    return { ok: true, input: { arr: a.input, k: k.input, x: x.input } };
  },
  oracle({ arr, k, x }) {
    const before = (j: number, i: number): boolean => {
      const dj = Math.abs((arr[j] ?? 0) - x);
      const di = Math.abs((arr[i] ?? 0) - x);
      if (dj !== di) return dj < di;
      if (arr[j] !== arr[i]) return (arr[j] ?? 0) < (arr[i] ?? 0);
      return j < i;
    };
    const kept = arr.filter((_, i) => arr.filter((__, j) => before(j, i)).length < k);
    return kept.sort((a, b) => a - b);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Pick the nearest unused value, k times',
    idea: 'Repeat k times: scan the whole array for the nearest value not picked yet (the smaller one on a tie), and mark it picked. Then sort the picks. Each round reads all n values, so the work is about n·k comparisons.',
    watch: ['used', 'out', 'r', 'j', 'best'],
    listing: `function solve({ arr, k, x }) {
  const used = arr.map(() => false);
  const out = [];
  let r = 0;
  let j = 0;
  let best = -1;
  for (r = 0; r < k; r++) {
    best = -1;
    for (j = 0; j < arr.length; j++) {
      if (used[j]) {
        continue;
      }
      if (best === -1 || Math.abs(arr[j] - x) < Math.abs(arr[best] - x) || (Math.abs(arr[j] - x) === Math.abs(arr[best] - x) && arr[j] < arr[best])) {
        best = j;
      }
    }
    used[best] = true;
    out.push(arr[best]);
  }
  out.sort((a, b) => a - b);
  return out;
}`,
    notes: [
      header,
      N(2, 'Marks every position as not picked yet.', 'Repeated values are separate entries, so picks are tracked by position, not value.', 'map builds a list of false, one per entry.', 'Removing picked values from a copy also works but shifts the indices.', 'Remembering which items a greedy loop already took.'),
      N(3, 'Starts out, the picked values.', 'The answer collects one value per round.', 'An empty array that gains one value per round.', 'Collecting positions instead would need a second step to read the values.', 'Collecting a result one item at a time.'),
      N(4, 'Declares r, the round number.', 'Declared once, it stays visible across the whole loop.', 'Moved by the outer for loop from 0 to k - 1.', 'A let in the for header would hide it between rounds.', 'Naming a loop counter up front.'),
      N(5, 'Declares j, the position being scanned.', 'Declared once so the panel can show it all the time.', 'Moved by the inner for loop.', 'A let in the inner for header behaves the same.', 'Naming a loop counter up front.'),
      N(6, 'Declares best, the position of the nearest unused value so far.', '-1 means no candidate has been seen yet this round.', 'Reset to -1 at the start of every round.', 'Starting at 0 would wrongly pick position 0 even when it is used.', 'A running best with a sentinel.'),
      N(7, 'Runs k rounds, one pick per round.', 'The answer needs exactly k values.', 'r counts from 0 up to k - 1.', 'Sorting once by distance would replace all rounds, at O(n log n).', 'Repeated selection, like selection sort stopped after k steps.'),
      N(8, 'Forgets last round\'s winner.', 'Each round searches afresh among the values still unused.', 'best goes back to -1.', 'Keeping the old value would compare against a used entry.', 'Resetting a running best per round.'),
      N(9, 'Scans every position.', 'The nearest unused value may be anywhere; the array is not sorted.', 'j runs from 0 to the last index.', 'A sorted copy would let a window find them faster.', 'A linear scan for a minimum.'),
      N(10, 'Checks whether position j was already picked.', 'A value may be picked only once.', 'Reads the flag stored at used[j].', 'Checking inside the long condition below would make it even longer.', 'Skipping items already taken.'),
      N(11, 'Skips this position.', 'It is already in the answer.', 'continue jumps to the next j.', 'An else around the next test does the same with deeper nesting.', 'Skipping an item inside a scan.'),
      N(13, 'Checks whether value j beats the best so far.', 'Nearer wins; at equal distance the smaller value wins; the first candidate wins by default.', 'Three tests joined by ||; the tie test compares values.', 'Using <= on distance alone would let the later value win ties.', 'Comparing by a score with a tie-breaker.'),
      N(14, 'Records position j as the best candidate.', 'It is the nearest unused value seen in this round.', 'Stores the position, so a repeat value can still be told apart.', 'Storing the value would lose which copy was taken.', 'Updating a running minimum.'),
      N(17, 'Marks the winner as picked.', 'It must not be picked again in a later round.', 'used[best] becomes true.', 'Overwriting arr[best] with a huge number would change the input.', 'Taking an item out of play.'),
      N(18, 'Adds the winning value to the answer.', 'It is the nearest of the values still left.', 'push appends arr[best].', 'Adding the position would need a lookup at the end.', 'Collecting a result one item at a time.'),
      N(20, 'Sorts the picks into increasing order.', 'The answer is asked for in increasing order.', 'A numeric comparator a - b.', 'The default sort orders numbers as text, putting -10 after -2.', 'Putting a result into a fixed order.'),
      N(21, 'Returns the k nearest values.', 'k rounds each took the best remaining value.', 'out holds plain numbers in increasing order.', 'Returning the positions is a different question.', 'Handing back a selection.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the k rounds scans all n positions; the final sort of k values adds O(k log k). The used flags take O(n).' },
  },
  optimal: {
    name: 'Max-heap of the k best, farthest on top',
    idea: 'Keep at most k values in a heap ordered so the worst kept value (farthest from x; the larger one on a tie) sits on top. Push each value in turn; whenever the heap grows past k, remove the top. The heap never holds more than k + 1 entries, so each value costs O(log k).',
    watch: ['v', 'i', 'p', 'c', 'big', 'heap', 'out'],
    listing: `function solve({ arr, k, x }) {
  const heap = [];
  let i = 0;
  let p = 0;
  let c = 0;
  let big = false;
  for (const v of arr) {
    heap.push([Math.abs(v - x), v]);
    i = heap.length - 1;
    while (i > 0) {
      p = (i - 1) >> 1;
      big = heap[i][0] > heap[p][0] || (heap[i][0] === heap[p][0] && heap[i][1] > heap[p][1]);
      if (!big) {
        break;
      }
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
    if (heap.length > k) {
      heap[0] = heap.pop();
      i = 0;
      while (true) {
        c = 2 * i + 1;
        if (c >= heap.length) {
          break;
        }
        if (c + 1 < heap.length && (heap[c + 1][0] > heap[c][0] || (heap[c + 1][0] === heap[c][0] && heap[c + 1][1] > heap[c][1]))) {
          c++;
        }
        big = heap[c][0] > heap[i][0] || (heap[c][0] === heap[i][0] && heap[c][1] > heap[i][1]);
        if (!big) {
          break;
        }
        [heap[i], heap[c]] = [heap[c], heap[i]];
        i = c;
      }
    }
  }
  const out = heap.map((e) => e[1]);
  out.sort((a, b) => a - b);
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts an empty heap of [distance, value] entries.', 'The heap keeps the best k values seen so far, worst on top.', 'A plain array: the entry at i has children at 2i + 1 and 2i + 2.', 'A ready-made priority queue would hide the very steps being taught.', 'Array-based binary heap.'),
      N(3, 'Declares i, the position of the entry being moved.', 'Both sift-up and sift-down move one entry along a path.', 'Declared once so the panel shows it throughout.', 'Separate names for the two sifts would add nothing.', 'Naming a cursor up front.'),
      N(4, 'Declares p, the parent position during sift-up.', 'A new entry is compared with its parent.', 'Set from i each pass of sift-up.', 'Computing it inline each time would repeat the formula.', 'Naming the parent index of a heap.'),
      N(5, 'Declares c, the child position during sift-down.', 'The moved top entry is compared with its worse child.', 'Set from i each pass of sift-down.', 'Comparing both children separately would add lines.', 'Naming the child index of a heap.'),
      N(6, 'Declares big, whether the lower entry is worse than the upper one.', 'Worse entries must rise toward the top of this heap.', 'Set by one comparison of [distance, value] pairs.', 'A comparison function would be called inside conditions, which the trace re-runs.', 'Storing a comparison result before branching on it.'),
      N(7, 'Takes each integer in turn.', 'Every value is a candidate and must meet the heap once.', 'v is the current integer.', 'Pushing all n values and popping n - k would work but keep a bigger heap.', 'Streaming items through a bounded heap.'),
      N(8, 'Adds v with its distance at the end of the heap.', 'The distance is the main key; the value breaks ties.', 'Pushes [|v - x|, v].', 'Storing only v would recompute the distance at every comparison.', 'Inserting into an array heap.'),
      N(9, 'Starts sift-up at the new last position.', 'The new entry may be worse than its parents.', 'i is the last index.', 'Rebuilding the whole heap would cost O(k) instead of O(log k).', 'The start of a sift-up.'),
      N(10, 'Keeps going while the entry is below the top.', 'The top has no parent to compare with.', 'Reads only the cursor i, nothing else.', 'Putting the comparison in the condition would re-run it for the record.', 'The loop of a sift-up.'),
      N(11, 'Finds the parent position.', 'The entry is compared with the one directly above it.', '(i - 1) >> 1 halves i - 1 and drops the fraction.', 'Math.floor((i - 1) / 2) gives the same number.', 'Parent index in an array heap.'),
      N(12, 'Checks whether the new entry is worse than its parent.', 'In this heap the worst entry must be on top.', 'Larger distance is worse; equal distance and larger value is worse.', 'Comparing distance only would break the "smaller value wins" rule.', 'Comparing pairs with a tie-breaker.'),
      N(13, 'Stops if the entry is not worse than its parent.', 'The heap order then holds again.', 'Reads big, already computed.', 'Continuing would swap entries that are already in order.', 'Ending a sift-up early.'),
      N(14, 'Leaves the sift-up loop.', 'Nothing above needs to move.', 'break jumps past the loop.', 'Setting i to 0 would also end it, less clearly.', 'Leaving a loop on a condition.'),
      N(16, 'Swaps the entry with its parent.', 'The worse entry moves up one level.', 'Array destructuring exchanges the two slots.', 'A temporary variable does the same in three lines.', 'The swap in a sift-up.'),
      N(17, 'Follows the entry to its new position.', 'It may still be worse than its new parent.', 'i takes the parent position p.', 'Forgetting this would compare the wrong pair next.', 'Moving the cursor of a sift.'),
      N(19, 'Checks whether the heap holds more than k entries.', 'Only k values may be kept.', 'Compares the heap length with k.', 'Removing first and pushing later would lose a value that should stay.', 'Bounding a heap to size k.'),
      N(20, 'Removes the worst kept value from the top.', 'The top entry is the farthest of k + 1 values, so it is not in the answer.', 'pop takes the last entry, and it overwrites the top slot.', 'Shifting the array would cost O(k) and break the heap layout.', 'Removing the top of an array heap.'),
      N(21, 'Starts sift-down at the top.', 'The entry moved to the top may be better than its children.', 'i goes back to 0.', 'Rebuilding the heap would cost more.', 'The start of a sift-down.'),
      N(22, 'Repeats until the moved entry settles.', 'It moves down at most the height of the heap.', 'Every exit is a break below.', 'A condition here would have to compute the child first.', 'The loop of a sift-down.'),
      N(23, 'Finds the left child position.', 'The entry is compared with the worse of its children.', '2 * i + 1 is the left child in an array heap.', 'The right child is the next slot, checked below.', 'Child index in an array heap.'),
      N(24, 'Checks whether the entry has no children.', 'A leaf cannot move further down.', 'Compares c with the heap length.', 'Checking both children instead is longer.', 'The end test of a sift-down.'),
      N(25, 'Leaves the sift-down loop at a leaf.', 'The heap order holds.', 'break jumps past the loop.', 'Returning would skip the rest of the integers.', 'Leaving a loop on a condition.'),
      N(27, 'Checks whether the right child exists and is worse than the left.', 'The worse child is the one that may rise.', 'Same comparison rule as before, on the two children.', 'Picking the left child always would break the heap order.', 'Choosing a child in a sift-down.'),
      N(28, 'Switches to the right child.', 'It is the worse of the two.', 'c moves from the left child to the right one.', 'Keeping a second variable for the right child adds nothing.', 'Choosing a child in a sift-down.'),
      N(30, 'Checks whether that child is worse than the moved entry.', 'A worse child must sit above it.', 'The same pair comparison as in sift-up.', 'Comparing distances only would ignore the tie rule.', 'Comparing pairs with a tie-breaker.'),
      N(31, 'Stops if the child is not worse.', 'The moved entry is now in a valid place.', 'Reads the stored result in big.', 'Continuing would swap entries that are in order.', 'Ending a sift-down early.'),
      N(32, 'Leaves the sift-down loop.', 'Nothing below needs to move.', 'break jumps past the loop.', 'A flag variable would do the same with more lines.', 'Leaving a loop on a condition.'),
      N(34, 'Swaps the entry with its worse child.', 'The worse child moves up, the entry moves down.', 'Array destructuring exchanges the two slots.', 'A temporary variable does the same in three lines.', 'The swap in a sift-down.'),
      N(35, 'Follows the entry to its new position.', 'It may still be better than its new children.', 'i takes the child position c.', 'Forgetting this would loop on the same slot.', 'Moving the cursor of a sift.'),
      N(39, 'Reads the values out of the heap.', 'The heap now holds exactly the k nearest values.', 'map keeps the second part of each entry.', 'Popping k times would give them farthest first, which still needs reversing.', 'Extracting the contents of a heap.'),
      N(40, 'Sorts them into increasing order.', 'Heap order is not sorted order; the answer is.', 'A numeric comparator a - b.', 'The default sort orders numbers as text.', 'Putting a result into a fixed order.'),
      N(41, 'Returns the k nearest values.', 'Every value met the heap, and only the k best survived.', 'out holds plain numbers.', 'Returning the heap entries would include the distances.', 'Handing back a selection.'),
    ],
    complexity: { time: 'O(n log k)', space: 'O(k)', reason: 'Each of the n values costs one sift-up and at most one sift-down on a heap of at most k + 1 entries, O(log k) each; the final sort of k values is O(k log k). The heap holds at most k + 1 entries.' },
  },
  teaching: {
    statement: 'You get a list of integers in no particular order, a count k and a reference integer x. Choose the k integers from the list that are nearest to x, where nearness is the absolute difference. If two integers are equally near, the smaller one is preferred. Return the chosen integers in increasing order.',
    inputFormat: 'arr: whole numbers separated by commas (repeats allowed). k: how many to choose. x: the reference point.',
    outputFormat: 'A list of k numbers in increasing order, written like [5, 7, 9].',
    intuition: 'You only ever need to remember the k best seen so far, and the question a new value asks is "are you better than the worst one I am keeping?". A heap with the worst kept value on top answers that in O(1) and fixes itself in O(log k).',
    bruteForce: 'Pick the nearest unused value k times, scanning the whole array each time: O(n·k). Sorting the whole array by distance is the O(n log n) middle ground.',
    optimal: 'Stream the values through a max-heap of size k keyed by (distance, value), dropping the top whenever it grows past k, then sort the k survivors: O(n log k) time, O(k) memory.',
    edgeCases: [
      'A single integer with k = 1 is the answer whatever x is.',
      'Negative integers and negative x: distances are still absolute differences.',
      'Two integers equally far on either side of x: the smaller one stays.',
      'k equal to the length of the list: every integer is returned.',
      'Repeated integers are separate entries and may both be chosen.',
    ],
    mistakes: [
      'Using a min-heap of distances and popping k times without sizing it, which keeps all n values in memory.',
      'Breaking distance ties by position or by the larger value instead of the smaller value.',
      'Returning the values in heap order instead of increasing order.',
    ],
    hints: [
      'If you could keep only k values while reading the list, which one would you throw out when a better value arrives?',
      'What should sit on top of the heap so that throwing it out is cheap?',
    ],
    interview: 'Confirm the tie rule and the output order. State the O(n·k) and O(n log n) baselines, then the bounded heap at O(n log k). If the array were sorted, mention the binary search plus window approach in O(log n + k).',
  },
  examples: [
    { name: 'Heap evicts the far values', raw: { arr: '8, 5, 11, 2, 7, 20', k: '3', x: '8' }, why: 'Distances 0, 3, 3, 6, 1, 12: 11 loses the tie with 5, and 2 and 20 are evicted too; the answer is [5, 7, 8].' },
    { name: 'Tie keeps the smaller', raw: { arr: '10, 6, 3', k: '1', x: '8' }, why: '10 and 6 are both 2 away from 8; 10 is the worse of the two, so it is evicted and [6] remains.' },
    { name: 'Single negative value', raw: { arr: '-7', k: '1', x: '-10000' }, why: 'The smallest input, with a negative value and the lowest x allowed.' },
    { name: 'k is the whole list, with a repeat', raw: { arr: '4, 4, -2, 9', k: '4', x: '0' }, why: 'Nothing is evicted, and both copies of 4 are kept: [-2, 4, 4, 9].' },
    { name: 'Run of values, ties on both sides', raw: { arr: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10', k: '4', x: '3' }, why: '2 and 4 tie, then 1 and 5 tie; the smaller of the second pair wins: [1, 2, 3, 4].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.6 ? 15 : LIM;
    const arr = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { arr: arr.join(', '), k: S(randInt(rand, 1, n)), x: S(randInt(rand, -hi, hi)) };
  },
});
