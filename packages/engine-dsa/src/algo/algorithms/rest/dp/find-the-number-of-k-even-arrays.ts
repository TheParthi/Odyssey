import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly m: number;
  readonly k: number;
}

const MAX_N = 4;
const MAX_M = 4;
const MOD = 1000000007;

const header = solveNote(
  'returns how many arrays of length n, with values from 1 to m, have exactly k neighbouring pairs that are both even',
  'n (length), m (largest value) and k (pairs wanted)',
  'A plain function is enough: three numbers in, one count out.',
  'Counting sequences by how many times a local pattern appears in them.',
);

const cell = (x: unknown): string => (typeof x === 'number' ? S(x) : '—');

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['endOdd']) && Array.isArray(v['endEven'])) {
    const odd = v['endOdd'] as number[];
    const even = v['endEven'] as number[];
    const cols = Array.from({ length: input.k + 1 }, (_, j) => `${S(j)} pairs`);
    const j = typeof v['j'] === 'number' && v['j'] <= input.k ? v['j'] : null;
    return gridViz([odd.map(S), even.map(S)], {
      rowLabels: ['ends odd', 'ends even'],
      colLabels: cols,
      current: j === null ? null : [1, j],
      depsLabel: 'arrays of the current length, split by last value parity and pairs so far',
    });
  }
  if (Array.isArray(v['memo'])) {
    const memo = v['memo'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['key'] === 'number' && v['key'] < memo.length) marks['key'] = v['key'];
    return arrayViz(memo, { marks, highlight: Object.values(marks) });
  }
  return gridViz([[cell(v['i']), cell(v['prev']), cell(v['x']), cell(v['pairs']), cell(v['count'])]], {
    rowLabels: ['now'],
    colLabels: ['slot i', 'previous value', 'trying x', 'even pairs so far', 'count here'],
    current: typeof v['x'] === 'number' ? [0, 2] : null,
    depsLabel: 'only the previous value decides whether a new pair is formed',
  });
}

export const findTheNumberOfKEvenArrays = problem<In, number>({
  id: 'find-the-number-of-k-even-arrays',
  title: 'Find the Number of K-Even Arrays',
  source: restCredit(842, 'Find the Number of K-Even Arrays', [
    tufPage('find-the-number-of-k-even-arrays', 'Find the Number of K-Even Arrays'),
    doocs(3339, 'Find the Number of K-Even Arrays'),
    leetcode('find-the-number-of-k-even-arrays', 3339, 'Find the Number of K-Even Arrays'),
  ]),
  family: 'dp',
  catalogueIds: ['t0842'],
  fields: [
    { name: 'n', label: 'Length n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'm', label: 'Largest value m', hint: `A whole number from 1 to ${S(MAX_M)}. Every slot holds a value from 1 to m.` },
    { name: 'k', label: 'Pairs k', hint: 'A whole number from 0 to n - 1: how many neighbouring pairs must both be even.' },
  ],
  limits: `n from 1 to ${S(MAX_N)}, m from 1 to ${S(MAX_M)}, k from 0 to n - 1; answer modulo 1,000,000,007. (The original allows n up to 750 and m up to 1000; these keep every array of the plain search within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, MAX_M);
    if (!m.ok) return m;
    const k = intValue(raw['k'], 'k', 0, n.input - 1);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, m: m.input, k: k.input } };
  },
  oracle({ n, m, k }) {
    let total = 0;
    const size = m ** n;
    for (let code = 0; code < size; code++) {
      const arr: number[] = [];
      let x = code;
      for (let p = 0; p < n; p++) {
        arr.push((x % m) + 1);
        x = Math.floor(x / m);
      }
      let pairs = 0;
      for (let p = 0; p + 1 < n; p++) {
        const a = arr[p] ?? 1;
        const b = arr[p + 1] ?? 1;
        if ((a * b - a - b) % 2 === 0) pairs++;
      }
      if (pairs === k) total++;
    }
    return total % MOD;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Build every array, count its even pairs',
    idea: 'Fill the slots left to right with every value from 1 to m, carrying the previous value and the number of even-even neighbours so far. A finished array counts when that number is exactly k. There are m^n arrays.',
    watch: ['MOD', 'i', 'prev', 'x', 'both', 'pairs', 'count'],
    listing: `function solve({ n, m, k }) {
  const MOD = 1000000007;
  function build(i, prev, pairs) {
    if (i === n) {
      return pairs === k ? 1 : 0;
    }
    let count = 0;
    for (let x = 1; x <= m; x++) {
      const both = i > 0 && prev % 2 === 0 && x % 2 === 0 ? 1 : 0;
      count = (count + build(i + 1, x, pairs + both)) % MOD;
    }
    return count;
  }
  return build(0, 0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'The real counts are huge, so the problem asks for them modulo this prime.', 'A named constant used by every addition below.', 'Writing the literal in each line would be easy to mistype.', 'Any counting problem whose answer is reported modulo a prime.'),
      N(3, 'Declares build(i, prev, pairs): how many ways to finish from slot i.', 'Whether a new pair forms depends only on the previous value, and the goal only on the pair count.', 'i is the next slot, prev the value just placed, pairs the even-even pairs so far.', 'Passing the whole array would also work but carries more than needed.', 'A plain enumeration written as recursion.'),
      N(4, 'Checks whether every slot has a value.', 'A complete array is either one of the wanted ones or not.', 'i equal to n means slots 0 to n - 1 are filled.', 'Checking at the last slot instead would need a special case for it.', 'The base case of an enumeration.'),
      N(5, 'Counts the finished array if it has exactly k even pairs.', 'Only arrays with exactly k qualifying pairs are wanted.', 'Returns 1 for a match and 0 otherwise; callers add these up.', 'Pruning when pairs already exceeds k would be faster, but this is the plain version.', 'Scoring one leaf of a counting search.'),
      N(7, 'Starts the count for this slot at 0.', 'Each value tried for slot i adds its own finished arrays.', 'A plain zero accumulator.', 'Collecting arrays and counting them later would use far more memory.', 'Summing over choices in a counting search.'),
      N(8, 'Tries every value from 1 to m in slot i.', 'Each value starts a different group of arrays.', 'x runs from 1 up to m inclusive.', 'Trying only "odd" and "even" with weights is the smarter memo version.', 'Branching over every choice of a slot.'),
      N(9, 'Decides whether prev and x form an even pair.', 'The product minus both values is even exactly when both values are even, so only that case counts.', 'both is 1 when there is a previous slot and prev and x are both even; otherwise 0.', 'Evaluating prev * x - prev - x directly gives the same parity, less clearly.', 'Turning a local rule into a 0/1 increment.'),
      N(10, 'Adds every array that continues with x in slot i.', 'After placing x, the next slot sees x as its previous value.', 'build(i + 1, x, pairs + both) counts them; the sum is reduced modulo MOD.', 'Skipping the modulus is safe for these tiny limits but not for the real ones.', 'The sum rule of counting.'),
      N(12, 'Returns how many arrays can be finished from slot i.', 'Every value for slot i has been tried.', 'count holds the total over all m values.', 'Returning the arrays themselves would be listing, not counting.', 'Ending a counting recursion.'),
      N(14, 'Starts at slot 0 with no previous value and no pairs.', 'The first slot has no left neighbour, so no pair can form there.', 'build(0, 0, 0); the i > 0 test ignores the placeholder prev.', 'Starting at slot 1 for each first value would repeat code.', 'Kicking off an enumeration.'),
    ],
    complexity: { time: 'O(m^n)', space: 'O(n)', reason: 'Every one of the m^n arrays is built and checked once; the recursion is n calls deep.' },
  },
  better: {
    name: 'Only parity matters, memoised',
    idea: 'A value matters only through being odd or even: there are floor(m/2) even values and the rest are odd. The state shrinks to (slot, was the last value even, pairs still needed); choose "odd" in odds ways or "even" in evens ways, and cache each state.',
    watch: ['MOD', 'evens', 'odds', 'memo', 'i', 'lastEven', 'left', 'key', 'viaOdd', 'viaEven'],
    listing: `function solve({ n, m, k }) {
  const MOD = 1000000007;
  const evens = Math.floor(m / 2);
  const odds = m - evens;
  const memo = new Array((n + 1) * 2 * (k + 1)).fill(-1);
  function ways(i, lastEven, left) {
    if (left < 0) {
      return 0;
    }
    if (i === n) {
      return left === 0 ? 1 : 0;
    }
    const key = (i * 2 + lastEven) * (k + 1) + left;
    if (memo[key] !== -1) {
      return memo[key];
    }
    const viaOdd = odds * ways(i + 1, 0, left) % MOD;
    const viaEven = evens * ways(i + 1, 1, left - lastEven) % MOD;
    memo[key] = (viaOdd + viaEven) % MOD;
    return memo[key];
  }
  return ways(0, 0, k);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'Counts are reported modulo this prime.', 'A named constant reused by each product and sum.', 'BigInt would avoid the modulus but the problem asks for it.', 'Counting answers reported modulo a prime.'),
      N(3, 'Counts the even values between 1 and m.', 'Every even value behaves the same way for the pair rule.', 'Math.floor(m / 2): 2, 4, 6 … up to m.', 'Looping over 1..m and testing each would give the same number slowly.', 'Grouping interchangeable choices into a weight.'),
      N(4, 'Counts the odd values between 1 and m.', 'Every odd value behaves the same way too.', 'Whatever is not even is odd: m - evens.', 'Math.ceil(m / 2) is the same number.', 'The other weight of a two-way choice.'),
      N(5, 'Makes one memo slot per (slot, last parity, pairs left), all -1.', 'The same state is reached from many different prefixes.', 'A flat array of (n + 1) · 2 · (k + 1) entries; -1 means not computed.', 'A Map keyed by a string works but is slower and harder to draw.', 'Top-down dynamic programming on a small state.'),
      N(6, 'Declares ways(i, lastEven, left): arrays finishing from slot i.', 'lastEven says whether placing an even value now forms a pair; left is how many pairs are still needed.', 'Three small numbers describe everything the rest of the array depends on.', 'Keeping the actual previous value would make m times more states.', 'Shrinking a state to what the future needs.'),
      N(7, 'Checks whether too many pairs have already formed.', 'Once more than k pairs exist, no completion can bring the count back down.', 'left below zero means the count overshot k.', 'Checking before the call instead would duplicate the test on both branches.', 'Pruning impossible states early.'),
      N(8, 'Returns 0 for an overshoot.', 'None of these arrays has exactly k pairs.', 'A plain zero, which adds nothing for the caller.', 'Letting the search continue would still give 0, just slower.', 'The failure base case of a counting recursion.'),
      N(10, 'Checks whether every slot is filled.', 'A full array either used exactly k pairs or did not.', 'i equal to n ends the array.', 'Testing at i = n - 1 would need the last choice handled separately.', 'The success base case of a counting recursion.'),
      N(11, 'Counts the array if exactly k pairs formed.', 'left is 0 exactly when the pair count hit k.', 'Returns 1 when left is 0, otherwise 0.', 'Comparing a carried pair count with k is the same test.', 'Scoring a finished state.'),
      N(13, 'Computes this state\'s slot number in the memo.', 'Each (i, lastEven, left) needs its own place.', 'Mixed-radix numbering: i and lastEven pick a row of k + 1 entries, left picks the column.', 'A string key such as "i,lastEven,left" would also be unique.', 'Flattening a multi-part state into one index.'),
      N(14, 'Checks whether this state was already counted.', 'Many prefixes lead to the same state, and its answer never changes.', 'Anything other than -1 is a finished count.', 'Without this check the search grows like the brute force.', 'The cache lookup of memoised recursion.'),
      N(15, 'Returns the stored count.', 'It was worked out once already.', 'Reads memo[key] directly.', 'Recomputing would give the same number with more work.', 'A cache hit in memoised recursion.'),
      N(17, 'Counts arrays that put an odd value in slot i.', 'An odd value never forms a pair, and any of the odds values will do.', 'odds times the ways from slot i + 1 with lastEven = 0, reduced modulo MOD.', 'Looping over each odd value would add the same number odds times.', 'A weighted branch in a counting recursion.'),
      N(18, 'Counts arrays that put an even value in slot i.', 'An even value forms a pair exactly when the previous value was even.', 'evens times the ways from slot i + 1 with one fewer pair left when lastEven is 1.', 'Branching on lastEven with an if would split this into two lines.', 'The other weighted branch.'),
      N(19, 'Stores the total for this state.', 'Later calls with the same state reuse it.', 'Adds both branches and reduces modulo MOD.', 'Returning without storing would lose the saving.', 'Filling the cache in memoised recursion.'),
      N(20, 'Returns the count for this state.', 'The caller multiplies or adds it in.', 'Reads back the value just stored.', 'Returning the sum expression directly would skip the cache write.', 'Ending a memoised call.'),
      N(22, 'Starts at slot 0 with "previous was odd" and all k pairs still needed.', 'Slot 0 has no left neighbour, so treating it as after an odd value forms no pair.', 'Calls ways(0, 0, k) once from solve.', 'A separate first-slot case would give the same result with more code.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n·k)', reason: 'There are (n + 1) · 2 · (k + 1) states, each worked out once with two calls; the memo holds them all.' },
  },
  optimal: {
    name: 'Bottom-up, two rows of pair counts',
    idea: 'Grow the array one slot at a time. Keep endOdd[j] and endEven[j]: arrays of the current length with j even pairs that end in an odd or an even value. An odd value can follow anything; an even value adds a pair only after an even value.',
    watch: ['MOD', 'evens', 'odds', 'endOdd', 'endEven', 'nextOdd', 'nextEven', 'i', 'j'],
    listing: `function solve({ n, m, k }) {
  const MOD = 1000000007;
  const evens = Math.floor(m / 2);
  const odds = m - evens;
  let endOdd = new Array(k + 1).fill(0);
  let endEven = new Array(k + 1).fill(0);
  endOdd[0] = odds;
  endEven[0] = evens;
  let nextOdd = [];
  let nextEven = [];
  for (let i = 1; i < n; i++) {
    nextOdd = new Array(k + 1).fill(0);
    nextEven = new Array(k + 1).fill(0);
    for (let j = 0; j <= k; j++) {
      nextOdd[j] = (endOdd[j] + endEven[j]) * odds % MOD;
      nextEven[j] = endOdd[j] * evens % MOD;
      if (j > 0) {
        nextEven[j] = (nextEven[j] + endEven[j - 1] * evens) % MOD;
      }
    }
    endOdd = nextOdd;
    endEven = nextEven;
  }
  return (endOdd[k] + endEven[k]) % MOD;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 1,000,000,007.', 'Counts are reported modulo this prime.', 'Every product is reduced right away so it stays an exact whole number.', 'Reducing only at the end would let the numbers grow past exact range.', 'Counting answers reported modulo a prime.'),
      N(3, 'Counts the even values between 1 and m.', 'Only parity matters for the pair rule.', 'Math.floor(m / 2).', 'Testing each value in a loop gives the same number.', 'Grouping interchangeable choices.'),
      N(4, 'Counts the odd values between 1 and m.', 'The rest of the values are odd.', 'Subtracts the even count from m: m - evens.', 'Math.ceil(m / 2) is equivalent.', 'The other weight of a two-way choice.'),
      N(5, 'Makes the "ends odd" row for arrays of length 1, all zeros.', 'endOdd[j] will count arrays with j pairs whose last value is odd.', 'k + 1 entries, for 0 to k pairs.', 'A full n by k table would also work, at more memory.', 'Space-optimised bottom-up dynamic programming.'),
      N(6, 'Makes the "ends even" row, all zeros.', 'The last value\'s parity decides whether the next even value forms a pair.', 'k + 1 entries, for 0 to k pairs.', 'Storing the two rows as one 2 by (k + 1) array is the same thing.', 'The second state of the table.'),
      N(7, 'One-slot arrays ending odd: odds of them, with 0 pairs.', 'A single value has no neighbour, so no pair.', 'endOdd[0] = odds.', 'Starting from an empty array would need a made-up previous parity.', 'Seeding the table with the smallest case.'),
      N(8, 'One-slot arrays ending even: evens of them, with 0 pairs.', 'A single even value has no neighbour yet either.', 'endEven[0] = evens.', 'Leaving it 0 would forget arrays that start with an even value.', 'Seeding the second state.'),
      N(9, 'Declares the next "ends odd" row before the loop.', 'Declaring it outside keeps the name visible on every step.', 'Starts as an empty array; the loop fills a fresh one each pass.', 'Declaring it with const inside the loop is equally correct.', 'Rolling rows in bottom-up dynamic programming.'),
      N(10, 'Declares the next "ends even" row before the loop.', 'It pairs with nextOdd to form the next length\'s table.', 'Starts as an empty array.', 'Updating endEven in place would read values already overwritten.', 'Rolling rows in bottom-up dynamic programming.'),
      N(11, 'Adds slots 2 to n, one per pass.', 'Each new length depends only on the length before it.', 'i counts the slots already placed, from 1 up to n - 1.', 'Recursing from n downward gives the same counts (the memo version).', 'The outer loop of bottom-up dynamic programming.'),
      N(12, 'Starts a fresh "ends odd" row of zeros.', 'The new length\'s counts are built from scratch.', 'A new array of k + 1 zeros.', 'Reusing an old array needs it cleared first.', 'Preparing the next row.'),
      N(13, 'Starts a fresh "ends even" row of zeros.', 'It is filled from the same old rows.', 'A new array of k + 1 zeros.', 'Reusing an old array needs it cleared first.', 'Preparing the next row.'),
      N(14, 'Goes through every possible pair count j.', 'Each count in the new row is built separately.', 'j runs from 0 to k inclusive.', 'Counts above k are never needed, so the row stops at k.', 'The inner loop over the second state dimension.'),
      N(15, 'Arrays with j pairs that now end in an odd value.', 'An odd value never makes a pair, so any array with j pairs can take it.', '(endOdd[j] + endEven[j]) times odds, modulo MOD.', 'Adding the odd values one by one gives the same total.', 'A transition that keeps the count.'),
      N(16, 'Arrays with j pairs that end even after an odd value.', 'An even value after an odd one forms no pair.', 'endOdd[j] times evens, modulo MOD.', 'Folding this into the next line would hide the two cases.', 'One part of a transition.'),
      N(17, 'Checks whether there is a smaller pair count to come from.', 'Even after even adds a pair, so it comes from j - 1 pairs, which exists only for j above 0.', 'j > 0 keeps the index in range.', 'Padding the rows with an extra zero at the front removes this test.', 'Guarding the edge of a table.'),
      N(18, 'Adds arrays that end even after an even value.', 'Those arrays had j - 1 pairs and gain one now.', 'endEven[j - 1] times evens, added and reduced modulo MOD.', 'Writing it as a separate row would need a third array.', 'The transition that increases the count.'),
      N(21, 'Makes the new "ends odd" row the current one.', 'The old row is no longer needed.', 'A plain reassignment of the reference.', 'Copying values over one by one is slower.', 'Rolling the row forward.'),
      N(22, 'Makes the new "ends even" row the current one.', 'Both rows now describe arrays one slot longer.', 'A plain reassignment of the reference.', 'Swapping two preallocated buffers saves memory.', 'Rolling the row forward.'),
      N(24, 'Returns arrays with exactly k pairs, whatever their last value.', 'The last value\'s parity no longer matters at the end.', 'Adds the two entries at index k and reduces modulo MOD.', 'Summing whole rows would count other pair numbers too.', 'Reading the answer off a split count.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'n - 1 passes, each filling k + 1 entries with constant work; only two rows of k + 1 numbers are kept at a time.' },
  },
  teaching: {
    statement: 'Fill an array of n slots with whole numbers from 1 to m (repeats allowed). Look at every pair of neighbouring slots and compute product minus both values. Call the array k-even when exactly k of those neighbour pairs give an even result. Count the k-even arrays, modulo 1,000,000,007.',
    inputFormat: 'n: the length of the array. m: the largest value allowed in a slot. k: how many neighbour pairs must give an even result (0 to n - 1).',
    outputFormat: 'One whole number: how many arrays are k-even, reduced modulo 1,000,000,007.',
    intuition: 'a·b - a - b is even exactly when both a and b are even (it equals (a - 1)(b - 1) - 1). So only the parity of each value matters, and a pair counts when two even values sit side by side. Track arrays by their last parity and their pair count.',
    bruteForce: 'Build every one of the m^n arrays, count its even-even neighbours and keep those with exactly k: O(m^n) time.',
    optimal: 'Two rows indexed by pair count, one for arrays ending odd and one for arrays ending even; each new slot updates them using the numbers of odd and even values. O(n·k) time and O(k) memory.',
    edgeCases: ['n = 1 → k must be 0 and every one of the m single values counts.', 'm = 1 → only the value 1, which is odd, so the answer is 1 when k = 0 and 0 otherwise.', 'k = n - 1 → every value must be even: evens^n arrays.', 'Values may repeat; two equal even values next to each other form a pair.'],
    mistakes: ['Thinking a pair counts when one value is even; both must be even.', 'Counting the first slot as forming a pair with nothing before it.', 'Forgetting the modulus, or reducing only at the end so products overflow in fixed-width languages.'],
    hints: ['Rewrite a·b - a - b using (a - 1)(b - 1). When is it even?', 'Does the actual value matter, or only whether it is odd or even?', 'What do you need to know about the array so far to place the next value?'],
    interview: 'Start by simplifying the expression to "both even", then reduce values to parity weights (floor(m/2) evens). State the DP over (length, last parity, pairs) and roll it to O(k) memory. Mention multiplying weights inside the modulus to keep numbers exact.',
  },
  examples: [
    { name: 'Four slots, values up to 4, one pair', raw: { n: '4', m: '4', k: '1' }, why: 'A full-size case: the memo reuses states and both pair branches are used.' },
    { name: 'Single slot, single value', raw: { n: '1', m: '1', k: '0' }, why: 'The smallest case: the only array is [1], which has no pairs, so the answer is 1.' },
    { name: 'Every pair must be even', raw: { n: '3', m: '2', k: '2' }, why: 'Only the all-even array [2, 2, 2] qualifies, so the answer is 1.' },
    { name: 'No even values at all', raw: { n: '3', m: '1', k: '1' }, why: 'With m = 1 every value is odd, so no pair can form: the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    return { n: S(n), m: S(randInt(rand, 1, MAX_M)), k: S(randInt(rand, 0, n - 1)) };
  },
});
