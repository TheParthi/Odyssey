import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const TITLE = 'Count Occurrences of a Target - I';
const MAX = 10;
const BIG = 1_000_000_000;

const header = solveNote(
  'returns how many entries of nums are equal to target, or 0 when target never appears',
  'nums and target',
  'A plain function is enough: the answer is one number and nothing has to be remembered between calls.',
  'Counting how often one value shows up: a word in a list, a status code in a log, a score in results.',
);

export const countOccurrencesOfATargetI = problem<In, number>({
  id: 'count-occurrences-of-a-target-i',
  title: TITLE,
  source: restCredit(1408, TITLE, [tufPage('-count-occurrences-of-a-target-i-', TITLE)]),
  family: 'array',
  catalogueIds: ['t1408'],
  fields: [
    { name: 'nums', label: 'nums', hint: `Whole numbers from -${S(BIG)} to ${S(BIG)}, separated by commas. 1 to ${S(MAX)} of them, in any order.` },
    { name: 'target', label: 'target', hint: `A whole number from -${S(BIG)} to ${S(BIG)}: the value to count.` },
  ],
  limits: `1–${S(MAX)} numbers, each and the target from -10^9 to 10^9. (The original allows up to 10^5 numbers; ten keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -BIG, hi: BIG });
    if (!a.ok) return a;
    const t = intValue(raw['target'], 'target', -BIG, BIG);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, target: t.input } };
  },
  oracle({ nums, target }) {
    const tally = new Map<number, number>();
    for (const x of nums) tally.set(x, (tally.get(x) ?? 0) + 1);
    return tally.get(target) ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['rest'])) {
      const rest = v['rest'] as number[];
      const at = typeof v['at'] === 'number' && v['at'] >= 0 ? v['at'] : null;
      return arrayViz(rest, { marks: at === null ? {} : { at }, highlight: at === null ? [] : [at] });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    const seen = i === null ? input.nums.length : i;
    const settled = input.nums.flatMap((x, k) => (k < seen && x === input.target ? [k] : []));
    return arrayViz(input.nums, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i], settled });
  },
  brute: {
    name: 'Find a copy, cross it out, repeat',
    idea: 'Work on a copy of the list. Search it for the target; each time one is found, remove it and add one to the count, then search again from the start. When the search finds nothing, every copy has been counted. Each search can scan the whole list, so this is quadratic.',
    watch: ['rest', 'count', 'at'],
    listing: `function solve({ nums, target }) {
  const rest = nums.slice();
  let count = 0;
  let at = rest.indexOf(target);
  while (at !== -1) {
    rest.splice(at, 1);
    count++;
    at = rest.indexOf(target);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Copies the list into rest.', 'Matches are crossed out of rest, and the caller\'s list must stay as it was.', 'slice with no arguments returns a shallow copy of the whole array.', 'Marking matches with a sentinel value instead of removing them would also avoid recounting.', 'Working on a scratch copy before a destructive search.'),
      N(3, 'Starts the count at zero.', 'No copy of target has been found yet, and 0 is the right answer when none exists.', 'A plain number that grows by one per match removed.', 'Comparing lengths before and after removal would give the same total at the end.', 'Counting events with a running tally.'),
      N(4, 'Looks for the first copy of target in rest.', 'The loop needs to know whether any copy is left before it can cross one out.', 'indexOf scans from the left and gives the index, or -1 when nothing matches.', 'includes would say yes or no but not where the copy is.', 'Locating a value in an unsorted list.'),
      N(5, 'Keeps going while a copy of target is still in rest.', 'Every pass removes one copy, so the loop ends exactly when all have been counted.', 'at is -1 only when the last search found nothing.', 'A for loop over indices avoids the repeated searches; that is the optimal approach.', 'Repeating until a search comes back empty.'),
      N(6, 'Removes the copy found at index at.', 'Once crossed out it cannot be found and counted a second time.', 'splice(at, 1) deletes one entry and shifts the later ones left.', 'Overwriting it with a value that is not target would also work without shifting.', 'Deleting one element from the middle of an array.'),
      N(7, 'Adds one to the count for the copy just removed.', 'Each removal stands for exactly one occurrence in the original list.', 'The ++ operator raises count by one.', 'count += 1 is the same thing written out.', 'Tallying each match as it is handled.'),
      N(8, 'Searches rest again for another copy.', 'The removal may have left more copies further along.', 'indexOf restarts from index 0, rescanning entries already known not to match.', 'Passing a start index to indexOf would skip that rescan.', 'Re-running a search after changing the data.'),
      N(10, 'Returns the number of copies found.', 'The last search failed, so no copy of target is left in rest.', 'count is still 0 when target never appeared.', 'Returning nums.length - rest.length gives the same number.', 'Reporting the total of a counting loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n searches, each scanning up to n entries, plus a shift on every splice; the copy holds n numbers.' },
  },
  optimal: {
    name: 'One pass with a counter',
    idea: 'Walk through the list once, left to right. Compare each entry with target and add one to a counter when they are equal. Every entry is looked at exactly once, and nothing besides the counter is stored.',
    watch: ['i', 'count'],
    listing: `function solve({ nums, target }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count at zero.', 'Nothing has been checked yet, and 0 is the answer if target never appears.', 'A single number variable that only grows.', 'A boolean would only say whether target appears, not how often.', 'Opening any counting loop.'),
      N(3, 'Visits every index i of the list once.', 'The list is not sorted, so any position might hold a copy of target.', 'i runs from 0 up to the last index, one step at a time.', 'for...of over the values works too because the index is not needed afterwards.', 'A linear scan over an unsorted array.'),
      N(4, 'Checks whether the entry at i equals target.', 'Only entries equal to target are counted.', 'Strict equality === compares the two numbers by value.', 'Binary search would be faster only if the list were sorted, which it is not here.', 'Testing each element against a key.'),
      N(5, 'Adds one to the count for this match.', 'This entry is one more occurrence of target.', 'The ++ operator raises count by one.', 'count += nums[i] === target ? 1 : 0 drops the if but reads worse.', 'Tallying a match inside a scan.'),
      N(8, 'Returns how many entries matched.', 'Every entry has been compared exactly once, so the count is complete.', 'It is 0 when the comparison was false at every index.', 'Returning early is not possible: a later entry might still match.', 'Ending a full scan with its tally.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n entries is compared once; only the counter and the index are stored.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, in no particular order, and one more number called target. Return how many entries of the list are equal to target. If target does not appear at all, return 0.',
    inputFormat: 'nums: a list of whole numbers, possibly negative and possibly repeated. target: one whole number.',
    outputFormat: 'One number: how many times target appears in nums.',
    intuition: 'Because the list is not sorted, the copies of target can be anywhere, so every entry has to be looked at. Looking at each one once and keeping a tally is already the least work possible.',
    bruteForce: 'Repeatedly search for a copy of target, remove it and count it, until no copy is left: O(n²) time because each search rescans the list.',
    optimal: 'Scan the list once and add one to a counter at every match: O(n) time, O(1) extra memory.',
    edgeCases: ['target is not in the list → 0.', 'A single number equal to target → 1.', 'Every entry equals target → the answer is the length of the list.', 'Negative values count like any other value.'],
    mistakes: ['Stopping at the first match, which answers "does it appear" instead of "how many times".', 'Using binary search on a list that was never sorted.', 'Starting the count at 1, or returning -1 instead of 0 when nothing matches.'],
    hints: ['Can a copy of target be hiding at any position? Then how many positions must be checked?', 'What single number do you need to carry from one entry to the next?'],
    interview: 'A warm-up: confirm the list is unsorted and that 0 is expected when nothing matches, then give the O(n) scan. If asked about a sorted list, mention two binary searches for the first and last copy, O(log n).',
  },
  examples: [
    { name: 'Three scattered copies', raw: { nums: '6, -2, 6, 9, 0, 6, 4', target: '6' }, why: 'Copies sit at the start, middle and near the end, so the whole list must be scanned.' },
    { name: 'Target missing', raw: { nums: '12, 5, -7, 30', target: '8' }, why: 'No entry matches, so the answer is 0 and the brute force never removes anything.' },
    { name: 'Single matching entry', raw: { nums: '-1000000000', target: '-1000000000' }, why: 'The smallest list, holding the lowest allowed value, which equals the target.' },
    { name: 'Every entry matches', raw: { nums: '-3, -3, -3, -3', target: '-3' }, why: 'All four negative entries count, so the answer equals the list length.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.8 ? 5 : BIG;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    const target = rand() < 0.7 ? (nums[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -hi, hi);
    return { nums: nums.join(', '), target: S(target) };
  },
});
