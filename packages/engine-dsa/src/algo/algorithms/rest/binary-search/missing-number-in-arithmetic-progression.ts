import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly arr: number[];
}

const BAD = 'arr must be an arithmetic progression (equal steps) with exactly one inner term taken out — not the first or the last.';

/** True when arr is a progression of arr.length + 1 terms with one inner term removed (or all equal). */
function validGap(arr: ReadonlyArray<number>): boolean {
  const n = arr.length;
  const first = arr[0];
  const last = arr[n - 1];
  if (first === undefined || last === undefined || (last - first) % n !== 0) return false;
  const d = (last - first) / n;
  if (d === 0) return arr.every((x) => x === first);
  let gap = -1;
  for (let i = 1; i < n; i++) {
    const shift = gap === -1 ? 0 : 1;
    if (arr[i] === first + (i + shift) * d) continue;
    if (gap === -1 && arr[i] === first + (i + 1) * d) gap = i;
    else return false;
  }
  return gap !== -1;
}

const header = solveNote(
  'returns the one term missing from the inside of an arithmetic progression',
  'arr',
  'A plain function keeps the idea visible; the step d is worked out from the two ends.',
  'Finding a dropped reading in an evenly spaced series: timestamps, meter readings, page numbers.',
);

export const missingNumberInArithmeticProgression = problem<In, number>({
  id: 'missing-number-in-arithmetic-progression',
  title: 'Missing Number In Arithmetic Progression',
  source: restCredit(441, 'Missing Number In Arithmetic Progression', [
    page('TakeUForward practice page: "Missing Number In Arithmetic Progression"', 'https://takeuforward.org/practice/dsa/missing-number-in-arithmetic-progression'),
    doocs(1228, 'Missing Number In Arithmetic Progression'),
    leetcode('missing-number-in-arithmetic-progression', 1228, 'Missing Number In Arithmetic Progression'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0441'],
  fields: [{ name: 'arr', label: 'Progression with a gap', hint: 'Whole numbers from 0 to 100000 with equal steps and one inner term left out. 3 to 10 of them.' }],
  limits: '3–10 numbers, each from 0 to 100,000, forming a valid progression with one inner term removed. (The original allows up to 1,000 numbers.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 3, max: 10, lo: 0, hi: 100000 });
    if (!a.ok) return a;
    if (!validGap(a.input)) return err('arr', BAD);
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const first = arr[0] ?? 0;
    const last = arr[arr.length - 1] ?? 0;
    const whole = ((first + last) * (arr.length + 1)) / 2;
    return whole - arr.reduce((t, x) => t + x, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.arr.length;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['lo'] === 'number' && v['lo'] < n) marks['lo'] = v['lo'];
    if (typeof v['hi'] === 'number' && v['hi'] < n) marks['hi'] = v['hi'];
    if (typeof v['mid'] === 'number' && v['mid'] < n) marks['mid'] = v['mid'];
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Walk until a term is off',
    idea: 'Work out the step d from the two ends (the full progression has n + 1 terms, so n steps). Then walk the list and return the expected value at the first position that does not hold it. O(n) time.',
    watch: ['n', 'd', 'i'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const d = (arr[n - 1] - arr[0]) / n;
  for (let i = 1; i < n; i++) {
    if (arr[i] !== arr[0] + i * d) {
      return arr[0] + i * d;
    }
  }
  return arr[0];
}`,
    notes: [
      header,
      N(2, 'Stores the list length, n.', 'The full progression had n + 1 terms, so there are n equal steps from first to last.', 'Reads arr.length, the number of terms given.', 'Reading arr.length every time works but is noisier.', 'Naming a size that is used several times.'),
      N(3, 'Computes the step d from the two ends.', 'First and last are never the missing term, so they span all n steps.', '(last - first) / n; the valid input makes it a whole number, possibly negative or 0.', 'Taking arr[1] - arr[0] fails when the gap sits right there.', 'Recovering a progression\'s step safely.'),
      N(4, 'Visits position i, from the second term on.', 'Position 0 always holds the first term.', 'i runs up to the last position.', 'Starting at 0 adds a check that always passes.', 'A linear scan for the first mismatch.'),
      N(5, 'Checks whether position i holds the expected term.', 'Before the gap every term is first + i·d; the first mismatch marks the gap.', 'Compares arr[i] with arr[0] + i * d.', 'Comparing neighbours\' differences with d also works.', 'Comparing data with a formula.'),
      N(6, 'Returns the expected term at i: the missing one.', 'Position i should have held it, so that is the term that was taken out.', 'Computes arr[0] + i * d, the expected i-th term.', 'Returning arr[i] - d gives the same value.', 'Reporting the first deviation.'),
      N(9, 'Returns the first term when nothing was off.', 'Only a step of 0 lets every position match; then all terms, including the missing one, are equal.', 'Returns arr[0] itself (the zero-step case).', 'Throwing an error would reject a valid all-equal input.', 'Handling the constant-progression case.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most one pass over the n positions; only n, d and an index are stored.' },
  },
  optimal: {
    name: 'Binary search for the first shifted position',
    idea: 'Positions before the gap hold first + i·d; every position after it holds the term one step further. That splits the positions into "matches" then "shifted", so a binary search finds the first shifted position in O(log n), and the missing term is first + that·d.',
    watch: ['n', 'd', 'lo', 'hi', 'mid'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const d = (arr[n - 1] - arr[0]) / n;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] === arr[0] + mid * d) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return arr[0] + lo * d;
}`,
    notes: [
      header,
      N(2, 'Stores the list length, n.', 'The full progression had n + 1 terms.', 'Reads arr.length, the number of terms given.', 'Reading arr.length inline works too.', 'Naming a size used several times.'),
      N(3, 'Computes the step d from the two ends.', 'The ends are never missing, so they span all n steps.', '(last - first) / n, a whole number for valid input.', 'arr[1] - arr[0] breaks when the gap is at position 1.', 'Recovering a progression\'s step safely.'),
      N(4, 'Sets lo to the first position.', 'The gap could be right after the first term.', 'lo is the left end of the range in play.', 'Starting at 1 also works since position 0 always matches.', 'The lower bound of a first-mismatch search.'),
      N(5, 'Sets hi to the last position.', 'The last term is always shifted (unless d = 0), so the answer is at most n - 1.', 'hi = n - 1, inclusive.', 'hi = n would allow an index with no term.', 'The upper bound of a first-mismatch search.'),
      N(6, 'Searches while more than one position is in play.', 'When lo meets hi, it is the first shifted position.', 'Each pass halves the range.', 'A linear walk is the brute force.', 'A lower-bound binary search.'),
      N(7, 'Probes the middle position, mid.', 'Whether mid matches tells which side the gap is on.', 'Floor of the average of lo and hi.', 'Rounding up could loop forever with hi = mid.', 'Choosing the probe.'),
      N(8, 'Checks whether position mid holds its expected term.', 'A match means the gap is after mid; a mismatch means it is at mid or before.', 'Compares arr[mid] with arr[0] + mid * d.', 'Comparing arr[mid + 1] - arr[mid] with d tests only one step and misses gaps elsewhere.', 'The test of a binary search on a yes/no split.'),
      N(9, 'Moves lo past mid.', 'Every position up to mid still matches.', 'lo jumps to mid + 1, dropping the left half.', 'lo = mid could loop forever.', 'Shrinking from the left.'),
      N(11, 'Moves hi down to mid.', 'mid is already shifted, so the first shifted position is mid or earlier.', 'hi = mid keeps mid in play.', 'hi = mid - 1 could skip the answer.', 'Shrinking from the right.'),
      N(14, 'Returns the term that belongs at position lo.', 'lo is the first shifted position, so the missing term is the one it should have held; with d = 0 this is simply the common value.', 'arr[0] + lo * d.', 'Returning arr[lo] - d gives the same value except when d = 0.', 'Turning a found position into the answer.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'About log n probes, each one comparison; only a few numbers are stored.' },
  },
  teaching: {
    statement: 'A list of numbers once formed an arithmetic progression: every neighbour differed by the same step. Then exactly one term was removed, never the first and never the last. Given what is left, return the removed term.',
    inputFormat: 'arr: at least three whole numbers, the progression with one inner term removed. The step may be positive, negative or zero.',
    outputFormat: 'One whole number: the term that was removed from the progression.',
    intuition: 'The ends survive, so the step is (last - first) / n. Every position before the gap holds first + i·d and every position after holds one step more. That clean split into "on track" then "shifted" is a binary search target.',
    bruteForce: 'Walk the list and return the expected value at the first position that does not match: O(n) time, O(1) memory. (The sum formula (first + last)(n + 1)/2 minus the list\'s sum also gives O(n).)',
    optimal: 'Binary search for the first position whose value is not first + i·d; the missing term is first + that position · d: O(log n) time, O(1) memory.',
    edgeCases: ['Step 0 (all terms equal) → the missing term equals every term.', 'A falling progression (negative step) works the same way.', 'The gap right after the first term → arr[1] - arr[0] is twice the step, so never take the step from the first pair.', 'The gap just before the last term.'],
    mistakes: ['Taking the step from the first two terms.', 'Dividing by n - 1 instead of n (the full progression had n + 1 terms).', 'Returning arr[lo] - d, which is wrong when the step is 0.'],
    hints: ['Which two terms are guaranteed to still be there, and how many steps apart are they?', 'Before the gap, what value should position i hold? After the gap?'],
    interview: 'State that the step comes from the ends, mention the O(n) walk or sum formula, then the O(log n) search for the first shifted position. Call out the zero-step case.',
  },
  examples: [
    { name: 'Rising progression', raw: { arr: '3, 7, 15, 19, 23' }, why: 'Step 4, 11 is missing in the middle; the search probes both sides of the gap.' },
    { name: 'Falling progression', raw: { arr: '50, 40, 20, 10' }, why: 'A negative step (-10) with 30 removed.' },
    { name: 'All equal', raw: { arr: '6, 6, 6' }, why: 'Step 0: every position matches and the missing term is 6.' },
    { name: 'Gap right after the first term', raw: { arr: '1, 5, 7, 9' }, why: 'The first pair differs by 4, but the real step is 2 and 3 is missing.' },
  ],
  generate(rand) {
    const len = randInt(rand, 4, 11);
    const d = rand() < 0.1 ? 0 : randInt(rand, -15, 15);
    const lowStart = d < 0 ? -d * (len - 1) : 0;
    const a0 = lowStart + randInt(rand, 0, 200);
    const full = Array.from({ length: len }, (_, i) => a0 + i * d);
    const cut = randInt(rand, 1, len - 2);
    return { arr: full.filter((_, i) => i !== cut).join(', ') };
  },
});
