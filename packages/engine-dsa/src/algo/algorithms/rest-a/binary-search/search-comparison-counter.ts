import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
  readonly queries: number[];
}

const header = solveNote(
  'returns, for every target, [index or -1, comparisons made by a left-to-right scan, comparisons made by binary search]',
  'arr (strictly increasing) and queries (the targets)',
  'A plain function; each target is searched on its own and the triples are collected in query order.',
  'Comparing search algorithms by the work they really do, not only by their big-O.',
);

const MAX_N = 10;
const MAX_Q = 4;
const LIM = 999;

function binCount(arr: number[], t: number, lo: number, hi: number): number {
  if (lo > hi) return 0;
  const m = lo + Math.floor((hi - lo) / 2);
  const x = arr[m] ?? 0;
  if (x === t) return 1;
  return 1 + (x < t ? binCount(arr, t, m + 1, hi) : binCount(arr, t, lo, m - 1));
}

function picture(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  const n = input.arr.length;
  const put = (k: string): void => {
    const x = v[k];
    if (typeof x === 'number' && x >= 0 && x < n) marks[k] = x;
  };
  put('i');
  put('low');
  put('high');
  put('mid');
  const lo = typeof v['low'] === 'number' ? v['low'] : 0;
  const hi = typeof v['high'] === 'number' ? v['high'] : -1;
  const found = typeof v['index'] === 'number' && v['index'] >= 0 ? [v['index']] : [];
  return arrayViz(input.arr, { marks, highlight: Object.values(marks), range: lo <= hi && hi < n ? [lo, hi] : null, settled: found });
}

export const searchComparisonCounter = problem<In, number[][]>({
  id: 'search-comparison-counter',
  title: 'Search comparison counter',
  source: restCredit(1471, 'Search comparison counter', [tufPage('search-comparison-counter', 'Search comparison counter')]),
  family: 'search-sort',
  catalogueIds: ['t1471'],
  fields: [
    { name: 'arr', label: 'Sorted array', hint: `0 to ${S(MAX_N)} strictly increasing whole numbers from -${S(LIM)} to ${S(LIM)}, separated by commas. Leave empty for an empty array.` },
    { name: 'queries', label: 'Targets', hint: `1 to ${S(MAX_Q)} whole numbers from -${S(LIM)} to ${S(LIM)}.` },
  ],
  limits: `Array of 0–${S(MAX_N)} strictly increasing values in -${S(LIM)}..${S(LIM)}; 1–${S(MAX_Q)} targets. The original allows arrays up to 100,000 values, up to 100,000 queries and values in -10^9..10^9.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 0, max: MAX_N, lo: -LIM, hi: LIM });
    if (!a.ok) return a;
    for (let k = 1; k < a.input.length; k++) {
      if ((a.input[k] ?? 0) <= (a.input[k - 1] ?? 0)) return err('arr', `The array must be strictly increasing, but ${S(a.input[k])} follows ${S(a.input[k - 1])}.`);
    }
    const q = intList(raw['queries'], 'queries', { min: 1, max: MAX_Q, lo: -LIM, hi: LIM });
    if (!q.ok) return q;
    return { ok: true, input: { arr: a.input, queries: q.input } };
  },
  oracle({ arr, queries }) {
    return queries.map((t): number[] => {
      const at = arr.indexOf(t);
      return [at, at === -1 ? arr.length : at + 1, binCount(arr, t, 0, arr.length - 1)];
    });
  },
  format: (o) => `[${o.map((p) => `[${p.join(', ')}]`).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Run both searches and count',
    idea: 'For each target, scan from the left counting every element looked at until a match or the end, then run binary search counting one comparison per loop pass. The scan alone costs up to n steps per target.',
    watch: ['target', 'i', 'index', 'seq', 'bin', 'low', 'high', 'mid', 'out'],
    listing: `function solve({ arr, queries }) {
  const out = [];
  let index = -1;
  let seq = 0;
  let bin = 0;
  let low = 0;
  let high = -1;
  let mid = -1;
  for (const target of queries) {
    index = -1;
    seq = 0;
    for (let i = 0; i < arr.length; i++) {
      seq++;
      if (arr[i] === target) {
        index = i;
        break;
      }
    }
    bin = 0;
    low = 0;
    high = arr.length - 1;
    while (low <= high) {
      bin++;
      mid = low + Math.floor((high - low) / 2);
      if (arr[mid] === target) {
        break;
      } else if (arr[mid] < target) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    out.push([index, seq, bin]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list of answer triples.', 'Each target adds one [index, scan count, binary count] triple.', 'An empty array that grows by one triple per target.', 'Printing each triple at once would not give the caller one value.', 'Answering a batch of independent queries.'),
      N(3, 'Declares index, where the target was found (-1 if not).', 'The scan reports the position, and -1 means absent.', 'Declared once outside the loop so it is visible at every step.', 'Declaring it inside the loop works too, but hides it before its line runs.', 'Holding a search result.'),
      N(4, 'Declares seq, the scan\'s comparison count.', 'The scan counts one comparison per element it looks at.', 'Starts at 0 and is reset for every target.', 'Computing it from index afterwards is the optimal idea, not the plain one.', 'Counting work as it happens.'),
      N(5, 'Declares bin, the binary search\'s comparison count.', 'Binary search counts one comparison per pass of its loop.', 'Starts at 0 and is reset for every target.', 'Counting each relational operator separately would break the stated rule.', 'Counting work as it happens.'),
      N(6, 'Declares low, the left end of the search range.', 'Binary search keeps the target, if present, between low and high.', 'Set to 0 before each search.', 'A half-open range [low, high) also works but changes the loop test.', 'Bounds of a binary search.'),
      N(7, 'Declares high, the right end of the search range.', 'The closed range [low, high] is the rule this problem counts with.', 'Set to the last index before each search.', 'Using arr.length here would need a < test instead of <=.', 'Bounds of a binary search.'),
      N(8, 'Declares mid, the index being looked at.', 'Each pass of binary search looks at the middle of the range.', 'Starts at -1 meaning "nothing looked at yet".', 'Declaring it inside the loop would hide it from the loop-top steps.', 'The probe of a binary search.'),
      N(9, 'Takes the next target.', 'Every target is searched independently.', 'A for-of loop over the targets in order.', 'An index loop would add a variable without any benefit.', 'Processing each query of a batch in turn.'),
      N(10, 'Resets index to "not found".', 'A previous target\'s position must not leak into this one.', 'Assigns -1 before the scan begins.', 'Leaving it would report an old index when the target is absent.', 'Resetting per-query state.'),
      N(11, 'Resets the scan counter.', 'Counts are per target, not cumulative.', 'Assigns 0 before the scan begins.', 'Accumulating across targets would answer a different question.', 'Resetting per-query state.'),
      N(12, 'Walks the array from index 0 upward.', 'Sequential search looks at elements in order from the left.', 'i runs from 0 to the last index unless a break stops it.', 'Stopping early when arr[i] > target is a smarter scan, but the rule forbids it.', 'A linear scan with an early exit on a match.'),
      N(13, 'Counts this element as one comparison.', 'Looking at an element against the target is one comparison, match or not.', 'Adds one to seq before testing.', 'Counting after the test would miss the matching comparison when it breaks.', 'Instrumenting a loop with a counter.'),
      N(14, 'Checks whether this element is the target.', 'A match ends the scan and gives the index.', 'Strict equality between arr[i] and target.', 'Using == would allow type coercion, which never helps with numbers.', 'The match test of a linear search.'),
      N(15, 'Records the matching index.', 'The array is strictly increasing, so the first match is the only one.', 'Assigns i to index.', 'Returning from the function here would skip binary search.', 'Remembering where a search succeeded.'),
      N(16, 'Stops the scan at the match.', 'The rule says the scan stops at a match.', 'break leaves the inner for loop at once.', 'A flag in the loop condition does the same with more code.', 'Early exit from a linear search.'),
      N(19, 'Resets the binary search counter.', 'This target\'s binary search starts with no comparisons.', 'Assigns 0 to bin.', 'Reusing the old value would add up counts over targets.', 'Resetting per-query state.'),
      N(20, 'Sets low to the first index.', 'At first the whole array may contain the target.', 'Assigns 0 to low.', 'Starting from the scan\'s result would not be binary search any more.', 'Initialising a binary search range.'),
      N(21, 'Sets high to the last index.', 'The closed range covers the whole array; for an empty array high is -1.', 'Assigns arr.length - 1 to high.', 'arr.length would be one past the end for this closed-range loop.', 'Initialising a binary search range.'),
      N(22, 'Loops while the range still holds at least one index.', 'An empty range (low > high) means the target is absent.', 'Checks low <= high before each pass.', 'low < high would skip the last remaining element.', 'The loop of a closed-range binary search.'),
      N(23, 'Counts one comparison for this pass.', 'Each pass compares one element with the target, counted once.', 'Adds one to bin at the top of the pass.', 'Counting equality and less-than separately would double-count.', 'Instrumenting a loop with a counter.'),
      N(24, 'Picks the middle index of the range.', 'Halving the range each pass is what makes the search fast.', 'low + floor((high - low) / 2) rounds down and cannot overflow.', '(low + high) / 2 can overflow in fixed-width languages.', 'Choosing the probe in a binary search.'),
      N(25, 'Checks whether the middle element is the target.', 'A match ends the search.', 'Strict equality of arr[mid] and target.', 'Checking less-than first works too; the count is the same.', 'The match test of a binary search.'),
      N(26, 'Stops binary search at the match.', 'There is nothing more to look for.', 'break leaves the while loop.', 'Setting low above high would also end it, less clearly.', 'Early exit from a binary search.'),
      N(27, 'Branch taken when the middle element is smaller than the target.', 'Then the target can only be to the right of mid.', 'Compares arr[mid] < target.', 'Testing greater-than first just swaps the two branches.', 'Choosing a half in a binary search.'),
      N(28, 'Moves low just past mid.', 'mid and everything left of it are too small.', 'Assigns mid + 1 to low.', 'low = mid could loop forever when low equals mid.', 'Discarding the left half.'),
      N(30, 'Moves high just before mid.', 'mid and everything right of it are too large.', 'Assigns mid - 1 to high.', 'high = mid could loop forever on a two-element range.', 'Discarding the right half.'),
      N(33, 'Stores this target\'s triple.', 'Both searches are done, so the three numbers are final.', 'Pushes [index, seq, bin] in that order.', 'Using the binary search\'s index would give the same index here.', 'Recording a finished query\'s answer.'),
      N(35, 'Returns all the triples.', 'Every target has been searched.', 'out holds the triples in query order.', 'Returning only counts would lose the found index.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q · n)', space: 'O(1)', reason: 'The scan looks at up to n elements for each of the q targets; binary search adds only O(log n) per target. Only a few counters are kept besides the output.' },
  },
  optimal: {
    name: 'Binary search, then derive the scan count',
    idea: 'The scan\'s count does not need the scan: it stops at the match, so it looked at index + 1 elements, or at all n when the target is absent. One binary search gives the index and its own count; the scan count follows from the index.',
    watch: ['target', 'index', 'seq', 'bin', 'low', 'high', 'mid', 'out'],
    listing: `function solve({ arr, queries }) {
  const out = [];
  let index = -1;
  let seq = 0;
  let bin = 0;
  let low = 0;
  let high = -1;
  let mid = -1;
  for (const target of queries) {
    index = -1;
    bin = 0;
    low = 0;
    high = arr.length - 1;
    while (low <= high) {
      bin++;
      mid = low + Math.floor((high - low) / 2);
      if (arr[mid] === target) {
        index = mid;
        break;
      } else if (arr[mid] < target) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    seq = index === -1 ? arr.length : index + 1;
    out.push([index, seq, bin]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list of answer triples.', 'Each target adds one [index, scan count, binary count] triple.', 'An empty array that grows by one triple per target.', 'Building the formatted text directly would mix two jobs.', 'Answering a batch of independent queries.'),
      N(3, 'Declares index, the found position or -1.', 'Binary search finds it, and the scan count is derived from it.', 'Declared once so it is visible at every step.', 'A separate found flag would duplicate what -1 already says.', 'Holding a search result.'),
      N(4, 'Declares seq, the scan\'s comparison count.', 'It is computed from index, without scanning.', 'Starts at 0 and is set once per target.', 'Running the scan would cost O(n) per target for the same number.', 'Holding a derived count.'),
      N(5, 'Declares bin, the binary search\'s comparison count.', 'This count really does need the search to be run.', 'Starts at 0 and is reset per target.', 'A formula with logarithms cannot tell where the search stops early.', 'Counting work as it happens.'),
      N(6, 'Declares low, the left end of the range.', 'The closed range [low, high] is the counted rule.', 'Set to 0 before each search.', 'A half-open range would change the counts, so it is not allowed here.', 'Bounds of a binary search.'),
      N(7, 'Declares high, the right end of the range.', 'It starts at the last index of the array.', 'Set to arr.length - 1 before each search.', 'Starting it at arr.length would need a different loop test.', 'Bounds of a binary search.'),
      N(8, 'Declares mid, the probe index.', 'Each pass looks at the middle of the range.', 'Starts at -1 meaning nothing looked at yet.', 'Declaring it in the loop would hide it at loop-top steps.', 'The probe of a binary search.'),
      N(9, 'Takes the next target.', 'Targets are answered independently.', 'A for-of loop over the targets.', 'An index loop adds noise for no gain.', 'Processing each query of a batch in turn.'),
      N(10, 'Resets index to "not found".', 'An old position must not leak into this target.', 'Assigns -1 to index before the search.', 'Forgetting this reports a stale index for an absent target.', 'Resetting per-query state.'),
      N(11, 'Resets the binary search counter.', 'Counts are per target.', 'Assigns 0 to bin.', 'Not resetting would add up counts over targets.', 'Resetting per-query state.'),
      N(12, 'Sets low to the first index.', 'The whole array is the starting range.', 'Assigns 0 to low.', 'No smaller range is safe before any comparison.', 'Initialising a binary search range.'),
      N(13, 'Sets high to the last index.', 'For an empty array this is -1, so the loop does not run.', 'Assigns arr.length - 1 to high.', 'A special case for empty arrays is not needed.', 'Initialising a binary search range.'),
      N(14, 'Loops while the range is not empty.', 'An empty range means the target is absent.', 'Checks low <= high.', 'low < high would skip the last candidate.', 'The loop of a closed-range binary search.'),
      N(15, 'Counts one comparison for this pass.', 'Each pass is one comparison by the rule.', 'Adds one to bin.', 'Counting each operator would double-count.', 'Instrumenting a loop with a counter.'),
      N(16, 'Picks the middle of the range, rounding down.', 'The rounding rule decides the count, so it must match the statement.', 'low + floor((high - low) / 2).', 'Rounding up would visit different elements and change bin.', 'Choosing the probe in a binary search.'),
      N(17, 'Checks for a match at mid.', 'A match ends the search and fixes index.', 'Strict equality.', 'Testing less-than first changes nothing in the count.', 'The match test of a binary search.'),
      N(18, 'Records the match position.', 'The scan count is derived from it below.', 'Assigns mid to index.', 'Running indexOf would be a second O(n) search.', 'Remembering where a search succeeded.'),
      N(19, 'Stops at the match.', 'Nothing more to look for.', 'break leaves the while loop.', 'Shrinking the range to empty would also end it, less clearly.', 'Early exit from a binary search.'),
      N(20, 'Branch taken when the middle element is too small.', 'The target can only be on the right.', 'Compares arr[mid] < target.', 'The greater-than test first is equivalent.', 'Choosing a half in a binary search.'),
      N(21, 'Moves low past mid.', 'mid and everything left of it are too small.', 'Assigns mid + 1.', 'low = mid can loop forever.', 'Discarding the left half.'),
      N(23, 'Moves high before mid.', 'mid and everything right of it are too large.', 'Assigns mid - 1.', 'high = mid can loop forever.', 'Discarding the right half.'),
      N(26, 'Derives the scan\'s count from the index.', 'The scan stops at the match after index + 1 looks, or looks at all n when absent.', 'A conditional expression on index === -1.', 'Running the scan gives the same number in O(n) time.', 'Replacing a simulation with a formula.'),
      N(27, 'Stores this target\'s triple.', 'All three numbers are final.', 'Pushes [index, seq, bin].', 'Changing the order would break the required output.', 'Recording a finished query\'s answer.'),
      N(29, 'Returns all the triples.', 'Every target has been answered.', 'out holds them in query order.', 'Returning a string would push formatting onto the solver.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q · log n)', space: 'O(1)', reason: 'Each of the q targets costs one binary search of about log2(n) passes; the scan count is one formula. Only a few numbers are kept besides the output.' },
  },
  teaching: {
    statement: 'You are given a strictly increasing array and some target values. For each target, report three numbers: the index where it sits (or -1), how many elements a plain left-to-right scan looks at before it stops (it stops only at a match or at the end), and how many passes a standard binary search makes (closed range [low, high], middle rounded down, one comparison counted per pass).',
    inputFormat: 'arr: strictly increasing whole numbers (may be empty). queries: one or more target values.',
    outputFormat: 'One triple [index or -1, scan comparisons, binary comparisons] per target, in query order.',
    intuition: 'The scan always stops at the match, so its count is fixed by where the target is: index + 1, or n if it is missing. Only the binary search count depends on the path the search takes, so that one must be simulated.',
    bruteForce: 'Run the scan and the binary search for every target, counting as you go: O(q · n) time.',
    optimal: 'Run only the binary search; derive the scan count from the index: O(q · log n) time, O(1) extra space.',
    edgeCases: ['Empty array → [-1, 0, 0] for every target.', 'Target smaller than every element → the scan still looks at all n, because it never stops early.', 'Target equal to the middle element → binary search needs just 1 comparison.', 'Target missing between two elements → binary search runs until the range is empty.'],
    mistakes: ['Stopping the scan when an element exceeds the target; the rule forbids it.', 'Counting two comparisons per binary search pass because the code tests == and <.', 'Rounding mid up, which visits other elements and changes the count.'],
    hints: ['When the scan finds the target at index k, how many elements did it look at?', 'Which of the two counts depends on the shape of the search path?'],
    interview: 'Say the counting rules back first (closed range, mid rounded down, one comparison per pass). Then point out the scan count is a formula of the index, so each query needs only O(log n).',
  },
  examples: [
    { name: 'Found near the end, and missing', raw: { arr: '-4, 0, 3, 8, 11, 15, 20', queries: '15, 1' }, why: '15 is found by both searches; 1 is missing, so the scan reaches the end and binary search empties its range.' },
    { name: 'Empty array', raw: { arr: '', queries: '6' }, why: 'No element is looked at: the answer is [-1, 0, 0].' },
    { name: 'One element', raw: { arr: '7', queries: '7, 2, 10' }, why: 'A hit, a target below and a target above the only element.' },
    { name: 'Ten elements', raw: { arr: '1, 4, 6, 9, 13, 17, 22, 30, 31, 40', queries: '1, 13, 41, 0' }, why: 'The first element is cheap for the scan but not for binary search; the middle one is the reverse.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_N);
    const pool = new Set<number>();
    while (pool.size < n) pool.add(randInt(rand, -50, 50));
    const arr = [...pool].sort((x, y) => x - y);
    const q = randInt(rand, 1, MAX_Q);
    const queries = Array.from({ length: q }, (): number => (arr.length > 0 && rand() < 0.5 ? arr[randInt(rand, 0, arr.length - 1)] ?? 0 : randInt(rand, -60, 60)));
    return { arr: arr.join(', '), queries: queries.join(', ') };
  },
});
