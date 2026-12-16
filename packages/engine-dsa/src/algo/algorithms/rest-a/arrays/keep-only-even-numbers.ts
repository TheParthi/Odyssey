import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage, nums as asNums, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const TITLE = 'Keep Only Even Numbers';
const MAX = 10;

const header = solveNote(
  'returns the even values of nums, in the order they first appeared',
  'nums, a list of whole numbers that may be negative or zero',
  'A plain function is enough: one pass over the list decides every value on its own.',
  'Filtering records by a yes/no rule while keeping their original order, such as keeping only paid orders.',
);

/** The working list with the pointers the step is using; cells already kept are marked settled. */
function picture(values: ReadonlyArray<number>, marks: Record<string, number>, settled: ReadonlyArray<number>): Viz {
  return arrayViz(values, { marks, highlight: Object.values(marks).filter((k) => k < values.length), settled });
}

function mark(v: Vars, name: string, into: Record<string, number>): void {
  const x = v[name];
  if (typeof x === 'number') into[name] = x;
}

export const keepOnlyEvenNumbers = problem<In, number[]>({
  id: 'keep-only-even-numbers',
  title: TITLE,
  source: restCredit(1414, TITLE, [tufPage('keep-only-even-numbers', TITLE)]),
  family: 'array',
  catalogueIds: ['t1414'],
  fields: [{ name: 'nums', label: 'nums', hint: `1 to ${S(MAX)} whole numbers from -50 to 50, separated by commas or spaces.` }],
  limits: `1 to ${S(MAX)} numbers, each from -50 to 50. (The original allows up to 100,000 numbers from -100,000 to 100,000; the small limits keep every step readable.)`,
  parse(raw): Parsed<In> {
    const list = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -50, hi: 50 });
    if (!list.ok) return list;
    return { ok: true, input: { nums: list.input.map((x): number => (x === 0 ? 0 : x)) } };
  },
  oracle({ nums }) {
    const out: number[] = [];
    for (const x of nums) if ((x & 1) === 0) out.push(x);
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: (v) => picture(asNums(v['nums']), {}, []),
  brute: {
    name: 'Copy, then cut out each odd value',
    idea: 'Copy the list and walk it with an index. Whenever the value under the index is odd, cut it out with splice, which slides every later value one place left; otherwise step forward. What remains is the even values in their old order, but every cut costs a shift of the tail.',
    watch: ['arr', 'i'],
    pic: (v) => {
      const marks: Record<string, number> = {};
      mark(v, 'i', marks);
      const arr = asNums(v['arr']);
      const i = typeof v['i'] === 'number' ? v['i'] : 0;
      return picture(arr, marks, arr.map((_, k) => k).filter((k) => k < i));
    },
    listing: `function solve({ nums }) {
  const arr = nums.slice();
  let i = 0;
  while (i < arr.length) {
    if (arr[i] % 2 !== 0) {
      arr.splice(i, 1);
    } else {
      i += 1;
    }
  }
  return arr;
}`,
    notes: [
      header,
      N(2, 'Makes a private copy of the input list to cut values out of.', 'Removing values from the caller\'s own list would change data the caller may still need.', 'slice() with no arguments copies every element into a new array.', 'Working on nums directly saves the copy but surprises the caller.', 'Any time a function edits a list it was only lent.'),
      N(3, 'Starts the index i at the first position of the copy.', 'The walk has to look at every value once, from the left.', 'i only moves forward when the value it points at is kept.', 'A for loop with i++ would skip the value that slides into place after a cut.', 'Walking a list while removing from it.'),
      N(4, 'Keeps going while i still points inside the shrinking copy.', 'Each pass either removes a value or moves past one, so the loop always ends.', 'arr.length is read again every pass, so it sees the list getting shorter.', 'Caching the length before the loop would read past the end after a cut.', 'Loops over a list whose length changes inside the loop.'),
      N(5, 'Checks whether the value at i is odd.', 'Odd values are the ones the task throws away.', 'x % 2 is 1 or -1 for odd x (the sign follows x), so the test is "not 0" rather than "equals 1".', 'Testing === 1 would keep negative odd values such as -3 by mistake.', 'Parity checks on numbers that can be negative.'),
      N(6, 'Cuts the odd value out of the copy.', 'It must not appear in the answer, and everything after it should close the gap.', 'splice(i, 1) removes one element at i and shifts every later element left by one place.', 'That shift is what makes this approach slow: up to n moves per cut, O(n²) in total.', 'Deleting from the middle of an array, and why it is costly.'),
      N(8, 'Moves past an even value, which stays where it is.', 'Even values are kept, so the walk simply goes on to the next one.', 'i grows by one only on this branch; after a cut the next value is already at i.', 'Moving i after a cut as well would skip the value that slid into place.', 'Advancing an index only when nothing was removed.'),
      N(11, 'Returns the copy, which now holds only the even values.', 'Every odd value was cut out and the even ones never moved relative to each other.', 'The array is returned as it stands after the loop.', 'Building a fresh list of kept values (the optimal idea) avoids all the shifting.', 'Ending a filter that edits a list in place.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'Each of up to n cuts can shift up to n later values, and the copy of the list takes n slots.' },
  },
  optimal: {
    name: 'Read pointer and write pointer in one pass',
    idea: 'Walk the list once with a read pointer. Each even value is copied down to the write pointer, which then moves on; odd values are passed over. At the end the first write cells hold the even values in order, so the list is cut to that length. No value is ever shifted twice.',
    watch: ['nums', 'write', 'read'],
    pic: (v) => {
      const marks: Record<string, number> = {};
      mark(v, 'read', marks);
      mark(v, 'write', marks);
      const w = typeof v['write'] === 'number' ? v['write'] : 0;
      const list = asNums(v['nums']);
      return picture(list, marks, list.map((_, k) => k).filter((k) => k < w));
    },
    listing: `function solve({ nums }) {
  let write = 0;
  for (let read = 0; read < nums.length; read++) {
    if (nums[read] % 2 === 0) {
      nums[write] = nums[read];
      write += 1;
    }
  }
  nums.length = write;
  return nums;
}`,
    notes: [
      header,
      N(2, 'Starts the write pointer at the front of the list.', 'Kept values are packed from the left, so the first one belongs in cell 0.', 'write always equals the number of even values found so far.', 'A separate result list would also work but uses n extra slots.', 'The usual set-up for filtering an array in place.'),
      N(3, 'Moves the read pointer across every value exactly once.', 'Each value needs exactly one yes/no decision, so one pass is enough.', 'read runs from 0 to nums.length − 1; write never gets ahead of it.', 'A forEach would read the same, but the index makes the two pointers visible.', 'Two-pointer passes where one pointer reads and one writes.'),
      N(4, 'Checks whether the value under the read pointer is even.', 'Only even values are kept.', 'x % 2 is 0 for every even x, including 0 and negative values such as -8 (where it is -0, which still equals 0).', 'The bitwise test (x & 1) === 0 is equivalent for whole numbers of this size.', 'Parity tests that must also work for negative numbers.'),
      N(5, 'Copies the even value down into the next free kept cell.', 'This packs the kept values together at the front in their original order.', 'write ≤ read always, so this never overwrites a value that has not been read yet.', 'Swapping instead of copying would also work but keeps odd values around at the back.', 'Compacting an array without a second array.'),
      N(6, 'Moves the write pointer past the cell just filled.', 'The next kept value must go into the following cell.', 'write grows by one only when a value is kept, so it counts the kept values.', 'Incrementing inside the assignment (nums[write++]) is shorter but hides the step.', 'Counting kept items while filtering.'),
      N(9, 'Cuts the list down to the kept values.', 'Cells from write onward still hold leftovers from before and are not part of the answer.', 'Setting length on a JavaScript array drops every element from that index on.', 'In C++ or Java the same thing is done with resize or by returning the count.', 'Finishing an in-place filter.'),
      N(10, 'Returns the list, now holding only the even values in order.', 'The first write cells are exactly the kept values, and nothing else remains.', 'The same array object is returned, changed in place.', 'Returning write alone would also be enough if the caller only wanted the count.', 'The end of a one-pass filter.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each value is read once and written at most once; apart from the list itself only two indices are stored.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, nums. Remove every odd value and give back the even values that are left, in the same order they appeared. Zero counts as even, and so do negative values such as -6.',
    inputFormat: `nums: 1 to ${S(MAX)} whole numbers from -50 to 50, separated by commas or spaces.`,
    outputFormat: 'The even values in their original order, written like [4, -2, 0]. If none are even, the answer is [].',
    intuition: 'Keeping order means the answer is just the list with some values crossed out. Deleting from the middle is expensive because everything behind slides left; instead, copy each keeper down to the next free slot at the front.',
    bruteForce: 'Copy the list and cut each odd value out with splice. Each cut shifts the rest of the list, so it is O(n²) in the worst case.',
    optimal: 'Use a read pointer and a write pointer. Copy each even value to the write position and advance it; finally cut the list to the write length. O(n) time and O(1) extra memory.',
    edgeCases: ['A list of one value: the answer is that value, or [] if it is odd.', 'Every value odd: the answer is the empty list [].', 'Negative values: -3 % 2 is -1, not 1, so test for "is 0", not "is 1".', 'With 100,000 values the splice approach can make billions of moves; the one-pass approach makes at most 100,000.'],
    mistakes: ['Testing x % 2 === 1 for odd, which treats negative odd numbers as even.', 'Removing values with a for loop that still does i++ after a removal, skipping the value that slid into place.', 'Forgetting that 0 is even.'],
    hints: ['Does any value\'s fate depend on any other value?', 'If you are not allowed a second list, where can the kept values go as you find them?', 'What does % give for a negative odd number?'],
    interview: 'Start with the filter in a new list (O(n) time and memory), then offer the in-place read/write pointers for O(1) extra memory, which is the same trick as "remove element" or "move zeroes". Mention the negative-modulo trap.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '7, -4, 0, 11, 6, -9' }, why: 'Keeps -4, 0 and 6: zero and negative even values stay, odd values of both signs go.' },
    { name: 'Nothing even', raw: { nums: '1, -3, 5' }, why: 'Every value is cut, so the answer is the empty list.' },
    { name: 'Single value', raw: { nums: '-2' }, why: 'The smallest list: one even value is kept as it is.' },
    { name: 'Already all even', raw: { nums: '10, 8, -6, 2' }, why: 'Nothing is removed; the write pointer keeps pace with the read pointer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const style = randInt(rand, 0, 5);
    const list: number[] = [];
    for (let k = 0; k < n; k++) {
      const x = randInt(rand, -25, 24);
      list.push(style === 0 ? 2 * x : style === 1 ? 2 * x + 1 : x);
    }
    return { nums: list.join(', ') };
  },
});
