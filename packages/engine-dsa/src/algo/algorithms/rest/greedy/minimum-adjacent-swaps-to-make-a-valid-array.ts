import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX = 7;

const header = solveNote(
  'returns the fewest swaps of neighbours needed so a smallest value is first and a largest value is last',
  'nums',
  'A plain function; only positions of extremes matter, so no class is needed.',
  'Reordering a queue or shelf where items can only trade places with a neighbour.',
);

export const minimumAdjacentSwapsToMakeAValidArray = problem<In, number>({
  id: 'minimum-adjacent-swaps-to-make-a-valid-array',
  title: 'Minimum Adjacent Swaps to Make a Valid Array',
  source: restCredit(653, 'Minimum Adjacent Swaps to Make a Valid Array', [
    page('TakeUForward practice page: "Minimum Adjacent Swaps to Make a Valid Array"', 'https://takeuforward.org/practice/dsa/minimum-adjacent-swaps-to-make-a-valid-array'),
    doocs(2340, 'Minimum Adjacent Swaps to Make a Valid Array'),
    leetcode('minimum-adjacent-swaps-to-make-a-valid-array', 2340, 'Minimum Adjacent Swaps to Make a Valid Array'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0653'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 20, separated by commas. 1 to 7 of them; repeats allowed.' }],
  limits: '1–7 numbers, each 1–20. (The original allows 10^5 numbers up to 10^5.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const valid = (a: number[]): boolean => a[0] === Math.min(...a) && a[a.length - 1] === Math.max(...a);
    const seen = new Set<string>([nums.join(',')]);
    let layer: number[][] = [nums.slice()];
    for (let d = 0; ; d++) {
      const next: number[][] = [];
      for (const a of layer) {
        if (valid(a)) return d;
        for (let p = 0; p + 1 < a.length; p++) {
          const b = a.slice();
          [b[p], b[p + 1]] = [b[p + 1] ?? 0, b[p] ?? 0];
          const key = b.join(',');
          if (!seen.has(key)) {
            seen.add(key);
            next.push(b);
          }
        }
      }
      layer = next;
    }
  },
  format: (o) => S(o),
  pic(v, input) {
    const vals = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    for (const name of ['lo', 'hi', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < vals.length) marks[name] = x;
    }
    return arrayViz(vals, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Bubble the smallest left, then the largest right',
    idea: 'Find the first smallest value and actually swap it leftwards one neighbour at a time; then find the last largest value in the changed array and swap it rightwards. Counting every swap gives the answer, at the cost of moving values around.',
    watch: ['a', 'lo', 'hi', 'k', 'swaps'],
    listing: `function solve({ nums }) {
  const a = nums.slice();
  let swaps = 0;
  let lo = 0;
  let hi = 0;
  let k = 0;
  let tmp = 0;
  for (k = 1; k < a.length; k++) {
    if (a[k] < a[lo]) {
      lo = k;
    }
  }
  for (k = lo; k > 0; k--) {
    tmp = a[k];
    a[k] = a[k - 1];
    a[k - 1] = tmp;
    swaps++;
  }
  for (k = 1; k < a.length; k++) {
    if (a[k] >= a[hi]) {
      hi = k;
    }
  }
  for (k = hi; k < a.length - 1; k++) {
    tmp = a[k];
    a[k] = a[k + 1];
    a[k + 1] = tmp;
    swaps++;
  }
  return swaps;
}`,
    notes: [
      header,
      N(2, 'Copies the numbers into a, the array that will really be swapped.', 'The simulation moves values; the caller\'s array must stay as it was.', 'slice makes a shallow copy.', 'Working on nums directly would change the input.', 'Simulating on a private copy.'),
      N(3, 'Starts the swap counter at 0.', 'Every neighbour swap made is one unit of the answer.', 'Incremented once per swap.', 'Computing the count from positions avoids the simulation entirely.', 'Counting operations as they happen.'),
      N(4, 'Starts lo, the index of the smallest value, at 0.', 'The scan compares every later value with the smallest so far.', 'Index 0 is the first candidate.', 'Math.min plus indexOf finds the same first minimum in two passes.', 'Running index of a minimum.'),
      N(5, 'Starts hi, the index of the largest value, at 0.', 'Used by the second scan, after the smallest has moved.', 'Index 0 is the first candidate.', 'lastIndexOf(Math.max(...)) finds the same last maximum.', 'Running index of a maximum.'),
      N(6, 'Declares k, the index shared by all four loops.', 'Declared once so it stays watchable.', 'Each loop sets its own start value.', 'Separate loop-scoped counters are the usual style.', 'Reusing a loop counter.'),
      N(7, 'Declares tmp for swapping two cells.', 'A swap needs one value parked while the other moves.', 'Starts at 0 and is overwritten each swap.', 'Destructuring [a[k], a[k-1]] = [a[k-1], a[k]] swaps without it.', 'The classic three-step swap.'),
      N(8, 'Scans for the first smallest value.', 'Taking the leftmost of equal smallest values needs the fewest left moves.', 'k runs from 1 to the end.', 'Scanning from the right would pick a farther copy.', 'Finding an extreme by linear scan.'),
      N(9, 'Checks whether a[k] is strictly smaller than the smallest so far.', 'Strictly smaller keeps the leftmost copy on ties.', 'One comparison per index.', 'Using <= would move to the rightmost smallest, costing more swaps.', 'Tie-breaking in a minimum scan.'),
      N(10, 'Moves lo to index k.', 'a[k] is the new smallest value.', 'A plain assignment.', 'Storing the value too saves a lookup.', 'Updating a running minimum index.'),
      N(13, 'Walks the smallest value from lo down to index 0.', 'Each pass swaps it one place left, which is all a neighbour swap can do.', 'k counts down from lo to 1.', 'Adding lo to the counter directly skips the moves.', 'Bubbling one value to the front.'),
      N(14, 'Parks a[k] in tmp.', 'Its cell is about to be overwritten.', 'Copies the moving smallest value.', 'Destructuring assignment needs no temporary.', 'First step of a swap.'),
      N(15, 'Moves the left neighbour into cell k.', 'The neighbour shifts right by one.', 'Copies a[k − 1] into a[k].', 'Destructuring does both moves at once.', 'Second step of a swap.'),
      N(16, 'Puts the smallest value into cell k − 1.', 'It is now one place further left.', 'Copies tmp back.', 'Destructuring does both moves at once.', 'Last step of a swap.'),
      N(17, 'Counts the swap just made.', 'Each neighbour swap costs one.', 'swaps grows by one.', 'Adding the distance once is the shortcut.', 'Counting operations as they happen.'),
      N(19, 'Scans the changed array for the last largest value.', 'Taking the rightmost of equal largest values needs the fewest right moves.', 'k runs from 1 to the end of a.', 'Scanning the original array works if the shift caused by the first phase is added.', 'Finding an extreme by linear scan.'),
      N(20, 'Checks whether a[k] is at least the largest so far.', 'Using >= lets a later equal copy replace an earlier one, so the rightmost wins.', 'One comparison per index.', 'Using > would keep the leftmost largest and cost extra swaps.', 'Tie-breaking in a maximum scan.'),
      N(21, 'Moves hi to index k.', 'a[k] is the largest value seen so far, and the rightmost such.', 'A plain assignment.', 'Storing the value too saves a lookup.', 'Updating a running maximum index.'),
      N(24, 'Walks the largest value from hi to the last index.', 'Each pass swaps it one place right.', 'k counts up from hi to the second-last index.', 'Adding the distance to the end directly skips the moves.', 'Bubbling one value to the back.'),
      N(25, 'Parks a[k] in tmp.', 'Its cell is about to be overwritten.', 'Copies the moving largest value.', 'Destructuring assignment needs no temporary.', 'First step of a swap.'),
      N(26, 'Moves the right neighbour into cell k.', 'The neighbour shifts left by one.', 'Copies a[k + 1] into a[k].', 'Destructuring does both moves at once.', 'Second step of a swap.'),
      N(27, 'Puts the largest value into cell k + 1.', 'It is now one place further right.', 'Copies tmp back.', 'Destructuring does both moves at once.', 'Last step of a swap.'),
      N(28, 'Counts the swap just made.', 'Each neighbour swap costs one.', 'swaps grows by one.', 'Adding the distance once is the shortcut.', 'Counting operations as they happen.'),
      N(30, 'Returns the number of swaps made.', 'The array now starts with a smallest value and ends with a largest one.', 'swaps holds every move counted.', 'Returning the array too would show the final order.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two scans and two bubbling walks, each at most n steps; but the walks really move values and the copy of the array takes O(n) memory.' },
  },
  optimal: {
    name: 'Count from the two positions',
    idea: 'One scan finds the first smallest (lo) and the last largest (hi). Moving the smallest to the front costs lo swaps, moving the largest to the back costs n − 1 − hi. If the smallest starts to the right of the largest, their paths cross and one swap does both jobs, so subtract 1.',
    watch: ['lo', 'hi', 'k'],
    listing: `function solve({ nums }) {
  let lo = 0;
  let hi = 0;
  let k = 0;
  for (k = 1; k < nums.length; k++) {
    if (nums[k] < nums[lo]) {
      lo = k;
    }
    if (nums[k] >= nums[hi]) {
      hi = k;
    }
  }
  if (lo === hi) {
    return 0;
  }
  if (lo > hi) {
    return lo + (nums.length - 1 - hi) - 1;
  }
  return lo + (nums.length - 1 - hi);
}`,
    notes: [
      header,
      N(2, 'Starts lo, the first smallest value\'s index, at 0.', 'The smallest value has to travel lo places to reach the front.', 'Index 0 is the first candidate.', 'Two passes with Math.min and indexOf also work.', 'Running index of a minimum.'),
      N(3, 'Starts hi, the last largest value\'s index, at 0.', 'The largest value has to travel to the last index.', 'Index 0 is the first candidate.', 'lastIndexOf(Math.max(...)) finds the same index in two passes.', 'Running index of a maximum.'),
      N(4, 'Declares k, the scan index.', 'Declared before the loop so it stays watchable.', 'The for loop sets it to 1.', 'A loop-scoped let is the usual style.', 'Reusing a loop counter.'),
      N(5, 'Scans every value once.', 'Both extremes are found in the same pass.', 'k runs from 1 to the end.', 'Two separate scans give the same indices.', 'One pass, two running extremes.'),
      N(6, 'Checks for a strictly smaller value.', 'Strictly smaller keeps the leftmost smallest, the cheapest one to move left.', 'One comparison with the current smallest.', 'Using <= would pick the rightmost smallest and overcount.', 'Tie-breaking toward the cheaper copy.'),
      N(7, 'Moves lo to index k.', 'nums[k] is the new first smallest.', 'A plain assignment.', 'Keeping the value too saves a lookup.', 'Updating a running minimum index.'),
      N(9, 'Checks for a value at least as large as the largest so far.', 'Using >= lets later equal copies win, so hi ends on the rightmost largest, the cheapest to move right.', 'One comparison with the current largest.', 'Using > would keep the leftmost largest and overcount.', 'Tie-breaking toward the cheaper copy.'),
      N(10, 'Moves hi to index k.', 'nums[k] is the largest so far and the rightmost such.', 'A plain assignment.', 'Keeping the value too saves a lookup.', 'Updating a running maximum index.'),
      N(13, 'Checks whether lo and hi are the same cell.', 'That only happens with a single number, which is already valid.', 'Compares the two indices.', 'Checking nums.length === 1 says the same here.', 'Guarding the trivial case.'),
      N(14, 'Returns 0 swaps.', 'One number is both first and last already.', 'Stops at once with the answer 0.', 'The general formula would give a wrong −1 here.', 'Answering the trivial case.'),
      N(16, 'Checks whether the smallest starts right of the largest.', 'Then the two travel through each other and one swap moves both.', 'Compares the two indices.', 'Simulating the moves shows the same overlap.', 'Detecting overlapping paths.'),
      N(17, 'Returns both distances minus the shared swap.', 'lo moves left, n − 1 − hi moves right, and the one swap where they meet counts for both.', 'lo + (n − 1 − hi) − 1.', 'Writing it as lo + n − 2 − hi is the same number.', 'Counting with an overlap correction.'),
      N(19, 'Returns the two distances added.', 'The smallest is left of the largest, so their moves never touch.', 'lo + (n − 1 − hi).', 'Simulating would give the same count with more work.', 'Counting independent moves.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass finds both indices; the answer is a formula, and only three indices are stored.' },
  },
  teaching: {
    statement: 'You may swap any two neighbouring numbers in an array. Make the array valid: some smallest value must sit in the first position and some largest value in the last position (with repeats, any copy will do). Return the fewest swaps needed.',
    inputFormat: 'nums: a list of positive whole numbers; repeats are allowed.',
    outputFormat: 'One whole number: the least number of neighbour swaps that makes the array valid.',
    intuition: 'A neighbour swap moves a value one step. Use the copy of the smallest value nearest the front and the copy of the largest nearest the back. Their distances add up, except that if they must pass each other, the one swap where they meet moves both.',
    bruteForce: 'Simulate: bubble the first smallest to the front, then the last largest to the back, counting swaps. O(n) time but O(n) extra memory and real moves.',
    optimal: 'Find the first smallest index lo and the last largest index hi in one pass; answer lo + (n − 1 − hi), minus 1 if lo > hi, and 0 for a single number. O(n) time, O(1) memory.',
    edgeCases: ['A single number → 0 swaps.', 'All numbers equal → already valid, 0 swaps.', 'Several copies of the smallest or largest → pick the cheapest copies.', 'The largest left of the smallest → one swap is shared.'],
    mistakes: ['Picking the last smallest or the first largest, which overcounts on repeats.', 'Forgetting the shared swap when the two must cross.', 'Applying the crossing formula to a single number and getting −1.'],
    hints: ['How many swaps does it take to bring the value at index i to the front?', 'Which copy of a repeated smallest value is cheapest to move?', 'What happens when the smallest and the largest pass each other?'],
    interview: 'Clarify that "valid" allows any copy of the extremes. Explain the distance argument, then the crossing case, and show a small example of the shared swap.',
  },
  examples: [
    { name: 'Paths cross', raw: { nums: '7, 3, 9, 2, 5' }, why: 'The smallest (index 3) is right of the largest (index 2): 3 + 2 − 1 = 4 swaps.' },
    { name: 'Paths do not cross', raw: { nums: '4, 1, 6, 8, 3' }, why: 'Smallest at 1, largest at 3: 1 + 1 = 2 swaps.' },
    { name: 'Single number', raw: { nums: '5' }, why: 'The smallest case: nothing to do.' },
    { name: 'Repeated extremes', raw: { nums: '2, 9, 2, 9, 4' }, why: 'Use the 2 at index 0 and the 9 at index 3: only 1 swap.' },
    { name: 'Already valid', raw: { nums: '1, 5, 3, 9' }, why: 'Smallest first and largest last already: 0 swaps through the normal formula.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.4 ? 4 : 20;
    return { nums: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
