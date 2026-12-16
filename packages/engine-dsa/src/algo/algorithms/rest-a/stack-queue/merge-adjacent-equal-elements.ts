import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, nums as numsOf, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'repeatedly merges the leftmost pair of equal neighbours into their sum and returns the array that is left',
  'nums (the starting values)',
  'A plain function over one array; the input is copied or read, never changed.',
  'Tile-merging games and compacting runs of equal blocks, where each merge can trigger the next.',
);

export const mergeAdjacentEqualElements = problem<In, number[]>({
  id: 'merge-adjacent-equal-elements',
  title: 'Merge Adjacent Equal Elements',
  source: restCredit(1312, 'Merge Adjacent Equal Elements', [tufPage('merge-adjacent-equal-elements', 'Merge Adjacent Equal Elements')]),
  family: 'stack-queue',
  catalogueIds: ['t1312'],
  fields: [{ name: 'nums', label: 'Values', hint: 'Whole numbers from 1 to 50, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 values, each 1–50. (The original allows 100,000 values up to 100,000; ten keep every merge visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const pair = /(^|,)(\d+),\2(?=,|$)/;
    let text = nums.join(',');
    while (pair.test(text)) text = text.replace(pair, (_m, lead: string, v: string) => `${lead}${String(Number(v) * 2)}`);
    return text.split(',').map(Number);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v) {
    const a = numsOf(v['a']);
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < a.length) marks['i'] = v['i'];
    const hl = typeof v['i'] === 'number' && v['i'] + 1 < a.length ? [v['i'], v['i'] + 1] : Object.values(marks);
    return arrayViz(a, { marks, highlight: hl });
  },
  brute: {
    name: 'Find the leftmost pair, merge, start again',
    idea: 'Copy the array and scan it from the left. At the first equal neighbours, replace the two by their sum and restart the scan from the beginning. Each merge may cost a full rescan, so this is O(n²).',
    watch: ['a', 'i'],
    listing: `function solve({ nums }) {
  const a = nums.slice();
  let i = 0;
  while (i < a.length - 1) {
    if (a[i] === a[i + 1]) {
      a.splice(i, 2, a[i] * 2);
      i = 0;
    } else {
      i++;
    }
  }
  return a;
}`,
    notes: [
      header,
      N(2, 'Copies the values into a working array a.', 'Merging changes the array; the caller\'s data must stay as it was.', 'slice() with no arguments copies the whole array.', 'Editing nums directly would be shorter but has side effects.', 'Simulations that rewrite their input.'),
      N(3, 'Starts the scan at index 0.', 'The leftmost equal pair must be found first.', 'i marks the left value of the pair being tested.', 'Starting anywhere else could merge a pair that is not the leftmost.', 'Opening a left-to-right scan.'),
      N(4, 'Keeps scanning while a pair a[i], a[i + 1] exists.', 'When i reaches the last index, there is no neighbour to compare with.', 'a.length - 1 is re-read each pass because merges shrink a.', 'Checking i < a.length would read past the end.', 'Pair scans over a shrinking array.'),
      N(5, 'Checks whether a[i] and its right neighbour are equal.', 'Only equal neighbours may merge.', 'A strict comparison of two numbers.', 'Looking ahead further is not needed: pairs are neighbours only.', 'Finding the leftmost match in a scan.'),
      N(6, 'Replaces the pair by one value, their sum.', 'Equal values x and x merge into x + x = 2x.', 'splice(i, 2, v) removes two items at i and inserts v there.', 'Building a new array each time is the same cost and more code.', 'In-place rewriting of a list.'),
      N(7, 'Restarts the scan from index 0.', 'The new value may equal its left neighbour, so the leftmost pair may now be earlier.', 'Setting i back to 0 is simple and always correct.', 'Stepping back just one place (i - 1) is enough and faster; the stack approach uses that idea.', 'Restarting a search after a change.'),
      N(9, 'Moves on to the next pair.', 'a[i] and a[i + 1] differ, so this is not a merge point.', 'i grows by one place.', 'Jumping further could skip a pair.', 'Advancing a scan.'),
      N(12, 'Returns the array once no equal neighbours remain.', 'The scan reached the end without finding a pair.', 'a holds the final values in order.', 'Returning nums would ignore all the merges.', 'The end of a simulate-until-stable loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n - 1 merges, and each may rescan and splice the array at O(n) cost; the working copy takes n slots.' },
  },
  optimal: {
    name: 'Stack of finished values',
    idea: 'Read the values left to right onto a stack. The stack never holds two equal neighbours, so the leftmost equal pair can only be the top two after a push. Push each value, then keep merging the top two while they are equal; each merge may expose a new equal pair just below. Every value is pushed once and popped at most once.',
    watch: ['stack', 'i', 'top'],
    pic(v, input) {
      const at = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
      return { kind: 'stack', tokens: input.nums.map((x) => S(x)), at, stack: numsOf(v['stack']).map((x) => S(x)), output: input.nums.map(() => '') };
    },
    listing: `function solve({ nums }) {
  const stack = [];
  for (let i = 0; i < nums.length; i++) {
    stack.push(nums[i]);
    while (stack.length >= 2 && stack[stack.length - 1] === stack[stack.length - 2]) {
      const top = stack.pop();
      stack[stack.length - 1] += top;
    }
  }
  return stack;
}`,
    notes: [
      header,
      N(2, 'Opens an empty stack for the values already settled.', 'The stack holds the fully merged prefix, with no equal neighbours inside.', 'An array used only through push, pop and its last slots.', 'A linked list would work but an array is simpler in JavaScript.', 'Collapsing neighbours: brackets, asteroid collisions, merges.'),
      N(3, 'Takes each value in order, by index i.', 'Merges happen left first, so values are handled left to right.', 'i runs from 0 to the last index once.', 'A for...of loop would hide the index the picture points at.', 'Feeding a stack one item at a time.'),
      N(4, 'Pushes nums[i] on top of the stack.', 'It is now the rightmost settled value and may equal the one below it.', 'push adds to the end of the array.', 'Comparing before pushing needs a special case for the empty stack.', 'Adding the next item to a stack.'),
      N(5, 'Keeps merging while the top two values are equal.', 'A merge doubles the top value, which may now equal the value below it.', 'stack.length >= 2 is checked first so the reads below never go out of range.', 'An if would merge once and miss chain reactions like 2, 2, 4 → 8.', 'Repeated collapsing at the top of a stack.'),
      N(6, 'Pops the top value.', 'The two equal top values become one.', 'pop removes and returns the last element.', 'Popping both and pushing their sum is the same with one more step.', 'Combining the top two items of a stack.'),
      N(7, 'Adds the popped value onto the new top.', 'x + x is the merged value, kept in the slot of the left copy.', 'The new top is at stack.length - 1 after the pop.', 'Doubling the top (top * 2) gives the same number.', 'Updating the top of a stack in place.'),
      N(10, 'Returns the stack as the final array.', 'Every value has been pushed and no equal neighbours remain.', 'Bottom to top is left to right in the answer.', 'Copying it first is unnecessary because the stack is local.', 'Using a stack\'s contents as the result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each value is pushed once and each merge pops one value, so there are at most n pushes and n - 1 merges; the stack holds at most n values.' },
  },
  teaching: {
    statement: 'Given a list of positive whole numbers, look for the leftmost place where two neighbours are equal and replace that pair with a single value equal to their sum. Keep doing this until no two neighbours are equal, then return the list that remains.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'The final list, in order, after all merges.',
    intuition: 'Everything left of the current point is already settled and has no equal neighbours. When a new value arrives, the only place a new equal pair can appear is between it and the settled value just before it, and after a merge, between the merged value and the one before that. That is exactly a stack.',
    bruteForce: 'Scan from the left for the first equal pair, splice it into its sum, and restart from the beginning: up to n merges, each costing O(n): O(n²).',
    optimal: 'Push each value onto a stack; while the top two are equal, pop one and add it to the new top. Each value is pushed once and popped at most once: O(n) time, O(n) memory.',
    edgeCases: ['A single value → nothing to merge; the answer is that value.', 'No equal neighbours → the list comes back unchanged.', 'Three equal values 3, 3, 3 → the leftmost pair merges first, giving 6, 3 (not 3, 6).', 'A chain reaction: 2, 2, 4, 8 collapses all the way to 16.'],
    mistakes: ['Merging only once per value (if instead of while), missing chain reactions.', 'Merging the rightmost or any pair first: 3, 3, 3 then gives the wrong answer.', 'Storing the sums in 32-bit integers for long inputs: repeated doubling can grow large.'],
    hints: ['After a merge, which neighbour could the new value now equal?', 'What do you know about the part of the list you have already finished?'],
    interview: 'Ask whether the leftmost pair really must go first, and show 3, 3, 3 as the case where it matters. Present the rescan simulation, then the stack and the argument that a merge can only create a new pair with the value just below.',
  },
  examples: [
    { name: 'Two chains', raw: { nums: '2, 2, 4, 3, 3, 6' }, why: '2, 2 makes 4, which meets the next 4; later 3, 3 makes 6, which meets the next 6. Result [8, 12].' },
    { name: 'Nothing to merge', raw: { nums: '1, 2, 3' }, why: 'No equal neighbours: the list comes back unchanged.' },
    { name: 'One value', raw: { nums: '7' }, why: 'The smallest input: there is no pair at all.' },
    { name: 'Leftmost first', raw: { nums: '3, 3, 3' }, why: 'The left pair merges first, giving [6, 3]; merging the right pair first would wrongly give [3, 6].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const pool: number[] = [1, 2, 4, 8, 3, 6];
    const nums = Array.from({ length: n }, (): number => (rand() < 0.8 ? pool[randInt(rand, 0, pool.length - 1)] ?? 1 : randInt(rand, 1, 50)));
    return { nums: nums.join(', ') };
  },
});
