import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly arr: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns the fewest moves that empty the array, where one move deletes a run of neighbouring entries that reads the same both ways',
  'arr, the list of numbers',
  'A plain function with an inner helper keeps the interval recursion readable.',
  'Interval problems where the two ends of a range can be removed together with something in between.',
);

function table(t: unknown, n: number, v: Vars): Viz {
  const rows = Array.isArray(t) ? (t as unknown[][]) : [];
  const cells: string[][] = [];
  for (let r = 0; r < n; r++) {
    const row: string[] = [];
    for (let c = 0; c < n; c++) {
      const x = rows[r]?.[c];
      row.push(c < r ? '·' : typeof x === 'number' && x > 0 ? S(x) : '');
    }
    cells.push(row);
  }
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const ok = i >= 0 && i < n && j >= 0 && j < n;
  return gridViz(cells, {
    rowLabels: cells.map((_, r) => `i=${S(r)}`),
    colLabels: cells.map((_, c) => `j=${S(c)}`),
    current: ok ? [i, j] : null,
    deps: ok && i + 1 < n ? [[i + 1, j]] : [],
    depsLabel: 'fewest moves for arr[i..j]; the cell below is "remove arr[i] on its own"',
  });
}

function draw(v: Vars, input: In): Viz {
  const t = Array.isArray(v['dp']) ? v['dp'] : v['memo'];
  if (Array.isArray(t)) return table(t, input.arr.length, v);
  const marks: Record<string, number> = {};
  const i = v['i'];
  const j = v['j'];
  const k = v['k'];
  if (typeof i === 'number' && i < input.arr.length) marks['i'] = i;
  if (typeof j === 'number' && j >= 0) marks['j'] = j;
  if (typeof k === 'number' && typeof j === 'number' && k <= j) marks['k'] = k;
  const range: readonly [number, number] | null = typeof i === 'number' && typeof j === 'number' && i <= j ? [i, j] : null;
  return arrayViz(input.arr, { marks, highlight: Object.values(marks), range });
}

function isPal(a: number[], lo: number, hi: number): boolean {
  for (let x = lo, y = hi; x < y; x++, y--) if (a[x] !== a[y]) return false;
  return true;
}

export const palindromeRemoval = problem<In, number>({
  id: 'palindrome-removal',
  title: 'Palindrome Removal',
  source: restCredit(562, 'Palindrome Removal', [
    tufPage('palindrome-removal', 'Palindrome Removal'),
    doocs(1246, 'Palindrome Removal'),
    leetcode('palindrome-removal', 1246, 'Palindrome Removal'),
  ]),
  family: 'dp',
  catalogueIds: ['t0562'],
  fields: [{ name: 'arr', label: 'Numbers', hint: `Whole numbers from 1 to 20, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} numbers, each 1–20. (The original allows up to 100 numbers; ${S(MAX_N)} keeps the plain recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_N, lo: 1, hi: 20 });
    return a.ok ? { ok: true, input: { arr: a.input } } : a;
  },
  oracle({ arr }) {
    const seen = new Map<string, number>([[arr.join(','), 0]]);
    let layer: number[][] = [arr];
    let moves = 0;
    while (layer.length > 0) {
      const next: number[][] = [];
      for (const a of layer) {
        for (let lo = 0; lo < a.length; lo++) {
          for (let hi = lo; hi < a.length; hi++) {
            if (!isPal(a, lo, hi)) continue;
            const rest = [...a.slice(0, lo), ...a.slice(hi + 1)];
            if (rest.length === 0) return moves + 1;
            const key = rest.join(',');
            if (!seen.has(key)) {
              seen.set(key, moves + 1);
              next.push(rest);
            }
          }
        }
      }
      layer = next;
      moves++;
    }
    return moves;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Plain recursion over ranges',
    idea: 'f(i, j) is the fewest moves for arr[i..j]. Either arr[i] goes alone (1 + f(i + 1, j)), or it pairs with an equal arr[k] and leaves together with the last palindrome removed between them. Without memory the same ranges are solved again and again.',
    watch: ['i', 'j', 'k', 'best'],
    listing: `function solve({ arr }) {
  function f(i, j) {
    if (i > j) {
      return 0;
    }
    let best = 1 + f(i + 1, j);
    if (i + 1 <= j && arr[i] === arr[i + 1]) {
      best = Math.min(best, 1 + f(i + 2, j));
    }
    for (let k = i + 2; k <= j; k++) {
      if (arr[i] === arr[k]) {
        best = Math.min(best, f(i + 1, k - 1) + f(k + 1, j));
      }
    }
    return best;
  }
  return f(0, arr.length - 1);
}`,
    notes: [
      header,
      N(2, 'Declares f(i, j): the fewest moves to delete arr[i..j] completely.', 'Removing a middle part joins its neighbours, so the natural sub-problem is a contiguous range.', 'Two indices, the first and last entry of the range, describe it fully.', 'Working on the array itself and trying every deletion explodes much faster.', 'Interval recursion: the answer for a range from answers for shorter ranges.'),
      N(3, 'Checks whether the range is empty.', 'An empty range needs no moves and stops the recursion.', 'i past j means no entries are left.', 'Testing i === j as the base too would add a second case without need.', 'The base case of an interval recursion.'),
      N(4, 'Returns 0 moves for an empty range.', 'Nothing is left to delete.', 'A constant 0, the cost of an empty range.', 'Returning 1 here would charge a move for nothing.', 'Ending a branch with the neutral value.'),
      N(6, 'Tries deleting arr[i] by itself, then the rest.', 'A single entry is always a palindrome, so this plan always works.', 'One move plus the best for arr[i+1..j].', 'Starting best at a large number and treating this as one more case reads the same.', 'Taking the always-valid plan as the starting answer.'),
      N(7, 'Checks whether arr[i] equals its right neighbour.', 'Two equal neighbours form a palindrome that one move removes.', 'The range must hold at least two entries, and the two values must match.', 'The general loop below skips k = i + 1 because the range between would be empty.', 'A special case for an adjacent pair.'),
      N(8, 'Keeps the better of the current plan and "delete the pair in one move".', 'One move for both entries can beat deleting them separately.', 'Math.min with 1 + f(i + 2, j).', 'Counting the pair as 2 moves would miss the saving.', 'Updating a running minimum.'),
      N(10, 'Tries each later entry arr[k] as the partner of arr[i].', 'arr[i] can leave together with any equal entry further right.', 'k runs from i + 2 to j.', 'Trying only the nearest equal entry can miss the best pairing.', 'Choosing a split point in an interval recursion.'),
      N(11, 'Checks whether arr[k] equals arr[i].', 'Only equal values can be the two ends of one palindrome.', 'A plain comparison of the values.', 'Skipping this test would pair unequal ends, which is invalid.', 'Filtering split points by a matching condition.'),
      N(12, 'Keeps the better plan: clear the inside, with arr[i] and arr[k] riding on its last move, then clear the right part.', 'Whatever palindrome is deleted last inside, wrapping it with arr[i] and arr[k] keeps it a palindrome, so the two ends cost nothing extra.', 'f(i + 1, k - 1) for the inside plus f(k + 1, j) for what follows k.', 'Adding 1 for the pair would overcount: the ends join the inner last move.', 'The pairing transition of interval DP.'),
      N(15, 'Returns the fewest moves for this range.', 'Every plan for arr[i] has been compared.', 'best holds the minimum.', 'Returning the list of moves would need extra bookkeeping.', 'Ending a recursive step with its best value.'),
      N(17, 'Solves the whole array, from index 0 to the last.', 'The answer is the range that covers everything.', 'One call to f with the full range.', 'Calling f(1, n) with one-based indices would work with care.', 'Starting an interval recursion from the full range.'),
    ],
    complexity: { time: 'O(3^n)', space: 'O(n)', reason: 'Without memory each call may spawn several overlapping calls, so the work grows exponentially; the call stack is at most n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each range',
    idea: 'There are only n(n + 1)/2 ranges, so store f(i, j) in memo[i][j] the first time it is worked out and read it back afterwards. Each range is then solved once, with a loop over its partners.',
    watch: ['i', 'j', 'k', 'best', 'memo'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const memo = Array.from({ length: n }, () => new Array(n).fill(-1));
  function f(i, j) {
    if (i > j) {
      return 0;
    }
    if (memo[i][j] !== -1) {
      return memo[i][j];
    }
    let best = 1 + f(i + 1, j);
    if (i + 1 <= j && arr[i] === arr[i + 1]) {
      best = Math.min(best, 1 + f(i + 2, j));
    }
    for (let k = i + 2; k <= j; k++) {
      if (arr[i] === arr[k]) {
        best = Math.min(best, f(i + 1, k - 1) + f(k + 1, j));
      }
    }
    memo[i][j] = best;
    return best;
  }
  return f(0, n - 1);
}`,
    notes: [
      header,
      N(2, 'Stores the length of the array in n.', 'The memo table and the first call both need it.', 'Reads arr.length once.', 'Writing arr.length everywhere works but is noisier.', 'Naming a size used several times.'),
      N(3, 'Makes memo, an n × n table filled with -1.', '-1 marks a range not solved yet; every real answer is at least 1.', 'Array.from builds n separate rows, each filled with -1.', 'new Array(n).fill(row) would share one row between all indices, a classic bug.', 'Setting up memoisation for a two-index recursion.'),
      N(4, 'Declares f(i, j): the fewest moves to delete arr[i..j].', 'Same meaning as in the plain recursion; only the memory is new.', 'Two indices describe the range.', 'A bottom-up table avoids recursion entirely; that comes next.', 'Top-down dynamic programming.'),
      N(5, 'Checks whether the range is empty.', 'An empty range costs nothing and has no memo cell.', 'i past j means no entries remain.', 'Storing empty ranges in the table would need an extra row.', 'The base case of an interval recursion.'),
      N(6, 'Returns 0 moves for an empty range.', 'Nothing is left to delete there.', 'A constant 0, the cost of an empty range.', 'Any other value would distort every sum that uses it.', 'Ending a branch with the neutral value.'),
      N(8, 'Checks whether this range was already solved.', 'A saved answer makes the whole sub-search unnecessary.', 'Any value other than -1 is a finished answer.', 'A Map keyed by "i,j" works too but costs string building.', 'The lookup step of memoisation.'),
      N(9, 'Returns the saved answer for the range.', 'It was computed before and cannot change.', 'Reads memo[i][j].', 'Recomputing it is what made the plain recursion exponential.', 'Reusing a stored sub-result.'),
      N(11, 'Tries deleting arr[i] by itself, then the rest.', 'A single entry is a palindrome, so this always works.', 'One move plus f(i + 1, j).', 'Starting from a huge number would add one more comparison.', 'The always-valid starting plan.'),
      N(12, 'Checks whether arr[i] equals its right neighbour.', 'Two equal neighbours vanish together in one move.', 'At least two entries and equal values.', 'The loop below starts at i + 2, so this case needs its own test.', 'A special case for an adjacent pair.'),
      N(13, 'Keeps the better of the current plan and "delete the pair at once".', 'One move for two entries may save a move.', 'Math.min with 1 + f(i + 2, j).', 'Leaving it out gives a too-large answer for runs like 4 4.', 'Updating a running minimum.'),
      N(15, 'Tries each later entry arr[k] as the partner of arr[i].', 'arr[i] may leave with any equal entry to its right.', 'k runs from i + 2 to j.', 'Only trying the first match can miss the best plan.', 'Choosing a split point in interval DP.'),
      N(16, 'Checks whether arr[k] equals arr[i].', 'Only equal ends can close one palindrome.', 'A plain value comparison.', 'Pairing unequal values would allow illegal moves.', 'Filtering split points by a matching condition.'),
      N(17, 'Keeps the better plan: clear the inside with arr[i] and arr[k] joining its last move, then clear the part after k.', 'The last palindrome removed inside, wrapped by two equal ends, is still a palindrome, so the ends are free.', 'f(i + 1, k - 1) plus f(k + 1, j).', 'Adding 1 for the ends overcounts the pairing.', 'The pairing transition of interval DP.'),
      N(20, 'Saves the answer for this range in memo.', 'Later calls for the same range will read it instead of searching again.', 'Writes best into memo[i][j].', 'Forgetting this line leaves the recursion exponential.', 'The store step of memoisation.'),
      N(21, 'Returns the fewest moves for this range.', 'All plans for arr[i] have been compared.', 'best holds the minimum.', 'Returning memo[i][j] is the same value.', 'Ending a memoised call.'),
      N(23, 'Solves the full range 0..n - 1.', 'The whole array is the range that must be emptied.', 'One call to f with the first and last index.', 'A loop that fills the table bottom-up avoids the call stack; see the optimal approach.', 'Starting a memoised recursion.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'Each of the n² ranges is solved once and loops over up to n partners; the table holds n² answers.' },
  },
  optimal: {
    name: 'Bottom-up interval table',
    idea: 'Fill dp[i][j] for every range, starting from the shortest ranges at the right end: i runs from n - 1 down to 0 and j from i up, so every range dp[i][j] reads (i + 1.., k + 1..) is already filled. Same transitions, no recursion.',
    watch: ['i', 'j', 'k', 'dp'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
  let i = 0;
  let j = 0;
  let k = 0;
  for (i = n - 1; i >= 0; i--) {
    for (j = i; j < n; j++) {
      dp[i][j] = 1 + dp[i + 1][j];
      if (j > i && arr[i] === arr[i + 1]) {
        dp[i][j] = Math.min(dp[i][j], 1 + dp[i + 2][j]);
      }
      for (k = i + 2; k <= j; k++) {
        if (arr[i] === arr[k]) {
          dp[i][j] = Math.min(dp[i][j], dp[i + 1][k - 1] + dp[k + 1][j]);
        }
      }
    }
  }
  return dp[0][n - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the length of the array in n.', 'The table size and the loops both need it.', 'Reads arr.length once.', 'Repeating arr.length works but reads worse.', 'Naming a size used several times.'),
      N(3, 'Makes dp, an (n + 1) × (n + 1) table of zeros.', 'The extra row and column let empty ranges (start past end) read as 0 without bounds checks.', 'Array.from builds separate rows of n + 1 zeros.', 'An n × n table would need guards for i + 1, i + 2 and k + 1 reaching n.', 'Padding a DP table so edge cases read a neutral value.'),
      N(4, 'Declares i, the start of the range, before the loops.', 'Declaring it once keeps it readable at every step.', 'Starts at 0; the loop sets its real value.', 'Declaring it inside the for header works the same.', 'Keeping loop variables visible to the tracer.'),
      N(5, 'Declares j, the end of the range, before the loops.', 'The range being filled is arr[i..j].', 'Starts at 0; the inner loop sets it.', 'Declaring it inside the loop header also works.', 'Keeping loop variables visible to the tracer.'),
      N(6, 'Declares k, the partner index, before the loops.', 'k picks which equal entry arr[i] pairs with.', 'Starts at 0; the innermost loop sets it.', 'Declaring it inside the loop header also works.', 'Keeping loop variables visible to the tracer.'),
      N(7, 'Moves the range start i from the right end to the left.', 'dp[i][j] reads rows below it (i + 1, i + 2, k + 1), which must already be done.', 'i counts down from n - 1 to 0.', 'Looping by range length instead works equally well.', 'Ordering an interval table so dependencies come first.'),
      N(8, 'Moves the range end j from i to the last index.', 'Every range that starts at i gets its answer.', 'j counts up from i.', 'j below i is an empty range, already 0.', 'Filling one row of an interval table.'),
      N(9, 'Starts with "delete arr[i] alone, then the rest".', 'That plan always works, so it is a safe first value.', 'One move plus dp[i + 1][j].', 'Starting at Infinity and testing this as a case adds a step.', 'The always-valid transition of the table.'),
      N(10, 'Checks for an equal right neighbour inside the range.', 'An adjacent equal pair is one palindrome.', 'j above i means the neighbour is in range; the values must match.', 'Without it, k = i + 1 would read dp[i + 1][i], which the loop below cannot express.', 'A special case for an adjacent pair.'),
      N(11, 'Keeps the better of the current value and "remove the pair at once".', 'Removing both entries in one move saves a move.', 'Math.min with 1 + dp[i + 2][j].', 'Skipping it overcounts on runs of equal neighbours.', 'Updating a cell with a cheaper transition.'),
      N(13, 'Tries each later entry arr[k] as the partner of arr[i].', 'arr[i] may join the last inside palindrome closed by any equal arr[k].', 'k runs from i + 2 to j.', 'Stopping at the first match can miss the best pairing.', 'Choosing a split point in interval DP.'),
      N(14, 'Checks whether arr[k] equals arr[i].', 'Only equal ends can wrap a palindrome.', 'A plain value comparison.', 'Removing this test would allow illegal moves.', 'Filtering split points by a matching condition.'),
      N(15, 'Keeps the better of the current value and "inside, then after k".', 'The two equal ends join the last move of the inside for free.', 'dp[i + 1][k - 1] plus dp[k + 1][j], both already in the table.', 'Adding 1 for the pair would overcount.', 'The pairing transition of interval DP.'),
      N(20, 'Returns the answer for the whole array.', 'dp[0][n - 1] is the range covering every entry.', 'Reads one cell of the table.', 'Taking the minimum of the table would mix in sub-ranges.', 'Reading the answer off an interval table.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'Two loops pick the n²/2 ranges and the inner loop tries up to n partners; the padded table holds (n + 1)² numbers.' },
  },
  teaching: {
    statement: 'You are given a row of numbers. In one move you may delete any block of neighbouring entries whose values read the same from left to right and right to left (a palindrome). After a deletion, the entries on both sides close the gap and become neighbours. Find the fewest moves that delete every entry.',
    inputFormat: 'arr: a list of whole numbers from 1 to 20, in row order.',
    outputFormat: 'One whole number: the smallest number of moves that empties the row.',
    intuition: 'Look at the first entry of a range. Either it is removed in a move of its own, or it leaves together with an equal entry later on. In that case, whatever palindrome is removed last between them can be stretched to include both ends, so the two equal ends cost no extra move.',
    bruteForce: 'Recurse on f(i, j) with the two choices for arr[i] and no memory: the same ranges are solved many times, giving exponential work.',
    optimal: 'Memoise or tabulate f(i, j) over the n(n + 1)/2 ranges, trying every partner k for arr[i]: O(n³) time and O(n²) memory.',
    edgeCases: ['A single entry → 1 move.', 'All entries different → one move per entry.', 'The whole row is already a palindrome → 1 move.', 'Two equal ends with junk in between, like 3 9 3 → still 1 move.'],
    mistakes: ['Adding a move for the matched ends (they ride on the inner last move).', 'Forgetting the adjacent-pair case, where the inside range is empty.', 'Only removing palindromes that already exist, without seeing that removals create new neighbours.'],
    hints: ['Focus on the first entry of the range. Which move removes it?', 'If arr[i] and arr[k] are removed in the same move, what must happen to everything strictly between them first?'],
    interview: 'Clarify that removed blocks must be contiguous at the time of removal and that the gap closes. Start from the plain recursion on arr[i], then memoise ranges; name it interval DP and state O(n³) / O(n²).',
  },
  examples: [
    { name: 'Ends wrap the middle', raw: { arr: '5, 2, 7, 2, 5' }, why: 'The whole row is a palindrome, so one move is enough.' },
    { name: 'Middle rides along', raw: { arr: '3, 6, 8, 6, 3, 9, 9' }, why: 'The best plan clears 3 6 8 6 3 in one move (8 rides along inside) and 9 9 in another: 2 moves.' },
    { name: 'Adjacent pairs', raw: { arr: '4, 4, 1, 1, 4' }, why: 'Exercises the neighbour case: remove 1 1, then 4 4 4 closes up into one palindrome: 2 moves.' },
    { name: 'Nothing matches', raw: { arr: '11, 12, 13' }, why: 'All different, so each entry needs its own move: 3.' },
    { name: 'One entry', raw: { arr: '6' }, why: 'The smallest row: one move.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.6 ? 3 : 20;
    return { arr: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
