import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;
const MAX_V = 1000;

const header = solveNote(
  'counts the subarrays whose first entry is no larger than any other entry in them',
  'nums',
  'A plain function is enough: one pass over the input, nothing kept between calls.',
  'Counting ranges whose left end is their minimum (next-smaller-element questions).',
);

export const numberOfValidSubarrays = problem<In, number>({
  id: 'number-of-valid-subarrays',
  title: 'Number of Valid Subarrays',
  source: restCredit(625, 'Number of Valid Subarrays', [
    tufPage('number-of-valid-subarrays', 'Number of Valid Subarrays'),
    doocs(1063, 'Number of Valid Subarrays'),
    leetcode('number-of-valid-subarrays', 1063, 'Number of Valid Subarrays'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0625'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 0 to ${S(MAX_V)}, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each 0 to ${S(MAX_V)}. (The original allows 5·10⁴ numbers up to 10⁵.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: MAX_V });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let total = 0;
    nums.forEach((first, l) => {
      for (let r = l; r < nums.length; r++) {
        if (Math.min(...nums.slice(l, r + 1)) === first) total++;
      }
    });
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = v['i'];
    if (typeof i === 'number' && i >= 0 && i < input.nums.length) marks['i'] = i;
    const rawSt = v['st'];
    const st = Array.isArray(rawSt) ? rawSt.filter((x): x is number => typeof x === 'number') : [];
    const top = st[st.length - 1];
    if (top !== undefined) marks['next smaller'] = top;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: st });
  },
  brute: {
    name: 'Extend from every start until a smaller entry',
    idea: 'For each start i, extend the end j to the right. While every entry so far is at least nums[i], the subarray i..j is valid and counts; the first smaller entry ends all longer ones too, so stop there. O(n²) in the worst case (for example, all entries equal).',
    watch: ['count', 'i', 'j'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      const i = v['i'];
      const j = v['j'];
      if (typeof i === 'number' && i < input.nums.length) marks['i'] = i;
      if (typeof j === 'number' && j < input.nums.length) marks['j'] = j;
      const range: readonly [number, number] | null = typeof i === 'number' && typeof j === 'number' && j > i && i < input.nums.length ? [i, j - 1] : null;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
    },
    listing: `function solve({ nums }) {
  let count = 0;
  let j = 0;
  for (let i = 0; i < nums.length; i++) {
    for (j = i; j < nums.length; j++) {
      if (nums[j] < nums[i]) {
        break;
      }
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts count at 0 valid subarrays.', 'Each valid subarray found adds one.', 'A plain counter.', 'Collecting the subarrays themselves would cost much more memory.', 'Counting matches.'),
      N(3, 'Declares j, the end of the current subarray.', 'Declaring it outside keeps its value visible on every step.', 'The inner for loop reuses it.', 'A for (let j …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(4, 'Tries every start index i.', 'Every valid subarray has a first entry somewhere.', 'i runs from 0 to n - 1.', 'Fixing the end instead would make the "first is smallest" test harder.', 'Fixing the left end of a range.'),
      N(5, 'Extends the end j from i to the right.', 'Each end gives one subarray starting at i.', 'j starts at i, so the one-entry subarray is counted too.', 'Starting j at i + 1 would miss the single-entry subarrays.', 'Growing a range one step at a time.'),
      N(6, 'Checks whether nums[j] is smaller than the first entry.', 'Then nums[i] is no longer the smallest, for this end and every later one.', 'A single < comparison; equal values are fine.', 'Using <= would wrongly reject equal entries.', 'The stop test of a growing range.'),
      N(7, 'Stops extending this start.', 'Every longer subarray also contains the smaller entry.', 'break leaves the inner loop only.', 'Continuing the loop and skipping would waste time.', 'Early exit once a range breaks.'),
      N(9, 'Counts subarray i..j as valid.', 'Every entry from i to j is at least nums[i].', 'count grows by one.', 'Adding j - i + 1 at the end of the inner loop counts the same.', 'Counting one match.'),
      N(12, 'Returns the number of valid subarrays.', 'Every start and every valid end were counted.', 'count holds the total.', 'Returning the list of subarrays would answer a different question.', 'The end of a counting search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'In the worst case (no entry smaller than an earlier one) each start extends to the end, making n(n + 1)/2 steps; only counters are stored.' },
  },
  optimal: {
    name: 'Next smaller entry with a monotonic stack',
    idea: 'A start i is valid exactly up to (not including) the first entry to its right that is strictly smaller. So i contributes (next smaller index - i) subarrays, or (n - i) if there is none. Scanning from the right with a stack of indices whose values increase from bottom to top finds every next smaller index in O(n) total.',
    watch: ['n', 'st', 'count', 'i'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const st = [];
  let count = 0;
  let i = 0;
  for (i = n - 1; i >= 0; i--) {
    while (st.length > 0 && nums[st[st.length - 1]] >= nums[i]) {
      st.pop();
    }
    count += (st.length > 0 ? st[st.length - 1] : n) - i;
    st.push(i);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'With no smaller entry to the right, a start reaches the end, index n.', 'Read once from nums.length.', 'Reading nums.length each time works but repeats itself.', 'Naming the input size once.'),
      N(3, 'Makes st, a stack of indices to the right of i.', 'Its top will be the nearest entry to the right that is smaller than nums[i].', 'Values at these indices grow strictly from bottom to top; after the pops, the top value is smaller than nums[i].', 'Scanning right for each i costs O(n) per start.', 'A monotonic stack for "next smaller" queries.'),
      N(4, 'Starts count at 0.', 'Each start adds how many valid subarrays begin there.', 'A plain counter.', 'An array of per-start counts summed later uses more memory.', 'Summing contributions.'),
      N(5, 'Declares i, the current start, before the loop.', 'Declaring it outside keeps its value visible on every step.', 'The for loop below sets it.', 'A for (let i …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(6, 'Visits the starts from right to left.', 'The stack must already hold the entries to the right of i.', 'i runs from n - 1 down to 0.', 'A left-to-right pass can also work, by popping when a smaller entry arrives.', 'A right-to-left monotonic stack pass.'),
      N(7, 'Checks whether the top index holds a value at least nums[i].', 'Such an entry does not end i\'s subarrays, and i hides it from every start further left.', 'Compares nums at the top index with nums[i]; >= because equal values do not end a valid run.', 'Popping only on > would stop at an equal entry and undercount.', 'Popping a monotonic stack.'),
      N(8, 'Pops that index.', 'It can never be the next smaller entry for i or anything left of i.', 'Array pop, O(1).', 'Leaving it would break the stack\'s order.', 'Discarding dominated candidates.'),
      N(10, 'Adds the number of valid subarrays starting at i.', 'They end anywhere from i up to just before the next smaller entry (or the end).', 'Top index - i, or n - i when the stack is empty.', 'Storing next-smaller indices in an array first takes a second pass.', 'Counting ranges from a boundary index.'),
      N(11, 'Pushes i onto the stack.', 'i may be the next smaller entry for starts further left.', 'Array push, O(1).', 'Pushing nums[i] instead of i would lose the position needed for counting.', 'Maintaining a monotonic stack.'),
      N(13, 'Returns the total count.', 'Every start\'s contribution has been added.', 'count holds the sum.', 'Returning per-start counts would be more than asked.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every index is pushed once and popped at most once, so the while loop runs at most n times in total. The stack can hold all n indices.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, count the non-empty contiguous subarrays in which the first entry is less than or equal to every other entry of that subarray.',
    inputFormat: 'nums: a list of whole numbers, 0 or more each, separated by commas.',
    outputFormat: 'One whole number: how many subarrays have their first entry as a smallest entry.',
    intuition: 'Fix the start i. Its subarrays stay valid as they grow right until the first strictly smaller entry appears, and none after that is valid. So each start contributes (next smaller index - i), and "next smaller" is the classic monotonic-stack question.',
    bruteForce: 'From every start, extend right until a smaller entry: O(n²) time, O(1) memory.',
    optimal: 'Find each start\'s next strictly smaller entry with a stack, scanning right to left, and add the distances: O(n) time, O(n) memory.',
    edgeCases: ['A single number: exactly 1 subarray.', 'All entries equal: every subarray is valid, n(n + 1)/2.', 'Strictly decreasing entries: only the n single-entry subarrays count.', 'Zeros are allowed and behave like any other value.'],
    mistakes: ['Treating equal entries as "smaller" (popping only on >, or stopping on <=).', 'Forgetting the single-entry subarrays.', 'Using n - 1 instead of n when no smaller entry exists, which drops one subarray per start.'],
    hints: ['Fix the first entry. Where do its valid subarrays stop?', 'How do you find, for every position, the nearest smaller entry to its right in one pass?'],
    interview: 'Show the O(n²) extension first, then reduce it to "next smaller element" and solve that with a monotonic stack. Be clear about the tie rule: equal values keep a subarray valid.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '3, 5, 4, 2, 6' }, why: 'Start 3 reaches 3, 5, 4 before 2 stops it; the starts give 3 + 1 + 1 + 2 + 1 = 8.' },
    { name: 'All equal', raw: { nums: '2, 2, 2' }, why: 'Equal values never stop a run, so all 6 subarrays count.' },
    { name: 'One number', raw: { nums: '7' }, why: 'The smallest case: the single subarray counts.' },
    { name: 'Strictly falling', raw: { nums: '9, 6, 1' }, why: 'Every next entry is smaller, so only the 3 single-entry subarrays count.' },
    { name: 'Zeros at both ends', raw: { nums: '0, 4, 0' }, why: 'The first 0 reaches the end (3), 4 is stopped by 0 (1), and the last 0 counts once: 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 5 : MAX_V;
    const nums = Array.from({ length: n }, () => randInt(rand, 0, hi));
    return { nums: nums.join(', ') };
  },
});
