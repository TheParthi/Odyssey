import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 5;
const MAX_K = 1e15;

const header = solveNote(
  'counts the ways to multiply by, divide by or skip each number in turn so that 1 ends exactly at k',
  'nums (the numbers, used in order) and k (the target value)',
  'A plain function is enough: the count depends only on the list and the target.',
  'Counting choice sequences whose combined effect must hit an exact value.',
);

function picOf(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const table = v['next'] instanceof Map ? (v['next'] as Map<string, number>) : v['ways'] instanceof Map ? (v['ways'] as Map<string, number>) : null;
  if (table !== null) {
    const hot = typeof v['to'] === 'string' ? v['to'] : null;
    return hashViz(input.nums, table, null, hot, hot === null ? null : table.has(hot));
  }
  const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
  return arrayViz(input.nums, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i], settled: i === null ? [] : Array.from({ length: i }, (_, k): number => k) });
}

export const countingSequencesToK = problem<In, number>({
  id: 'counting-sequences-to-k',
  title: 'Counting Sequences to K',
  source: restCredit(1366, 'Counting Sequences to K', [tufPage('counting-sequences-to-k', 'Counting Sequences to K')]),
  family: 'dp',
  catalogueIds: ['t1366'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from 1 to 6, separated by commas. 1 to ${S(MAX_N)} of them, used in this order.` },
    { name: 'k', label: 'Target k', hint: 'A whole number from 1 to 1000000000000000 (10^15).' },
  ],
  limits: `1–${S(MAX_N)} numbers, each 1–6; k from 1 to 10^15. (The original allows up to 19 numbers; five keep all 3^n choice sequences of the brute force traceable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 6 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    let total = 0;
    const codes = 3 ** nums.length;
    for (let code = 0; code < codes; code++) {
      let top = 1n;
      let bottom = 1n;
      let rest = code;
      for (const x of nums) {
        const pick = rest % 3;
        rest = Math.floor(rest / 3);
        if (pick === 0) top *= BigInt(x);
        else if (pick === 1) bottom *= BigInt(x);
      }
      if (top === BigInt(k) * bottom) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: picOf,
  brute: {
    name: 'Try every choice, keep the value as a fraction',
    idea: 'Recursively try all three choices for each number, carrying the value as an exact fraction top / bottom. At the end a sequence counts when top equals k times bottom. Every one of the 3^n sequences is visited, so this is only usable for very short lists.',
    watch: ['i', 'top', 'bottom', 'x'],
    listing: `function solve({ nums, k }) {
  function count(i, top, bottom) {
    if (i === nums.length) return top === k * bottom ? 1 : 0;
    const x = nums[i];
    return count(i + 1, top * x, bottom) + count(i + 1, top, bottom * x) + count(i + 1, top, bottom);
  }
  return count(0, 1, 1);
}`,
    notes: [
      header,
      N(2, 'Declares count, the number of good sequences from index i on.', 'The choices for the remaining numbers are independent of how the value was reached.', 'i is the next number to decide; top / bottom is the value so far as a fraction.', 'Using floating-point division would risk rounding errors such as 1/3 * 3.', 'Recursive enumeration of every option at every position.'),
      N(3, 'At the end of the list, counts 1 if the value equals k, else 0.', 'Every number has been decided, so this sequence is either good or not.', 'top / bottom = k is tested as top = k * bottom, staying in whole numbers.', 'Reducing the fraction first is unnecessary for an equality test.', 'The base case of a counting recursion.'),
      N(4, 'Reads x, the number being decided now.', 'All three branches below use the same number.', 'A plain read of nums[i].', 'Repeating nums[i] in each branch works but reads worse.', 'Naming the current item before branching.'),
      N(5, 'Adds the counts of multiplying, dividing and skipping.', 'Different choices give different sequences, so their counts add up.', 'Multiply grows top, divide grows bottom, skip changes neither.', 'Memoising on (i, top, bottom) would collapse repeats; the plain version does not.', 'Branching three ways and summing the results.'),
      N(7, 'Starts the count at index 0 with the value 1 / 1.', 'The running value begins at 1 before any number is used.', 'count(0, 1, 1) explores the whole tree of choices.', 'Starting from the end and working back is the same tree.', 'Launching a recursive search.'),
    ],
    complexity: { time: 'O(3^n)', space: 'O(n)', reason: 'Every number has three choices, so all 3^n sequences are visited; the recursion is n calls deep.' },
  },
  optimal: {
    name: 'Count prime exponents with a DP map',
    idea: 'Every number from 1 to 6 is built from the primes 2, 3 and 5, so the running value is always 2^a·3^b·5^c with whole (possibly negative) exponents. Keep a map from exponent triple to the number of sequences reaching it; each number adds, subtracts or leaves its own exponents. The answer is the count at k\'s exponents, or 0 if k has another prime factor.',
    watch: ['exps', 'primes', 'target', 'rest', 'p', 'ways', 'x', 'a', 'b', 'c', 'next', 'key', 'cnt', 'u', 'v', 'w', 's', 'to'],
    listing: `function solve({ nums, k }) {
  const exps = [[0, 0, 0], [0, 0, 0], [1, 0, 0], [0, 1, 0], [2, 0, 0], [0, 0, 1], [1, 1, 0]];
  const primes = [2, 3, 5];
  const target = [0, 0, 0];
  let rest = k;
  for (let p = 0; p < 3; p++) {
    while (rest % primes[p] === 0) {
      rest = rest / primes[p];
      target[p]++;
    }
  }
  if (rest !== 1) return 0;
  let ways = new Map([['0,0,0', 1]]);
  for (const x of nums) {
    const [a, b, c] = exps[x];
    const next = new Map();
    for (const [key, cnt] of ways) {
      const [u, v, w] = key.split(',').map(Number);
      for (const s of [1, -1, 0]) {
        const to = [u + s * a, v + s * b, w + s * c].join(',');
        next.set(to, (next.get(to) ?? 0) + cnt);
      }
    }
    ways = next;
  }
  return ways.get(target.join(',')) ?? 0;
}`,
    notes: [
      header,
      N(2, 'Lists the exponents of 2, 3 and 5 in each number 0 to 6.', 'The value only ever changes by these exponents, so the numbers themselves are not needed.', 'exps[6] = [1, 1, 0] because 6 = 2·3; index 0 is unused.', 'Factorising each number on the fly gives the same triples with more code.', 'Replacing values by their prime-exponent vectors.'),
      N(3, 'Lists the primes 2, 3 and 5.', 'They are the only primes that divide a number from 1 to 6.', 'Used to factorise k into exponents.', 'Hard-coding three loops, one per prime, would repeat code.', 'Factorising over a small known set of primes.'),
      N(4, 'Starts k\'s exponent triple at zero.', 'The target state of the DP is k written as 2^a·3^b·5^c.', 'One counter per prime, filled by the loop below.', 'Keeping k itself and comparing values would need fractions.', 'Turning a target value into a target state.'),
      N(5, 'Copies k into rest, the part not yet factorised.', 'Dividing out 2s, 3s and 5s must leave 1 if k is reachable at all.', 'A let, because it shrinks in the loop.', 'Dividing k itself would lose it, though it is not needed later.', 'Peeling prime factors off a number.'),
      N(6, 'Takes the primes one at a time.', 'Each prime\'s exponent is counted separately.', 'p indexes primes and target together.', 'A for...of over primes would need a separate index for target.', 'Looping over a fixed list of factors.'),
      N(7, 'Keeps dividing while the prime still divides rest.', 'The number of divisions is that prime\'s exponent in k.', 'rest % primes[p] === 0 means it divides exactly.', 'Math.log would be inexact for large k.', 'Counting the multiplicity of a prime factor.'),
      N(8, 'Divides one copy of the prime out of rest.', 'rest shrinks until the prime no longer divides it.', 'Exact division, since the remainder was zero.', 'Integer division with Math.floor would give the same here.', 'Removing a found factor.'),
      N(9, 'Adds one to that prime\'s exponent in the target.', 'Each successful division is one more factor of the prime in k.', 'target[p] counts the divisions.', 'Counting into separate variables a, b, c would need three loops.', 'Tallying a prime factor.'),
      N(12, 'Returns 0 when k has a prime factor other than 2, 3 or 5.', 'No product or quotient of numbers 1 to 6 can contain such a factor.', 'rest is 1 exactly when only 2s, 3s and 5s were in k.', 'Running the DP anyway would also give 0, just slower.', 'An early exit on an impossible target.'),
      N(13, 'Starts the map with one way to be at exponents 0,0,0, the value 1.', 'Before any number is used, the only reachable value is 1.', 'Keys are "a,b,c" strings; values are counts of sequences.', 'A 3-D array with offsets works but needs fixed bounds.', 'Seeding a DP over reachable states.'),
      N(14, 'Takes the numbers in order.', 'Each number is a step in every sequence.', 'for...of gives each number x.', 'Order does not change the final count here, but following it matches the statement.', 'Layer-by-layer DP over the input.'),
      N(15, 'Reads the exponent triple of x into a, b, c.', 'Using x moves the exponents by exactly these amounts.', 'Destructures the row exps[x].', 'Looking it up inside the inner loop would repeat the work per state.', 'Fetching a step\'s effect once per layer.'),
      N(16, 'Starts an empty map for the states after using x.', 'Every old state moves, so the new layer is built from scratch.', 'A new Map, filled by the loops below.', 'Updating ways in place would mix old and new states.', 'Double-buffering DP layers.'),
      N(17, 'Visits every reachable state and its count.', 'Each state spreads its sequences to three new states.', 'for...of over the Map gives [key, cnt] pairs.', 'Iterating over all exponent boxes would visit unreachable states.', 'Pushing counts forward from each state.'),
      N(18, 'Turns the key back into the exponents u, v, w.', 'The new state is computed from the numbers, not the text.', 'split on commas and map to Number.', 'Storing tuples as keys does not work in a Map: arrays compare by identity.', 'Decoding a composite key.'),
      N(19, 'Tries s = 1 (multiply), -1 (divide) and 0 (skip).', 'These are the three allowed choices for x.', 'Multiplying the exponents of x by s gives each choice\'s effect.', 'Three separate blocks of code would repeat the same lines.', 'Enumerating moves as signed steps.'),
      N(20, 'Builds the key of the state this choice reaches.', 'The count must be added under the new exponents.', 'Each exponent moves by s times x\'s own exponent.', 'Encoding as a single number needs offsets and fixed limits.', 'Computing a transition target.'),
      N(21, 'Adds this state\'s count to the target state.', 'All sequences reaching the old state extend to the new one by this choice.', 'next.get(to) ?? 0 handles a state seen for the first time.', 'Checking has() first costs a second lookup.', 'Accumulating counts in a hash map.'),
      N(24, 'Makes the new layer the current one.', 'The next number starts from the states after this one.', 'Replaces the reference; the old map is dropped.', 'Copying entries into ways would be slower.', 'Swapping DP layers.'),
      N(26, 'Returns the count stored at k\'s exponents, or 0.', 'That state is exactly the value k.', 'A missing key means no sequence reached it.', 'Scanning the map for the key is slower than one get.', 'Reading the answer out of a DP map.'),
    ],
    complexity: { time: 'O(n^4)', space: 'O(n^3)', reason: 'After i numbers each exponent lies within ±2i, so at most O(n^3) states exist per layer, each with three moves, over n layers; the map holds one layer.' },
  },
  teaching: {
    statement: 'A value starts at 1. You walk through a list of numbers from 1 to 6 in order, and for each one you either multiply the value by it, divide the value by it (fractions allowed), or leave the value alone. Two walks are different if they make a different choice at some position, even when the numbers are equal. Count the walks that finish with the value exactly equal to k.',
    inputFormat: 'nums: a list of whole numbers from 1 to 6. k: a whole number from 1 to 10^15.',
    outputFormat: 'One number: how many choice sequences end exactly at k.',
    intuition: 'Numbers up to 6 are built from the primes 2, 3 and 5 only. Multiplying adds their exponents, dividing subtracts them. So the value is fully described by three whole-number exponents, and many different sequences land on the same three, which is what makes counting them together cheap.',
    bruteForce: 'Try all 3^n choice sequences, tracking the value as an exact fraction, and count those equal to k: O(3^n) time.',
    optimal: 'DP over exponent triples (a, b, c) of 2, 3 and 5: each number moves a state by +e, -e or 0. Check first that k has no other prime factor. About O(n^4) time and O(n^3) memory.',
    edgeCases: ['A single number with k = 1: only "skip" works (unless the number is 1, which works all three ways).', 'k has a prime factor such as 7: the answer is 0.', 'The number 1: all three choices give the same value, but they are three different sequences.', 'k as large as 10^15 is fine in the DP, since only its exponents matter; it is often unreachable.'],
    mistakes: ['Using floating-point division and comparing with ===: 1/3 * 3 may not equal 1.', 'Counting distinct values instead of distinct sequences (for example, counting the three choices for 1 once).', 'Forgetting that k may contain a prime other than 2, 3 and 5.'],
    hints: ['Which primes can appear in a number from 1 to 6?', 'If you write the value as 2^a·3^b·5^c, what does multiplying or dividing by 6 do to a, b and c?', 'Many sequences reach the same (a, b, c): can you count them together instead of one by one?'],
    interview: 'Start with the 3^n search and point out the precision trap with division. Then note that the small number range means only three primes, so the state is an exponent triple; count paths with a map. For the follow-up with numbers up to 100, there are 25 primes, so the state becomes a vector over the primes that actually occur, and meet-in-the-middle over the two halves of the list is a strong alternative.',
  },
  examples: [
    { name: 'Several routes to the same value', raw: { nums: '2, 4, 2', k: '4' }, why: 'Different mixes of multiply and divide land on 4, so the counts of several states add up.' },
    { name: 'k has a factor of 7', raw: { nums: '6, 5', k: '7' }, why: 'No product or quotient of 6 and 5 contains 7: the DP stops early with 0.' },
    { name: 'One number, k = 1', raw: { nums: '3', k: '1' }, why: 'The smallest input: only skipping keeps the value at 1.' },
    { name: 'The number 1 counts three times', raw: { nums: '1, 2', k: '2' }, why: 'Multiplying, dividing or skipping 1 all keep the value, so each is a separate sequence.' },
    { name: 'Huge k', raw: { nums: '6, 6', k: '1000000000000000' }, why: 'k = 10^15 is 2^15·5^15: it passes the prime test but no state reaches it, so the answer is 0.' },
  ],
  generate(rand) {
    const n = rand() < 0.75 ? randInt(rand, 1, 3) : randInt(rand, 4, MAX_N);
    const nums = Array.from({ length: n }, (): number => randInt(rand, 1, 6));
    const roll = rand();
    let k: number;
    if (roll < 0.6) {
      let top = 1;
      let bottom = 1;
      for (const x of nums) {
        const c = randInt(rand, 0, 2);
        if (c === 0) top *= x;
        else if (c === 1) bottom *= x;
      }
      k = top % bottom === 0 ? top / bottom : 1;
    } else if (roll < 0.85) {
      k = randInt(rand, 1, 40);
    } else {
      k = randInt(rand, 1, MAX_K);
    }
    return { nums: nums.join(', '), k: S(k) };
  },
});
