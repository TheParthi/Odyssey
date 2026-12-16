import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly ribbons: number[];
  readonly k: number;
}

const MAX_N = 8;
const MAX_LEN = 30;
const MAX_K = 40;

const header = solveNote(
  'returns the longest whole length x such that the ribbons can be cut into at least k pieces of length x, or 0',
  'ribbons and k',
  'A plain function fits: a list of lengths and a count go in, one length comes out.',
  'Cutting stock (cable, pipe, cloth) into as-long-as-possible equal pieces for a fixed number of uses.',
);

/** The candidate piece lengths 0..longest; the cell index is the length. */
function picture(v: Vars, input: In): Viz {
  const longest = Math.max(...input.ribbons);
  const lengths = Array.from({ length: longest + 1 }, (_, x) => x);
  const marks: Record<string, number> = {};
  for (const key of ['x', 'lo', 'mid', 'hi']) {
    const at = v[key];
    if (typeof at === 'number' && at >= 0 && at <= longest) marks[key] = at;
  }
  const lo = v['lo'];
  const hi = v['hi'];
  const range: readonly [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi ? [lo, hi] : null;
  return arrayViz(lengths, { marks, highlight: Object.values(marks), range });
}

export const cuttingRibbons = problem<In, number>({
  id: 'cutting-ribbons',
  title: 'Cutting Ribbons',
  source: restCredit(428, 'Cutting Ribbons', [
    tufPage('cutting-ribbons', 'Cutting Ribbons'),
    doocs(1891, 'Cutting Ribbons'),
    leetcode('cutting-ribbons', 1891, 'Cutting Ribbons'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0428'],
  fields: [
    { name: 'ribbons', label: 'Ribbon lengths', hint: '1 to 8 whole numbers from 1 to 30, separated by commas.' },
    { name: 'k', label: 'Pieces needed k', hint: 'A whole number from 1 to 40.' },
  ],
  limits: '1–8 ribbons, each 1–30 long; k from 1 to 40. (The original allows 100,000 ribbons up to 100,000 long and k up to 10⁹; the picture shows every candidate length, so lengths stay small here.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['ribbons'], 'ribbons', { min: 1, max: MAX_N, lo: 1, hi: MAX_LEN });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    return { ok: true, input: { ribbons: a.input, k: k.input } };
  },
  oracle({ ribbons, k }) {
    const longest = Math.max(...ribbons);
    const fits = Array.from({ length: longest }, (_, d) => d + 1).filter((x) => ribbons.reduce((t, r) => t + Math.floor(r / x), 0) >= k);
    return fits.length === 0 ? 0 : Math.max(...fits);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every length from the longest down',
    idea: 'Try piece lengths from the longest ribbon down to 1. For each, count how many whole pieces all ribbons give together; the first length that reaches k is the answer, and if none does the answer is 0. Clear, but it may try every length up to 100,000, each costing a pass over all ribbons.',
    watch: ['longest', 'x', 'r', 'pieces'],
    listing: `function solve({ ribbons, k }) {
  const longest = Math.max(...ribbons);
  for (let x = longest; x >= 1; x--) {
    let pieces = 0;
    for (const r of ribbons) {
      pieces += Math.floor(r / x);
    }
    if (pieces >= k) {
      return x;
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Finds the longest ribbon, longest.', 'No piece can be longer than the longest ribbon, so the search starts there.', 'Math.max over the spread list.', 'Starting at the original limit 100,000 also works but tries far more lengths.', 'Bounding a search space by the input.'),
      N(3, 'Tries each piece length x, from longest down to 1.', 'Going downwards, the first length that works is the longest one, so the search can stop there.', 'x falls by one each pass.', 'Going upwards would need to try every length and remember the last that worked.', 'Searching downwards for the largest value that passes.'),
      N(4, 'Starts the piece count for this length at 0.', 'Each length is judged on its own total.', 'It grows ribbon by ribbon below.', 'Resetting is essential; carrying the old total would overcount.', 'Starting a fresh tally per candidate.'),
      N(5, 'Visits each ribbon r.', 'Every ribbon can contribute pieces of length x.', 'for … of walks the list values.', 'An index loop reads the same values.', 'Summing a quantity over a list.'),
      N(6, 'Adds the whole pieces of length x that ribbon r gives.', 'Leftover bits shorter than x are wasted; ribbons cannot be glued.', 'Math.floor(r / x) drops the leftover.', 'Repeated subtraction counts the same pieces slowly.', 'Counting how many times a size fits.'),
      N(8, 'Checks whether this length gives at least k pieces.', 'k or more pieces is enough; extra pieces can be thrown away.', 'Compares the total with k.', 'Requiring exactly k pieces would be a different, harder question.', 'The feasibility test of a search for a best value.'),
      N(9, 'Returns x, the longest length that works.', 'Every longer length was tried first and failed.', 'The loop stops at the first success.', 'Recording x and breaking out does the same.', 'Stopping at the first success of an ordered search.'),
      N(12, 'Returns 0: no length gives k pieces.', 'Even length 1 gives fewer than k pieces, so nothing works.', 'Length 1 gives the total length of all ribbons in pieces.', 'Returning -1 would break the problem\'s convention.', 'The "nothing fits" result of a search.'),
    ],
    complexity: { time: 'O(n · M)', space: 'O(1)', reason: 'Up to M = longest ribbon candidate lengths, each checked with one pass over the n ribbons; only counters are stored.' },
  },
  optimal: {
    name: 'Binary search on the piece length',
    idea: 'The longer the pieces, the fewer of them: the piece count never rises as x grows. So the lengths that work form a block 1..answer. Binary search that boundary between lo = 0 (a safe "nothing" answer) and the longest ribbon, counting pieces once per guess: O(n log M).',
    watch: ['lo', 'hi', 'mid', 'r', 'pieces'],
    listing: `function solve({ ribbons, k }) {
  let lo = 0;
  let hi = Math.max(...ribbons);
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    let pieces = 0;
    for (const r of ribbons) {
      pieces += Math.floor(r / mid);
    }
    if (pieces >= k) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Starts lo at 0, the answer when nothing works.', 'lo always holds a length known to be acceptable; 0 stands for "no length works".', 'Every real length is at least 1, so any success replaces it.', 'Starting at 1 would need a separate check for the impossible case.', 'Using a sentinel as the low end of a binary search on the answer.'),
      N(3, 'Sets hi to the longest ribbon.', 'No piece can be longer than the longest ribbon.', 'Math.max over the spread list.', 'Using the original limit 100,000 adds about 17 guesses at most, still fine.', 'Bounding the answer range from the input.'),
      N(4, 'Searches while more than one length is possible.', 'When lo meets hi, it is the longest length that works.', 'The range shrinks every pass.', 'lo <= hi with an answer variable is the other common style.', 'The loop of a "largest value that passes" binary search.'),
      N(5, 'Guesses the middle length, mid, rounding up.', 'Rounding up makes lo = mid move lo forward, so the loop cannot stall, and keeps mid at least 1.', 'Math.floor((lo + hi + 1) / 2).', 'Rounding down with lo = mid would loop forever when hi = lo + 1.', 'Choosing a midpoint for a search that moves lo to mid.'),
      N(6, 'Starts the piece count for this guess at 0.', 'Each guess is judged on its own total.', 'It grows ribbon by ribbon below.', 'Carrying the total across guesses would overcount.', 'Starting a fresh tally per guess.'),
      N(7, 'Visits each ribbon r.', 'Every ribbon can give pieces of length mid.', 'for … of walks the list values.', 'Stopping early once pieces reaches k saves time on huge inputs.', 'Summing a quantity over a list.'),
      N(8, 'Adds the whole pieces of length mid that ribbon r gives.', 'Leftovers shorter than mid are wasted.', 'Math.floor(r / mid) drops the leftover.', 'Repeated subtraction counts the same pieces slowly.', 'Counting how many times a size fits.'),
      N(10, 'Checks whether length mid gives at least k pieces.', 'If it does, the answer is mid or longer; if not, it is shorter.', 'Compares the total with k.', 'Requiring exactly k pieces would break the monotone shape the search needs.', 'The feasibility test of a binary search on the answer.'),
      N(11, 'Moves lo up to mid.', 'mid works, and a longer length might work too.', 'lo becomes mid, keeping it as the best known answer.', 'lo = mid + 1 would lose mid when it is the answer.', 'Keeping a passing guess.'),
      N(13, 'Moves hi below mid.', 'mid gives too few pieces, and every longer length gives even fewer.', 'hi becomes mid - 1.', 'hi = mid would keep a failing length in range.', 'Dropping a failing guess.'),
      N(16, 'Returns lo, the longest length that works, or 0.', 'lo only ever moved to lengths that passed, and the range closed on the boundary.', 'lo is still 0 when even length 1 gave fewer than k pieces.', 'A separate "found" flag is unnecessary thanks to the 0 sentinel.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log M)', space: 'O(1)', reason: 'About log₂ M guesses, M being the longest ribbon, each counting pieces over all n ribbons; only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You have ribbons of given whole lengths and need at least k pieces that all have the same whole length. You may cut ribbons anywhere but never join pieces, and leftovers are thrown away. Return the longest piece length that makes this possible, or 0 if even pieces of length 1 are too few.',
    inputFormat: 'ribbons: a list of positive whole lengths. k: a positive whole number of pieces needed.',
    outputFormat: 'One whole number: the longest workable piece length, or 0 when no length works.',
    intuition: 'Pick a length x and the piece count is the sum of floor(r / x). Longer pieces never give more of them, so the lengths that work are exactly 1 up to some answer. That yes-then-no shape is what binary search needs.',
    bruteForce: 'Try every length from the longest ribbon down and stop at the first that gives k pieces: O(n · M) for M the longest ribbon.',
    optimal: 'Binary search the length between 0 and the longest ribbon, counting pieces once per guess: O(n log M) time, O(1) memory.',
    edgeCases: ['Total length below k → even length 1 is too short: answer 0.', 'One ribbon with k = 1 → the whole ribbon is the piece.', 'k = 1 in general → the longest ribbon itself.', 'k up to 10⁹ in the original: the piece total can pass 2³¹ in typed languages, so sum in 64 bits.'],
    mistakes: ['Starting lo at 1 and returning 1 when nothing works.', 'Rounding mid down while setting lo = mid, which loops forever, or lets mid be 0 and divides by zero.', 'Requiring exactly k pieces instead of at least k.'],
    hints: ['If length 7 gives enough pieces, does length 6?', 'What is the longest length worth trying at all?'],
    interview: 'Name the pattern: binary search on the answer with a monotone feasibility check. Say the range (0 to the longest ribbon), the rounding choice, and the 0 sentinel for the impossible case.',
  },
  examples: [
    { name: 'Three ribbons, three pieces', raw: { ribbons: '9, 7, 5', k: '3' }, why: 'Length 5 gives one piece from each ribbon; length 6 gives only two, so the answer is 5.' },
    { name: 'Not enough ribbon', raw: { ribbons: '3, 4', k: '10' }, why: 'All the ribbon together is only 7 long, so even length 1 gives too few pieces: the answer is 0.' },
    { name: 'One ribbon, one piece', raw: { ribbons: '1', k: '1' }, why: 'The smallest input: the ribbon itself is the only piece.' },
    { name: 'Uneven ribbons', raw: { ribbons: '20, 11', k: '6' }, why: 'Length 5 gives 4 + 2 = 6 pieces, length 6 only 3 + 1 = 4: the long ribbon carries most of the count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.4 ? 10 : MAX_LEN;
    const ribbons = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const k = rand() < 0.6 ? randInt(rand, 1, 10) : randInt(rand, 1, MAX_K);
    return { ribbons: ribbons.join(', '), k: S(k) };
  },
});
