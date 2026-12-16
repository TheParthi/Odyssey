import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the largest score the first player can be sure of when both players take from the ends of the row as well as they can',
  'arr',
  'A plain function is enough; the game state is just a left and a right edge.',
  'Two-player take-from-the-ends games: coins in a row, card piles, any zero-sum duel over a shrinking line.',
);

function marksOf(v: Readonly<Record<string, unknown>>): Record<string, number> {
  const marks: Record<string, number> = {};
  if (typeof v['l'] === 'number') marks['l'] = v['l'];
  if (typeof v['r'] === 'number' && v['r'] >= 0) marks['r'] = v['r'];
  return marks;
}

export const maximalArrayGame = problem<In, number>({
  id: 'maximal-array-game',
  title: 'Maximal Array Game',
  source: restCredit(1137, 'Maximal Array Game', [
    page('TakeUForward practice page: "Maximal Array Game"', 'https://takeuforward.org/practice/dsa/maximal-array-game'),
  ]),
  family: 'dp',
  catalogueIds: ['t1137'],
  fields: [
    { name: 'arr', label: 'Row of numbers', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 7 of them.' },
  ],
  limits: '1–7 numbers, each -1000 to 1000. (The original allows n up to 5,000 and values from -10^9 to 10^9, so the answer needs 64-bit integers; seven keeps the plain recursion inside the step budget.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 7, lo: -1000, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const memo = new Map<string, number>();
    const firstScore = (lo: number, hi: number, firstMoves: boolean): number => {
      if (lo > hi) return 0;
      const key = `${String(lo)}:${String(hi)}:${firstMoves ? 'A' : 'B'}`;
      const known = memo.get(key);
      if (known !== undefined) return known;
      const left = firstScore(lo + 1, hi, !firstMoves) + (firstMoves ? (arr[lo] ?? 0) : 0);
      const right = firstScore(lo, hi - 1, !firstMoves) + (firstMoves ? (arr[hi] ?? 0) : 0);
      const v = firstMoves ? Math.max(left, right) : Math.min(left, right);
      memo.set(key, v);
      return v;
    };
    return firstScore(0, arr.length - 1, true);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks = marksOf(v);
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Play out every game by recursion',
    idea: 'Score a row by the lead the player to move can build over the other: take the left end and subtract the opponent\'s best lead on what remains, or take the right end and do the same, keep the larger. The first player\'s score is (total + lead) / 2. Without memory the same rows are solved again and again, about 2^n calls.',
    watch: ['l', 'r', 'takeLeft', 'takeRight', 'total'],
    listing: `function solve({ arr }) {
  function edge(l, r) {
    if (l > r) {
      return 0;
    }
    const takeLeft = arr[l] - edge(l + 1, r);
    const takeRight = arr[r] - edge(l, r - 1);
    return Math.max(takeLeft, takeRight);
  }
  let total = 0;
  for (const x of arr) {
    total += x;
  }
  return (total + edge(0, arr.length - 1)) / 2;
}`,
    notes: [
      header,
      N(2, 'Declares edge(l, r): the best lead the player to move can get on arr[l..r].', 'A lead (my points minus yours) turns a two-player game into one maximisation, because your lead is minus mine.', 'Each call either sees an empty row or tries both ends and recurses on what is left.', 'Tracking two separate scores with a turn flag also works but needs max on one turn and min on the other.', 'Zero-sum games where both sides play perfectly (minimax written as negamax).'),
      N(3, 'Checks whether the row l..r is empty.', 'An empty row gives nobody any more points, so the lead is 0.', 'l > r means the two edges have crossed.', 'Stopping at l === r (one number) also works but needs its own return of arr[l].', 'The base case of an interval recursion.'),
      N(4, 'Returns a lead of 0 for an empty row.', 'With nothing left to take, neither player gains anything more.', 'The recursion stops here and the callers subtract 0.', 'Returning undefined would turn every later subtraction into NaN.', 'Ending a game-tree branch.'),
      N(6, 'Scores taking the left end: its value minus the opponent\'s best lead after it.', 'After this move the opponent becomes the player to move on arr[l+1..r].', 'arr[l] is gained; edge(l + 1, r) is what the opponent then gets ahead by.', 'Adding instead of subtracting would pretend the opponent plays for us.', 'Negamax: my value is a move minus the opponent\'s value.'),
      N(7, 'Scores taking the right end the same way.', 'The right end is the only other legal move.', 'arr[r] is gained; the opponent then plays on arr[l..r-1].', 'Skipping this branch would turn the game into always-take-left, which is not optimal play.', 'Trying every legal move at a game node.'),
      N(8, 'Returns the better of the two moves.', 'A perfect player picks the move with the larger lead.', 'Math.max of the two scores.', 'Remembering which move won would let the moves be printed too.', 'Choosing the best move at a game node.'),
      N(10, 'Starts the total of the row at 0.', 'The lead alone is not the answer; the total is needed to turn it back into a score.', 'A plain running sum.', 'arr.reduce((s, x) => s + x, 0) does the same on one line.', 'Summing before combining with a difference.'),
      N(11, 'Visits every number in the row.', 'Every number ends up with one of the two players, so all of them count.', 'A for...of loop over arr.', 'An index loop works as well; the index is not needed here.', 'A single pass to total an array.'),
      N(12, 'Adds this number to the total.', 'The total is the sum of both players\' scores.', 'total grows by x, which may be negative.', 'Skipping negative numbers would be wrong: a player may be forced to take them.', 'Accumulating a sum.'),
      N(14, 'Asks for the first player\'s best lead on the whole row and turns it into a score.', 'If A + B = total and A - B = lead, then A = (total + lead) / 2.', 'edge(0, n - 1) explores every game from the start; total and lead have the same parity, so the division is exact.', 'Tracking A\'s score directly avoids the formula but needs a turn flag and a min step.', 'Recovering one score from a sum and a difference.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call makes two calls on rows one shorter, with nothing remembered, so the calls double per level; the stack is at most n deep.' },
  },
  optimal: {
    name: 'Interval DP on the lead, shortest rows first',
    idea: 'Only n(n + 1)/2 different rows (l..r) ever occur. Fill their leads from length 1 up: the lead on l..r needs only the leads on l+1..r and l..r-1, both one shorter. One array d keeps the current length: d[l] still holds l..r-1 and d[l+1] already holds l+1..r.',
    watch: ['n', 'd', 'len', 'l', 'r', 'total'],
    pic(v, input) {
      const d = Array.isArray(v['d']) ? (v['d'] as number[]) : input.arr;
      const marks = marksOf(v);
      return arrayViz(d, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ arr }) {
  const n = arr.length;
  const d = arr.slice();
  for (let len = 2; len <= n; len++) {
    for (let l = 0; l + len - 1 < n; l++) {
      const r = l + len - 1;
      d[l] = Math.max(arr[l] - d[l + 1], arr[r] - d[l]);
    }
  }
  let total = 0;
  for (const x of arr) {
    total += x;
  }
  return (total + d[0]) / 2;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the row in n.', 'The loops below run over row lengths and start positions up to n.', 'arr.length; the original passes n separately.', 'Using arr.length everywhere works but reads worse inside the bounds.', 'Naming a size used several times.'),
      N(3, 'Copies the row into d: the leads for every row of length 1.', 'With one number left, the mover takes it, so the lead is that number.', 'slice copies arr; d[l] will hold the lead for the row starting at l of the current length.', 'A full n by n table also works and is easier to picture, but costs O(n²) memory.', 'Seeding an interval DP with its length-1 answers.'),
      N(4, 'Grows the row length from 2 up to n.', 'A row\'s lead needs leads of rows one shorter, so shorter rows must be done first.', 'len counts up; after the pass for len, d holds every row of that length.', 'Recursion with a memo table fills the same values top-down.', 'Interval DP ordered by length.'),
      N(5, 'Visits each start l for which a row of this length fits.', 'Every row l..l+len-1 inside the array needs its lead.', 'l stops once the row would run past the last index.', 'Looping over r instead and deriving l works equally.', 'Enumerating all windows of one length.'),
      N(6, 'Works out the row\'s right end r.', 'Taking the right end reads arr[r].', 'r = l + len - 1.', 'Computing it inline twice would clutter the next line.', 'Converting a start and a length into an end.'),
      N(7, 'Sets the lead on l..r to the better of taking the left end or the right end.', 'In this pass d[l + 1] is not yet overwritten, so it holds the row l+1..r; d[l] still holds l..r-1.', 'Left: arr[l] minus the lead on l+1..r; right: arr[r] minus the lead on l..r-1.', 'Reading d[l] after writing it would mix lengths; the right side is computed before the write.', 'Rolling a 2D interval table into one array.'),
      N(10, 'Starts the total of the row at 0.', 'The final lead must be combined with the total to give a score.', 'A plain running sum.', 'Summing inside the DP loops would count numbers many times.', 'Summing before combining with a difference.'),
      N(11, 'Visits every number in the row.', 'Both players\' scores together use up every number.', 'A for...of loop over arr.', 'arr.reduce would do the same in one expression.', 'A single pass to total an array.'),
      N(12, 'Adds this number to the total.', 'total ends as the first player\'s score plus the second\'s.', 'total grows by x, negative values included.', 'Leaving out negatives would break the score formula.', 'Accumulating a sum.'),
      N(14, 'Returns the first player\'s score from total and the whole row\'s lead.', 'd[0] is now the lead on 0..n-1, the full game.', '(total + lead) / 2 gives the first player\'s points.', 'A second table holding scores directly would avoid this formula at double the memory.', 'Recovering one score from a sum and a difference.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There are n(n - 1)/2 rows longer than one, each filled in constant time; d holds one lead per start position.' },
  },
  teaching: {
    statement: 'A row of whole numbers lies on the table. Two players take turns, the first player starting. On a turn a player removes either the leftmost or the rightmost number and adds it to their own score. When the row is empty the game ends. Both players play as well as possible. What is the highest score the first player can make sure of?',
    inputFormat: 'arr: the row of numbers, left to right (n = its length). Numbers may be negative.',
    outputFormat: 'One number: the first player\'s score under perfect play by both sides.',
    intuition: 'Think in leads: my points minus yours. If I take the left end, I gain it and then you become the mover on the rest, getting your best lead there. So my lead is max(left - yourLead(rest), right - yourLead(rest)). The scores follow from the lead and the total.',
    bruteForce: 'Recurse on every possible game: each row tries both ends and recurses on the shorter row, about 2^n calls, O(n) stack.',
    optimal: 'Only O(n²) distinct rows exist. Fill their leads from short to long in one array of size n: O(n²) time, O(n) memory.',
    edgeCases: ['One number (n = 1): the first player simply takes it, even if it is negative.', 'Negative numbers: a player may be forced to take one, so they must stay in the total.', 'Greedy (always take the bigger end) fails: it can open a big number for the opponent.', 'With n = 5,000 and values near 10^9 the total needs 64-bit integers.'],
    mistakes: ['Taking the bigger end greedily instead of looking ahead.', 'Writing d[l] before reading the old d[l] in the 1D roll, mixing two lengths.', 'Returning the lead instead of the score.', 'Using 32-bit integers for sums of up to 5 · 10^12.'],
    hints: ['After your move the other player faces the same kind of game on a shorter row. How does their best result relate to yours?', 'How many different rows l..r can ever appear? Could you solve each one once?'],
    interview: 'Show why greedy fails with a small row, state the negamax recurrence on leads, then the O(n²) interval DP. Mention the memory roll to O(n) and 64-bit sums.',
  },
  examples: [
    { name: 'Greedy picks badly', raw: { arr: '2, 10, 3, 1' }, why: 'Taking 2 or 1 first decides who can reach the 10; the recursion has to look ahead.' },
    { name: 'Negative numbers', raw: { arr: '-3, 7, -5' }, why: 'Every move here may hand the opponent something; negatives must stay in the total.' },
    { name: 'One number', raw: { arr: '-8' }, why: 'The smallest case: the first player must take the only number, even a negative one.' },
    { name: 'Longer row', raw: { arr: '6, 1, 9, 4, 2' }, why: 'Five numbers show the interval table filling length by length.' },
  ],
  generate(rand) {
    const n = rand() < 0.8 ? randInt(rand, 1, 5) : randInt(rand, 6, 7);
    const hi = rand() < 0.5 ? 9 : 1000;
    const arr = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { arr: arr.join(', ') };
  },
});
