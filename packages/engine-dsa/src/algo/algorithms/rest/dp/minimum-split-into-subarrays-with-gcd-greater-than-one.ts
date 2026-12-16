import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 7;
const MAX_VAL = 60;

const header = solveNote(
  'returns the fewest contiguous pieces the array can be cut into so that every piece has a common factor above 1',
  'nums',
  'A plain function with a small gcd helper keeps the idea visible.',
  'Grouping consecutive items that must all share something, using as few groups as possible.',
);

const gcdNotes = [
  N(2, 'Declares gcd(a, b), the greatest common divisor of two numbers.', 'A piece is allowed when the gcd of all its numbers is above 1.', 'Euclid\'s method: replace (a, b) by (b, a mod b) until b is 0.', 'Trying every divisor would be slower and longer.', 'Any time a common factor of several numbers is needed.'),
  N(3, 'Starts the remainder at 0.', 'Declaring r before the loop keeps it visible on every step.', 'A plain number that the loop overwrites.', 'Declaring it with const inside the loop is equally correct.', 'Holding a temporary value in a swap.'),
  N(4, 'Repeats while b is not zero.', 'When b reaches 0, a holds the gcd.', 'Each pass makes b smaller, so the loop ends quickly.', 'A recursive gcd says the same thing in one line.', 'The loop of Euclid\'s algorithm.'),
  N(5, 'Takes the remainder of a divided by b.', 'gcd(a, b) equals gcd(b, a mod b), and the remainder is smaller than b.', 'The % operator gives the remainder.', 'Subtracting b repeatedly gives the same remainder slowly.', 'The key step of Euclid\'s algorithm.'),
  N(6, 'Moves the old b into a.', 'The pair shifts to (b, remainder).', 'A plain assignment.', 'A destructuring swap [a, b] = [b, a % b] does both moves at once.', 'Shifting the pair in Euclid\'s algorithm.'),
  N(7, 'Moves the remainder into b.', 'The new pair has the same gcd and smaller numbers.', 'A plain assignment from r.', 'Assigning a % b directly would use the already-changed a.', 'Finishing one shift of Euclid\'s algorithm.'),
  N(9, 'Returns a, the gcd.', 'When b is 0, gcd(a, 0) is a itself.', 'gcd(0, x) returns x, which lets a running gcd start at 0.', 'Starting the running gcd at the first value works too, with a special case.', 'Ending Euclid\'s algorithm.'),
];

function draw(v: Vars, input: In): Viz {
  const marks: Record<string, number> = {};
  for (const name of ['start', 'end', 'i']) {
    const x = v[name];
    if (typeof x === 'number' && x < input.nums.length) marks[name] = x;
  }
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const minimumSplitIntoSubarraysWithGcdGreaterThanOne = problem<In, number>({
  id: 'minimum-split-into-subarrays-with-gcd-greater-than-one',
  title: 'Minimum Split Into Subarrays With GCD Greater Than One',
  source: restCredit(874, 'Minimum Split Into Subarrays With GCD Greater Than One', [
    tufPage('minimum-split-into-subarrays-with-gcd-greater-than-one', 'Minimum Split Into Subarrays With GCD Greater Than One'),
    doocs(2436, 'Minimum Split Into Subarrays With GCD Greater Than One'),
    leetcode('minimum-split-into-subarrays-with-gcd-greater-than-one', 2436, 'Minimum Split Into Subarrays With GCD Greater Than One'),
  ]),
  family: 'dp',
  catalogueIds: ['t0874'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 2 to ${S(MAX_VAL)}, separated by commas. 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} numbers, each 2–${S(MAX_VAL)}. (The original allows 2000 numbers up to 10^9; these keep every way of cutting visible in the plain search.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 2, hi: MAX_VAL });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const shares = (lo: number, hi: number): boolean => {
      const part = nums.slice(lo, hi);
      for (let d = 2; d <= MAX_VAL; d++) if (part.every((x) => x % d === 0)) return true;
      return false;
    };
    const fewest = new Array<number>(n + 1).fill(n + 1);
    fewest[0] = 0;
    for (let hi = 1; hi <= n; hi++) {
      for (let lo = 0; lo < hi; lo++) {
        if (shares(lo, hi)) fewest[hi] = Math.min(fewest[hi] ?? n + 1, (fewest[lo] ?? n + 1) + 1);
      }
    }
    return fewest[n] ?? n;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every way to cut',
    idea: 'From a starting index, try every possible end for the first piece. If the piece still has a common factor above 1, cut there and solve the rest the same way. Take the fewest pieces over all choices; there are up to 2^(n-1) ways to cut.',
    watch: ['a', 'b', 'r', 'start', 'fewest', 'g', 'end'],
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
  function best(start) {
    if (start === nums.length) {
      return 0;
    }
    let fewest = nums.length + 1;
    let g = 0;
    for (let end = start; end < nums.length; end++) {
      g = gcd(g, nums[end]);
      if (g > 1) {
        fewest = Math.min(fewest, 1 + best(end + 1));
      }
    }
    return fewest;
  }
  return best(0);
}`,
    notes: [
      header,
      ...gcdNotes,
      N(11, 'Declares best(start): the fewest pieces for nums from start to the end.', 'After any cut, the rest of the array is the same kind of problem.', 'One parameter, the index where the next piece begins.', 'Passing a copy of the remaining array would cost extra copying.', 'A recursive search over split points.'),
      N(12, 'Checks whether nothing is left to cut.', 'An empty remainder needs no pieces.', 'start equal to the length means every number is already in a piece.', 'Stopping at the last element would need its own rule.', 'The base case of a split search.'),
      N(13, 'Returns 0 pieces for the empty remainder.', 'Nothing left means nothing more to add.', 'A plain zero, which the caller adds 1 to.', 'Returning 1 here would count a piece that does not exist.', 'The base value of a minimum count.'),
      N(15, 'Starts fewest above any possible answer.', 'Any real split has at most nums.length pieces, so the first one found beats it.', 'nums.length + 1 works as "infinity" and stays plain data.', 'Infinity also works but does not print as a number.', 'A running minimum with a sentinel.'),
      N(16, 'Starts the running gcd of the first piece at 0.', 'gcd(0, x) is x, so the first number sets it.', 'A plain zero to start from.', 'Starting at nums[start] would need the loop to begin one later.', 'Seeding a running gcd.'),
      N(17, 'Tries every end for the piece that begins at start.', 'Each end gives a different first piece.', 'end runs from start to the last index.', 'Stopping once the gcd hits 1 is a valid shortcut, left out to keep the search plain.', 'Enumerating the first cut of a split.'),
      N(18, 'Extends the piece\'s gcd with nums[end].', 'The gcd of a longer piece is the gcd of the shorter piece\'s gcd and the new number.', 'g = gcd(g, nums[end]).', 'Recomputing the gcd of the whole piece each time costs more.', 'Maintaining a running gcd over a growing range.'),
      N(19, 'Checks that the piece still shares a factor above 1.', 'Only such pieces are allowed.', 'g > 1; every value is at least 2, so a one-number piece always passes.', 'Testing g !== 1 is the same here.', 'Filtering legal choices in a search.'),
      N(20, 'Cuts after end and keeps the better total.', 'This piece costs 1, plus the fewest pieces for the rest.', 'Math.min of the current best and 1 + best(end + 1).', 'Collecting all totals and taking the minimum later uses a list.', 'The minimise-over-choices step of a split search.'),
      N(23, 'Returns the fewest pieces from start.', 'Every first piece has been tried.', 'fewest holds the minimum over all allowed ends.', 'Returning the cut positions would need them tracked too.', 'Ending a minimising recursion.'),
      N(25, 'Asks for the fewest pieces for the whole array.', 'That is the question.', 'Calls best(0) once from solve.', 'A loop from the right end gives the bottom-up version.', 'Kicking off a split search.'),
    ],
    complexity: { time: 'O(2^n · log V)', space: 'O(n)', reason: 'Every one of the up to 2^(n - 1) ways to cut is explored, each step paying a gcd of O(log V); the recursion is at most n deep.' },
  },
  better: {
    name: 'Same search, memoised by start index',
    idea: 'The fewest pieces for the suffix that begins at start never changes, no matter how the earlier part was cut. Cache best(start) so each suffix is solved once: n suffixes, each trying up to n ends.',
    watch: ['a', 'b', 'r', 'memo', 'start', 'fewest', 'g', 'end'],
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
  const memo = new Array(nums.length).fill(-1);
  function best(start) {
    if (start === nums.length) {
      return 0;
    }
    if (memo[start] !== -1) {
      return memo[start];
    }
    let fewest = nums.length + 1;
    let g = 0;
    for (let end = start; end < nums.length; end++) {
      g = gcd(g, nums[end]);
      if (g > 1) {
        fewest = Math.min(fewest, 1 + best(end + 1));
      }
    }
    memo[start] = fewest;
    return fewest;
  }
  return best(0);
}`,
    notes: [
      header,
      ...gcdNotes,
      N(11, 'Makes one memo slot per start index, all -1.', 'Different ways of cutting the front reach the same suffix again.', '-1 means "not solved yet"; real answers are at least 1.', 'A Map keyed by start would also work.', 'Top-down dynamic programming on a suffix index.'),
      N(12, 'Declares best(start): the fewest pieces for the suffix from start.', 'The answer for a suffix does not depend on how the prefix was cut.', 'One parameter, so one memo slot per suffix.', 'Passing the running count down would block caching.', 'A recursion whose result depends only on its argument.'),
      N(13, 'Checks whether the suffix is empty.', 'An empty suffix needs no pieces.', 'start equal to the length.', 'Storing memo[n] = 0 up front would remove this check.', 'The base case of a suffix recursion.'),
      N(14, 'Returns 0 pieces for an empty suffix.', 'Nothing is left to cover.', 'A plain zero to start from.', 'Returning 1 would count a piece that does not exist.', 'The base value of a minimum count.'),
      N(16, 'Checks whether this suffix is already solved.', 'Recomputing it would repeat the whole search below it.', 'Anything other than -1 is a stored answer.', 'Without this check the work is the brute force\'s.', 'The cache lookup of memoised recursion.'),
      N(17, 'Returns the stored answer.', 'It was worked out once already.', 'Reads memo[start].', 'Recomputing gives the same number with more work.', 'A cache hit in memoised recursion.'),
      N(19, 'Starts fewest above any possible answer.', 'The first allowed cut replaces it.', 'nums.length + 1 acts as "infinity".', 'Infinity also works but does not print as a number.', 'A running minimum with a sentinel.'),
      N(20, 'Starts the running gcd at 0.', 'gcd(0, x) is x, so the first number sets it.', 'A plain zero to start from.', 'Starting at nums[start] needs the loop to start one later.', 'Seeding a running gcd.'),
      N(21, 'Tries every end for the first piece of this suffix.', 'Each end is a different first piece.', 'end runs from start to the last index.', 'Breaking out once g is 1 saves passes, since a gcd of 1 never grows back.', 'Enumerating the first cut.'),
      N(22, 'Extends the piece\'s gcd with nums[end].', 'The gcd of the longer piece follows from the shorter one\'s.', 'g = gcd(g, nums[end]).', 'Recomputing over the whole piece costs more.', 'Maintaining a running gcd.'),
      N(23, 'Checks the piece still shares a factor above 1.', 'Only such pieces may be cut off.', 'Tests g > 1 on the running gcd.', 'g !== 1 is the same test here.', 'Filtering legal choices.'),
      N(24, 'Cuts after end and keeps the better total.', 'This piece plus the best for the rest is one candidate.', 'Math.min(fewest, 1 + best(end + 1)); the inner call is often a cache hit.', 'A bottom-up loop from the right avoids recursion.', 'The minimise step of a split DP.'),
      N(27, 'Stores the answer for this suffix.', 'Later calls for the same start reuse it.', 'Writes fewest into memo[start].', 'Not storing it would lose all the saving.', 'Filling the cache.'),
      N(28, 'Returns the fewest pieces for this suffix.', 'The caller adds 1 for its own piece.', 'Returns fewest, the cached value.', 'Returning memo[start] is the same value.', 'Ending a memoised call.'),
      N(30, 'Asks for the whole array.', 'The whole array is the suffix that starts at 0.', 'Calls best(0) once from solve.', 'Filling memo from the right end with a loop is the bottom-up form.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n² · log V)', space: 'O(n)', reason: 'Each of the n suffixes is solved once and tries up to n ends, each with a gcd step of O(log V); the memo and the call stack hold O(n) values.' },
  },
  optimal: {
    name: 'Greedy: grow each piece as far as it can go',
    idea: 'Walk left to right keeping the gcd of the current piece. While it stays above 1, the number joins the piece. When it drops to 1, the number cannot join, so a new piece starts at it. Making each piece as long as possible never costs extra pieces.',
    watch: ['a', 'b', 'r', 'pieces', 'g', 'i'],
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
  let pieces = 1;
  let g = 0;
  for (let i = 0; i < nums.length; i++) {
    g = gcd(g, nums[i]);
    if (g === 1) {
      pieces++;
      g = nums[i];
    }
  }
  return pieces;
}`,
    notes: [
      header,
      ...gcdNotes,
      N(11, 'Starts with one piece.', 'The array is never empty, so at least one piece is needed.', 'pieces = 1 counts the piece that starts at index 0.', 'Starting at 0 and adding the last piece at the end is the same count.', 'Counting groups in a single pass.'),
      N(12, 'Starts the current piece\'s gcd at 0.', 'gcd(0, x) is x, so the first number sets it.', 'A plain zero to start from.', 'Starting at nums[0] and looping from 1 also works.', 'Seeding a running gcd.'),
      N(13, 'Visits every number once, left to right.', 'Each number either joins the current piece or starts a new one.', 'i runs from 0 to the last index.', 'Trying every cut is the brute force; one pass is enough here.', 'A single greedy pass.'),
      N(14, 'Adds nums[i] to the current piece\'s gcd.', 'The piece is allowed only while this gcd stays above 1.', 'g = gcd(g, nums[i]).', 'Recomputing the piece\'s gcd from scratch costs more.', 'Maintaining a running gcd.'),
      N(15, 'Checks whether nums[i] broke the piece.', 'A gcd of 1 means the piece with nums[i] has no common factor.', 'Tests g === 1; it can never go back above 1 by adding more numbers.', 'Testing g < 2 is the same.', 'Detecting when a greedy group must close.'),
      N(16, 'Counts a new piece.', 'nums[i] cannot join the old piece, so it starts the next one.', 'pieces grows by one.', 'Recording the cut position too would let the pieces be printed.', 'Closing a group and opening the next.'),
      N(17, 'Resets the gcd to the new piece\'s first number.', 'The new piece holds only nums[i] so far, and nums[i] is at least 2.', 'Sets g = nums[i], the only member so far.', 'Resetting to 0 would lose nums[i] from the new piece.', 'Restarting a running value for a new group.'),
      N(20, 'Returns the number of pieces.', 'Every number has been placed.', 'pieces already counts the last, still-open piece.', 'Adding 1 here as well would count it twice.', 'Ending a greedy count.'),
    ],
    complexity: { time: 'O(n · log V)', space: 'O(1)', reason: 'One pass over the n numbers, each paying one gcd of O(log V) steps; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, each at least 2. Cut the list into contiguous pieces so that every number is in exactly one piece and the numbers inside each piece share a common factor larger than 1 (their gcd is above 1). Return the smallest number of pieces possible.',
    inputFormat: 'nums: a list of whole numbers, each 2 or more, in their original order.',
    outputFormat: 'One whole number: the fewest pieces in a valid cut (always between 1 and the length of the list).',
    intuition: 'A piece\'s gcd can only shrink as it grows, and once it is 1 it stays 1. So if the current piece can take the next number, taking it never hurts: the rest of the list gets no harder. Only when the gcd would become 1 must a new piece begin.',
    bruteForce: 'Try every place for the first cut, recurse on the rest and take the fewest pieces: up to 2^(n-1) cuttings.',
    optimal: 'One left-to-right pass with a running gcd; start a new piece exactly when the gcd drops to 1. O(n log V) time, O(1) memory.',
    edgeCases: ['One number → 1 piece, since any number of at least 2 is its own valid piece.', 'Every number shares a factor (all even, say) → 1 piece.', 'Every pair of neighbours is coprime → each number is its own piece, n pieces.', 'Values up to 10^9 in the original: gcd keeps numbers small, so nothing overflows.'],
    mistakes: ['Only checking neighbouring pairs; the whole piece needs one shared factor, and [6, 15, 10] has gcd 1 although each neighbour pair shares one.', 'Resetting the gcd to 0 instead of to the number that starts the new piece.', 'Forgetting to count the last open piece.'],
    hints: ['What happens to a gcd when you add more numbers to the range?', 'If the current piece can absorb the next number, is there any reason not to let it?'],
    interview: 'Show the cut-anywhere DP first, then argue the greedy: extending a piece never makes the remaining suffix harder, and gcd is monotone (it only divides down). Mention gcd cost O(log V) and that the running gcd never needs big numbers.',
  },
  examples: [
    { name: 'Two cuts needed', raw: { nums: '12, 18, 9, 10, 25, 7, 14' }, why: 'The gcd drops 12 → 6 → 3 and then hits 1 at 10, and again at 7, giving three pieces; the memo reuses suffixes.' },
    { name: 'A single number', raw: { nums: '5' }, why: 'The smallest list: one number is always a valid piece on its own.' },
    { name: 'Every neighbour coprime', raw: { nums: '6, 35, 22, 15' }, why: 'No two neighbours share a factor, so every number needs its own piece: 4.' },
    { name: 'One shared factor', raw: { nums: '8, 12, 20, 44' }, why: 'All are multiples of 4, so the whole list is one piece.' },
    { name: 'Pairs share, the trio does not', raw: { nums: '6, 15, 10' }, why: '6 and 15 share 3, 15 and 10 share 5, but all three have gcd 1, so two pieces are needed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : MAX_LEN);
    const bases = [2, 3, 5, 7];
    const nums = Array.from({ length: n }, () => {
      const b = bases[randInt(rand, 0, bases.length - 1)] ?? 2;
      return b * randInt(rand, 1, Math.floor(MAX_VAL / b));
    });
    return { nums: nums.join(', ') };
  },
});
