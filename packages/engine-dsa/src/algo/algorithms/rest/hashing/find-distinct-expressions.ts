import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 7;
const HI = 1000;

const header = solveNote(
  'returns, sorted from small to large and without repeats, every total reachable by putting + or - before each number after the first',
  'nums',
  'A plain function fits: one list goes in and one sorted list comes out.',
  'Enumerating sign choices: target-sum puzzles, balancing weights on two pans, partition questions.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const setNums = (v: unknown): number[] => (v instanceof Set ? [...v].filter((x): x is number => typeof x === 'number') : []);

export const findDistinctExpressions = problem<In, number[]>({
  id: 'find-distinct-expressions',
  title: 'Find Distinct Expressions',
  source: restCredit(764, 'Find Distinct Expressions', [tufPage('find-distinct-expressions', 'Find Distinct Expressions')]),
  family: 'hashing',
  catalogueIds: ['t0764'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from 1 to ${S(HI)}, separated by commas.` }],
  limits: `1–${S(MAX_LEN)} numbers, each from 1 to ${S(HI)}. (The original allows up to 10 numbers; seven keeps the 2⁶ = 64 sign patterns of the brute force readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: HI });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: list }) {
    const all: number[] = [];
    const go = (k: number, total: number): void => {
      if (k === list.length) {
        all.push(total);
        return;
      }
      go(k + 1, total + (list[k] ?? 0));
      go(k + 1, total - (list[k] ?? 0));
    };
    go(1, list[0] ?? 0);
    return [...new Set(all)].sort((a, b) => a - b);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    if (v['reach'] instanceof Set || v['next'] instanceof Set) {
      const rows: Array<readonly [string, string]> = [
        ...setNums(v['reach']).map((t) => [S(t), 'reachable so far'] as const),
        ...setNums(v['next']).map((t) => [S(t), 'reachable after nums[i]'] as const),
      ];
      return hashViz(input.nums, rows, i, null);
    }
    const found = nums(v['found']);
    const total = typeof v['total'] === 'number' ? v['total'] : null;
    const rows = found.map((t) => [S(t), 'found'] as const);
    return hashViz(input.nums, rows, i, total === null ? null : S(total), total === null ? null : found.includes(total));
  },
  brute: {
    name: 'Try every sign pattern',
    idea: 'With n numbers there are n - 1 signs to choose, so 2^(n-1) patterns. Read each pattern from the bits of a counter mask (bit set = minus), add up the expression, and keep the total if it is new. Sort at the end.',
    watch: ['mask', 'i', 'total', 'found'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const found = [];
  for (let mask = 0; mask < 2 ** (n - 1); mask++) {
    let total = nums[0];
    for (let i = 1; i < n; i++) {
      if (((mask >> (i - 1)) & 1) === 1) {
        total -= nums[i];
      } else {
        total += nums[i];
      }
    }
    if (!found.includes(total)) {
      found.push(total);
    }
  }
  return found.sort((a, b) => a - b);
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are.', 'The count of sign choices and the loop bounds depend on it.', 'n is read once from nums.length.', 'Writing nums.length everywhere works but is longer.', 'Naming a size used in several places.'),
      N(3, 'Starts the list of totals found so far.', 'Different sign patterns can give the same total, which must be kept only once.', 'An empty array; new totals are pushed after a membership check.', 'A Set would drop repeats in constant time; the array shows the cost of checking by hand.', 'Collecting distinct results.'),
      N(4, 'Steps mask through every sign pattern.', 'Each of the n - 1 signs is plus or minus, so 2^(n-1) patterns cover all choices.', 'mask counts from 0 to 2^(n-1) - 1; bit k of mask is the sign before nums[k + 1].', 'Recursion that branches on each sign enumerates the same patterns.', 'Enumerating all subsets or all binary choices with a bitmask.'),
      N(5, 'Starts the expression with the first number.', 'The first number never gets a sign; it always counts as positive.', 'total is set to nums[0] before the signs are applied.', 'Starting at 0 and also signing nums[0] would allow -nums[0], which is not allowed.', 'Evaluating a left-to-right expression.'),
      N(6, 'Visits every number after the first.', 'Each of them is added or subtracted according to its bit.', 'i runs from 1 to n - 1.', 'Looping over bits instead of numbers is the same loop seen from the mask side.', 'Applying a pattern element by element.'),
      N(7, 'Checks whether the sign before nums[i] is minus.', 'Bit i - 1 of mask decides this number\'s sign.', 'Shifting mask right by i - 1 and masking with 1 isolates that bit.', 'Testing mask & (1 << (i - 1)) is an equivalent way to read the bit.', 'Reading one choice out of a bitmask.'),
      N(8, 'Subtracts nums[i] from the total.', 'This pattern puts a minus sign before it.', '-= lowers total by nums[i].', 'Multiplying by -1 or +1 and adding gives the same result.', 'Building a signed sum.'),
      N(10, 'Adds nums[i] to the total.', 'This pattern puts a plus sign before it.', '+= raises total by nums[i].', 'Same as the minus case with the opposite sign.', 'Building a signed sum.'),
      N(13, 'Checks whether this total is new.', 'The answer lists each distinct total once.', 'includes scans the list of totals found so far.', 'A Set lookup would take constant time instead of a scan.', 'Removing duplicates as results arrive.'),
      N(14, 'Adds the new total to the list.', 'No earlier pattern produced it.', 'push appends it at the end.', 'Collecting all totals and removing repeats at the end also works but uses more memory.', 'Recording a distinct result.'),
      N(17, 'Returns the totals, sorted from small to large.', 'Every pattern has been tried; a fixed order makes the answer easy to compare.', 'sort with a - b orders numbers by value, not as text.', 'The default sort would put -10 before -4 and 10 before 9 as text.', 'Producing a canonical answer.'),
    ],
    complexity: { time: 'O(2ⁿ · n)', space: 'O(2ⁿ)', reason: 'There are 2^(n-1) patterns and each takes n steps to evaluate (plus a scan of the found list); up to 2^(n-1) distinct totals are stored.' },
  },
  optimal: {
    name: 'Grow a set of reachable totals',
    idea: 'Keep a set of every total reachable using the numbers seen so far, starting with just nums[0]. Each new number turns every total t into t + x and t - x. Because the set merges equal totals, patterns that meet at the same value are carried forward only once.',
    watch: ['i', 'v', 'next', 'reach'],
    listing: `function solve({ nums }) {
  let reach = new Set([nums[0]]);
  for (let i = 1; i < nums.length; i++) {
    const next = new Set();
    for (const v of reach) {
      next.add(v + nums[i]);
      next.add(v - nums[i]);
    }
    reach = next;
  }
  return [...reach].sort((a, b) => a - b);
}`,
    notes: [
      header,
      N(2, 'Starts the reachable set with the first number alone.', 'Before any sign is chosen, the only possible total is nums[0].', 'A Set built from a one-item array.', 'An array would let equal totals pile up and double the work at every step.', 'The starting state of a layer-by-layer search.'),
      N(3, 'Takes the numbers after the first, one at a time.', 'Each number doubles the choices, but the set keeps only distinct totals.', 'i runs from 1 to the last index.', 'Recursion with a memo of (index, total) explores the same states.', 'Processing items in order, like a DP over a prefix.'),
      N(4, 'Creates an empty set for the totals after this number.', 'The old totals must stay intact while the new ones are built.', 'A fresh Set; it replaces reach when the layer is done.', 'Updating reach in place while looping over it would also visit the new totals.', 'Double-buffering the states of one layer.'),
      N(5, 'Visits every total reachable so far.', 'Each one can be extended by either sign of nums[i].', 'for...of walks the Set in insertion order.', 'Looping over an array of totals works the same way.', 'Expanding every state of the current layer.'),
      N(6, 'Adds the total with a plus sign before nums[i].', 'This is one of the two ways to extend v.', 'Set.add ignores a value that is already there, so duplicates merge.', 'Checking has before add is unnecessary; add already does it.', 'Recording a reachable state.'),
      N(7, 'Adds the total with a minus sign before nums[i].', 'This is the other way to extend v.', 'v - nums[i] may be negative; the set stores it like any number.', 'Storing only non-negative totals would need a separate offset trick.', 'Recording a reachable state.'),
      N(9, 'Makes the new layer the current one.', 'The next number must build on totals that already include nums[i].', 'reach now points at the set filled in this pass.', 'Copying values back into the old set would be slower.', 'Moving to the next layer.'),
      N(11, 'Returns the reachable totals, sorted from small to large.', 'After the last number, the set holds exactly the distinct expression values.', 'Spreading the set into an array and sorting by a - b.', 'The default sort would compare the numbers as text.', 'Producing a canonical answer.'),
    ],
    complexity: { time: 'O(n · R)', space: 'O(R)', reason: 'R is the number of distinct totals, at most min(2^(n-1), 2·sum + 1); each of the n - 1 steps handles every current total once.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. Write them in order and place a + or a - sign in each gap between neighbours; the first number always stays positive. Evaluate every possible expression and return the distinct results, sorted from small to large.',
    inputFormat: 'nums: a list of 1 or more whole numbers, each from 1 to 1000.',
    outputFormat: 'A sorted list of the distinct values the expressions can take; one value when the list has a single number.',
    intuition: 'Each gap is an independent two-way choice, so the patterns form a binary tree. Many branches land on the same running total, and from there their futures are identical, so keeping only distinct totals at each step removes repeated work.',
    bruteForce: 'Enumerate all 2^(n-1) sign patterns with a bitmask, evaluate each, and keep new totals. O(2ⁿ · n) time.',
    optimal: 'Keep a set of totals reachable with the numbers so far and extend each by ±x for the next number. O(n · R) time where R ≤ min(2^(n-1), 2·sum + 1) is the number of distinct totals.',
    edgeCases: ['One number → the only expression is the number itself.', 'Equal numbers make many patterns collide on the same total.', 'Totals can be negative, so the result is not only positive values.'],
    mistakes: ['Allowing a minus sign before the first number.', 'Sorting with the default sort, which orders numbers as text.', 'Forgetting to remove duplicate totals.'],
    hints: ['How many independent sign choices are there for n numbers?', 'If two different patterns reach the same total halfway, do their remaining choices differ?'],
    interview: 'Confirm that the first number cannot be negated and that the output should be sorted and distinct. Start with the bitmask enumeration, then point out the repeated totals and switch to a set per step. Relate it to the target-sum and subset-sum family.',
  },
  examples: [
    { name: 'Patterns that collide', raw: { nums: '5, 4, 4, 1' }, why: 'Eight patterns but +4-4 and -4+4 give the same totals, so only six distinct values remain.' },
    { name: 'A single number', raw: { nums: '9' }, why: 'The smallest case: no gaps, so the answer is just [9].' },
    { name: 'All totals different', raw: { nums: '10, 1, 2' }, why: 'Four patterns give four distinct totals: 7, 9, 11, 13.' },
    { name: 'Seven numbers', raw: { nums: '2, 2, 2, 2, 2, 2, 2' }, why: 'The largest input: 64 patterns collapse to only seven totals.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? MAX_LEN : randInt(rand, 1, 5);
    const hi = rand() < 0.6 ? 6 : HI;
    const list = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: list.join(', ') };
  },
});
