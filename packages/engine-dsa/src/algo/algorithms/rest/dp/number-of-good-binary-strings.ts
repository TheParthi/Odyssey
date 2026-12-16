import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly minLength: number;
  readonly maxLength: number;
  readonly oneGroup: number;
  readonly zeroGroup: number;
}

const MAX_LEN = 7;
const MOD = 1_000_000_007;

const header = solveNote(
  'returns how many good binary strings have a length between minLength and maxLength, modulo 1,000,000,007',
  'minLength, maxLength, oneGroup and zeroGroup',
  'A plain function is enough: four numbers in, one count out.',
  'Counting strings built from fixed-size pieces, like climbing stairs with two step sizes.',
);

function draw(v: Vars, input: In): Viz {
  const table = Array.isArray(v['dp']) ? (v['dp'] as number[]) : Array.isArray(v['memo']) ? (v['memo'] as number[]) : null;
  const at = typeof v['i'] === 'number' ? v['i'] : typeof v['len'] === 'number' ? v['len'] : -1;
  const marks: Record<string, number> = {};
  if (table !== null) {
    if (at >= 0 && at < table.length) marks[typeof v['i'] === 'number' ? 'i' : 'len'] = at;
    return arrayViz(table, { marks, highlight: Object.values(marks), range: [Math.min(input.minLength, table.length - 1), table.length - 1] });
  }
  const lengths = Array.from({ length: input.maxLength + 1 }, (_, k) => k);
  if (at >= 0 && at < lengths.length) marks['len'] = at;
  return arrayViz(lengths, { marks, highlight: Object.values(marks), range: [input.minLength, input.maxLength] });
}

export const numberOfGoodBinaryStrings = problem<In, number>({
  id: 'number-of-good-binary-strings',
  title: 'Number of Good Binary Strings',
  source: restCredit(662, 'Number of Good Binary Strings', [
    page('TakeUForward practice page: "Number of Good Binary Strings"', 'https://takeuforward.org/practice/dsa/number-of-good-binary-strings'),
    doocs(2533, 'Number of Good Binary Strings'),
    leetcode('number-of-good-binary-strings', 2533, 'Number of Good Binary Strings'),
  ]),
  family: 'dp',
  catalogueIds: ['t0662'],
  fields: [
    { name: 'minLength', label: 'Shortest length', hint: `A whole number from 1 to ${S(MAX_LEN)}, at most the longest length.` },
    { name: 'maxLength', label: 'Longest length', hint: `A whole number from 1 to ${S(MAX_LEN)}.` },
    { name: 'oneGroup', label: 'Ones block size', hint: 'A whole number from 1 to the longest length: every run of 1s must be a multiple of it.' },
    { name: 'zeroGroup', label: 'Zeros block size', hint: 'A whole number from 1 to the longest length: every run of 0s must be a multiple of it.' },
  ],
  limits: `1 ≤ minLength ≤ maxLength ≤ ${S(MAX_LEN)}; 1 ≤ oneGroup, zeroGroup ≤ maxLength. (The original allows lengths up to 100,000; ${S(MAX_LEN)} keeps the plain search, which visits every good string, within the step budget.)`,
  parse(raw): Parsed<In> {
    const mn = intValue(raw['minLength'], 'minLength', 1, MAX_LEN);
    if (!mn.ok) return mn;
    const mx = intValue(raw['maxLength'], 'maxLength', 1, MAX_LEN);
    if (!mx.ok) return mx;
    if (mn.input > mx.input) return err('minLength', `The shortest length ${S(mn.input)} is more than the longest length ${S(mx.input)}.`);
    const one = intValue(raw['oneGroup'], 'oneGroup', 1, mx.input);
    if (!one.ok) return one;
    const zero = intValue(raw['zeroGroup'], 'zeroGroup', 1, mx.input);
    if (!zero.ok) return zero;
    return { ok: true, input: { minLength: mn.input, maxLength: mx.input, oneGroup: one.input, zeroGroup: zero.input } };
  },
  oracle({ minLength, maxLength, oneGroup, zeroGroup }) {
    let count = 0;
    for (let len = minLength; len <= maxLength; len++) {
      for (let bits = 0; bits < 2 ** len; bits++) {
        const s = bits.toString(2).padStart(len, '0');
        const runs = s.match(/0+|1+/g) ?? [];
        if (runs.every((r) => r.length % (r[0] === '1' ? oneGroup : zeroGroup) === 0)) count++;
      }
    }
    return count % MOD;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Grow every good string block by block',
    idea: 'A good string is a row of blocks: oneGroup 1s or zeroGroup 0s at a time (a long run is just several blocks side by side). Start empty, try adding each kind of block while the length stays within maxLength, and count every string whose length is at least minLength. Every good string is visited once.',
    watch: ['len', 'count'],
    listing: `function solve({ minLength, maxLength, oneGroup, zeroGroup }) {
  const MOD = 1000000007;
  function grow(len) {
    let count = 0;
    if (len >= minLength) {
      count = 1;
    }
    if (len + oneGroup <= maxLength) {
      count = (count + grow(len + oneGroup)) % MOD;
    }
    if (len + zeroGroup <= maxLength) {
      count = (count + grow(len + zeroGroup)) % MOD;
    }
    return count;
  }
  return grow(0);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'The real counts grow far past what a number holds exactly, so the problem asks for the remainder.', 'A constant used after every addition.', 'Writing 1e9 + 7 gives the same value.', 'Any counting problem that reports its answer modulo a prime.'),
      N(3, 'Declares grow(len): how many good strings of length minLength..maxLength start with the string built so far, of length len.', 'Only the length matters for what can still be added, not the actual bits.', 'The function counts this string (if long enough) plus every longer extension.', 'Passing the string itself works but is not needed for counting.', 'A counting recursion over string length.'),
      N(4, 'Starts the count for this string at 0.', 'Whether the string itself counts and how many extensions count are added next.', 'A zero accumulator.', 'Returning a sum expression directly is shorter but harder to step through.', 'Summing over choices.'),
      N(5, 'Checks whether the string built so far is long enough to count.', 'Only lengths from minLength to maxLength are wanted.', 'Compares len with minLength; the length can never pass maxLength here.', 'Counting only at the very end of a path would miss shorter valid strings.', 'Counting partial results that already qualify.'),
      N(6, 'Counts the string built so far as one good string.', 'It is made only of whole blocks, so every run is a multiple of its block size.', 'count becomes 1.', 'count += 1 says the same thing.', 'Counting the current node of a search tree.'),
      N(8, 'Checks whether a block of oneGroup 1s still fits.', 'Strings longer than maxLength are never counted.', 'Compares len + oneGroup with maxLength.', 'Recursing anyway and returning 0 when too long costs extra calls.', 'Pruning a branch that overshoots.'),
      N(9, 'Adds every good string that continues with a block of 1s.', 'Each such string is new: it differs from the 0-block branch at this position.', 'grow(len + oneGroup), added and reduced modulo MOD.', 'Skipping the modulo is safe for these small sizes, but not for the real limits.', 'The sum rule of counting.'),
      N(11, 'Checks whether a block of zeroGroup 0s still fits.', 'The same length limit applies to the other block.', 'Compares len + zeroGroup with maxLength.', 'Merging both checks into a loop over [oneGroup, zeroGroup] works too.', 'Pruning a branch that overshoots.'),
      N(12, 'Adds every good string that continues with a block of 0s.', 'These strings differ from the 1-block ones at this position, so nothing is counted twice.', 'grow(len + zeroGroup), added modulo MOD.', 'Both block sizes may be equal; the blocks still differ by their digit.', 'The sum rule of counting.'),
      N(14, 'Returns the count for strings starting this way.', 'The caller adds it to its own total.', 'count, already reduced modulo MOD.', 'Collecting the strings themselves would be enumeration, not counting.', 'Ending a counting recursion.'),
      N(16, 'Starts from the empty string, length 0.', 'Every good string grows out of the empty one.', 'grow(0); length 0 itself never counts because minLength ≥ 1.', 'Looping over lengths and calling a separate counter per length repeats work.', 'Kicking off a recursion.'),
    ],
    complexity: { time: 'O(2^maxLength)', space: 'O(maxLength)', reason: 'One call per good string of length up to maxLength — up to about 2^(maxLength + 1) of them when both blocks have size 1; the call stack is at most maxLength deep.' },
  },
  better: {
    name: 'The same growth, memoised on the length',
    idea: 'The number of ways to finish a string depends only on its current length, not on its bits. Many different prefixes share a length, so cache grow(len) in an array and compute each length once.',
    watch: ['len', 'count', 'memo'],
    listing: `function solve({ minLength, maxLength, oneGroup, zeroGroup }) {
  const MOD = 1000000007;
  const memo = new Array(maxLength + 1).fill(-1);
  function grow(len) {
    if (memo[len] !== -1) {
      return memo[len];
    }
    let count = 0;
    if (len >= minLength) {
      count = 1;
    }
    if (len + oneGroup <= maxLength) {
      count = (count + grow(len + oneGroup)) % MOD;
    }
    if (len + zeroGroup <= maxLength) {
      count = (count + grow(len + zeroGroup)) % MOD;
    }
    memo[len] = count;
    return count;
  }
  return grow(0);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'The real counts overflow, so the problem asks for the remainder.', 'A constant used after every addition.', 'Writing 1e9 + 7 gives the same value.', 'Counting problems reported modulo a prime.'),
      N(3, 'Makes one cache slot per length 0..maxLength, all -1.', 'grow(len) is asked for again by every prefix of that length.', '-1 marks "not computed"; real counts are never negative.', 'A Map works too; an array indexed by length is simpler.', 'Top-down dynamic programming on one number.'),
      N(4, 'Declares grow(len): how many wanted good strings extend a prefix of length len.', 'The answer depends only on len, which is what makes caching correct.', 'Same body as the plain search, plus the cache.', 'Keeping the prefix as a parameter would make every call unique.', 'A recursion whose state is one number.'),
      N(5, 'Checks whether this length is already worked out.', 'If so, the whole subtree of extensions can be skipped.', 'Anything other than -1 is a finished count.', 'Without it, the calls branch like Fibonacci.', 'The cache lookup of memoised recursion.'),
      N(6, 'Returns the stored count for this length.', 'An earlier prefix of the same length already counted its extensions.', 'Reads memo[len].', 'Recomputing gives the same number after many calls.', 'A cache hit in memoised recursion.'),
      N(8, 'Starts the count for this length at 0.', 'The string itself and its extensions are added next.', 'A zero accumulator.', 'A single return expression is shorter but harder to step through.', 'Summing over choices.'),
      N(9, 'Checks whether a prefix of this length is itself long enough to count.', 'Only lengths from minLength up are wanted.', 'Compares len with minLength.', 'Counting only at maxLength would miss shorter strings.', 'Counting partial results that qualify.'),
      N(10, 'Counts the prefix itself as one good string.', 'It is made of whole blocks, so it is good.', 'count becomes 1.', 'count += 1 means the same.', 'Counting the current node.'),
      N(12, 'Checks whether a block of 1s still fits.', 'Lengths above maxLength are never counted.', 'Compares len + oneGroup with maxLength.', 'Guarding inside the callee instead costs extra calls.', 'Pruning a branch that overshoots.'),
      N(13, 'Adds the strings that continue with a block of 1s.', 'They differ from the 0-block strings at this position.', 'grow(len + oneGroup), added modulo MOD.', 'Skipping the modulo is safe only for small sizes.', 'The sum rule of counting.'),
      N(15, 'Checks whether a block of 0s still fits.', 'The same length limit applies.', 'Compares len + zeroGroup with maxLength.', 'A loop over both block sizes is an alternative.', 'Pruning a branch that overshoots.'),
      N(16, 'Adds the strings that continue with a block of 0s.', 'They are new strings, never counted by the 1-block branch.', 'grow(len + zeroGroup), added modulo MOD.', 'Equal block sizes still give different strings.', 'The sum rule of counting.'),
      N(18, 'Saves the count for this length.', 'The next prefix of this length reads it instead of recursing.', 'memo[len] = count.', 'Leaving this out turns the code back into the plain search.', 'The cache write of memoised recursion.'),
      N(19, 'Returns the count for this length.', 'The caller adds it to its own total.', 'count, also stored in memo.', 'Returning memo[len] is the same value.', 'Ending a memoised call.'),
      N(21, 'Starts from the empty prefix, length 0.', 'Every good string grows out of it.', 'grow(0); length 0 never counts since minLength ≥ 1.', 'Filling the table from the other end removes the recursion (the optimal approach).', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(maxLength)', space: 'O(maxLength)', reason: 'Each length from 0 to maxLength is computed once with two lookups; the cache and the call stack are O(maxLength).' },
  },
  optimal: {
    name: 'Bottom-up count of good strings per exact length',
    idea: 'dp[i] = the number of good strings of length exactly i. The last block is either oneGroup 1s or zeroGroup 0s, so dp[i] = dp[i - oneGroup] + dp[i - zeroGroup], with dp[0] = 1 for the empty string. Add up dp[minLength..maxLength] while filling the table.',
    watch: ['i', 'dp', 'ans'],
    listing: `function solve({ minLength, maxLength, oneGroup, zeroGroup }) {
  const MOD = 1000000007;
  const dp = new Array(maxLength + 1).fill(0);
  dp[0] = 1;
  let ans = 0;
  let i;
  for (i = 1; i <= maxLength; i++) {
    if (i >= oneGroup) {
      dp[i] = (dp[i] + dp[i - oneGroup]) % MOD;
    }
    if (i >= zeroGroup) {
      dp[i] = (dp[i] + dp[i - zeroGroup]) % MOD;
    }
    if (i >= minLength) {
      ans = (ans + dp[i]) % MOD;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'Counts for long lengths overflow, so everything is kept as a remainder.', 'A constant used after every addition.', 'Writing 1e9 + 7 gives the same value.', 'Counting problems reported modulo a prime.'),
      N(3, 'Makes dp, one count per exact length 0..maxLength, all 0.', 'Each length is built from two shorter lengths.', 'new Array(maxLength + 1).fill(0).', 'Keeping only the last max(oneGroup, zeroGroup) values saves memory but is harder to read.', 'A one-dimensional counting table.'),
      N(4, 'Sets dp[0] = 1: the empty string.', 'It is the one way to have built nothing, and every good string starts from it.', 'A plain assignment.', 'Seeding dp[oneGroup] and dp[zeroGroup] by hand instead is error-prone when they are equal.', 'The base case of a "ways to reach" table.'),
      N(5, 'Starts the answer at 0.', 'Counts for lengths minLength..maxLength are added as they are finished.', 'A zero accumulator.', 'Summing a slice of dp after the loop works too.', 'Summing a range of a table.'),
      N(6, 'Declares the loop counter once.', 'It stays visible in the variables panel across the loop.', 'let i, set by the loop.', 'Declaring it in the for header is more usual.', 'A loop variable declared before its loop.'),
      N(7, 'Fills the lengths 1 to maxLength in order.', 'Each length only needs shorter lengths, already filled.', 'i runs from 1 up to maxLength.', 'Recursion from maxLength down does the same in reverse.', 'Bottom-up dynamic programming.'),
      N(8, 'Checks whether a block of 1s fits in length i.', 'Index i - oneGroup must not be negative.', 'Compares i with oneGroup.', 'Starting a second loop at oneGroup splits the logic.', 'Guarding a transition.'),
      N(9, 'Adds the strings of length i that end with a block of 1s.', 'Each is a good string of length i - oneGroup with the block put on the end.', 'dp[i] += dp[i - oneGroup], modulo MOD.', 'Pushing forward from i to i + oneGroup is the same recurrence.', 'The "last piece" recurrence of counting.'),
      N(11, 'Checks whether a block of 0s fits in length i.', 'Index i - zeroGroup must not be negative.', 'Compares i with zeroGroup.', 'Merging both checks into a loop over the two sizes works too.', 'Guarding a transition.'),
      N(12, 'Adds the strings of length i that end with a block of 0s.', 'These end in a 0, so they never overlap the ones ending in a 1.', 'dp[i] += dp[i - zeroGroup], modulo MOD.', 'Equal block sizes still give distinct strings, so both additions are right.', 'The "last piece" recurrence of counting.'),
      N(14, 'Checks whether length i is in the wanted range.', 'Only lengths from minLength up count; the loop already stops at maxLength.', 'Compares i with minLength.', 'Adding all lengths and subtracting the short ones is roundabout.', 'Filtering a running total.'),
      N(15, 'Adds the good strings of length i to the answer.', 'Strings of different lengths are always different.', 'ans += dp[i], modulo MOD.', 'Summing after the loop gives the same total.', 'Accumulating a range sum.'),
      N(18, 'Returns the total for lengths minLength..maxLength.', 'Every wanted length has been added.', 'ans, already reduced modulo MOD.', 'Returning dp[maxLength] alone would only count one length.', 'Reading the answer off a table.'),
    ],
    complexity: { time: 'O(maxLength)', space: 'O(maxLength)', reason: 'One pass over the lengths with two additions each; the dp table has maxLength + 1 entries.' },
  },
  teaching: {
    statement: 'A binary string is good when every maximal run of consecutive 1s has a length that is a multiple of oneGroup, and every maximal run of consecutive 0s has a length that is a multiple of zeroGroup. Count the good strings whose length is between minLength and maxLength (both included), and give the count modulo 1,000,000,007.',
    inputFormat: 'minLength and maxLength: the length range. oneGroup: the block size for runs of 1s. zeroGroup: the block size for runs of 0s.',
    outputFormat: 'One whole number: the number of good strings in the length range, modulo 1,000,000,007.',
    intuition: 'Cut every run into blocks of its size: a good string is exactly a sequence of "oneGroup 1s" and "zeroGroup 0s" blocks, and each sequence gives a different string. So it is the stair-climbing count with steps oneGroup and zeroGroup.',
    bruteForce: 'Grow strings block by block from the empty string and count those in the length range: one call per good string, exponential in maxLength.',
    optimal: 'dp[i] = dp[i - oneGroup] + dp[i - zeroGroup] with dp[0] = 1, summed over i = minLength..maxLength: O(maxLength) time and memory.',
    edgeCases: ['minLength = maxLength = 1 with both block sizes 1: "0" and "1", so 2.', 'Block sizes larger than every allowed length except one, so only single-run strings count.', 'oneGroup = zeroGroup: blocks still differ by their digit, so both additions count.', 'Up to length 100,000 in the original: a quadratic or exponential method is far too slow.'],
    mistakes: ['Thinking a run of 1s must be exactly oneGroup long instead of any multiple of it.', 'Forgetting dp[0] = 1, which makes every count 0.', 'Summing only dp[maxLength] instead of the whole range, or forgetting the modulo.'],
    hints: ['A run of 6 ones with oneGroup = 3 is two blocks of three side by side. What does every good string look like in blocks?', 'How many good strings of length i end with a block of 1s?'],
    interview: 'Spot the reduction to "count sequences of two step sizes", give dp[i] = dp[i - a] + dp[i - b], sum the range, and mention the modulo and the O(maxLength) bound.',
  },
  examples: [
    { name: 'Blocks of one and two', raw: { minLength: '3', maxLength: '5', oneGroup: '1', zeroGroup: '2' }, why: 'Several prefixes share a length, so the cache is reused: 3 + 5 + 8 = 16 good strings.' },
    { name: 'Only short strings, size-1 blocks', raw: { minLength: '1', maxLength: '1', oneGroup: '1', zeroGroup: '1' }, why: 'The smallest case: "0" and "1" are both good, so 2.' },
    { name: 'Big zero blocks', raw: { minLength: '2', maxLength: '6', oneGroup: '2', zeroGroup: '3' }, why: 'Some lengths cannot be built at all (length 1 for example); 0s only come in threes.' },
    { name: 'One block size larger than the range', raw: { minLength: '4', maxLength: '5', oneGroup: '1', zeroGroup: '5' }, why: 'A block of 0s fits only in the length-5 strings, so most good strings are all 1s.' },
  ],
  generate(rand) {
    const mx = randInt(rand, 1, MAX_LEN);
    const mn = randInt(rand, 1, mx);
    return { minLength: S(mn), maxLength: S(mx), oneGroup: S(randInt(rand, 1, mx)), zeroGroup: S(randInt(rand, 1, mx)) };
  },
});
