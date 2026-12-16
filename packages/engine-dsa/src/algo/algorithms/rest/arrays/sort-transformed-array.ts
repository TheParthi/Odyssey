import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

const header = solveNote(
  'applies f(x) = a·x² + b·x + c to every number of the sorted list and returns the results in ascending order',
  'nums, a, b and c',
  'A plain function is enough: one list in, one list out, no state kept.',
  'Re-sorting data after a known curve-shaped transform, such as squaring sorted readings or scoring distances from a centre.',
);

export const sortTransformedArray = problem<In, number[]>({
  id: 'sort-transformed-array',
  title: 'Sort Transformed Array',
  source: restCredit(407, 'Sort Transformed Array', [tufPage('sort-transformed-array', 'Sort Transformed Array'), doocs(360, 'Sort Transformed Array'), leetcode('sort-transformed-array', 360, 'Sort Transformed Array')]),
  family: 'two-pointer',
  catalogueIds: ['t0407'],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Whole numbers from -100 to 100 in ascending order, separated by commas. 1 to 10 of them.' },
    { name: 'a', label: 'a (x² coefficient)', hint: 'A whole number from -100 to 100.' },
    { name: 'b', label: 'b (x coefficient)', hint: 'A whole number from -100 to 100.' },
    { name: 'c', label: 'c (constant)', hint: 'A whole number from -100 to 100.' },
  ],
  limits: '1–10 numbers in ascending order, each -100 to 100; a, b and c from -100 to 100. (The original allows 200 numbers; ten keeps every pointer move visible.)',
  parse(raw): Parsed<In> {
    const xs = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!xs.ok) return xs;
    for (let k = 1; k < xs.input.length; k++) {
      if ((xs.input[k] ?? 0) < (xs.input[k - 1] ?? 0)) return err('nums', `The numbers must be in ascending order, but ${S(xs.input[k])} comes after ${S(xs.input[k - 1])}.`);
    }
    const a = intValue(raw['a'], 'a', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -100, 100);
    if (!b.ok) return b;
    const c = intValue(raw['c'], 'c', -100, 100);
    if (!c.ok) return c;
    return { ok: true, input: { nums: xs.input, a: a.input, b: b.input, c: c.input } };
  },
  oracle({ nums, a, b, c }) {
    const sorted: number[] = [];
    for (const x of nums) {
      const y = a * x * x + b * x + c;
      let at = sorted.length;
      while (at > 0 && (sorted[at - 1] ?? 0) > y) at--;
      sorted.splice(at, 0, y);
    }
    return sorted;
  },
  format: (o) => o.map((x) => S(x)).join(', '),
  pic(v, input) {
    const n = input.nums.length;
    const i = v['i'];
    const j = v['j'];
    if (typeof i !== 'number' || typeof j !== 'number') return arrayViz(input.nums);
    const marks: Record<string, number> = {};
    if (i < n) marks['i'] = i;
    if (j >= 0) marks['j'] = j;
    const settled = input.nums.flatMap((_, k) => (k < i || k > j ? [k] : []));
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: i <= j ? [i, j] : null, settled });
  },
  brute: {
    name: 'Transform everything, then sort',
    idea: 'Apply f to every number, then sort the results. It ignores that the input was already sorted, so it pays O(n log n) for the sort.',
    watch: ['x', 'out'],
    pic(v, input) {
      const out = v['out'];
      return Array.isArray(out) ? arrayViz(out as number[], { highlight: out.length > 0 ? [out.length - 1] : [] }) : arrayViz(input.nums);
    },
    listing: `function solve({ nums, a, b, c }) {
  const out = [];
  for (const x of nums) {
    out.push(a * x * x + b * x + c);
  }
  out.sort((p, q) => p - q);
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list for the transformed values.', 'The results are collected first and put in order afterwards.', 'An empty array; one value is pushed per input number.', 'map would build the same list in one call.', 'Collecting results before a final sort.'),
      N(3, 'Visits each input number x.', 'Every number must be transformed.', 'for…of over nums, in their given order.', 'The given order is not used here, which is what the faster method improves on.', 'Applying a function to every element.'),
      N(4, 'Computes f(x) and adds it to the list.', 'That value is what ends up in the answer.', 'a·x·x + b·x + c with whole numbers, so no rounding happens.', 'Math.pow(x, 2) gives the same square with a function call.', 'Evaluating a polynomial at a point.'),
      N(6, 'Sorts the transformed values in ascending order.', 'f can reverse or fold the order of the inputs, so the list may be out of order.', 'sort with p - q compares as numbers.', 'The default sort compares as text and would put 100 before 25.', 'A general-purpose fix when the order is unknown.'),
      N(7, 'Returns the sorted values.', 'They are the transformed numbers in ascending order.', 'out has exactly one value per input number.', 'Returning before the sort would give f in input order, which is not asked for.', 'The end of a transform-and-sort.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Computing f is O(n) and sorting the n results costs O(n log n); the result list holds n values.' },
  },
  optimal: {
    name: 'Two pointers from the ends of a parabola',
    idea: 'f is a parabola. If a ≥ 0 it opens upward (or is a line), so on any stretch of sorted x the largest value sits at one of the two ends: fill the answer from the back with the larger end. If a < 0 it opens downward, so the smallest value sits at an end: fill from the front with the smaller end.',
    watch: ['i', 'j', 'k', 'fi', 'fj', 'out'],
    listing: `function solve({ nums, a, b, c }) {
  const f = (x) => a * x * x + b * x + c;
  const n = nums.length;
  const out = new Array(n).fill(0);
  let i = 0;
  let j = n - 1;
  let k = a >= 0 ? n - 1 : 0;
  while (i <= j) {
    const fi = f(nums[i]);
    const fj = f(nums[j]);
    if (a >= 0) {
      if (fi >= fj) {
        out[k] = fi;
        i++;
      } else {
        out[k] = fj;
        j--;
      }
      k--;
    } else {
      if (fi <= fj) {
        out[k] = fi;
        i++;
      } else {
        out[k] = fj;
        j--;
      }
      k++;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Defines f, the transform, once.', 'It is used at both ends on every pass, so naming it keeps those lines short.', 'An arrow function that reads a, b and c from the input.', 'Writing the formula out twice per pass would invite typos.', 'Naming a formula used in several places.'),
      N(3, 'Stores the number of values as n.', 'The answer has the same length as the input.', 'A plain copy of nums.length.', 'Reading nums.length each time is equivalent.', 'Naming a size used several times.'),
      N(4, 'Makes the answer array, n slots filled with 0.', 'Values are written into fixed positions from one end, so the slots must exist first.', 'new Array(n).fill(0) gives n real numbers to overwrite.', 'push only adds at the back, which does not fit filling from the back.', 'Pre-sizing an output that is filled out of order.'),
      N(5, 'Puts i on the smallest x.', 'The extreme values of a parabola over a stretch are at its ends.', 'i is the left end of the stretch not yet placed.', 'Searching for the vertex first and merging outward also works but is fiddlier.', 'Opening a two-pointer pass from both ends.'),
      N(6, 'Puts j on the largest x.', 'It is the other end of the stretch not yet placed.', 'j is the right end, n - 1.', 'Same choice as i, from the other side.', 'Opening a two-pointer pass from both ends.'),
      N(7, 'Chooses where the next value is written.', 'Upward parabola (a ≥ 0): the ends hold the largest values, so fill from the back. Downward: the ends hold the smallest, so fill from the front.', 'A conditional expression picks n - 1 or 0.', 'Always filling from the back and reversing at the end works for one direction only.', 'Choosing the fill direction from the curve\'s shape.'),
      N(8, 'Keeps going while the stretch has at least one number.', 'Each pass places exactly one value, so the loop runs n times.', 'i <= j includes the last single number.', 'Using i < j would leave the last value unplaced.', 'The loop of a squeeze that places every element.'),
      N(9, 'Works out f at the left end.', 'It is one of the two candidates for the extreme value.', 'Calls f on nums[i].', 'Caching values between passes saves one call but adds bookkeeping.', 'Scoring the left candidate.'),
      N(10, 'Works out f at the right end.', 'It is the other candidate.', 'Calls f on nums[j].', 'Same choice as the line above.', 'Scoring the right candidate.'),
      N(11, 'Checks whether the parabola opens upward (or is a straight line).', 'That decides whether the ends hold the largest or the smallest values.', 'a ≥ 0 covers both the upward curve and the line a = 0.', 'Checking once before the loop and writing two loops would avoid repeating the test.', 'Branching on the shape of a function.'),
      N(12, 'Checks whether the left end is at least as large as the right end.', 'With a ≥ 0 the larger end holds the largest value left.', 'Compares fi and fj; a tie takes the left one.', 'Taking the right one on a tie is equally correct.', 'Picking the larger of two candidates.'),
      N(13, 'Writes the left value into the back slot.', 'It is the largest value left, so it belongs at the highest free position.', 'out[k] is set to the value fi.', 'Writing to the front would need the smallest value, which is not at an end here.', 'Placing an element in its final sorted position.'),
      N(14, 'Moves i one place inward.', 'nums[i] has been placed.', 'i grows by exactly one.', 'Moving j instead would lose the right value.', 'Shrinking the stretch from the left.'),
      N(16, 'Writes the right value into the back slot.', 'The right end is larger, so it is the largest value left.', 'out[k] is set to the value fj.', 'Same slot, other candidate.', 'Placing an element in its final sorted position.'),
      N(17, 'Moves j one place inward.', 'nums[j] has been placed.', 'j shrinks by one.', 'Moving i instead would lose the left value.', 'Shrinking the stretch from the right.'),
      N(19, 'Moves the write position one slot toward the front.', 'The next value placed is the next largest.', 'k shrinks by one.', 'Forgetting it would overwrite the same slot.', 'Advancing an output cursor filled from the back.'),
      N(21, 'Checks whether the left end is at most the right end.', 'With a < 0 the smaller end holds the smallest value left.', 'Compares fi and fj; a tie takes the left one.', 'Taking the right one on a tie is equally correct.', 'Picking the smaller of two candidates.'),
      N(22, 'Writes the left value into the front slot.', 'It is the smallest value left, so it belongs at the lowest free position.', 'out[k] is set to the value fi.', 'Filling from the back here would need the largest value, which is not at an end.', 'Placing an element in its final sorted position.'),
      N(23, 'Moves i one place inward.', 'nums[i] has been placed.', 'i grows by exactly one.', 'Moving j instead would lose the right value.', 'Shrinking the stretch from the left.'),
      N(25, 'Writes the right value into the front slot.', 'The right end is smaller, so it is the smallest value left.', 'out[k] is set to the value fj.', 'Same slot, other candidate.', 'Placing an element in its final sorted position.'),
      N(26, 'Moves j one place inward.', 'nums[j] has been placed.', 'j shrinks by one.', 'Moving i instead would lose the left value.', 'Shrinking the stretch from the right.'),
      N(28, 'Moves the write position one slot toward the back.', 'The next value placed is the next smallest.', 'k grows by exactly one.', 'Forgetting it would overwrite the same slot.', 'Advancing an output cursor filled from the front.'),
      N(31, 'Returns the filled answer.', 'Every slot has received one value in sorted position.', 'out has exactly n values, ascending.', 'No final sort is needed, which is the whole point.', 'The end of a merge from both ends.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each pass places one value and moves one pointer, so there are exactly n passes; the answer array holds n values (no extra memory beyond it).' },
  },
  teaching: {
    statement: 'You get a list of whole numbers sorted in ascending order and three whole numbers a, b and c. Replace every number x by f(x) = a·x² + b·x + c, and return the new values sorted in ascending order. Try to use the fact that the input is already sorted.',
    inputFormat: 'nums: whole numbers in ascending order. a, b, c: whole numbers, any sign (a may be 0).',
    outputFormat: 'The transformed values in ascending order, separated by commas.',
    intuition: 'The graph of f is a U shape when a > 0 and an upside-down U when a < 0. On a U, the biggest values are at the two far ends of any stretch of x; on an upside-down U, the smallest are. So compare the two ends, place the winner at the correct end of the answer, and shrink the stretch.',
    bruteForce: 'Apply f to every number and sort the results: O(n log n).',
    optimal: 'Two pointers at the ends of the sorted input; for a ≥ 0 fill the answer from the back with the larger end, for a < 0 fill from the front with the smaller end: O(n) time.',
    edgeCases: ['One number → one value, nothing to compare.', 'a = 0: f is a straight line (or a constant), which the a ≥ 0 branch handles because a line\'s largest value is also at an end.', 'Negative numbers and negative a, b, c are all allowed.', 'Equal values on both ends: either may be placed first.'],
    mistakes: ['Filling from the same end whatever the sign of a.', 'Forgetting the a = 0 case, or sending it to the wrong branch.', 'Using i < j, which leaves the last value unplaced.'],
    hints: ['Where on a U-shaped curve are the largest values over a range of x?', 'If you can always find the largest remaining value at one of two places, which end of the answer should you fill first?'],
    interview: 'Ask about a = 0 and the sign of a straight away. Give the O(n log n) transform-and-sort, then the O(n) two-pointer version, and explain the U-shape argument. It is the same trick as "squares of a sorted array", which is the case a = 1, b = c = 0.',
  },
  examples: [
    { name: 'Upward parabola (squares)', raw: { nums: '-3, -1, 0, 2, 5', a: '1', b: '0', c: '0' }, why: 'With a > 0 the answer fills from the back; the larger end switches between left and right.' },
    { name: 'Downward parabola', raw: { nums: '-3, -1, 0, 2, 5', a: '-1', b: '2', c: '1' }, why: 'With a < 0 the answer fills from the front with the smaller end, including ties.' },
    { name: 'Single number, a = 0', raw: { nums: '7', a: '0', b: '-3', c: '5' }, why: 'The smallest input: one value, -16, and a straight line instead of a parabola.' },
    { name: 'Falling straight line', raw: { nums: '-2, 0, 3', a: '0', b: '-2', c: '0' }, why: 'a = 0 and b < 0 reverse the order; the a ≥ 0 branch still finds the largest value at an end.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const span = rand() < 0.5 ? 6 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span)).sort((x, y) => x - y);
    const coef = (): number => (rand() < 0.2 ? 0 : randInt(rand, rand() < 0.5 ? -5 : -100, rand() < 0.5 ? 5 : 100));
    return { nums: nums.join(', '), a: S(coef()), b: S(coef()), c: S(coef()) };
  },
});
