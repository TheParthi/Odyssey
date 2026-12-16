import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const TITLE = 'Count Occurrences of a Target - II';
const MAX = 10;
const BIG = 100_000;

const header = solveNote(
  'returns how many entries of nums equal target, counted by a recursive helper instead of a loop',
  'nums and target',
  'The recursion lives in a helper so solve stays a plain entry point; the list is only read.',
  'Recursion practice on arrays: counting, summing or searching one entry per call.',
);

export const countOccurrencesOfATargetIi = problem<In, number>({
  id: 'count-occurrences-of-a-target-ii',
  title: TITLE,
  source: restCredit(1427, TITLE, [tufPage('count-occurrences-of-a-target-ii', TITLE)]),
  family: 'recursion',
  catalogueIds: ['t1427'],
  fields: [
    { name: 'nums', label: 'nums', hint: `Whole numbers from -${S(BIG)} to ${S(BIG)}, separated by commas. 1 to ${S(MAX)} of them, in any order.` },
    { name: 'target', label: 'target', hint: `A whole number from -${S(BIG)} to ${S(BIG)}: the value to count.` },
  ],
  limits: `1–${S(MAX)} numbers, each and the target from -100,000 to 100,000. (The original allows up to 100 numbers; ten keep every call readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -BIG, hi: BIG });
    if (!a.ok) return a;
    const t = intValue(raw['target'], 'target', -BIG, BIG);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input.map((x): number => (x === 0 ? 0 : x)), target: t.input === 0 ? 0 : t.input } };
  },
  oracle({ nums, target }) {
    return nums.filter((x) => x === target).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const len = input.nums.length;
    let at: number | null = null;
    if (typeof v['i'] === 'number') at = v['i'];
    else if (Array.isArray(v['list'])) at = len - (v['list'] as unknown[]).length;
    const seen = at === null ? len : at;
    const live = at !== null && at < len;
    const settled = input.nums.flatMap((x, k): number[] => (k < seen && x === input.target ? [k] : []));
    return arrayViz(input.nums, { marks: live && at !== null ? { i: at } : {}, highlight: live && at !== null ? [at] : [], settled });
  },
  brute: {
    name: 'Check the first entry, recurse on a copy of the rest',
    idea: 'count(list) is 0 for an empty list; otherwise it is 1 or 0 for the first entry plus count of the list without its first entry. Every call slices a fresh copy of the rest, so the copying adds up to about n²/2 element moves.',
    watch: ['list', 'here', 'rest'],
    listing: `function solve({ nums, target }) {
  function count(list) {
    if (list.length === 0) {
      return 0;
    }
    const here = list[0] === target ? 1 : 0;
    const rest = count(list.slice(1));
    return here + rest;
  }
  return count(nums);
}`,
    notes: [
      header,
      N(2, 'Enters count(list), which returns how many entries of list equal target.', 'Each call settles one entry and hands a shorter list to the next call.', 'list is a fresh copy in every call except the first, which gets nums itself.', 'Passing an index instead of a copy avoids the slicing; the optimal version does that.', 'Recursion that builds its answer from a sub-answer.'),
      N(3, 'Checks for the base case: the list is empty.', 'An empty list holds no copy of target, so the count is known.', 'Every call removes one entry, so the length reaches 0 after n calls.', 'Stopping at one entry would need the comparison repeated in the base case.', 'The stopping point of a list recursion.'),
      N(4, 'Returns 0 for the empty list.', 'Nothing is left to count, and the callers add their own matches on top.', 'This value travels back to the waiting call, which adds here to it.', 'Returning null would force every caller to check for it.', 'The base-case value of a counting recursion.'),
      N(6, 'Sets here to 1 if the first entry equals target, else 0.', 'This call is responsible for the first entry only.', 'The ?: operator picks 1 or 0 from the strict comparison.', 'Number(list[0] === target) turns the boolean into 1 or 0 as well.', 'Turning a yes/no test into a count of one.'),
      N(7, 'Counts the rest of the list and keeps it as rest.', 'The entries after the first are the same problem, one shorter.', 'slice(1) copies all but the first entry: the hidden O(n) cost of every call.', 'An index parameter would point at the rest without copying it.', 'The recursive call on a smaller input.'),
      N(8, 'Returns this entry\'s count plus the rest\'s count.', 'Every entry is counted by exactly one call, so the sum is complete.', 'here is 0 or 1; rest already covers all later entries.', 'Adding as the calls go down needs an accumulator instead; see the optimal version.', 'Combining a sub-answer with the current item.'),
      N(10, 'Starts the recursion on the whole list and returns its count.', 'count(nums) is the whole answer.', 'The deepest call is the one on the empty list.', 'A for loop with a counter needs no recursion, but the task asks for it.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'n + 1 calls, and the call on k entries copies k - 1 of them; the copies alive on the stack hold about n²/2 numbers.' },
  },
  optimal: {
    name: 'Walk an index, carrying the count found so far',
    idea: 'count(i, found) looks at index i only. If i has run past the end, found is the answer. Otherwise it moves to i + 1, adding one to found when nums[i] equals target. Nothing is copied, each call does constant work, and the answer comes straight back from the deepest call.',
    watch: ['i', 'found'],
    listing: `function solve({ nums, target }) {
  function count(i, found) {
    if (i === nums.length) {
      return found;
    }
    if (nums[i] === target) {
      return count(i + 1, found + 1);
    }
    return count(i + 1, found);
  }
  return count(0, 0);
}`,
    notes: [
      header,
      N(2, 'Enters count(i, found): i is the index to check, found the matches so far.', 'Carrying the running count down means no work is left once a call returns.', 'Both are this call\'s own values; nums and target are shared and only read.', 'Returning 1 + count(i + 1) without found works too but adds on the way back.', 'Tail recursion with an index and an accumulator.'),
      N(3, 'Checks for the base case: i has run past the last index.', 'Every index before this one has been checked, so found is final.', 'nums.length is one past the last valid index.', 'Testing i > nums.length - 1 is the same check written less directly.', 'The stopping point of an index recursion.'),
      N(4, 'Returns the finished count found.', 'All entries have been compared, so found is the answer.', 'Each waiting call passes this value up unchanged.', 'Returning 0 here and adding on the way back is the non-tail version.', 'Ending an accumulator recursion.'),
      N(6, 'Checks whether the entry at index i equals target.', 'Only entries equal to target add to the count.', 'Strict equality === compares the two numbers by value.', 'Binary search would only help if the list were sorted, which it is not.', 'Testing each element against a key.'),
      N(7, 'Moves to the next index with one more match counted.', 'The entry at i matched, so found grows by one before going on.', 'found + 1 is computed for the next call; this call\'s found is unchanged.', 'found++ before the call would change this frame\'s value for no benefit.', 'The recursive step after a match.'),
      N(9, 'Moves to the next index with the count unchanged.', 'The entry at i did not match, so found stays the same.', 'Only i changes; the call is the last thing this frame does.', 'Merging both calls into count(i + 1, found + (match ? 1 : 0)) reads tighter.', 'The recursive step after a non-match.'),
      N(11, 'Starts at index 0 with nothing found yet.', 'Every index from 0 to the end must be checked once.', 'The answer comes straight back from the deepest call, count(n, total).', 'Default parameters i = 0 and found = 0 would let the caller omit them.', 'The entry call that seeds an index and an accumulator.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'n + 1 calls with constant work each; the call stack is n + 1 frames deep at its peak.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, in no particular order, and one more number called target. Using recursion, return how many entries of the list are equal to target. If target does not appear, return 0.',
    inputFormat: 'nums: a list of 1 or more whole numbers, possibly negative and possibly repeated. target: one whole number.',
    outputFormat: 'One number: how many times target appears in nums.',
    intuition: 'The count for the whole list is (1 if the first entry matches, else 0) plus the count for everything after it. The second part is the same problem on a shorter range, so a function can call itself with the next index and stop once the index runs off the end.',
    bruteForce: 'count(list) = (list[0] matches ? 1 : 0) + count(list without its first entry), slicing a copy every call: O(n²) time and copying.',
    optimal: 'count(i, found): at the end return found; otherwise call count(i + 1, found + 1) on a match and count(i + 1, found) on a miss. O(n) time, O(n) stack.',
    edgeCases: ['A single entry equal to target → 1.', 'Target missing from the list → 0.', 'Every entry equals target → the list length.', 'Negative values and a negative target compare like any others.'],
    mistakes: ['Forgetting the base case, so the index runs past the end of the list.', 'Stopping at the first match, which answers "does it appear" instead of "how many times".', 'Returning -1 instead of 0 when target never appears.'],
    hints: ['What does one call need to decide about a single entry?', 'When the index reaches the end of the list, what count should come back?'],
    interview: 'Give the base case (index at the end) and the step (add 1 on a match, recurse on the next index). Mention that the index version avoids copying slices, that the stack depth is n, and that a plain loop or a two-binary-search count on a sorted list are the non-recursive follow-ups.',
  },
  examples: [
    { name: 'Three scattered copies', raw: { nums: '8, 1, 8, -4, 8, 2', target: '8' }, why: 'Matches and misses alternate, so both recursive steps run.' },
    { name: 'Target missing', raw: { nums: '3, -9, 14', target: '5' }, why: 'Every call takes the miss step and the answer is 0.' },
    { name: 'One negative entry', raw: { nums: '-100000', target: '-100000' }, why: 'The smallest list, holding the lowest allowed value, which equals a negative target.' },
    { name: 'All entries match', raw: { nums: '-6, -6, -6, -6', target: '-6' }, why: 'Every call takes the match step, so the answer is the list length.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const hi = rand() < 0.8 ? 5 : BIG;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    const target = rand() < 0.7 ? (nums[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -hi, hi);
    return { nums: nums.join(', '), target: S(target) };
  },
});
