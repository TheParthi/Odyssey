import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number[];
}

const header = solveNote(
  'returns the fewest numbers to delete so that what is left splits into blocks, each a length followed by exactly that many numbers',
  'a, the list of numbers',
  'A plain function: the answer is one count, so nothing needs a class.',
  'Parsing length-prefixed records (packets, file chunks) and repairing a stream that lost its framing.',
);

const markIn = (v: Readonly<Record<string, unknown>>, len: number): Record<string, number> => {
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < len) marks['i'] = v['i'];
  if (typeof v['end'] === 'number' && v['end'] < len) marks['end'] = v['end'];
  return marks;
};

export const blockSequence = problem<In, number>({
  id: 'block-sequence',
  title: 'Block Sequence',
  source: restCredit(1253, 'Block Sequence', [
    tufPage('block-sequence', 'Block Sequence'),
    page('Codeforces 1881E "Block Sequence" (a similar problem)', 'https://codeforces.com/problemset/problem/1881/E', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1253'],
  fields: [{ name: 'a', label: 'Numbers a', hint: 'Whole numbers from 1 to 12, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from 1 to 12. (The original allows n up to 200,000 and values up to 1,000,000, so only a linear method is fast enough there; ten numbers keep every step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['a'], 'a', { min: 1, max: 10, lo: 1, hi: 12 });
    if (!a.ok) return a;
    return { ok: true, input: { a: a.input } };
  },
  oracle({ a }) {
    const n = a.length;
    let fewest = n;
    for (let mask = 0; mask < 1 << n; mask++) {
      const kept: number[] = [];
      for (let k = 0; k < n; k++) if (((mask >> k) & 1) === 1) kept.push(a[k] ?? 0);
      let p = 0;
      while (p < kept.length) p += (kept[p] ?? 0) + 1;
      if (p === kept.length) fewest = Math.min(fewest, n - kept.length);
    }
    return fewest;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks = markIn(v, input.a.length);
    return arrayViz(input.a, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try both choices at every position (plain recursion)',
    idea: 'Stand at position i. Either delete a[i] (cost 1, carry on at i + 1) or let a[i] open a block, which swallows the next a[i] numbers and carries on just after them. Try both and keep the cheaper. Correct, but the same positions are solved again and again, so the work can grow exponentially.',
    watch: ['n', 'i', 'skip', 'end', 'take'],
    listing: `function solve({ a }) {
  const n = a.length;
  function best(i) {
    if (i === n) {
      return 0;
    }
    const skip = 1 + best(i + 1);
    const end = i + a[i] + 1;
    if (end > n) {
      return skip;
    }
    const take = best(end);
    return Math.min(skip, take);
  }
  return best(0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'Every call compares positions against n to know when the list is used up.', 'a.length is read once and kept in a constant.', 'Reading a.length in every call works too, but n names the idea.', 'Any recursion over positions of an array.'),
      N(3, 'Defines best(i): the fewest deletions that fix the part of the list from position i on.', 'The whole answer is best(0), and each choice at i leaves a smaller suffix to fix.', 'i is the first position not yet decided; everything before it is already settled.', 'A prefix-based definition also works, but a suffix makes "a block starts here" easy to follow.', 'Recursion on suffixes of a sequence.'),
      N(4, 'Checks whether the whole list has been used up.', 'An empty rest is already a valid sequence of zero blocks.', 'i equals n exactly when nothing is left.', 'Blocks never run past n here, because the take branch is refused when they would.', 'The base case of a recursion over positions.'),
      N(5, 'Returns 0: nothing left means nothing to delete.', 'This is the value every branch eventually builds on.', 'A literal zero handed back to the caller.', 'Returning n - i would be wrong for a suffix that is already valid.', 'Base cases that end a recursion.'),
      N(7, 'Tries deleting a[i]: one deletion plus the best fix of the rest.', 'Deleting is always possible, so this branch always gives a valid answer.', 'Adds 1 to the result of best(i + 1).', 'Computing this first means skip is a safe fallback for the next check.', 'The "drop this item" choice in delete-to-fix problems.'),
      N(8, 'Works out where a block opened by a[i] would end, end.', 'A block is its length a[i] plus a[i] more numbers, so the next block starts at i + a[i] + 1.', 'Adds the block length and one for the length number itself.', 'Forgetting the + 1 would let the length swallow one number too few.', 'Jumping over a length-prefixed record.'),
      N(9, 'Checks whether that block would run past the end of the list.', 'A block needs all its numbers present; if they are not, a[i] cannot start one.', 'end > n means the block asks for more numbers than remain.', 'end === n is fine: the block uses exactly the rest.', 'Bounds checks before a jump.'),
      N(10, 'Returns the delete choice, the only one left.', 'a[i] cannot open a block, so it must be deleted.', 'skip was already computed above.', 'Returning Infinity for the take branch and taking a min would also work.', 'Pruning a branch that cannot be valid.'),
      N(12, 'Tries keeping a[i] as a block length: no deletion, then fix the rest from end.', 'Keeping costs nothing now; the numbers inside the block are kept whatever they are.', 'Calls best(end) for the part after the block.', 'Keeping a[i] but deleting inside the block is never better: those numbers could then be counted by later blocks instead.', 'The "use this item" choice.'),
      N(13, 'Returns the cheaper of deleting and keeping.', 'The fewest deletions is the better of the two choices.', 'Math.min of the two results.', 'Comparing with an if works the same.', 'Choosing the best branch in a recursion.'),
      N(15, 'Starts at position 0 and returns its answer.', 'The whole list is the suffix that begins at 0.', 'One call; the recursion does the rest.', 'Starting anywhere else would ignore part of the list.', 'The entry call of a top-down recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call may branch twice and nothing is remembered, so positions are solved over and over (about a Fibonacci number of calls when every value is 1); the recursion depth is at most n.' },
  },
  optimal: {
    name: 'Fill the answers from the right (bottom-up DP)',
    idea: 'Let dp[i] be the fewest deletions that fix the suffix starting at i. dp[n] = 0. Going from right to left, dp[i] is dp[i + 1] + 1 (delete a[i]) or dp[i + a[i] + 1] (a[i] opens a block) when that block fits. Each position is solved once, so the work is linear.',
    watch: ['n', 'dp', 'i', 'end'],
    pic(v, input) {
      if (Array.isArray(v['dp'])) {
        const dp = (v['dp'] as unknown[]).map((x): number => (typeof x === 'number' ? x : 0));
        const marks: Record<string, number> = {};
        if (typeof v['i'] === 'number' && v['i'] >= 0) marks['i'] = v['i'];
        if (typeof v['end'] === 'number' && v['end'] < dp.length) marks['end'] = v['end'];
        const settled: number[] = typeof v['i'] === 'number' ? Array.from({ length: dp.length - Math.max(0, v['i']) }, (_, k): number => dp.length - 1 - k) : [];
        return arrayViz(dp, { marks, highlight: Object.values(marks), settled });
      }
      const marks = markIn(v, input.a.length);
      return arrayViz(input.a, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ a }) {
  const n = a.length;
  const dp = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    dp[i] = dp[i + 1] + 1;
    const end = i + a[i] + 1;
    if (end <= n) {
      dp[i] = Math.min(dp[i], dp[end]);
    }
  }
  return dp[0];
}`,
    notes: [
      header,
      N(2, 'Stores the number of values, n.', 'The table has one entry per suffix, n + 1 in all, and blocks are checked against n.', 'a.length is read once into a constant.', 'Reading a.length each time works, but n reads better.', 'Sizing a DP table from the input.'),
      N(3, 'Makes the table dp with n + 1 zeros; dp[n] = 0 is the empty suffix.', 'Every entry is filled before it is read, and the empty suffix needs no deletions.', 'new Array(n + 1).fill(0) gives a fresh array of zeros.', 'A memo map with recursion gives the same answers top-down, with call overhead.', 'Bottom-up DP over suffixes.'),
      N(4, 'Walks i from the last position down to 0.', 'dp[i] needs dp[i + 1] and dp[end], both to the right, so they must be ready first.', 'i starts at n - 1 and decreases by one each pass.', 'Going left to right would read entries not filled yet.', 'Any DP whose answer depends on later positions.'),
      N(5, 'Assumes a[i] is deleted: one more than the answer for the rest.', 'Deleting is always allowed, so this is a valid starting value.', 'dp[i + 1] + 1, written straight into dp[i].', 'Starting from Infinity and taking two mins works too, with one more step.', 'Initialising a DP cell with an always-legal choice.'),
      N(6, 'Works out where a block opened by a[i] would end, end.', 'The block is the length number plus a[i] values, so the next suffix starts at i + a[i] + 1.', 'Adds the length and one for the length number itself.', 'Dropping the + 1 is the classic off-by-one here.', 'Jumping over a length-prefixed record.'),
      N(7, 'Checks that the block fits inside the list.', 'A block that needs more numbers than remain cannot be formed.', 'end <= n; end equal to n means the block uses exactly the rest.', 'Using < n would wrongly refuse a block that ends at the last number.', 'Bounds checks before reading a DP cell.'),
      N(8, 'Keeps the cheaper of deleting a[i] and opening a block at a[i].', 'Opening a block costs nothing now and leaves the suffix at end, already solved.', 'Math.min of the delete cost and dp[end].', 'An if (dp[end] < dp[i]) assignment does the same.', 'The choice step of a DP recurrence.'),
      N(11, 'Returns dp[0], the answer for the whole list.', 'The suffix starting at 0 is the entire list.', 'Reads the first cell of the table.', 'Returning dp[n] would always give 0.', 'Reading the final answer from a suffix DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n positions is filled once with two constant-time choices; the table holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'A list of positive whole numbers is called well-framed if it can be cut, left to right, into blocks where each block starts with a number k followed by exactly k more numbers (the empty list is well-framed). You may delete any numbers, keeping the rest in order. Return the fewest deletions that make the list well-framed.',
    inputFormat: 'a: the list of numbers (n is its length).',
    outputFormat: 'One number: the fewest deletions.',
    intuition: 'Read from the left: the first kept number must be a block length. So at each position the only question is "delete this number, or let it open a block?" Opening a block fixes where the next decision happens, so the rest is a smaller copy of the same problem: a suffix.',
    bruteForce: 'Recursively try deleting a[i] or opening a block at a[i] for every position: correct, but it repeats the same suffixes and can take exponential time.',
    optimal: 'dp[i] = min(dp[i + 1] + 1, dp[i + a[i] + 1] if that fits), filled from right to left with dp[n] = 0; the answer is dp[0]. O(n) time, O(n) memory.',
    edgeCases: ['n = 1: a single number can never be a complete block on its own (it needs at least one more), so it must be deleted: answer 1.', 'A list that is already well-framed needs 0 deletions.', 'A block length bigger than what remains can only be deleted.', 'With n up to 200,000 (original), the plain recursion is far too slow; the linear DP is required.'],
    mistakes: ['Off by one in the jump: the next block starts at i + a[i] + 1, not i + a[i].', 'Filling the table left to right, reading cells that are not ready yet.', 'Refusing a block that ends exactly at the last number (using < n instead of <= n).'],
    hints: ['Which number must the first kept number of the list be?', 'Once you decide what to do with a[i], what smaller problem is left?', 'Can you solve every suffix from the right, reusing answers you already have?'],
    interview: 'State the suffix definition aloud, give the two-choice recurrence and the base case dp[n] = 0, then note why right-to-left order is needed. Mention that the greedy "always keep" fails, and that the recursion without memo is exponential.',
  },
  examples: [
    { name: 'Two blocks back to back', raw: { a: '3, 1, 4, 1, 2, 5, 9' }, why: 'Worked out by the table: [3 | 1 4 1] [2 | 5 9] is already well-framed, so the answer is 0.' },
    { name: 'One number alone', raw: { a: '1' }, why: 'The smallest input: a lone 1 asks for one more number, so it must go.' },
    { name: 'Length too large', raw: { a: '9, 2, 3' }, why: 'The 9 cannot fit and the 2 has only one number after it, so nothing can be kept: all three are deleted.' },
    { name: 'Mixed choices', raw: { a: '2, 1, 5, 1, 1, 3, 2' }, why: 'Some numbers are worth deleting so a later block can line up; the two methods must agree on the fewest.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 3) : randInt(rand, 4, 10);
    const hi = rand() < 0.7 ? 4 : 12;
    const a = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { a: a.join(', ') };
  },
});
