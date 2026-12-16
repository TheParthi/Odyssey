import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

type Ops = number[][];

const header = solveNote(
  'returns the shortest list of merge operations that leaves the single value 0, choosing the earliest operations when several lists are equally short',
  'nums',
  'A plain function returning a list of [l, r] pairs; no class is needed.',
  'Constructive problems where any valid sequence of moves is accepted but one has to be produced.',
);

/** Applies one operation (1-based, inclusive) to a copy of the array. */
function applyOp(arr: ReadonlyArray<number>, l: number, r: number): number[] {
  const seg = new Set(arr.slice(l - 1, r));
  let m = 0;
  while (seg.has(m)) m++;
  return [...arr.slice(0, l - 1), m, ...arr.slice(r)];
}

function lexLess(x: Ops, y: Ops): boolean {
  for (let k = 0; k < x.length; k++) {
    const a = x[k] ?? [];
    const b = y[k] ?? [];
    if ((a[0] ?? 0) !== (b[0] ?? 0)) return (a[0] ?? 0) < (b[0] ?? 0);
    if ((a[1] ?? 0) !== (b[1] ?? 0)) return (a[1] ?? 0) < (b[1] ?? 0);
  }
  return false;
}

export const finalMexToZero = problem<In, Ops>({
  id: 'final-mex-to-zero',
  title: 'Final MEX to Zero',
  source: restCredit(1166, 'Final MEX to Zero', [page('TakeUForward practice page: "Final MEX to Zero"', 'https://takeuforward.org/practice/dsa/final-mex-to-zero')]),
  family: 'greedy',
  catalogueIds: ['t1166'],
  fields: [{ name: 'nums', label: 'Array', hint: '4 to 8 whole numbers, each from 0 up to the array length, separated by commas.' }],
  limits: '4–8 numbers, each from 0 to n (the array length). (The original allows n up to 5000.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 4, max: 8, lo: 0, hi: 8 });
    if (!a.ok) return a;
    const n = a.input.length;
    const big = a.input.find((x) => x > n);
    if (big !== undefined) return err('nums', `${S(big)} is larger than the array length ${S(n)}.`);
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let level: { arr: number[]; ops: Ops }[] = [{ arr: [...nums], ops: [] }];
    for (;;) {
      const next: { arr: number[]; ops: Ops }[] = [];
      for (const st of level) {
        const len = st.arr.length;
        for (let l = 1; l <= len; l++) {
          for (let r = l + 1; r <= len; r++) next.push({ arr: applyOp(st.arr, l, r), ops: [...st.ops, [l, r]] });
        }
      }
      const wins = next.filter((st) => st.arr.length === 1 && st.arr[0] === 0);
      if (wins.length > 0) {
        let best = wins[0]?.ops ?? [];
        for (const w of wins) if (lexLess(w.ops, best)) best = w.ops;
        return best;
      }
      level = next.filter((st) => st.arr.length > 1);
    }
  },
  format: (o) => `[${o.map((p) => `[${p.join(', ')}]`).join(', ')}]`,
  pic(v, input) {
    const arr = Array.isArray(v['arr']) ? (v['arr'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    if (typeof v['l'] === 'number' && v['l'] - 1 < arr.length) marks['l'] = v['l'] - 1;
    if (typeof v['r'] === 'number' && v['r'] - 1 < arr.length) marks['r'] = v['r'] - 1;
    if (typeof v['first'] === 'number' && v['first'] > 0) marks['first 0'] = v['first'] - 1;
    if (typeof v['last'] === 'number' && v['last'] > 0) marks['last 0'] = v['last'] - 1;
    const range = typeof v['l'] === 'number' && typeof v['r'] === 'number' && v['r'] - 1 < arr.length ? ([v['l'] - 1, v['r'] - 1] as [number, number]) : null;
    return arrayViz(arr, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Search move lists, shortest first',
    idea: 'Try every list of 1 operation, then every list of 2, then 3, always taking [l, r] in increasing order and simulating each merge. The first list that leaves [0] is the shortest, and the earliest among equally short ones.',
    watch: ['depth', 'ops', 'arr', 'left', 'l', 'r', 'm', 'v', 'next', 'rest'],
    listing: `function solve({ nums }) {
  let depth = 1;
  let ops = search(nums, depth);
  while (ops === null) {
    depth++;
    ops = search(nums, depth);
  }
  return ops;
}
function search(arr, left) {
  if (left === 1) {
    return arr.includes(0) ? null : [[1, arr.length]];
  }
  for (let l = 1; l < arr.length; l++) {
    for (let r = l + 1; r <= arr.length; r++) {
      const m = arr.length - (r - l);
      if (m < 2) {
        continue;
      }
      let v = 0;
      while (arr.slice(l - 1, r).includes(v)) {
        v++;
      }
      const next = [...arr.slice(0, l - 1), v, ...arr.slice(r)];
      const rest = search(next, left - 1);
      if (rest !== null) {
        return [[l, r], ...rest];
      }
    }
  }
  return null;
}`,
    notes: [
      header,
      N(2, 'Starts by allowing exactly one operation.', 'Searching short lists first means the first success is a shortest one.', 'depth is the number of operations the search must use.', 'A breadth-first queue of arrays finds the same shortest length with more memory.', 'Iterative deepening: retry with a bigger budget.'),
      N(3, 'Searches for a list of exactly depth operations.', 'search returns the earliest working list, or null if none exists.', 'Calls the helper on the original array.', 'Searching all lengths at once would not tell which is shortest.', 'One round of iterative deepening.'),
      N(4, 'Repeats while no list of the current length works.', 'A longer list may still succeed; one of length 3 always does when n ≥ 4.', 'Checks the last search result for null.', 'A fixed upper bound of 3 would hide that the search, not a formula, finds it.', 'Growing a search budget until it succeeds.'),
      N(5, 'Allows one more operation.', 'Every shorter length has failed.', 'depth grows by one.', 'Doubling the budget would skip the shortest answer.', 'Iterative deepening.'),
      N(6, 'Searches again with the larger budget.', 'The new length might now succeed.', 'Same call with the new depth.', 'Reusing partial results needs memory the plain retry avoids.', 'One round of iterative deepening.'),
      N(8, 'Returns the list of operations found.', 'It is the shortest working list, and the earliest among those.', 'ops holds [l, r] pairs, 1-based.', 'Returning only its length would answer a different question.', 'The end of an iterative-deepening search.'),
      N(10, 'Declares search, which must use exactly left more operations on arr.', 'The same question repeats on smaller arrays, so it is recursive.', 'arr is the current array; left counts the operations still to make.', 'An explicit stack of states does the same without recursion.', 'Depth-first search over sequences of moves.'),
      N(11, 'Checks whether only one operation is left.', 'The last operation must take the whole array down to one value.', 'Compares left with 1.', 'Letting the loop handle it would try segments that leave two or more values.', 'The base case of the search.'),
      N(12, 'Succeeds with [1, length] exactly when the array has no 0.', 'The MEX of an array without 0 is 0; with a 0 it is at least 1.', 'includes(0) tests for a zero.', 'Computing the full MEX also works but only "is it 0" matters.', 'Checking the final move.'),
      N(14, 'Tries every left end l, smallest first.', 'Small l first means the earliest list is found first.', 'l runs from 1 to length − 1 (a segment needs two values).', 'Any other order would find a valid list but not the earliest one.', 'Enumerating moves in a fixed order.'),
      N(15, 'Tries every right end r after l, smallest first.', 'Each [l, r] of length at least 2 is a legal operation.', 'r runs from l + 1 to the length.', 'Starting r at l would allow one-value segments, which are not allowed.', 'Enumerating segments.'),
      N(16, 'Works out the array length after this operation.', 'The segment of r − l + 1 values becomes one value.', 'length − (r − l).', 'Building the new array first and measuring it wastes work when it is too short.', 'Checking a move before making it.'),
      N(17, 'Checks whether the operation would leave fewer than two values.', 'More operations are still to come, and each needs at least two values.', 'm < 2 means only one value would remain.', 'Allowing it would end the process early with left still above 1.', 'Pruning moves that break the budget.'),
      N(18, 'Skips this segment.', 'It cannot be part of a list of exactly left operations.', 'continue moves to the next r.', 'An if around the rest of the body works the same.', 'Pruning in a search.'),
      N(20, 'Starts the MEX candidate v at 0.', 'The MEX is the smallest non-negative value missing from the segment.', 'v counts up from 0.', 'A boolean array of seen values finds it in one pass.', 'Computing a MEX by counting up.'),
      N(21, 'Repeats while v appears in the segment.', 'Every present value cannot be the MEX.', 'slice takes the segment l..r (1-based); includes tests for v.', 'Building a Set once avoids rescanning, at the cost of extra memory.', 'Computing a MEX by counting up.'),
      N(22, 'Moves v up by one.', 'v was present, so try the next value.', 'v grows by one, the next candidate.', 'Sorting the segment and scanning is another way.', 'Computing a MEX by counting up.'),
      N(24, 'Builds the array after replacing the segment with its MEX.', 'The rest of the search works on this smaller array.', 'Left part, then v, then the right part, via spread.', 'Changing arr in place would need undoing after the recursive call.', 'Applying a move to a copy.'),
      N(25, 'Searches for the remaining left − 1 operations.', 'This move only helps if the rest can finish the job.', 'A recursive call on the new array.', 'Memoising on the array could skip repeats but costs memory.', 'Depth-first search over move sequences.'),
      N(26, 'Checks whether the rest succeeded.', 'Then this move begins the earliest working list.', 'Compares with null.', 'Collecting every working list and sorting is the slower alternative.', 'Stopping at the first success.'),
      N(27, 'Returns this move followed by the rest.', 'Moves are tried in increasing order, so this list is the earliest.', 'Builds [[l, r], ...rest].', 'Returning just true would lose the list.', 'Building the answer on the way back up.'),
      N(31, 'Returns null: no list of left operations works from arr.', 'Every segment was tried.', 'null tells the caller to try something else.', 'Throwing an error would make failure handling clumsy.', 'Reporting a dead end in a search.'),
    ],
    complexity: { time: 'O(n^7)', space: 'O(n²)', reason: 'Up to three levels of O(n²) segments, each simulated in O(n) time with an O(n) MEX scan; the recursion keeps three arrays of n values.' },
  },
  optimal: {
    name: 'Decide from where the zeros are',
    idea: 'An array with no 0 has MEX 0, so one move suffices. Otherwise first wipe out every 0 with a segment that contains them all (its MEX is then positive), then merge the rest. That takes two moves unless zeros sit at both ends, which forces a third.',
    watch: ['n', 'first', 'last', 'r'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const first = nums.indexOf(0) + 1;
  const last = nums.lastIndexOf(0) + 1;
  if (first === 0) {
    return [[1, n]];
  }
  if (last < n) {
    const r = Math.max(last, 2);
    return [[1, r], [1, n - r + 1]];
  }
  if (first > 1) {
    return [[2, n], [1, 2]];
  }
  return [[1, 2], [2, n - 1], [1, 2]];
}`,
    notes: [
      header,
      N(2, 'Stores the array length, n.', 'The operations are written with 1-based positions up to n.', 'nums.length read once.', 'Reading nums.length each time works the same.', 'Naming a size used several times.'),
      N(3, 'Finds the 1-based position of the first 0 (0 if there is none).', 'Where the zeros are decides how many moves are needed.', 'indexOf gives −1 when absent, so + 1 turns that into 0.', 'A manual scan works the same.', 'Locating special values.'),
      N(4, 'Finds the 1-based position of the last 0.', 'A segment covering every 0 must reach at least this far.', 'lastIndexOf scans from the right.', 'Tracking it in the same scan as first saves a pass.', 'Locating special values.'),
      N(5, 'Checks whether the array has no 0 at all.', 'Then the MEX of the whole array is already 0.', 'first is 0 only when indexOf found nothing.', 'Computing the full MEX is unnecessary.', 'The easy case of a constructive problem.'),
      N(6, 'Returns one move: the whole array.', 'Merging everything gives MEX 0 at once, and nothing is shorter.', 'A single pair [1, n].', 'Any longer list would also work but is not the shortest.', 'Finishing in one move.'),
      N(8, 'Checks whether the last value is not a 0.', 'Then a segment starting at 1 can cover every 0 without being the whole array.', 'Compares last with n, the final position.', 'Covering from the right instead would give a later first move.', 'Picking the earliest two-move answer.'),
      N(9, 'Ends the first segment at the last 0, but at least at 2.', 'It must contain every 0 and hold at least two values.', 'Math.max(last, 2) picks the larger end.', 'Ending it further right also works but is a later move.', 'Choosing the smallest valid segment.'),
      N(10, 'Returns [1, r] then the whole shortened array.', 'The first move turns all zeros into one positive value; the array then has no 0, so its MEX is 0.', 'After the first move n − r + 1 values remain.', 'Three moves would also work but are not the shortest.', 'Writing out a two-move plan.'),
      N(12, 'Checks whether the first value is not a 0 (zeros reach the end).', 'Then [2, n] covers every 0 and leaves the first value.', 'Compares first with 1, the front position.', 'Starting at 1 would be the whole array, which contains a 0 and gives a positive MEX.', 'The mirrored two-move case.'),
      N(13, 'Returns [2, n] then [1, 2].', 'The first move leaves two positive values; their MEX is 0.', 'Fixed pairs; the array becomes length 2.', 'There is no two-move answer starting at 1 here.', 'Writing out a two-move plan.'),
      N(15, 'Returns three moves for zeros at both ends.', 'No single segment can cover both end zeros without being the whole array, so two moves are impossible; [1, 2] then [2, n − 1] remove them, then [1, 2] finishes.', 'n ≥ 4 makes [2, n − 1] at least two values long.', 'Other three-move lists work too; this one is the earliest.', 'The hardest case of a constructive problem.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two scans find the first and last 0; the answer has at most three pairs.' },
  },
  teaching: {
    statement: 'You have an array of at least four non-negative whole numbers. One operation picks a stretch of two or more neighbouring values (positions l to r, 1-based, in the current array) and replaces it with its MEX, the smallest non-negative whole number missing from it. Keep operating until one value is left; it must be 0. Many move lists work; return the shortest, and among equally short ones the one whose first differing move has the smaller l (then the smaller r).',
    inputFormat: 'nums: 4 or more whole numbers, each between 0 and the array length.',
    outputFormat: 'A list of [l, r] pairs, applied in order, each referring to the array as it is after the moves before it.',
    intuition: 'Zeros are the only obstacle: a stretch without a 0 has MEX 0, a stretch with a 0 has a positive MEX. So turn all zeros into one positive value with one move, and finish with the whole array. That fails only when zeros sit at both ends.',
    bruteForce: 'Iterative deepening: try every list of 1, then 2, then 3 moves, in increasing order, simulating each. It always finds an answer by depth 3, but the number of lists grows like n^6.',
    optimal: 'Look at the first and last 0. No zero → [[1, n]]. Last value not 0 → [[1, max(last, 2)], [1, n − r + 1]]. First value not 0 → [[2, n], [1, 2]]. Zeros at both ends → [[1, 2], [2, n − 1], [1, 2]]. O(n) time.',
    edgeCases: ['No zeros at all → a single move on the whole array.', 'Zeros at both ends → no two-move answer exists; three moves are needed.', 'A single zero in the middle → cover from position 1 to it, then merge the rest.', 'All values zero → the both-ends case.'],
    mistakes: ['Using 0-based positions when the moves are 1-based.', 'Forgetting that positions shift after each move, so later moves refer to the shorter array.', 'Merging a stretch without a 0 too early, which creates a new 0.'],
    hints: ['When is the MEX of a stretch 0, and when is it positive?', 'If one move could remove every 0 without using the whole array, what would the last move be?'],
    interview: 'Say that the task is constructive: any valid list is accepted, so think about what makes the final MEX 0 (no zeros left). The case split on the first and last zero is O(n). Mention that the brute-force search proves the three-move case is really needed.',
  },
  examples: [
    { name: 'No zero anywhere', raw: { nums: '3, 1, 4, 2' }, why: 'The whole array has MEX 0, so one move is enough.' },
    { name: 'Zero in the middle', raw: { nums: '2, 5, 0, 1, 3' }, why: 'Cover positions 1 to 3 (MEX 3), then merge the three positive values left: two moves.' },
    { name: 'Zero at the end only', raw: { nums: '1, 2, 0, 0' }, why: 'Position 1 is not zero, so [2, 4] wipes the zeros and [1, 2] finishes.' },
    { name: 'Zeros at both ends', raw: { nums: '0, 2, 1, 0' }, why: 'No single stretch covers both zeros without being the whole array, so three moves are needed.' },
    { name: 'Zero right at the front', raw: { nums: '0, 3, 3, 1, 4' }, why: 'The covering stretch must still hold two values, so the first move is [1, 2], not [1, 1].' },
  ],
  generate(rand) {
    const n = randInt(rand, 4, rand() < 0.6 ? 5 : 8);
    const zeroRate = rand();
    const nums: number[] = Array.from({ length: n }, (): number => (rand() < zeroRate * 0.5 ? 0 : randInt(rand, 0, n)));
    return { nums: nums.join(', ') };
  },
});
