import type { Parsed } from '../../../types.js';
import { N, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly lower: number;
  readonly upper: number;
}

type Out = number[][];

const LO = -60;
const HI = 60;
const SPAN = 40;

const header = solveNote(
  'returns, in order, the ranges [a, b] of whole numbers between lower and upper that are not in nums',
  'nums, lower and upper',
  'A plain function returning a fresh list of pairs.',
  'Finding gaps: free ticket numbers, unused ids, days with no record.',
);

export const missingRanges = problem<In, Out>({
  id: 'missing-ranges',
  title: 'Missing Ranges',
  source: restCredit(402, 'Missing Ranges', [tufPage('missing-ranges', 'Missing Ranges'), doocs(163, 'Missing Ranges'), leetcode('missing-ranges', 163, 'Missing Ranges')]),
  family: 'array',
  catalogueIds: ['t0402'],
  fields: [
    { name: 'nums', label: 'Numbers present', hint: 'Whole numbers in increasing order, all different, each between lower and upper. 0 to 10 of them (leave empty for none).' },
    { name: 'lower', label: 'Lower bound', hint: `A whole number from ${String(LO)} to ${String(HI)}.` },
    { name: 'upper', label: 'Upper bound', hint: `A whole number from lower to lower + ${String(SPAN)}, at most ${String(HI)}.` },
  ],
  limits: `0–10 numbers; ${String(LO)} ≤ lower ≤ upper ≤ ${String(HI)} with upper − lower ≤ ${String(SPAN)}. (The original allows 100 numbers and bounds from −10^9 to 10^9.)`,
  parse(raw): Parsed<In> {
    const lo = intValue(raw['lower'], 'lower', LO, HI);
    if (!lo.ok) return lo;
    const hi = intValue(raw['upper'], 'upper', LO, HI);
    if (!hi.ok) return hi;
    if (hi.input < lo.input) return err('upper', `upper (${String(hi.input)}) must not be below lower (${String(lo.input)}).`);
    if (hi.input - lo.input > SPAN) return err('upper', `upper − lower is ${String(hi.input - lo.input)}; keep it at most ${String(SPAN)} so every step stays readable.`);
    const a = intList(raw['nums'], 'nums', { min: 0, max: 10, lo: lo.input, hi: hi.input });
    if (!a.ok) return a;
    for (let k = 1; k < a.input.length; k++) {
      if ((a.input[k] ?? 0) <= (a.input[k - 1] ?? 0)) return err('nums', `The numbers must be increasing and all different; ${String(a.input[k])} comes after ${String(a.input[k - 1])}.`);
    }
    return { ok: true, input: { nums: a.input, lower: lo.input, upper: hi.input } };
  },
  oracle({ nums, lower, upper }) {
    const res: number[][] = [];
    for (let x = lower; x <= upper; x++) {
      if (nums.includes(x)) continue;
      const lastRange = res[res.length - 1];
      if (lastRange !== undefined && lastRange[1] === x - 1) lastRange[1] = x;
      else res.push([x, x]);
    }
    return res;
  },
  format: (o) => (o.length === 0 ? '[] (nothing is missing)' : o.map((r) => `[${String(r[0])}, ${String(r[1])}]`).join(' ')),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    const x = typeof v['x'] === 'number' ? v['x'] : typeof v['prev'] === 'number' ? v['prev'] + 1 : null;
    const settled = x === null ? [] : input.nums.flatMap((n, k) => (n < x ? [k] : []));
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Walk every number from lower to upper',
    idea: 'Put nums in a set, then visit every whole number from lower to upper. A missing number opens a range if none is open; a present number closes the open range just before it. The cost grows with upper − lower, which can be huge.',
    watch: ['present', 'x', 'start', 'out'],
    listing: `function solve({ nums, lower, upper }) {
  const present = new Set(nums);
  const out = [];
  let x = 0;
  let start = null;
  for (x = lower; x <= upper; x++) {
    if (!present.has(x) && start === null) {
      start = x;
    } else if (present.has(x) && start !== null) {
      out.push([start, x - 1]);
      start = null;
    }
  }
  if (start !== null) {
    out.push([start, upper]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Puts the given numbers in a set.', 'Each number from lower to upper will be looked up, and a set answers "is it there?" quickly.', 'new Set(nums) holds each value once.', 'nums.includes(x) would scan the list on every lookup.', 'Fast membership tests.'),
      N(3, 'Starts the answer list out empty.', 'Each finished gap is appended here as a pair.', 'An empty array literal.', 'Building strings like "a->b" is an older output style.', 'Collecting results in order.'),
      N(4, 'Declares x, the number being visited.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0; the for loop starts it at lower.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(5, 'Declares start, the first number of the gap now open, or null.', 'A gap is open from its first missing number until a present number closes it.', 'null means no gap is open.', 'A boolean flag plus a number would do the same with two names.', 'Tracking an open run in a scan.'),
      N(6, 'Visits every whole number from lower to upper.', 'Each one is either missing or present.', 'x grows by one from lower up to and including upper.', 'Jumping between the given numbers skips this work; that is the faster approach.', 'Scanning a whole range of values.'),
      N(7, 'Checks for a missing number while no gap is open.', 'That number is the first of a new gap.', 'The set lookup and the null test, joined by &&.', 'Checking only !present.has(x) would restart the gap at every missing number.', 'Opening a run of missing values in a scan.'),
      N(8, 'Opens a gap starting at x.', 'Every number from here until the next present one is missing.', 'start takes the value x.', 'Pushing [x, x] now and stretching it later also works.', 'Opening a run of missing values in a scan.'),
      N(9, 'Checks for a present number while a gap is open.', 'A present number ends the gap just before it.', 'The set lookup and the not-null test, joined by &&.', 'Closing on every present number would add empty gaps.', 'Closing a run of missing values in a scan.'),
      N(10, 'Records the gap from start to x − 1.', 'x itself is present, so the gap stops one before it.', 'Pushes the pair [start, x - 1].', 'Pushing [start, x] would wrongly include a present number.', 'Emitting a finished run.'),
      N(11, 'Marks that no gap is open any more.', 'The next missing number must open a fresh gap.', 'start goes back to null.', 'Leaving start set would merge two separate gaps.', 'Closing a run of missing values in a scan.'),
      N(14, 'Checks whether a gap is still open at the end.', 'A gap running up to upper is never closed inside the loop.', 'Tests start against null.', 'Visiting upper + 1 as a fake present number is another way.', 'Flushing the last run after a scan.'),
      N(15, 'Records the last gap, ending at upper.', 'Everything from start to upper is missing.', 'Pushes the pair [start, upper].', 'Forgetting this loses the final gap.', 'Flushing the last run.'),
      N(17, 'Returns the gaps in increasing order.', 'They were found from left to right.', 'out is already in order.', 'No sorting is needed.', 'The end of a range scan.'),
    ],
    complexity: { time: 'O(U + n)', space: 'O(n)', reason: 'U = upper − lower + 1 numbers are visited, each with an O(1) set lookup; building the set costs O(n) time and memory.' },
  },
  optimal: {
    name: 'Jump from one present number to the next',
    idea: 'Only the spaces between neighbouring present numbers can hold gaps. Treat lower − 1 and upper + 1 as present fences, then for each neighbouring pair (prev, cur) with a difference of at least 2, the gap is [prev + 1, cur − 1]. One step per given number.',
    watch: ['i', 'prev', 'cur', 'out'],
    listing: `function solve({ nums, lower, upper }) {
  const out = [];
  let prev = lower - 1;
  let i = 0;
  let cur = 0;
  for (i = 0; i <= nums.length; i++) {
    cur = i < nums.length ? nums[i] : upper + 1;
    if (cur - prev >= 2) {
      out.push([prev + 1, cur - 1]);
    }
    prev = cur;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list out empty.', 'Each gap between neighbouring present numbers is appended here.', 'An empty array literal.', 'Counting gaps first and allocating later is unnecessary.', 'Collecting results in order.'),
      N(3, 'Sets prev to lower − 1, a fence just below the range.', 'Then the gap before the first number (or the whole range) is found by the same rule as every other gap.', 'prev acts like a present number one below lower.', 'A special check before the loop for the first gap would repeat code.', 'Sentinel values that remove edge cases.'),
      N(4, 'Declares i, the index of the next present number.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0; the for loop resets it.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(5, 'Declares cur, the present number after prev.', 'Each gap lies between prev and cur.', 'A let set to 0, filled in on each pass.', 'Reading nums[i] directly would need the end case handled twice.', 'Naming the right end of a pair.'),
      N(6, 'Visits each present number, plus one extra pass for the upper fence.', 'The gap after the last number is found on the extra pass.', 'i runs from 0 up to and including nums.length.', 'Handling the last gap after the loop is the other common style.', 'A scan with one sentinel pass at the end.'),
      N(7, 'Takes the next present number, or upper + 1 on the extra pass.', 'upper + 1 is a fence just above the range, so a gap reaching upper is closed.', 'A conditional picks nums[i] while i is inside the list.', 'Pushing upper + 1 onto a copy of nums does the same.', 'Sentinel values that remove edge cases.'),
      N(8, 'Checks whether at least one number lies strictly between prev and cur.', 'Neighbours that differ by 1 leave no gap.', 'cur − prev ≥ 2 means prev + 1 ≤ cur − 1.', 'Testing cur > prev + 1 is the same condition.', 'Detecting a gap between sorted values.'),
      N(9, 'Records the gap [prev + 1, cur − 1].', 'Every number strictly between the two present numbers is missing.', 'Pushes a fresh pair; a single missing number gives equal ends.', 'Using [prev, cur] would include present numbers.', 'Emitting a gap found between two neighbours.'),
      N(11, 'Moves prev forward to cur.', 'The next gap starts after this present number.', 'A plain assignment.', 'Reading nums[i - 1] instead needs the first case handled separately.', 'Sliding a pair along a sorted list.'),
      N(13, 'Returns the gaps in increasing order.', 'They were found from left to right.', 'out is already in order.', 'No sorting is needed.', 'The end of a gap scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n given numbers plus one fence pass; besides the answer only prev, cur and i are kept.' },
  },
  teaching: {
    statement: 'You are given a range of whole numbers from lower to upper and a sorted list of different numbers inside that range. List, from smallest to largest, the shortest set of ranges [a, b] that together cover exactly the numbers of the range that are not in the list.',
    inputFormat: `nums: 0 to 10 different whole numbers in increasing order, each between lower and upper. lower, upper: whole numbers from ${String(LO)} to ${String(HI)} with lower ≤ upper and upper − lower ≤ ${String(SPAN)}.`,
    outputFormat: 'The missing ranges as [a, b] pairs in increasing order (a single missing number x is [x, x]), or [] when nothing is missing.',
    intuition: 'Gaps can only sit between two neighbouring present numbers. Put a fence at lower − 1 and another at upper + 1; then every gap is simply "the numbers strictly between two neighbours", whenever the neighbours differ by 2 or more.',
    bruteForce: 'Visit every number from lower to upper, opening a gap at a missing number and closing it at a present one: O(upper − lower) time, which is hopeless for bounds near ±10^9.',
    optimal: 'Walk the present numbers with fences at lower − 1 and upper + 1, emitting [prev + 1, cur − 1] when cur − prev ≥ 2: O(n) time, O(1) extra memory.',
    edgeCases: ['An empty list: the whole range [lower, upper] is missing.', 'Nothing missing: the answer is [].', 'A gap of one number x is written [x, x].', 'Gaps at the very start or end of the range must not be forgotten.', 'Negative bounds work the same way.'],
    mistakes: ['Forgetting the gap before the first number or after the last one.', 'Off-by-one ends: writing [prev, cur] instead of [prev + 1, cur − 1].', 'With huge bounds, computing lower − 1 or upper + 1 in a 32-bit integer can overflow; use a 64-bit type in such languages.'],
    hints: ['Where can a missing range possibly start and end, relative to the present numbers?', 'Can you add imaginary present numbers just outside the range so the first and last gaps need no special code?'],
    interview: 'Ask about the output form (pairs or "a->b" strings) and whether nums can be empty. Mention the range walk, then the O(n) neighbour walk with fences, and the overflow risk at ±10^9.',
  },
  examples: [
    { name: 'Gaps everywhere, negative start', raw: { nums: '-3, 0, 1, 7', lower: '-5', upper: '10' }, why: 'Gaps before the first number, between numbers and after the last: [-5, -4] [-2, -1] [2, 6] [8, 10].' },
    { name: 'Empty list', raw: { nums: '', lower: '4', upper: '9' }, why: 'With no numbers present, the whole range [4, 9] is missing.' },
    { name: 'Nothing missing', raw: { nums: '2, 3, 4', lower: '2', upper: '4' }, why: 'Every number of the range is present, so the answer is [].' },
    { name: 'One-number gap at the end', raw: { nums: '5', lower: '0', upper: '6' }, why: 'The gap after 5 is just the number 6, written [6, 6].' },
  ],
  generate(rand) {
    const lower = randInt(rand, LO, HI - 5);
    const upper = Math.min(HI, lower + randInt(rand, 0, rand() < 0.5 ? 8 : SPAN));
    const pool: number[] = [];
    for (let x = lower; x <= upper; x++) pool.push(x);
    const want = rand() < 0.15 ? 0 : randInt(rand, 1, Math.min(10, pool.length));
    const picked = new Set<number>();
    while (picked.size < want) picked.add(pool[randInt(rand, 0, pool.length - 1)] ?? lower);
    return { nums: [...picked].sort((a, b) => a - b).join(', '), lower: String(lower), upper: String(upper) };
  },
});
