import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly numbers: number[];
  readonly target: number;
}

const header = solveNote(
  'returns the 1-based positions of the one pair in the sorted list that adds up to target',
  'numbers and target',
  'A plain function is enough; the sorted order does the heavy lifting.',
  'Matching two items from a sorted price list to an exact budget.',
);

function pairCount(numbers: ReadonlyArray<number>, target: number): number {
  let count = 0;
  for (let a = 0; a < numbers.length; a++) for (let b = a + 1; b < numbers.length; b++) if ((numbers[a] ?? 0) + (numbers[b] ?? 0) === target) count++;
  return count;
}

export const twoSumIiInputArrayIsSorted = problem<In, number[]>({
  id: 'two-sum-ii-input-array-is-sorted',
  title: 'Two Sum II - Input Array Is Sorted',
  source: xCredit('x009', 'Two Sum II - Input Array Is Sorted', [
    page('TakeUForward article: "Two Sum II - Input Array Is Sorted"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/two-sum-ii-input-array-is-sorted'),
    doocs(167, 'Two Sum II - Input Array Is Sorted'),
    leetcode('two-sum-ii-input-array-is-sorted', 167, 'Two Sum II - Input Array Is Sorted'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['x009'],
  fields: [
    { name: 'numbers', label: 'Sorted numbers', hint: 'Whole numbers from -20 to 20 in non-decreasing order, separated by commas. 2 to 10 of them.' },
    { name: 'target', label: 'Target', hint: 'A whole number from -40 to 40. Exactly one pair of positions must add up to it.' },
  ],
  limits: '2–10 numbers, each -20 to 20, in non-decreasing order; target from -40 to 40; exactly one pair of positions adds up to target. (The original allows up to 30,000 numbers from -1000 to 1000.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['numbers'], 'numbers', { min: 2, max: 10, lo: -20, hi: 20 });
    if (!a.ok) return a;
    for (let k = 1; k < a.input.length; k++) {
      if ((a.input[k] ?? 0) < (a.input[k - 1] ?? 0)) return err('numbers', `The list must be sorted: ${S(a.input[k])} comes after ${S(a.input[k - 1])}.`);
    }
    const t = intValue(raw['target'], 'target', -40, 40);
    if (!t.ok) return t;
    const c = pairCount(a.input, t.input);
    if (c !== 1) return err('target', `Exactly one pair of positions must add up to ${S(t.input)}; ${S(c)} do.`);
    return { ok: true, input: { numbers: a.input, target: t.input } };
  },
  oracle({ numbers, target }) {
    const firstAt = new Map<number, number>();
    for (let j = 0; j < numbers.length; j++) {
      const x = numbers[j] ?? 0;
      const i = firstAt.get(target - x);
      if (i !== undefined) return [i + 1, j + 1];
      if (!firstAt.has(x)) firstAt.set(x, j);
    }
    return [];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const n = input.numbers.length;
    const marks: Record<string, number> = {};
    for (const key of ['i', 'j', 'lo', 'hi', 'mid']) {
      const x = v[key];
      if (typeof x === 'number' && x >= 0 && x < n) marks[key] = x;
    }
    const lo = v['lo'];
    const hi = v['hi'];
    const range: [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi && lo < n ? [lo, Math.min(hi, n - 1)] : null;
    return arrayViz(input.numbers, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Try every pair',
    idea: 'Check every pair of positions i < j and return the first whose values add up to target. It ignores the sorted order entirely, so it costs about n²/2 checks.',
    watch: ['i', 'j'],
    listing: `function solve({ numbers, target }) {
  for (let i = 0; i < numbers.length; i++) {
    for (let j = i + 1; j < numbers.length; j++) {
      if (numbers[i] + numbers[j] === target) {
        return [i + 1, j + 1];
      }
    }
  }
}`,
    notes: [
      header,
      N(2, 'Picks the first position i of the pair.', 'Any position may hold the smaller-index half of the answer.', 'i runs from 0 to the last index.', 'Stopping one early (i < n - 1) would skip a pass that finds nothing.', 'The outer loop of an all-pairs search.'),
      N(3, 'Picks the second position j, always after i.', 'Each unordered pair is checked once and no value is paired with itself.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would test pairs twice and pair i with itself.', 'Enumerating unordered pairs.'),
      N(4, 'Checks whether this pair adds up to target.', 'That is the pair the problem asks for.', 'Adds the two values and compares with ===.', 'Comparing numbers[j] with target - numbers[i] is the same test.', 'Testing a candidate pair.'),
      N(5, 'Returns the two positions, counted from 1.', 'Exactly one pair works, so the first found is the answer; positions are 1-based by the rules.', 'Adds 1 to each 0-based index.', 'Returning 0-based indices is a common slip that gives the wrong answer here.', 'Early exit in a search with a guaranteed answer.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'Up to n(n - 1)/2 pairs are checked; only the two indices are stored.' },
  },
  better: {
    name: 'Binary search for each partner',
    idea: 'For each position i, the partner must equal target - numbers[i]. Because the list is sorted, binary search the part after i for that value instead of scanning it.',
    watch: ['i', 'need', 'lo', 'hi', 'mid'],
    listing: `function solve({ numbers, target }) {
  let lo = 0;
  let hi = 0;
  let mid = 0;
  let need = 0;
  for (let i = 0; i < numbers.length; i++) {
    need = target - numbers[i];
    lo = i + 1;
    hi = numbers.length - 1;
    while (lo <= hi) {
      mid = Math.floor((lo + hi) / 2);
      if (numbers[mid] === need) {
        return [i + 1, mid + 1];
      } else if (numbers[mid] < need) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }
}`,
    notes: [
      header,
      N(2, 'Declares lo, the left end of the search window.', 'Every binary search below reuses it.', 'Starts at 0; each pass of the outer loop resets it.', 'Declaring it inside the loop also works.', 'Variables shared by repeated searches.'),
      N(3, 'Declares hi, the right end of the search window.', 'Every binary search below reuses it.', 'Starts at 0; reset before each search.', 'Declaring it inside the loop also works.', 'Variables shared by repeated searches.'),
      N(4, 'Declares mid, the position being probed.', 'Each probe of the binary search writes it.', 'Starts at 0 before any probe.', 'A const inside the while loop also works.', 'The probe index of a binary search.'),
      N(5, 'Declares need, the value that would complete the pair.', 'Each position i has exactly one partner value that works.', 'Starts at 0; set from target for each i.', 'Recomputing target - numbers[i] at every probe repeats work.', 'Turning a pair search into a single-value search.'),
      N(6, 'Takes each position i as the first half of the pair.', 'The answer\'s smaller position is one of them.', 'i runs from 0 to the last index.', 'Searching both sides of i would find each pair twice.', 'The outer loop of search-per-element.'),
      N(7, 'Works out the partner value need.', 'numbers[i] + need = target, so need = target - numbers[i].', 'One subtraction.', 'Searching for the sum directly is not possible; searching for the partner is.', 'Complement lookups in two-sum problems.'),
      N(8, 'Starts the window just after i.', 'The partner must sit at a later position, so the pair is not counted twice.', 'Assigns lo = i + 1.', 'Starting at 0 could find i itself when need equals numbers[i].', 'Restricting a search range.'),
      N(9, 'Ends the window at the last position.', 'The partner could be anywhere after i.', 'hi = numbers.length - 1.', 'An exclusive end (hi = length) works with a < loop test.', 'Opening a binary search range.'),
      N(10, 'Keeps searching while the window is not empty.', 'When lo passes hi, need is not after i.', 'lo <= hi keeps windows of one value too.', 'lo < hi would miss a window holding a single value.', 'The loop of an inclusive binary search.'),
      N(11, 'Probes the middle of the window.', 'Halving the window each time gives O(log n) probes.', 'Math.floor of the average of lo and hi.', 'lo + ((hi - lo) >> 1) avoids overflow in fixed-width languages.', 'Choosing the probe in binary search.'),
      N(12, 'Checks whether the middle value is the partner.', 'Then the pair is found.', 'Strict equality with need.', 'Checking < first and = last also works.', 'The hit test of a binary search.'),
      N(13, 'Returns both positions, counted from 1.', 'The one pair that works has been found.', 'Adds 1 to i and to mid.', 'Returning [i, mid] would be off by one.', 'Early exit with 1-based output.'),
      N(14, 'Checks whether the middle value is too small.', 'Then the partner, if present, lies to the right.', 'numbers[mid] < need.', 'A plain else for both directions would not know which half to keep.', 'Choosing the half to keep.'),
      N(15, 'Drops the left half, mid included.', 'Everything up to mid is smaller than need.', 'Assigns lo = mid + 1.', 'lo = mid could loop forever on a two-value window.', 'Shrinking a binary search window.'),
      N(17, 'Drops the right half, mid included.', 'Everything from mid on is larger than need.', 'Assigns hi = mid - 1.', 'hi = mid could loop forever with the inclusive test.', 'Shrinking a binary search window.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'Each of the n positions runs one binary search of O(log n) probes; only a few indices are stored.' },
  },
  optimal: {
    name: 'Squeeze two pointers from both ends',
    idea: 'Start with the smallest and the largest values. If their sum is too small, only a bigger left value can help, so move lo right; if too big, move hi left. Each move rules out one value for good, so the pair is found in one sweep.',
    watch: ['lo', 'hi', 'sum'],
    listing: `function solve({ numbers, target }) {
  let lo = 0;
  let hi = numbers.length - 1;
  let sum = numbers[lo] + numbers[hi];
  while (sum !== target) {
    if (sum < target) {
      lo++;
    } else {
      hi--;
    }
    sum = numbers[lo] + numbers[hi];
  }
  return [lo + 1, hi + 1];
}`,
    notes: [
      header,
      N(2, 'Puts lo on the smallest value.', 'lo is the left half of the pair being tried.', 'Index 0 of the sorted list.', 'Starting both pointers on the left needs a different moving rule.', 'Opening a squeeze from both ends.'),
      N(3, 'Puts hi on the largest value.', 'hi is the right half of the pair being tried.', 'The last index of the list.', 'Binary searching for each lo\'s partner is the O(n log n) version.', 'Opening a squeeze from both ends.'),
      N(4, 'Adds the two values under the pointers.', 'The sum decides which pointer may move.', 'numbers[lo] + numbers[hi].', 'Computing it inside the loop test would repeat the addition.', 'Scoring the current pair.'),
      N(5, 'Keeps going until the sum hits target.', 'A pair is guaranteed to exist, so the loop always ends on it.', 'Compares sum with target each pass.', 'Adding lo < hi as a guard is wise when no answer is guaranteed.', 'The loop of a two-pointer search.'),
      N(6, 'Checks whether the sum is too small.', 'The answer only tells which pointer can safely move.', 'A single comparison, sum < target.', 'Checking > first is the mirror image.', 'The branch of every squeeze.'),
      N(7, 'Moves lo right to a value at least as large.', 'Even the largest remaining partner was not enough for numbers[lo], so lo is in no pair.', 'lo grows by one with lo++.', 'Moving hi left would only make the sum smaller.', 'Advancing the left pointer.'),
      N(9, 'Moves hi left to a value at most as large.', 'Even the smallest remaining partner was too much for numbers[hi], so hi is in no pair.', 'hi shrinks by one with hi--.', 'Moving lo right would only make the sum larger.', 'Advancing the right pointer.'),
      N(11, 'Re-adds the values under the moved pointers.', 'One pointer changed, so the sum must be refreshed.', 'numbers[lo] + numbers[hi] again.', 'Adjusting the sum by the difference also works but is harder to read.', 'Scoring the new pair.'),
      N(13, 'Returns both positions, counted from 1.', 'The sum equals target, so this is the one pair.', 'Adds 1 to lo and to hi.', 'Returning 0-based positions would be off by one.', 'The end of a two-pointer search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every pass moves one pointer one place inward, so there are fewer than n passes; only two indices and a sum are stored.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers sorted from smallest to largest (repeats allowed) and a target. Exactly one pair of different positions holds values that add up to the target. Return those two positions, counted from 1, smaller first. Use only a constant amount of extra memory.',
    inputFormat: 'numbers: whole numbers in non-decreasing order. target: a whole number.',
    outputFormat: 'Two positions [p, q] with 1 <= p < q, counted from 1.',
    intuition: 'With the list sorted, the smallest value plus the largest value is a pivot. If it is too small, the smallest value cannot be in the answer, since even the largest partner was not enough. If it is too big, the largest value is out. Each comparison throws one value away.',
    bruteForce: 'Check every pair of positions: O(n²) time, O(1) memory. Using the sorted order, a binary search for each partner brings it to O(n log n).',
    optimal: 'Two pointers at the ends; move lo right when the sum is too small and hi left when it is too big, until the sum equals target: O(n) time, O(1) memory.',
    edgeCases: ['Two numbers only: they must be the pair, so the answer is [1, 2].', 'Negative values and a negative target work the same way.', 'Equal values at two positions can be the pair (-4 and -4 for target -8).', 'Exactly one answer is guaranteed, so the loop needs no "not found" case.'],
    mistakes: ['Returning 0-based indices when the problem counts from 1.', 'Using a hash map, which works but spends O(n) memory the sorted order makes unnecessary.', 'Moving the wrong pointer: when the sum is too small, hi moving left only makes it smaller.'],
    hints: ['If the smallest plus the largest is too small, can the smallest value be part of any pair?', 'What does each comparison let you rule out for good?'],
    interview: 'Note the 1-based output and the guarantee of exactly one answer. Mention the hash-map two-sum, then point out that sortedness allows the O(1)-memory squeeze; be ready to argue why no pair is ever skipped.',
  },
  examples: [
    { name: 'Pointers move both ways', raw: { numbers: '-7, -3, 0, 2, 5, 11', target: '7' }, why: 'The squeeze moves lo, then hi, then lo twice before landing on 2 + 5 = 7.' },
    { name: 'Two numbers', raw: { numbers: '1, 3', target: '4' }, why: 'The smallest input: the only pair is the answer and no pointer moves.' },
    { name: 'Equal values, negative target', raw: { numbers: '-9, -4, -4, 6', target: '-8' }, why: 'The answer uses the value -4 at two different positions, and the target is negative.' },
    { name: 'First and last', raw: { numbers: '-5, 1, 2, 9', target: '4' }, why: 'The very first pair tried, -5 + 9, is the answer.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 40; tries++) {
      const n = randInt(rand, 2, 10);
      const span = rand() < 0.4 ? 5 : 20;
      const numbers = Array.from({ length: n }, (): number => randInt(rand, -span, span)).sort((x, y) => x - y);
      const i = randInt(rand, 0, n - 2);
      const j = randInt(rand, i + 1, n - 1);
      const target = (numbers[i] ?? 0) + (numbers[j] ?? 0);
      if (pairCount(numbers, target) === 1) return { numbers: numbers.join(', '), target: S(target) };
    }
    return { numbers: '1, 2', target: '3' };
  },
});
