import type { Parsed } from '../../../types.js';
import { N, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

type Out = number[];

const header = solveNote(
  'rearranges nums in place so that it goes low, high, low, high … and returns the same array',
  'nums',
  'A plain function; the array is changed in place, as the problem asks, and returned so it can be shown.',
  'Arranging values in a zig-zag: alternating small and large readings, up-down patterns.',
);

/** True when every odd position is at least both neighbours (the order nums[0] <= nums[1] >= nums[2] <= …). */
function isWiggle(o: ReadonlyArray<number>): boolean {
  return o.every((x, k) => k === 0 || (k % 2 === 1 ? (o[k - 1] ?? 0) <= x : (o[k - 1] ?? 0) >= x));
}

export const wiggleSort = problem<In, Out>({
  id: 'wiggle-sort',
  title: 'Wiggle Sort',
  source: restCredit(379, 'Wiggle Sort', [tufPage('wiggle-sort', 'Wiggle Sort'), doocs(280, 'Wiggle Sort'), leetcode('wiggle-sort', 280, 'Wiggle Sort')]),
  family: 'greedy',
  catalogueIds: ['t0379'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 50, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 0 to 50. (The original allows 50,000 numbers up to 10,000.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 50 });
    return a.ok ? { ok: true, input: { nums: a.input } } : a;
  },
  oracle({ nums }) {
    const s = nums.slice().sort((x, y) => x - y);
    const half = Math.ceil(s.length / 2);
    const out: number[] = [];
    for (let k = 0; k < half; k++) {
      out.push(s[k] ?? 0);
      if (half + k < s.length) out.push(s[half + k] ?? 0);
    }
    return out;
  },
  format: (o) => (isWiggle(o) ? `a valid wiggle of the values ${o.slice().sort((x, y) => x - y).join(' ')}` : `NOT a wiggle: ${o.join(' ')}`),
  pic(v, input) {
    const a = Array.isArray(v['nums']) ? (v['nums'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < a.length) {
      marks['i'] = v['i'];
      if (v['i'] >= 1) marks['i-1'] = v['i'] - 1;
    }
    return arrayViz(a, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Sort, then swap neighbouring pairs',
    idea: 'Sort the numbers ascending. Then swap positions 1 and 2, 3 and 4, and so on: every odd position now holds the larger value of its pair, so it is at least both neighbours. Correct and simple, but the full sort costs O(n log n).',
    watch: ['nums', 'i', 't'],
    listing: `function solve({ nums }) {
  nums.sort((x, y) => x - y);
  let i = 0;
  let t = 0;
  for (i = 1; i + 1 < nums.length; i += 2) {
    t = nums[i];
    nums[i] = nums[i + 1];
    nums[i + 1] = t;
  }
  return nums;
}`,
    notes: [
      header,
      N(2, 'Sorts the numbers from smallest to largest, in place.', 'In sorted order every value is at most the next, which the swaps below turn into a zig-zag.', 'sort with x - y compares numbers by value, not as text.', 'The default sort would order 10 before 9.', 'Sorting first to make a local pattern easy.'),
      N(3, 'Declares i, the left end of the pair being swapped.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0; the for loop starts it at 1.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(4, 'Declares t, a spare slot for swapping.', 'Swapping two array cells needs one value parked somewhere.', 'A let set to 0, reused for every swap.', 'Destructuring [a, b] = [b, a] swaps without a named spare.', 'The classic three-step swap.'),
      N(5, 'Walks over the pairs (1, 2), (3, 4), … while both cells exist.', 'Each odd position must end up holding the larger value of its neighbours.', 'i starts at 1 and jumps by 2; i + 1 must still be inside the array.', 'Swapping (0, 1), (2, 3) instead would make the pattern start high.', 'Stepping through an array two at a time.'),
      N(6, 'Parks nums[i] in t.', 'Its cell is about to be overwritten.', 't = nums[i] copies the value out first.', 'A swap helper function would hide the three steps.', 'First step of a swap.'),
      N(7, 'Moves the larger right neighbour into position i.', 'In sorted order nums[i + 1] ≥ nums[i], so the odd cell gets the larger value.', 'nums[i] = nums[i + 1].', 'Comparing first is unnecessary because the array is sorted.', 'Second step of a swap.'),
      N(8, 'Puts the parked value into position i + 1.', 'The smaller value goes to the even cell, which must be a low point.', 'nums[i + 1] = t.', 'Forgetting this step would duplicate a value and lose another.', 'Last step of a swap.'),
      N(10, 'Returns the rearranged array.', 'The array was changed in place; returning it lets the result be shown.', 'The same array object that came in.', 'Returning a new array would break the "in place" rule.', 'Finishing an in-place rearrangement.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'The sort costs O(n log n); the swap pass is O(n). Sorting in place needs no extra array (the engine\'s sort may use O(log n) internally).' },
  },
  optimal: {
    name: 'One pass, fixing each neighbour pair with a swap',
    idea: 'Walk left to right. At an odd position the value must be at least the one before it; at an even position at most. Whenever the rule is broken, swap the two. A swap never breaks the pair before it, so one pass is enough.',
    watch: ['nums', 'i', 't'],
    listing: `function solve({ nums }) {
  let i = 0;
  let t = 0;
  for (i = 1; i < nums.length; i++) {
    if ((i % 2 === 1 && nums[i] < nums[i - 1]) || (i % 2 === 0 && nums[i] > nums[i - 1])) {
      t = nums[i];
      nums[i] = nums[i - 1];
      nums[i - 1] = t;
    }
  }
  return nums;
}`,
    notes: [
      header,
      N(2, 'Declares i, the position being checked against the one before it.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0; the for loop starts it at 1.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(3, 'Declares t, a spare slot for swapping.', 'Swapping two cells needs one value parked somewhere.', 'A let set to 0, reused for every swap.', 'Destructuring [a, b] = [b, a] swaps without a named spare.', 'The classic three-step swap.'),
      N(4, 'Visits every position from 1 to the end.', 'Each position has one rule with its left neighbour: up at odd positions, down at even ones.', 'i grows by one from 1; position 0 has no left neighbour.', 'Stepping by 2 and checking both sides works too but needs more care at the ends.', 'A single greedy pass over an array.'),
      N(5, 'Checks whether this pair breaks the zig-zag rule.', 'An odd position below its left neighbour, or an even one above it, is out of order.', 'i % 2 tells which rule applies; the two cases are joined by ||.', 'Using <= and >= would swap equal values for nothing.', 'Testing a local order rule.'),
      N(6, 'Parks nums[i] in t.', 'Its cell is about to be overwritten.', 't = nums[i] copies the value out first.', 'A swap helper would hide the steps.', 'First step of a swap.'),
      N(7, 'Moves the left neighbour into position i.', 'After the swap the pair is in the required order.', 'nums[i] = nums[i - 1].', 'Searching for a better value further right is unnecessary.', 'Second step of a swap.'),
      N(8, 'Puts the parked value into position i - 1.', 'The pair before stays correct: at an odd i the left cell must be a low point and it only got smaller; at an even i it must be a high point and it only got larger.', 'nums[i - 1] = t.', 'Forgetting this step would duplicate one value and lose another.', 'Last step of a swap.'),
      N(11, 'Returns the rearranged array.', 'Every pair now follows the rule, so the array wiggles.', 'The same array object that came in, changed in place.', 'Returning a copy would break the "in place" rule.', 'Finishing an in-place greedy pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with at most one swap per position; only i and t are stored.' },
  },
  teaching: {
    statement: 'Rearrange a list of numbers, in place, so that it zig-zags: the first value is at most the second, the second at least the third, the third at most the fourth, and so on. Many arrangements may be correct; any one of them is accepted.',
    inputFormat: 'nums: 1 to 10 whole numbers from 0 to 50, separated by commas.',
    outputFormat: 'Whether the result is a valid zig-zag of exactly the given values, shown as "a valid wiggle of the values …" with the values sorted.',
    intuition: 'Only neighbours are compared, so a local fix is enough. If position i breaks its rule with i - 1, swapping them fixes it, and the value moved left is even more extreme in the direction i - 1 needs, so the earlier pair stays fine.',
    bruteForce: 'Sort ascending, then swap the pairs (1, 2), (3, 4), …: O(n log n) time.',
    optimal: 'One left-to-right pass, swapping a neighbour pair whenever it breaks the up/down rule: O(n) time, O(1) memory.',
    edgeCases: ['A single number is already a wiggle.', 'All numbers equal: every ≤ and ≥ holds, nothing moves.', 'An already sorted list becomes a zig-zag by swapping neighbours.', 'Repeated values are allowed because the rules use ≤ and ≥.'],
    mistakes: ['Starting the pattern high (nums[0] ≥ nums[1]) instead of low.', 'Swapping on equal values with <= / >=, which is harmless but wasted work, or using strict < where ≤ is asked.', 'Returning a new array instead of changing the given one in place.'],
    hints: ['If position i breaks its rule with position i - 1, what does swapping them do to the pair (i - 2, i - 1)?', 'Do you need the whole array sorted, or only each pair of neighbours in the right order?'],
    interview: 'Confirm the pattern starts with ≤ and that equal neighbours are allowed (the strict version, Wiggle Sort II, is much harder). Mention the sort-and-swap answer, then the O(n) one-pass swap and why it never breaks earlier pairs.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '6, 2, 9, 4, 4, 1, 7' }, why: 'Several pairs break the rule and are swapped one by one in a single pass.' },
    { name: 'Single number', raw: { nums: '5' }, why: 'The smallest input: there is no pair to check.' },
    { name: 'All equal', raw: { nums: '3, 3, 3' }, why: 'Equal neighbours satisfy both ≤ and ≥, so nothing is swapped.' },
    { name: 'Already ascending', raw: { nums: '1, 2, 3, 4, 5, 6' }, why: 'Every even position is too big for its left neighbour and gets swapped.' },
    { name: 'Descending', raw: { nums: '9, 8, 7, 6, 5' }, why: 'Every odd position is too small for its left neighbour and gets swapped.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 4 : 50;
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
});
