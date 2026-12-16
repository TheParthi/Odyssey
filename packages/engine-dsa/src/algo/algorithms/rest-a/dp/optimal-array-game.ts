import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, nums, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const MAX = 8;

const header = solveNote(
  'returns the first player\'s score minus the second player\'s when both take numbers from the ends as well as possible',
  'arr, the row of numbers (its length is n)',
  'A plain function; n is the array length, so it is not passed separately.',
  'Two-player games with alternating turns: end-picking games, coin rows, any zero-sum duel solved by minimax.',
);

export const optimalArrayGame = problem<In, number>({
  id: 'optimal-array-game',
  title: 'Optimal Array Game',
  source: restCredit(1199, 'Optimal Array Game', [tufPage('optimal-array-game', 'Optimal Array Game')]),
  family: 'dp',
  catalogueIds: ['t1199'],
  fields: [{ name: 'arr', label: 'Numbers', hint: `1 to ${String(MAX)} whole numbers from 1 to 50, separated by commas. The count is n.` }],
  limits: `1–${String(MAX)} numbers, each 1–50. (The original allows n up to 3,000 and values up to 10^9, so the difference needs 64-bit integers there.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX, lo: 1, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const n = arr.length;
    const pre: number[] = [0];
    for (const x of arr) pre.push((pre[pre.length - 1] ?? 0) + x);
    const sum = (i: number, j: number): number => (pre[j + 1] ?? 0) - (pre[i] ?? 0);
    const mine = new Map<string, number>();
    const own = (i: number, j: number): number => {
      if (i > j) return 0;
      const key = `${S(i)},${S(j)}`;
      const seen = mine.get(key);
      if (seen !== undefined) return seen;
      const v = sum(i, j) - Math.min(own(i + 1, j), own(i, j - 1));
      mine.set(key, v);
      return v;
    };
    const first = own(0, n - 1);
    return first - (sum(0, n - 1) - first);
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = v['i'];
    const j = v['j'];
    const marks: Record<string, number> = {};
    if (typeof i === 'number' && i < input.arr.length) marks['i'] = i;
    if (typeof j === 'number' && j < input.arr.length && j >= 0) marks['j'] = j;
    const range: [number, number] | null = typeof i === 'number' && typeof j === 'number' && i <= j && j < input.arr.length ? [i, j] : null;
    return arrayViz(input.arr, { marks, range });
  },
  brute: {
    name: 'Minimax recursion on the remaining window',
    idea: 'Whatever is left is always a window arr[i..j]. The player to move takes an end and then faces the opponent\'s best difference on the smaller window, so her best difference is the larger of arr[i] - diff(i + 1, j) and arr[j] - diff(i, j - 1). Without memory, the same windows are solved again and again.',
    watch: ['i', 'j', 'left', 'right'],
    listing: `function solve({ arr }) {
  function diff(i, j) {
    if (i === j) return arr[i];
    const left = arr[i] - diff(i + 1, j);
    const right = arr[j] - diff(i, j - 1);
    return Math.max(left, right);
  }
  return diff(0, arr.length - 1);
}`,
    notes: [
      header,
      N(2, 'Defines diff(i, j): the best "my score minus yours" for the player about to move on arr[i..j].', 'Measuring the difference, not the score, lets one function serve both players.', 'Calls itself on the two windows one shorter.', 'Tracking both scores separately needs a pair per state and more care.', 'Writing a zero-sum game as a single negamax function.'),
      N(3, 'Handles a window of one number.', 'The mover simply takes it; the opponent gets nothing more.', 'Returns arr[i] when i equals j.', 'Using i > j with 0 as the base also works but adds a level of calls.', 'The base case of an interval game.'),
      N(4, 'Scores taking the left end.', 'The mover gains arr[i]; then the opponent plays on i + 1..j with their own best difference.', 'arr[i] minus diff(i + 1, j).', 'Adding diff(i + 1, j) would pretend the opponent plays for the mover.', 'The negamax step: my gain minus the opponent\'s best.'),
      N(5, 'Scores taking the right end.', 'Same idea for the other end: gain arr[j], then the opponent moves on i..j-1.', 'arr[j] minus diff(i, j - 1).', 'Always taking the larger end (greedy) loses on rows like 2, 10, 1, 1.', 'The second option of a two-choice game.'),
      N(6, 'Keeps the better option for the mover.', 'An optimal player picks the move with the larger difference.', 'Math.max of left and right.', 'Math.min would model a player who tries to lose.', 'Choosing the best move in minimax.'),
      N(8, 'Asks for the first player\'s best difference on the whole row.', 'Alice moves first on all of arr.', 'Calls diff(0, n - 1).', 'Computing Bob\'s difference and negating it gives the same answer with an extra step.', 'Launching a game-tree search from the start position.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call branches twice and windows are recomputed, so about 2^n calls are made; the recursion is at most n deep.' },
  },
  optimal: {
    name: 'Interval DP by window length, one row',
    idea: 'diff(i, j) depends only on windows one shorter, so fill windows by length. Keep one array where dp[i] is the answer for the window of the current length starting at i; updating i from left to right reads dp[i + 1] (still the shorter window) and dp[i] (the shorter window ending at j - 1).',
    watch: ['len', 'i', 'j', 'dp'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const dp = [...arr];
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      dp[i] = Math.max(arr[i] - dp[i + 1], arr[j] - dp[i]);
    }
  }
  return dp[0];
}`,
    pic(v, input) {
      const dp = nums(v['dp']);
      const i = v['i'];
      const j = v['j'];
      const marks: Record<string, number> = {};
      if (typeof i === 'number' && i < dp.length) marks['i'] = i;
      if (typeof j === 'number' && j < input.arr.length) marks['j'] = j;
      return arrayViz(dp.length > 0 ? dp : input.arr, { marks, range: typeof i === 'number' && typeof j === 'number' && i <= j && j < input.arr.length ? [i, j] : null });
    },
    notes: [
      header,
      N(2, 'Reads the length of the row.', 'Window lengths run up to n.', 'Takes arr.length.', 'The original passes n separately; here it is derived.', 'Reading a size from the data.'),
      N(3, 'Fills the windows of length 1.', 'On a single number the mover takes it, so the difference is that number.', 'Copies arr into dp.', 'A full n × n table also works, at O(n^2) memory.', 'Seeding an interval DP with its one-element windows.'),
      N(4, 'Grows the window length from 2 to n.', 'A window of length len only needs answers for length len - 1.', 'len counts up by one each pass.', 'Filling by start index alone would read unfinished windows.', 'The outer loop of an interval DP.'),
      N(5, 'Slides the window start across the row.', 'Every window of this length needs its answer.', 'i runs while the window end stays inside the row.', 'Going right to left would overwrite dp[i + 1] before it is read.', 'Enumerating all windows of a fixed length.'),
      N(6, 'Computes the window end.', 'The right-end move needs arr[j].', 'j = i + len - 1.', 'Storing j in the loop header is fine too but this reads more clearly.', 'Turning a start and length into an end index.'),
      N(7, 'Stores the best difference for window i..j.', 'dp[i + 1] still holds window i + 1..j and dp[i] holds window i..j - 1, both one shorter.', 'max(arr[i] - dp[i + 1], arr[j] - dp[i]), written into dp[i].', 'Writing into a new array each pass works but allocates n arrays.', 'Rolling a 2-D interval table into one row.'),
      N(10, 'Returns the difference for the whole row.', 'After the last pass dp[0] is the window 0..n-1.', 'Reads the first cell of dp.', 'Reading dp[n - 1] would be a window of length 1.', 'Reading the full-range answer of an interval DP.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'There are about n^2 / 2 windows, each computed in O(1); one array of n numbers is rewritten in place.' },
  },
  teaching: {
    statement: 'Alice and Bob play on a row of positive numbers, Alice first. On a turn a player removes the number at either the left end or the right end of the row and adds it to their own score. When the row is empty the game ends. Both players play as well as possible to make their own score minus the other\'s as large as they can. Return Alice\'s score minus Bob\'s.',
    inputFormat: 'arr: 1 to 8 whole numbers from 1 to 50, separated by commas (n is the count).',
    outputFormat: 'One number: Alice\'s final score minus Bob\'s under best play. It can be negative: on 1, 50, 1 Bob gets the 50 whatever Alice does.',
    intuition: 'The numbers still in play always form a contiguous window. If you know the best difference the next player can force on each shorter window, the mover\'s best on this window is the end she takes minus that.',
    bruteForce: 'Recurse diff(i, j) = max(arr[i] - diff(i + 1, j), arr[j] - diff(i, j - 1)) without memory: about 2^n calls.',
    optimal: 'Fill the same recurrence by window length in a single array: O(n^2) time, O(n) space.',
    edgeCases: ['n = 1: Alice takes the only number, so the answer is that number.', 'Two numbers: Alice takes the larger, the answer is their difference.', 'Taking the larger end greedily can lose; a small end may protect a big number.', 'With n = 3,000 and values up to 10^9 in the original, sums need 64-bit integers.'],
    mistakes: ['Adding the opponent\'s result instead of subtracting it.', 'Greedily taking the larger end.', 'Updating the one-row table from right to left, which overwrites dp[i + 1] too early.'],
    hints: ['What shape does the remaining part of the row always have?', 'If the opponent\'s best difference on the rest is known, what is yours after taking an end?'],
    interview: 'State the negamax recurrence on windows, explain why the difference (not the score) is the right state, then compress the table to one row. Mention the prefix-sum version that tracks the mover\'s own score.',
  },
  examples: [
    { name: 'Greedy loses here', raw: { arr: '2, 10, 1, 1' }, why: 'Taking the larger end (2) hands Bob the 10; taking the smaller end (1) keeps it for Alice, so the answer is 8.' },
    { name: 'Mixed row', raw: { arr: '4, 2, 9, 7, 3' }, why: 'An odd row where the middle 9 decides the play.' },
    { name: 'Alice cannot win', raw: { arr: '1, 50, 1' }, why: 'Every first move exposes the 50 to Bob, so the best difference is negative.' },
    { name: 'Two numbers', raw: { arr: '3, 8' }, why: 'Alice takes 8, Bob takes 3: the difference is 5.' },
    { name: 'One number', raw: { arr: '10' }, why: 'The smallest input: Alice takes the only number.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const top = rand() < 0.5 ? 10 : 50;
    return { arr: Array.from({ length: n }, (): number => randInt(rand, 1, top)).join(', ') };
  },
});
