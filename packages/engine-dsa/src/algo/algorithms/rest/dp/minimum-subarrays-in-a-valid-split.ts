import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 7;
const MAX_VAL = 60;

const header = solveNote(
  'returns the fewest contiguous pieces whose first and last numbers share a factor above 1, or -1 if no such cut exists',
  'nums',
  'A plain function with a small gcd helper keeps the idea visible.',
  'Cutting a sequence into blocks whose two ends must be compatible.',
);

const gcdNotes = [
  N(2, 'Declares gcd(a, b), the greatest common divisor of two numbers.', 'A piece is valid when the gcd of its first and last numbers is above 1.', 'Euclid\'s method: replace (a, b) by (b, a mod b) until b is 0.', 'Trying every divisor up to the smaller number is slower.', 'Any time two numbers must share a factor.'),
  N(3, 'Starts the remainder at 0.', 'Declaring r before the loop keeps it visible on every step.', 'A plain number that the loop overwrites.', 'Declaring it with const inside the loop is equally correct.', 'Holding a temporary value in a swap.'),
  N(4, 'Repeats while b is not zero.', 'When b reaches 0, a holds the gcd.', 'Each pass makes b smaller, so the loop ends quickly.', 'A recursive gcd says the same thing in one line.', 'The loop of Euclid\'s algorithm.'),
  N(5, 'Takes the remainder of a divided by b.', 'gcd(a, b) equals gcd(b, a mod b), and the remainder is smaller than b.', 'The % operator gives the remainder.', 'Subtracting b repeatedly gives the same remainder slowly.', 'The key step of Euclid\'s algorithm.'),
  N(6, 'Moves the old b into a.', 'The pair shifts to (b, remainder).', 'A plain assignment of b to a.', 'A destructuring swap [a, b] = [b, a % b] does both moves at once.', 'Shifting the pair in Euclid\'s algorithm.'),
  N(7, 'Moves the remainder into b.', 'The new pair has the same gcd and smaller numbers.', 'A plain assignment from r.', 'Assigning a % b directly would use the already-changed a.', 'Finishing one shift of Euclid\'s algorithm.'),
  N(9, 'Returns a, the gcd.', 'When b is 0, gcd(a, 0) is a itself.', 'The loop has shrunk the pair until the second number is 0.', 'A library gcd would hide how it works.', 'Ending Euclid\'s algorithm.'),
];

function draw(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  for (const name of ['start', 'end']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < input.nums.length) marks[name] = x;
  }
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const minimumSubarraysInAValidSplit = problem<In, number>({
  id: 'minimum-subarrays-in-a-valid-split',
  title: 'Minimum Subarrays in a Valid Split',
  source: restCredit(877, 'Minimum Subarrays in a Valid Split', [
    tufPage('minimum-subarrays-in-a-valid-split', 'Minimum Subarrays in a Valid Split'),
    doocs(2464, 'Minimum Subarrays in a Valid Split'),
    leetcode('minimum-subarrays-in-a-valid-split', 2464, 'Minimum Subarrays in a Valid Split'),
  ]),
  family: 'dp',
  catalogueIds: ['t0877'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to ${S(MAX_VAL)}, separated by commas. 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} numbers, each 1–${S(MAX_VAL)}. (The original allows 1000 numbers up to 100,000; these keep every way of cutting visible in the plain search.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: MAX_VAL });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const sharesFactor = (x: number, y: number): boolean => {
      for (let d = 2; d <= Math.min(x, y); d++) if (x % d === 0 && y % d === 0) return true;
      return false;
    };
    let best = -1;
    for (let mask = 0; mask < 2 ** (n - 1); mask++) {
      let ok = true;
      let pieces = 0;
      let first = 0;
      for (let i = 0; i < n; i++) {
        const cutAfter = i === n - 1 || (mask & (1 << i)) !== 0;
        if (cutAfter) {
          pieces++;
          if (!sharesFactor(nums[first] ?? 1, nums[i] ?? 1)) ok = false;
          first = i + 1;
        }
      }
      if (ok && (best === -1 || pieces < best)) best = pieces;
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every way to cut',
    idea: 'From a starting index, try every end for the first piece. If the piece\'s first and last numbers share a factor, cut there and solve the rest the same way. Take the fewest pieces over all choices; a value larger than any real answer stands for "impossible".',
    watch: ['a', 'b', 'r', 'INF', 'start', 'fewest', 'g', 'end', 'answer'],
    listing: `function solve({ nums }) {
  function gcd(a, b) {
    let r = 0;
    while (b !== 0) {
      r = a % b;
      a = b;
      b = r;
    }
    return a;
  }
  const INF = nums.length + 1;
  function best(start) {
    if (start === nums.length) {
      return 0;
    }
    let fewest = INF;
    let g = 0;
    for (let end = start; end < nums.length; end++) {
      g = gcd(nums[start], nums[end]);
      if (g > 1) {
        fewest = Math.min(fewest, 1 + best(end + 1));
      }
    }
    return fewest;
  }
  const answer = best(0);
  return answer >= INF ? -1 : answer;
}`,
    notes: [
      header,
      ...gcdNotes,
      N(11, 'Sets INF, a count larger than any real answer.', 'A suffix that cannot be cut validly needs a value that loses every minimum.', 'nums.length + 1: no valid cut has more pieces than numbers.', 'Infinity works too but does not print as a number.', 'A sentinel for "impossible" in a minimum search.'),
      N(12, 'Declares best(start): the fewest valid pieces for nums from start on.', 'After any cut, the rest is the same kind of problem.', 'One parameter, the index where the next piece begins.', 'Copying the remaining array would cost extra.', 'A recursive search over split points.'),
      N(13, 'Checks whether nothing is left to cut.', 'An empty remainder needs no pieces.', 'start equal to the length means every number is placed.', 'Stopping at the last number would need its own rule.', 'The base case of a split search.'),
      N(14, 'Returns 0 pieces for the empty remainder.', 'Nothing left means nothing more to add.', 'A plain zero that the caller adds 1 to.', 'Returning 1 would count a piece that does not exist.', 'The base value of a minimum count.'),
      N(16, 'Starts fewest at INF, meaning "no valid cut found yet".', 'If no end works, the suffix stays impossible.', 'Assigns the sentinel INF to fewest.', 'Using -1 for impossible needs extra checks in every comparison.', 'A running minimum with a sentinel.'),
      N(17, 'Declares the gcd of the piece\'s two ends.', 'Declaring it before the loop keeps it visible on every step.', 'Starts at 0 and is overwritten for each end.', 'A const inside the loop is equally correct.', 'Holding a per-choice test value.'),
      N(18, 'Tries every end for the piece that begins at start.', 'Each end gives a different first piece.', 'end runs from start to the last index.', 'Only ends whose number shares a factor with nums[start] matter; the test below filters them.', 'Enumerating the first cut of a split.'),
      N(19, 'Works out the gcd of the piece\'s first and last numbers.', 'Only the two ends of a piece matter; the middle can be anything.', 'g = gcd(nums[start], nums[end]); a one-number piece compares the number with itself.', 'Computing the gcd of the whole piece answers a different question.', 'Testing a compatibility rule between two positions.'),
      N(20, 'Checks that the two ends share a factor above 1.', 'Only such pieces are allowed.', 'g > 1; a lone 1 fails because gcd(1, 1) = 1.', 'Testing g !== 1 is the same here.', 'Filtering legal choices in a search.'),
      N(21, 'Cuts after end and keeps the better total.', 'This piece costs 1, plus the fewest pieces for the rest; an impossible rest stays above INF.', 'Math.min(fewest, 1 + best(end + 1)).', 'Checking the rest for INF before adding is the same with more code.', 'The minimise-over-choices step of a split search.'),
      N(24, 'Returns the fewest pieces from start, or INF if none works.', 'Every first piece has been tried.', 'fewest holds the minimum over all allowed ends.', 'Returning the cut positions would need them tracked.', 'Ending a minimising recursion.'),
      N(26, 'Solves the whole array.', 'The whole array is the suffix that starts at 0.', 'Calls best(0) once and keeps the result in answer.', 'Returning best(0) directly would skip the INF check.', 'Kicking off a split search.'),
      N(27, 'Turns "impossible" into -1, otherwise returns the count.', 'The problem asks for -1 when no valid cut exists.', 'answer at or above INF means every route failed.', 'Throwing an error would not match the expected output.', 'Translating a sentinel into the required answer.'),
    ],
    complexity: { time: 'O(2^n · log V)', space: 'O(n)', reason: 'Up to 2^(n - 1) ways to cut are explored, each step paying a gcd of O(log V); the recursion is at most n deep.' },
  },
  better: {
    name: 'Same search, memoised by start index',
    idea: 'The fewest valid pieces for the suffix from start does not depend on how the front was cut. Cache best(start), so each of the n suffixes is solved once with up to n candidate ends.',
    watch: ['a', 'b', 'r', 'INF', 'memo', 'start', 'fewest', 'g', 'end', 'answer'],
    listing: `function solve({ nums }) {
  function gcd(a, b) {
    let r = 0;
    while (b !== 0) {
      r = a % b;
      a = b;
      b = r;
    }
    return a;
  }
  const INF = nums.length + 1;
  const memo = new Array(nums.length).fill(-1);
  function best(start) {
    if (start === nums.length) {
      return 0;
    }
    if (memo[start] !== -1) {
      return memo[start];
    }
    let fewest = INF;
    let g = 0;
    for (let end = start; end < nums.length; end++) {
      g = gcd(nums[start], nums[end]);
      if (g > 1) {
        fewest = Math.min(fewest, 1 + best(end + 1));
      }
    }
    memo[start] = fewest;
    return fewest;
  }
  const answer = best(0);
  return answer >= INF ? -1 : answer;
}`,
    notes: [
      header,
      ...gcdNotes,
      N(11, 'Sets INF, a count larger than any real answer.', 'Impossible suffixes need a value that loses every minimum.', 'nums.length + 1 pieces can never happen.', 'Infinity works too but does not print as a number.', 'A sentinel for "impossible".'),
      N(12, 'Makes one memo slot per start index, all -1.', 'Different cuts of the front reach the same suffix again.', '-1 means "not solved yet"; stored answers are 1 or more.', 'A Map keyed by start works the same way.', 'Top-down dynamic programming on a suffix index.'),
      N(13, 'Declares best(start): the fewest valid pieces for the suffix from start.', 'Its answer depends only on start, so it can be cached.', 'One parameter, one memo slot.', 'Passing a running count down would block caching.', 'A recursion whose result depends only on its argument.'),
      N(14, 'Checks whether the suffix is empty.', 'An empty suffix needs no pieces.', 'start equal to the length.', 'Storing an extra memo slot for n = 0 removes this check.', 'The base case of a suffix recursion.'),
      N(15, 'Returns 0 pieces for the empty suffix.', 'Nothing is left to cover.', 'A plain zero that the caller adds 1 to.', 'Returning 1 would count a piece that does not exist.', 'The base value of a minimum count.'),
      N(17, 'Checks whether this suffix is already solved.', 'Re-solving it would repeat the whole search below it.', 'Anything other than -1 is a stored answer, INF included.', 'Without the check the work is the brute force\'s.', 'The cache lookup of memoised recursion.'),
      N(18, 'Returns the stored answer.', 'It was worked out once already.', 'Reads memo[start] straight back.', 'Recomputing gives the same number with more work.', 'A cache hit in memoised recursion.'),
      N(20, 'Starts fewest at INF, meaning "no valid cut yet".', 'If no end works, the suffix stays impossible.', 'Assigns the sentinel INF to fewest.', 'Using -1 for impossible needs extra checks in every comparison.', 'A running minimum with a sentinel.'),
      N(21, 'Declares the gcd of the piece\'s two ends.', 'Declaring it outside the loop keeps it visible.', 'Starts at 0; each end overwrites it.', 'A const inside the loop is equally correct.', 'Holding a per-choice test value.'),
      N(22, 'Tries every end for the first piece of this suffix.', 'Each end is a different first piece.', 'end runs from start to the last index.', 'Precomputing which pairs share a factor would move the gcd work out of the loop.', 'Enumerating the first cut.'),
      N(23, 'Works out the gcd of the piece\'s first and last numbers.', 'Only the two ends of a piece are checked.', 'g = gcd(nums[start], nums[end]).', 'The gcd of the whole piece is a different, stricter rule.', 'Testing a compatibility rule between two positions.'),
      N(24, 'Checks that the ends share a factor above 1.', 'Only such pieces may be cut off.', 'Tests g > 1; a lone 1 fails because gcd(1, 1) is 1.', 'g !== 1 is the same test here.', 'Filtering legal choices.'),
      N(25, 'Cuts after end and keeps the better total.', 'This piece plus the best for the rest is one candidate; an impossible rest stays above INF.', 'Math.min(fewest, 1 + best(end + 1)); the inner call is often a cache hit.', 'A bottom-up loop from the right removes the recursion.', 'The minimise step of a split DP.'),
      N(28, 'Stores the answer for this suffix.', 'Later calls for the same start reuse it.', 'Writes fewest into memo[start].', 'Not storing it would lose all the saving.', 'Filling the cache.'),
      N(29, 'Returns the fewest pieces for this suffix.', 'The caller adds 1 for its own piece.', 'Returns fewest, the value just cached.', 'Returning memo[start] is the same value.', 'Ending a memoised call.'),
      N(31, 'Solves the whole array.', 'The whole array is the suffix from 0.', 'Calls best(0) once and keeps the result.', 'Returning best(0) directly would skip the INF check.', 'Kicking off top-down dynamic programming.'),
      N(32, 'Turns "impossible" into -1, otherwise returns the count.', 'The problem asks for -1 when no valid cut exists.', 'answer at or above INF means every route failed.', 'Throwing an error would not match the expected output.', 'Translating a sentinel into the required answer.'),
    ],
    complexity: { time: 'O(n² · log V)', space: 'O(n)', reason: 'Each of the n suffixes is solved once and tries up to n ends with one gcd each; the memo and the call stack are O(n).' },
  },
  optimal: {
    name: 'Bottom-up over suffixes',
    idea: 'Let f[i] be the fewest valid pieces for the numbers from i to the end, with f[n] = 0. Fill f from right to left: f[i] is the smallest 1 + f[j + 1] over every j at or after i whose number shares a factor with nums[i].',
    watch: ['a', 'b', 'r', 'n', 'INF', 'f', 'g', 'start', 'end'],
    listing: `function solve({ nums }) {
  function gcd(a, b) {
    let r = 0;
    while (b !== 0) {
      r = a % b;
      a = b;
      b = r;
    }
    return a;
  }
  const n = nums.length;
  const INF = n + 1;
  const f = new Array(n + 1).fill(INF);
  f[n] = 0;
  let g = 0;
  for (let start = n - 1; start >= 0; start--) {
    for (let end = start; end < n; end++) {
      g = gcd(nums[start], nums[end]);
      if (g > 1) {
        f[start] = Math.min(f[start], 1 + f[end + 1]);
      }
    }
  }
  return f[0] >= INF ? -1 : f[0];
}`,
    notes: [
      header,
      ...gcdNotes,
      N(11, 'Names the length n.', 'It sizes the table and bounds both loops.', 'n = nums.length.', 'Writing nums.length everywhere works but is noisier.', 'Naming a size used many times.'),
      N(12, 'Sets INF, a count larger than any real answer.', 'Suffixes with no valid cut keep this value.', 'n + 1 pieces can never happen.', 'Infinity also works but does not print as a number.', 'A sentinel for "impossible".'),
      N(13, 'Makes the table f with n + 1 entries, all INF.', 'f[i] will hold the fewest pieces for the suffix starting at i.', 'One extra entry, f[n], stands for the empty suffix.', 'A 2-D table is not needed: the state is one index.', 'Bottom-up dynamic programming over suffixes.'),
      N(14, 'Sets f[n] to 0 for the empty suffix.', 'Cutting a piece that ends at the last number leaves nothing, which costs 0 more.', 'A direct assignment to the extra entry.', 'Special-casing end = n - 1 in the loop would do the same.', 'Seeding the base case of a table.'),
      N(15, 'Declares the gcd of the current piece\'s ends.', 'Declaring it before the loops keeps it visible.', 'Starts at 0; each end overwrites it.', 'A const inside the loop is equally correct.', 'Holding a per-choice test value.'),
      N(16, 'Fills f from the right end towards the left.', 'f[start] needs f of later positions, which are then already known.', 'start runs from n - 1 down to 0.', 'Going left to right needs a prefix formulation instead.', 'Choosing the fill order of a DP table.'),
      N(17, 'Tries every end for the piece that starts at start.', 'Each end is a candidate first piece of this suffix.', 'end runs from start to n - 1.', 'Listing each value\'s prime factors could skip ends that cannot match.', 'The inner loop of an interval-cut DP.'),
      N(18, 'Works out the gcd of the piece\'s first and last numbers.', 'Only the two ends decide whether the piece is valid.', 'g = gcd(nums[start], nums[end]).', 'Precomputing all pair gcds in a table uses O(n²) memory.', 'Testing a compatibility rule between two positions.'),
      N(19, 'Checks that the ends share a factor above 1.', 'Only valid pieces may be used.', 'Tests g > 1 on the gcd just computed.', 'g !== 1 is the same test here.', 'Filtering legal transitions.'),
      N(20, 'Keeps the better of f[start] and "this piece plus the rest".', 'The rest, from end + 1, is already solved.', 'Math.min(f[start], 1 + f[end + 1]); an INF rest stays above INF.', 'Skipping ends whose rest is INF is the same with an extra test.', 'The transition of a split DP.'),
      N(24, 'Returns f[0], or -1 if the whole array has no valid cut.', 'f[0] covers the whole array.', 'A value at or above INF means impossible.', 'Returning f[0] directly would print n + 1 instead of -1.', 'Reading the answer and translating the sentinel.'),
    ],
    complexity: { time: 'O(n² · log V)', space: 'O(n)', reason: 'Two nested loops visit about n²/2 (start, end) pairs, each with one gcd of O(log V); the table holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. Cut it into contiguous pieces so that every number lands in exactly one piece and, in every piece, the first and the last number share a common factor larger than 1. Return the smallest number of pieces, or -1 if no cut works.',
    inputFormat: 'nums: a list of positive whole numbers (1 allowed), in their original order.',
    outputFormat: 'One whole number: the fewest pieces in a valid cut, or -1 when no valid cut exists.',
    intuition: 'Only a piece\'s two ends are checked, so the numbers in the middle are free. Choosing where the first piece ends leaves a smaller suffix with the same question, which makes this a one-index DP over suffixes.',
    bruteForce: 'Try every end for the first piece, recurse on the rest, and keep the fewest: up to 2^(n-1) cuttings.',
    optimal: 'f[i] = min over j ≥ i with gcd(nums[i], nums[j]) > 1 of 1 + f[j + 1], filled from the right with f[n] = 0. O(n² log V) time, O(n) memory.',
    edgeCases: ['A single number above 1 → 1 piece (gcd of a number with itself is itself).', 'A single 1 → -1, because gcd(1, 1) = 1.', 'A 1 at either end of the list → -1, since every piece containing it has it as an end.', 'A 1 strictly inside is fine when it sits in the middle of a piece.'],
    mistakes: ['Checking the gcd of the whole piece instead of just its two ends.', 'Treating a one-number piece as always valid; a lone 1 is not.', 'Returning the sentinel (n + 1) instead of -1 when nothing works.'],
    hints: ['After you choose where the first piece ends, what problem is left?', 'Which numbers inside a piece are actually checked?', 'Fill the answers from the right end so the rest is always known.'],
    interview: 'Clarify that only the endpoints are tested and that a single number counts as both ends. Write the suffix DP with f[n] = 0 and an INF sentinel, then mention O(n²) gcd calls; precomputing prime factors is an optional speed-up.',
  },
  examples: [
    { name: 'Three pieces', raw: { nums: '3, 5, 9, 7, 10, 11, 22' }, why: 'One best cut is [3, 5, 9], [7], [10, 11, 22]; no two-piece cut works because 22 shares nothing with 5 or 7. The memo reuses suffixes.' },
    { name: 'A lone 1', raw: { nums: '1' }, why: 'gcd(1, 1) is 1, so even a one-number piece fails: -1.' },
    { name: 'A single 7', raw: { nums: '7' }, why: 'The smallest valid case: one piece whose two ends are both 7.' },
    { name: 'A 1 in the middle', raw: { nums: '2, 1, 4' }, why: 'The ends 2 and 4 share 2, so the 1 rides along inside one piece.' },
    { name: 'A 1 at the end', raw: { nums: '4, 6, 1' }, why: 'Every piece holding the last 1 has it as an end, so nothing works: -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX_LEN);
    const bases = [1, 2, 3, 5, 7];
    const nums = Array.from({ length: n }, () => {
      const b = bases[randInt(rand, 0, bases.length - 1)] ?? 2;
      return b === 1 && rand() < 0.5 ? 1 : b * randInt(rand, 1, Math.floor(MAX_VAL / b));
    });
    return { nums: nums.join(', ') };
  },
});
