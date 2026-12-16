import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly heights: number[];
}

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

const header = solveNote(
  'returns, in increasing order, the indices of the buildings that can see the ocean on their right',
  'heights',
  'A plain function over one array; the answer is a list of indices.',
  'Questions about which items are not hidden by anything after them, such as "leaders" in an array.',
);

export const buildingsWithAnOceanView = problem<In, number[]>({
  id: 'buildings-with-an-ocean-view',
  title: 'Buildings With an Ocean View',
  source: restCredit(408, 'Buildings With an Ocean View', [
    tufPage('buildings-with-an-ocean-view', 'Buildings With an Ocean View'),
    doocs(1762, 'Buildings With an Ocean View'),
    leetcode('buildings-with-an-ocean-view', 1762, 'Buildings With an Ocean View'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0408'],
  fields: [{ name: 'heights', label: 'Heights', hint: 'Whole numbers from 1 to 1000000000, separated by commas. 1 to 10 of them; the ocean is to the right of the last one.' }],
  limits: '1–10 buildings, heights 1 to 10⁹. (The original allows up to 100,000 buildings; ten keep every comparison readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['heights'], 'heights', { min: 1, max: 10, lo: 1, hi: 1000000000 });
    if (!a.ok) return a;
    return { ok: true, input: { heights: a.input } };
  },
  oracle({ heights }) {
    return heights.flatMap((h, i) => (heights.slice(i + 1).every((x) => x < h) ? [i] : []));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = num(v['i']);
    const j = num(v['j']);
    if (i !== null && i >= 0 && i < input.heights.length) marks['i'] = i;
    if (j !== null && j >= 0 && j < input.heights.length) marks['j'] = j;
    return arrayViz(input.heights, { marks, highlight: Object.values(marks), settled: nums(v['out']) });
  },
  brute: {
    name: 'Look right from every building',
    idea: 'For each building, walk over every building to its right. If any of them is at least as tall, the view is blocked; otherwise the index goes into the answer. Simple, but n buildings can mean about n²/2 comparisons.',
    watch: ['i', 'open', 'j', 'out'],
    listing: `function solve({ heights }) {
  const out = [];
  for (let i = 0; i < heights.length; i++) {
    let open = true;
    for (let j = i + 1; j < heights.length; j++) {
      if (heights[j] >= heights[i]) {
        open = false;
        break;
      }
    }
    if (open) {
      out.push(i);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the empty answer list out.', 'Indices with a view are collected here as they are found.', 'Buildings are checked left to right, so the list comes out already in increasing order.', 'Counting instead of listing would lose which buildings they are.', 'Collecting the indices that pass a test.'),
      N(3, 'Picks the building i whose view is being checked.', 'Every building must be judged on its own.', 'i runs from the first index to the last one.', 'Going right to left allows the faster running-maximum idea; this version keeps it plain.', 'The outer loop of a check-every-item search.'),
      N(4, 'Assumes the view of building i is open until proven blocked.', 'A building keeps its view unless something on its right is as tall or taller.', 'A true/false flag that the inner loop may switch off.', 'Returning early from a helper function would avoid the flag.', 'Proving a "for all" claim by hunting for one counterexample.'),
      N(5, 'Walks over every building j to the right of i.', 'Only buildings between i and the ocean can block its view.', 'j starts just after i and runs to the last index.', 'Starting j at 0 would wrongly count buildings behind i.', 'Scanning the rest of an array after a fixed item.'),
      N(6, 'Checks whether building j is at least as tall as building i.', 'An equal or taller building in front hides the ocean completely.', 'A single comparison with >=; equal heights also block.', 'Using > would let a building see past an equally tall one, which the problem forbids.', 'The blocking test of every view or leader problem.'),
      N(7, 'Marks the view of building i as blocked.', 'One blocker is enough, whatever lies beyond it.', 'The flag goes from true to false.', 'Counting blockers would do more work for the same answer.', 'Recording that a counterexample was found.'),
      N(8, 'Stops looking further right for building i.', 'The answer for i is settled; more checks cannot change it.', 'break leaves only the inner loop.', 'Letting the loop run on gives the same answer, only slower.', 'Early exit once the result is known.'),
      N(11, 'Checks whether the view of building i stayed open.', 'Only buildings with nothing as tall to their right belong in the answer.', 'Reads the flag left by the inner loop.', 'Checking j === heights.length instead works but is harder to read.', 'Acting on the result of a search.'),
      N(12, 'Adds index i to the answer.', 'Building i can see the ocean.', 'push appends to the end, keeping indices in increasing order.', 'Pushing the height instead would answer a different question.', 'Collecting a passing item.'),
      N(15, 'Returns the indices with a view, smallest first.', 'Every building has been judged.', 'out is already sorted because i went upward.', 'No final sort is needed.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each building may compare with every building to its right, about n²/2 checks; apart from the answer only a flag and two indices are kept.' },
  },
  better: {
    name: 'Monotonic stack, left to right',
    idea: 'Walk left to right with a stack of indices whose view is still open. A new building hides every stacked building that is not taller than it, so pop those, then push the new one. The stack always holds strictly decreasing heights, and at the end it is exactly the answer.',
    watch: ['i', 'st'],
    pic(v, input, line) {
      const i = num(v['i']);
      const st = nums(v['st']);
      const seen = i === null ? input.heights.length : i;
      const output = input.heights.map((_, k) => (k >= seen ? '' : st.includes(k) ? (line === 9 ? 'view' : 'open') : 'hidden'));
      return { kind: 'stack', tokens: input.heights.map(S), at: i !== null && i < input.heights.length ? i : null, stack: st.map((k) => `${S(input.heights[k] ?? 0)} (#${S(k)})`), output };
    },
    listing: `function solve({ heights }) {
  const st = [];
  for (let i = 0; i < heights.length; i++) {
    while (st.length > 0 && heights[st[st.length - 1]] <= heights[i]) {
      st.pop();
    }
    st.push(i);
  }
  return st;
}`,
    notes: [
      header,
      N(2, 'Starts an empty stack st of indices whose view is still open.', 'Buildings seen so far that nothing has hidden yet wait here.', 'A plain array used as a stack: push and pop at the end.', 'A list scanned from the front would need removals in the middle.', 'Keeping candidates that a later item may rule out.'),
      N(3, 'Takes the next building i from the left.', 'Each new building may hide some of the earlier ones.', 'i runs from 0 to the last index.', 'Going right to left removes the need for a stack (the optimal version).', 'Processing a sequence once, in order.'),
      N(4, 'Keeps going while the building on top of the stack is not taller than building i.', 'Such a building now has building i, as tall or taller, between it and the ocean.', 'The stack is non-empty and its top height is <= heights[i]; && stops if the stack is empty.', 'Using < would keep a building whose equal-height neighbour blocks it.', 'Popping a monotonic stack until the order is restored.'),
      N(5, 'Removes the top index from the stack: that building has lost its view.', 'Building i stands in front of it and is at least as tall.', 'pop drops the last element; each index is popped at most once.', 'Marking it in a separate array would also work but needs more memory.', 'Discarding candidates that can never win again.'),
      N(7, 'Pushes building i onto the stack.', 'Nothing is to its right yet, so for now it can see the ocean.', 'push adds i at the top; the heights on the stack stay strictly decreasing.', 'Pushing the height instead of the index would lose the position.', 'Adding the newest candidate to a monotonic stack.'),
      N(9, 'Returns the stack: the buildings that were never hidden.', 'Every building left on the stack has only shorter buildings to its right.', 'Indices were pushed in increasing order, so the stack is already sorted.', 'Reversing is not needed, unlike the right-to-left scan.', 'Reading the answer straight off a monotonic stack.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed once and popped at most once, so the loops do O(n) work in total; the stack may hold all n indices.' },
  },
  optimal: {
    name: 'Scan from the ocean with a running maximum',
    idea: 'Walk from the right end towards the left, remembering the tallest building seen so far. A building sees the ocean exactly when it is taller than that maximum. Collect such indices, then reverse them into increasing order.',
    watch: ['i', 'tallest', 'out'],
    listing: `function solve({ heights }) {
  const out = [];
  let tallest = 0;
  for (let i = heights.length - 1; i >= 0; i--) {
    if (heights[i] > tallest) {
      out.push(i);
      tallest = heights[i];
    }
  }
  return out.reverse();
}`,
    notes: [
      header,
      N(2, 'Starts the empty answer list out.', 'Indices with a view are collected here, right to left.', 'They arrive in decreasing order and are reversed at the end.', 'Writing into a pre-sized array from the back avoids the reverse.', 'Collecting results during a backward scan.'),
      N(3, 'Starts tallest at 0: nothing stands between the last building and the ocean.', 'Every height is at least 1, so the last building always beats 0 and has a view.', 'A single number replaces the whole stack of the left-to-right version.', 'Starting at -Infinity also works for any heights.', 'A running maximum with a safe starting value.'),
      N(4, 'Takes the buildings from the ocean side, i going down.', 'Seen from the ocean, the question becomes "is this taller than all before it?".', 'i starts at the last index and steps down to 0.', 'A forward scan needs a stack to undo earlier answers.', 'Reverse traversal to know everything to the right.'),
      N(5, 'Checks whether building i is taller than every building to its right.', 'tallest is the maximum of all buildings to the right of i.', 'A strict > comparison: an equal height blocks the view.', 'Using >= would let equal buildings see past each other.', 'Comparing with a running maximum.'),
      N(6, 'Adds index i to the answer.', 'Nothing to its right is as tall, so it sees the ocean.', 'push appends; the order is fixed later by reverse.', 'unshift would keep the order but costs O(n) each time.', 'Collecting a passing item.'),
      N(7, 'Raises tallest to the height of building i.', 'Building i now hides every shorter or equal building to its left.', 'Only done inside the if, because otherwise tallest is already bigger.', 'Math.max outside the if does the same in one line.', 'Updating a running maximum.'),
      N(10, 'Returns the indices in increasing order.', 'They were found right to left, so they must be turned around.', 'reverse flips the array in place and returns it.', 'Sorting would also work but costs O(k log k).', 'Fixing the order after a backward scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the buildings with one comparison each; besides the answer list only tallest and i are stored.' },
  },
  teaching: {
    statement: 'A row of buildings stands in a line with the ocean to the right of the last one. Building i has height heights[i]. A building can see the ocean only if every building to its right is strictly shorter than it. Return the indices (counting from 0) of all buildings that can see the ocean, in increasing order.',
    inputFormat: 'heights: a list of positive whole numbers, left to right; the ocean is past the last one.',
    outputFormat: 'A list of indices in increasing order, such as [0, 3, 4]; the last building is always in it.',
    intuition: 'Stand at the ocean and look back: a building is visible exactly when it is taller than everything already passed. Keeping only the tallest height so far answers that for each building in one step.',
    bruteForce: 'For every building, scan everything to its right for an equal or taller building: O(n²) time, O(1) memory.',
    optimal: 'Scan from right to left with a running maximum, then reverse the collected indices: O(n) time, O(1) extra memory. A left-to-right monotonic stack also gives O(n) time with O(n) memory.',
    edgeCases: ['A single building always sees the ocean: the answer is [0].', 'Equal heights block each other: in 7, 7, 7 only the last one has a view.', 'Strictly increasing heights: only the last building has a view.', 'Heights up to 10⁹ are only compared, never added, so nothing overflows.'],
    mistakes: ['Using >= in the right-to-left scan, which lets equal buildings both see the ocean.', 'Forgetting to reverse the indices found from the right.', 'Returning heights instead of indices.'],
    hints: ['Which buildings can block building i — those on the left, or those on the right?', 'If you walk from the ocean side, what single number tells you whether the current building is visible?'],
    interview: 'Clarify that equal heights block and that indices are 0-based and sorted. Give the O(n²) scan, then the right-to-left running maximum; mention the monotonic stack as the version that works when buildings arrive left to right as a stream.',
  },
  examples: [
    { name: 'Mixed skyline', raw: { heights: '5, 3, 4, 2, 2, 1' }, why: 'Building 1 is hidden by the taller 4; building 3 is hidden by an equal neighbour; the answer is [0, 2, 4, 5].' },
    { name: 'Rising heights', raw: { heights: '2, 4, 6, 8' }, why: 'Every building is hidden by the next one; only the last sees the ocean.' },
    { name: 'All equal', raw: { heights: '7, 7, 7' }, why: 'Equal heights block, so only index 2 is in the answer.' },
    { name: 'One building', raw: { heights: '9' }, why: 'The smallest case: a lone building always has the view.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.7 ? 9 : 1000000000;
    return { heights: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
