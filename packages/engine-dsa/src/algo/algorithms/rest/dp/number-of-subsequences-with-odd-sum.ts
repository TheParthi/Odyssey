import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_LEN = 8;
const MAX_VAL = 1000;
const MOD = 1000000007;

const header = solveNote(
  'returns how many subsequences of nums (chosen by position) have an odd sum, modulo 1,000,000,007',
  'nums',
  'A plain function is enough: one list in, one count out.',
  'Counting subsets by a parity condition on their total.',
);

function draw(v: Vars, input: In): Viz {
  if (typeof v['even'] === 'number' && typeof v['odd'] === 'number') {
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    const seen = i === null ? 'all numbers' : `numbers before index ${S(i)}`;
    return gridViz([[S(v['even']), S(v['odd'])]], { rowLabels: [seen], colLabels: ['even sum', 'odd sum'], depsLabel: 'non-empty subsequences so far, split by the parity of their sum' });
  }
  if (Array.isArray(v['memo'])) {
    const memo = v['memo'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['key'] === 'number' && v['key'] < memo.length) marks['key'] = v['key'];
    return arrayViz(memo, { marks, highlight: Object.values(marks) });
  }
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const numberOfSubsequencesWithOddSum = problem<In, number>({
  id: 'number-of-subsequences-with-odd-sum',
  title: 'Number of Subsequences with Odd Sum',
  source: restCredit(890, 'Number of Subsequences with Odd Sum', [
    tufPage('number-of-subsequences-with-odd-sum', 'Number of Subsequences with Odd Sum'),
    doocs(3247, 'Number of Subsequences with Odd Sum'),
    leetcode('number-of-subsequences-with-odd-sum', 3247, 'Number of Subsequences with Odd Sum'),
  ]),
  family: 'dp',
  catalogueIds: ['t0890'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to ${S(MAX_VAL)}, separated by commas. 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} numbers, each 1–${S(MAX_VAL)}; answer modulo 1,000,000,007. (The original allows 100,000 numbers up to 10^9; eight keeps all 2^n choices of the plain search within the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_LEN, lo: 1, hi: MAX_VAL });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    if (nums.every((x) => x % 2 === 0)) return 0;
    let p = 1;
    for (let t = 1; t < nums.length; t++) p = (p * 2) % MOD;
    return p;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Take or skip every number',
    idea: 'Walk the list deciding for each position whether it is in the subsequence. At the end, count the choice if its sum is odd. The empty choice has sum 0, which is even, so it never counts. There are 2^n choices.',
    watch: ['MOD', 'i', 'sum', 'skip', 'take'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  function pick(i, sum) {
    if (i === nums.length) {
      return sum % 2 === 1 ? 1 : 0;
    }
    const skip = pick(i + 1, sum);
    const take = pick(i + 1, sum + nums[i]);
    return (skip + take) % MOD;
  }
  return pick(0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'At full size the count is astronomically large, so it is reported modulo this prime.', 'A named constant used when the two branches are added.', 'Writing the literal inline would be easy to mistype.', 'Counting answers reported modulo a prime.'),
      N(3, 'Declares pick(i, sum): odd-sum choices for positions i onward, given the sum so far.', 'Each position is either in or out, and only the final sum decides.', 'i is the next position, sum the total of the numbers taken so far.', 'Carrying only the parity of sum would already be the smarter state.', 'A take-or-skip enumeration of subsets.'),
      N(4, 'Checks whether every position has been decided.', 'A finished choice is one subsequence (possibly empty).', 'i equal to the length ends the choice.', 'Counting at the last position would need its own rule.', 'The base case of a subset search.'),
      N(5, 'Counts the choice if its sum is odd.', 'Only odd sums are wanted; the empty choice has sum 0.', 'Returns 1 for an odd sum and 0 otherwise.', 'Checking sum & 1 is the same test.', 'Scoring one leaf of a counting search.'),
      N(7, 'Counts the choices that leave nums[i] out.', 'Leaving it out keeps the sum unchanged.', 'pick(i + 1, sum).', 'Both branches could be summed in one expression, which hides the two choices.', 'The "skip" branch of a subset search.'),
      N(8, 'Counts the choices that put nums[i] in.', 'Taking it adds nums[i] to the sum.', 'pick(i + 1, sum + nums[i]).', 'Adding only nums[i] % 2 keeps the same parity with smaller numbers.', 'The "take" branch of a subset search.'),
      N(9, 'Adds both branches.', 'Every subsequence either skips or takes nums[i], never both.', '(skip + take) reduced modulo MOD.', 'Skipping the modulus is safe at these sizes but not at the real ones.', 'The sum rule of counting.'),
      N(11, 'Starts at position 0 with nothing taken.', 'The empty prefix has sum 0.', 'Calls pick(0, 0) once from solve.', 'Starting with each first number separately would repeat code.', 'Kicking off a subset enumeration.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every one of the 2^n take-or-skip choices is reached once; the recursion is n calls deep.' },
  },
  better: {
    name: 'Keep only the parity, memoised',
    idea: 'Whether the final sum is odd depends only on the parity of the sum so far, not its value. The state becomes (position, parity): 2(n + 1) states, each computed once from its skip and take branches.',
    watch: ['MOD', 'memo', 'i', 'parity', 'key', 'skip', 'take'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  const memo = new Array(2 * (nums.length + 1)).fill(-1);
  function ways(i, parity) {
    if (i === nums.length) {
      return parity;
    }
    const key = 2 * i + parity;
    if (memo[key] !== -1) {
      return memo[key];
    }
    const skip = ways(i + 1, parity);
    const take = ways(i + 1, (parity + nums[i]) % 2);
    memo[key] = (skip + take) % MOD;
    return memo[key];
  }
  return ways(0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'Counts are reported modulo this prime.', 'A named constant used when the branches are added.', 'BigInt would avoid the modulus but the problem asks for it.', 'Counting answers reported modulo a prime.'),
      N(3, 'Makes one memo slot per (position, parity), all -1.', 'Each state is reached from both parities of the previous position.', '2 · (n + 1) entries; -1 means not computed.', 'A Map keyed by "i,parity" works too.', 'Top-down dynamic programming on a small state.'),
      N(4, 'Declares ways(i, parity): odd-sum completions from position i.', 'Only the parity of the sum so far affects the outcome.', 'parity is 0 for even and 1 for odd.', 'Carrying the full sum would make every state different and block caching.', 'Shrinking a state to what the future needs.'),
      N(5, 'Checks whether every position has been decided.', 'A finished choice either has an odd sum or not.', 'i equal to the length.', 'Testing at the last position needs both choices handled there.', 'The base case of the recursion.'),
      N(6, 'Returns 1 for an odd finished sum, 0 for even.', 'The parity itself is the right count: one subsequence or none.', 'Returns parity directly; the empty choice arrives with parity 0.', 'Writing parity === 1 ? 1 : 0 is the same, longer.', 'A base case whose value is the state.'),
      N(8, 'Computes this state\'s memo slot.', 'Each (i, parity) needs its own place.', 'key = 2 · i + parity.', 'A 2-D array memo[i][parity] is the same table.', 'Flattening a two-part state.'),
      N(9, 'Checks whether this state was already counted.', 'Both parities at position i call the same two states at i + 1.', 'Anything other than -1 is a finished count.', 'Without the check the calls double at each position.', 'The cache lookup of memoised recursion.'),
      N(10, 'Returns the stored count.', 'It was worked out once already.', 'Reads memo[key] straight back.', 'Recomputing gives the same number with more work.', 'A cache hit in memoised recursion.'),
      N(12, 'Counts completions that leave nums[i] out.', 'The parity is unchanged.', 'ways(i + 1, parity).', 'Merging both branches into one line hides the choice.', 'The "skip" branch.'),
      N(13, 'Counts completions that put nums[i] in.', 'Taking nums[i] flips the parity when nums[i] is odd.', 'ways(i + 1, (parity + nums[i]) % 2).', 'XOR with nums[i] & 1 gives the same parity.', 'The "take" branch with a parity update.'),
      N(14, 'Stores the total for this state.', 'Later calls with the same state reuse it.', 'Adds both branches modulo MOD into memo[key].', 'Returning without storing would lose the saving.', 'Filling the cache.'),
      N(15, 'Returns the count for this state.', 'The caller adds it to its own branches.', 'Reads back memo[key].', 'Returning the sum expression directly would skip the cache write.', 'Ending a memoised call.'),
      N(17, 'Starts at position 0 with an even (empty) sum.', 'Nothing has been taken yet.', 'Calls ways(0, 0) once from solve.', 'Filling the memo from the end with a loop is the bottom-up form.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 2(n + 1) states, each computed once from two lookups; the memo and the call stack are O(n).' },
  },
  optimal: {
    name: 'Two running counts: even-sum and odd-sum',
    idea: 'Keep even and odd: the non-empty subsequences seen so far with an even or an odd sum. A new number x either joins each of them or not, or starts alone. An even x keeps parities; an odd x swaps them. One pass, two numbers.',
    watch: ['MOD', 'even', 'odd', 'nextEven', 'nextOdd', 'i'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  let even = 0;
  let odd = 0;
  let nextEven = 0;
  let nextOdd = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] % 2 === 0) {
      nextEven = (even + even + 1) % MOD;
      nextOdd = (odd + odd) % MOD;
    } else {
      nextEven = (even + odd) % MOD;
      nextOdd = (odd + even + 1) % MOD;
    }
    even = nextEven;
    odd = nextOdd;
  }
  return odd;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'Counts are reported modulo this prime.', 'Every new count is reduced right away so it stays exact.', 'Reducing only at the end would overflow at full size.', 'Counting answers reported modulo a prime.'),
      N(3, 'Starts the even-sum count at 0.', 'No numbers seen yet means no non-empty subsequences.', 'A plain zero; the empty subsequence is left out on purpose.', 'Counting the empty one as even and subtracting it later also works.', 'Seeding a two-state count.'),
      N(4, 'Starts the odd-sum count at 0.', 'Nothing has an odd sum yet.', 'A plain zero, the answer for an empty list.', 'Keeping both counts in a two-entry array is the same thing.', 'Seeding a two-state count.'),
      N(5, 'Declares the next even-sum count.', 'The new counts must be built from the old ones before either is overwritten.', 'A holder, declared before the loop so it is visible on every step.', 'A destructuring assignment would update both at once.', 'Double-buffering a state update.'),
      N(6, 'Declares the next odd-sum count.', 'It pairs with nextEven.', 'A holder, declared before the loop.', 'A destructuring assignment would update both at once.', 'Double-buffering a state update.'),
      N(7, 'Adds the numbers one at a time.', 'Each new number extends every earlier subsequence or starts a new one.', 'i runs over every position once.', 'Recursing over positions is the memo version of the same idea.', 'Bottom-up dynamic programming over a prefix.'),
      N(8, 'Checks whether nums[i] is even.', 'An even number keeps a sum\'s parity; an odd one flips it.', 'nums[i] % 2 === 0.', 'A bit test (nums[i] & 1) === 0 is the same.', 'Branching on the type of the new item.'),
      N(9, 'Even sums after an even number.', 'Old even ones without it, old even ones with it, and the number alone.', 'even + even + 1, modulo MOD.', 'Writing 2 · even + 1 is the same arithmetic.', 'A transition that keeps parity.'),
      N(10, 'Odd sums after an even number.', 'Old odd ones without it and with it; alone it is even.', 'odd + odd, modulo MOD.', 'Writing 2 · odd is the same arithmetic.', 'A transition that keeps parity.'),
      N(12, 'Even sums after an odd number.', 'Old even ones without it, plus old odd ones that become even with it.', 'even + odd, modulo MOD.', 'The closed form 2^(i) for a later stage needs a proof; this stays mechanical.', 'A transition that swaps parity.'),
      N(13, 'Odd sums after an odd number.', 'Old odd ones without it, old even ones with it, and the number alone.', 'odd + even + 1, modulo MOD.', 'Forgetting the + 1 drops the one-number subsequence.', 'A transition that swaps parity.'),
      N(15, 'Rolls the even count forward.', 'The old value is no longer needed.', 'Assigns nextEven to even.', 'Updating even before computing nextOdd would use the wrong value.', 'Rolling a state forward.'),
      N(16, 'Rolls the odd count forward.', 'Both counts now cover one more number.', 'Assigns nextOdd to odd.', '[even, odd] = [nextEven, nextOdd] does both at once.', 'Rolling a state forward.'),
      N(18, 'Returns the number of odd-sum subsequences.', 'odd counts exactly the non-empty subsequences with an odd total.', 'Already reduced modulo MOD.', 'Returning even + odd would count all non-empty subsequences.', 'Reading the answer off a split count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n numbers with constant work each; only four counts are kept.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. A subsequence keeps some of the positions (at least one) in their original order. Count the subsequences whose numbers add up to an odd total. Different sets of positions count separately even if their values match. Report the count modulo 1,000,000,007.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One whole number: how many subsequences have an odd sum, reduced modulo 1,000,000,007.',
    intuition: 'Only parity matters. Every subsequence so far either does or does not take the next number; an even number keeps its parity and an odd one flips it. Two running counts, even-sum and odd-sum, carry all the information.',
    bruteForce: 'Try all 2^n take-or-skip choices and count those with an odd sum: O(2^n) time.',
    optimal: 'Update (even, odd) per number: an even x gives (2·even + 1, 2·odd); an odd x gives (even + odd, odd + even + 1). O(n) time, O(1) memory. (It also equals 2^(n-1) whenever at least one number is odd.)',
    edgeCases: ['A single odd number → 1.', 'A single even number → 0.', 'All numbers even → 0, since every sum is even.', 'Values up to 10^9 in the original: only parity is used, so nothing overflows.'],
    mistakes: ['Starting the even count at 1 for the empty subsequence while keeping the + 1 terms, which counts the lone number twice.', 'Treating equal values as one subsequence; positions make them different.', 'Forgetting the "number on its own" + 1 term.'],
    hints: ['Does the exact sum matter, or only whether it is odd?', 'When you add a new number, what happens to each existing subsequence with and without it?', 'What changes if the new number is even rather than odd?'],
    interview: 'Give the take/skip recursion, reduce the state to parity, then roll it into two counters. Mention the 2^(n-1) closed form (pair each subset with itself toggled by one odd element) as a check.',
  },
  examples: [
    { name: 'Mixed odds and evens', raw: { nums: '3, 8, 5, 6, 7' }, why: 'Both branches of the update run; with an odd number present the answer is 2^4 = 16.' },
    { name: 'A single even number', raw: { nums: '4' }, why: 'The smallest case with no odd sum: 0.' },
    { name: 'A single odd number', raw: { nums: '9' }, why: 'The only non-empty subsequence is [9], which is odd: 1.' },
    { name: 'All even', raw: { nums: '2, 4, 6, 10' }, why: 'Every sum of even numbers is even, so 0.' },
    { name: 'Equal values at two positions', raw: { nums: '1, 1' }, why: '[1] from the first position and [1] from the second count separately: 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const evenOnly = rand() < 0.2;
    const nums = Array.from({ length: n }, () => (evenOnly ? 2 * randInt(rand, 1, MAX_VAL / 2) : randInt(rand, 1, MAX_VAL)));
    return { nums: nums.join(', ') };
  },
});
