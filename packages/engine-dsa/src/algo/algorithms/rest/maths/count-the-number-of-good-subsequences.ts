import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const MAX_LEN = 8;
const MOD = 1000000007;

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns how many non-empty subsequences of s use every letter they contain the same number of times, modulo 1 000 000 007',
  's',
  'A plain function is enough; the counting needs only a few arrays.',
  'Counting balanced selections: picking items so every chosen kind appears equally often.',
);

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

function bruteViz(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
  const bits = Array.from({ length: input.s.length }, (_, j) => (mask >> j) & 1);
  return arrayViz(bits, { highlight: bits.flatMap((b, j) => (b === 1 ? [j] : [])) });
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const present = list(v['present']);
  if (present.length > 0) {
    const k = typeof v['k'] === 'number' ? v['k'] : 0;
    return arrayViz(present, { highlight: present.flatMap((c, j) => (c >= k && k > 0 ? [j] : [])), marks: {} });
  }
  const fact = list(v['fact']);
  if (fact.length > 0) return arrayViz(fact, { highlight: [fact.length - 1] });
  return arrayViz(list(v['cnt']).filter((c) => c > 0).length > 0 ? list(v['cnt']).filter((c) => c > 0) : [input.s.length]);
}

/** Independent answer: walk every subsequence by recursion (take / skip each position) with running letter counts. */
function oracleGood({ s }: In): number {
  const counts = new Array<number>(26).fill(0);
  let good = 0;
  const go = (i: number, size: number): void => {
    if (i === s.length) {
      if (size === 0) return;
      const used = counts.filter((c) => c > 0);
      if (used.every((c) => c === used[0])) good++;
      return;
    }
    go(i + 1, size);
    const code = s.charCodeAt(i) - 97;
    counts[code] = (counts[code] ?? 0) + 1;
    go(i + 1, size + 1);
    counts[code] = (counts[code] ?? 0) - 1;
  };
  go(0, 0);
  return good % MOD;
}

export const countTheNumberOfGoodSubsequences = problem<In, number>({
  id: 'count-the-number-of-good-subsequences',
  title: 'Count the Number of Good Subsequences',
  source: restCredit(366, 'Count the Number of Good Subsequences', [
    tufPage('count-the-number-of-good-subsequences', 'Count the Number of Good Subsequences'),
    doocs(2539, 'Count the Number of Good Subsequences'),
    leetcode('count-the-number-of-good-subsequences', 2539, 'Count the Number of Good Subsequences'),
  ]),
  family: 'math',
  catalogueIds: ['t0366'],
  fields: [{ name: 's', label: 'String s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `s has 1–${S(MAX_LEN)} lowercase letters. (The original allows up to 10⁴; eight keeps the try-every-subsequence method at 255 subsets.) The answer is taken modulo 1 000 000 007.`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle: oracleGood,
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every subsequence',
    idea: 'Each subsequence is a choice of positions, so run a bit mask from 1 to 2ⁿ − 1, pick the letters whose bits are set, and count the mask when every picked letter occurs the same number of times. Exact, but 2ⁿ subsets.',
    watch: ['mask', 'pick', 'sizes', 'total'],
    pic: bruteViz,
    listing: `function solve({ s }) {
  const n = s.length;
  let total = 0;
  let mask = 0;
  let pick = [];
  let sizes = null;
  for (mask = 1; mask < 1 << n; mask++) {
    pick = [...s].filter((_, j) => (mask >> j) & 1);
    sizes = new Set(pick.map((ch) => pick.filter((d) => d === ch).length));
    if (sizes.size === 1) {
      total++;
    }
  }
  return total % 1000000007;
}`,
    notes: [
      header,
      N(2, 'Stores the length n of s.', 'There are 2ⁿ ways to keep or drop the n positions.', 'A plain read of s.length.', 'Reading s.length inside the loop works too; a name reads better.', 'Sizing an exhaustive search.'),
      N(3, 'Starts the count of good subsequences at 0.', 'Each good mask adds one.', 'A plain counter.', 'Taking the modulus only at the end is safe: at most 255 here.', 'Counting matches in an exhaustive search.'),
      N(4, 'Declares mask, the set of chosen positions as bits.', 'Bit j set means position j is kept.', 'Declared before the loop so every step shows it.', 'Recursion (take / skip) lists the same subsets in another order.', 'Enumerating subsets with bit masks.'),
      N(5, 'Declares pick, the letters this mask keeps.', 'The goodness test looks at these letters only.', 'Rebuilt for every mask.', 'Counting into an array of 26 would avoid building the list.', 'Materialising a subset.'),
      N(6, 'Declares sizes, the set of distinct letter counts in pick.', 'A subsequence is good when all its letters have one shared count.', 'Rebuilt for every mask.', 'Comparing every count with the first one does the same test.', 'Checking "all equal" with a set.'),
      N(7, 'Runs mask over every non-empty subset of positions.', 'Every subsequence is one mask, and the empty one is excluded.', '1 << n is 2ⁿ; mask goes from 1 to 2ⁿ − 1.', 'Starting at 0 would count the empty subsequence.', 'The outer loop of a bit-mask search.'),
      N(8, 'Keeps the letters whose position bit is set.', 'These letters, in order, form the subsequence.', 'filter tests bit j of mask with a shift and an AND.', 'A loop over j with push does the same in more steps.', 'Selecting elements by a bit mask.'),
      N(9, 'Collects the distinct counts of the picked letters.', 'One distinct count means every letter appears equally often.', 'For each picked letter, count its copies in pick; a Set drops repeats.', 'A frequency Map and a second pass would be faster for long picks.', 'Testing that all frequencies are equal.'),
      N(10, 'Checks whether all letters share one count.', 'That is the definition of a good subsequence.', 'The set has exactly one element.', 'pick is never empty, so the set is never empty.', 'An all-equal test.'),
      N(11, 'Counts this subsequence.', 'Its letters all share one count.', 'total grows by one.', 'Taking the modulus here as well would only matter for long strings.', 'Counting a match.'),
      N(14, 'Returns the count modulo 1 000 000 007.', 'The problem states its answer under that modulus.', 'The count is small here, so % leaves it unchanged.', 'For long strings 2ⁿ masks are far too many to try anyway.', 'Reporting a count under a modulus.'),
    ],
    complexity: { time: 'O(2ⁿ · n²)', space: 'O(n)', reason: 'There are 2ⁿ − 1 masks; building pick is O(n) and the count test compares each picked letter with all others, O(n²). Only one subset is held at a time.' },
  },
  optimal: {
    name: 'Fix the shared count k, multiply choices per letter',
    idea: 'Choose the shared count k first. A letter with c copies can then be left out or used exactly k times, in 1 + C(c, k) ways, independently of the other letters. Multiply over letters and subtract 1 for "every letter left out". Sum over k from 1 to the largest count, with binomials from factorials and inverse factorials under the modulus.',
    watch: ['ch', 'cnt', 'i', 'fact', 'inv', 'invFact', 'present', 'k', 'c', 'prod', 'total'],
    listing: `function solve({ s }) {
  const M = 1000000007;
  function mul(a, b) {
    return ((a * (b >>> 16)) % M * 65536 + a * (b & 65535)) % M;
  }
  const cnt = new Array(26).fill(0);
  for (const ch of s) {
    cnt[ch.charCodeAt(0) - 97]++;
  }
  const n = s.length;
  const fact = [1];
  let i = 0;
  for (i = 1; i <= n; i++) {
    fact.push(mul(fact[i - 1], i));
  }
  const inv = [0, 1];
  for (i = 2; i <= n; i++) {
    inv.push(M - mul(Math.floor(M / i), inv[M % i]));
  }
  const invFact = [1];
  for (i = 1; i <= n; i++) {
    invFact.push(mul(invFact[i - 1], inv[i]));
  }
  const present = cnt.filter((x) => x > 0);
  const top = Math.max(...present);
  let total = 0;
  let prod = 1;
  let k = 0;
  let c = 0;
  for (k = 1; k <= top; k++) {
    prod = 1;
    for (c of present) {
      if (c >= k) {
        prod = mul(prod, 1 + mul(mul(fact[c], invFact[k]), invFact[c - k]));
      }
    }
    total = (total + prod - 1) % M;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Names the modulus M = 1 000 000 007.', 'Every product and sum is kept below M, as the problem asks.', 'A prime, so every non-zero number has an inverse modulo M.', 'Writing the literal everywhere would invite typos.', 'Any counting problem with a large answer.'),
      N(3, 'Declares mul, which multiplies two numbers modulo M exactly.', 'Two numbers below M multiply to about 10¹⁸, past the 2⁵³ that JavaScript numbers hold exactly.', 'b is split into its top and bottom 16 bits so every partial product stays below 2⁴⁷.', 'BigInt would also be exact but slower and not plain numbers.', 'Exact modular multiplication with doubles.'),
      N(4, 'Returns a · b mod M from two smaller products.', 'a · b = a · hi · 65536 + a · lo, where hi and lo are the halves of b.', 'a · hi is reduced mod M before the shift by 65536, so nothing passes 2⁵³.', 'Math.imul works only for 32-bit results.', 'The split-multiply trick for 30-bit moduli.'),
      N(6, 'Creates 26 letter counters at 0.', 'Only how many copies of each letter exist matters, not where they are.', 'Index 0 is a, index 25 is z.', 'A Map would skip absent letters but costs more per update.', 'Frequency counting over a small alphabet.'),
      N(7, 'Walks the letters of s.', 'Each letter adds one to its counter.', 'for … of gives one character at a time.', 'A loop over indices works the same.', 'Building a frequency table.'),
      N(8, 'Adds one to this letter\'s counter.', 'cnt[c] ends up as the number of copies of letter c.', 'charCodeAt(0) − 97 maps a to 0 and z to 25.', 'Indexing by the character in an object works too.', 'Counting letters.'),
      N(10, 'Stores the length n.', 'Binomials C(c, k) need factorials up to n.', 'A plain read of s.length.', 'The largest count would also be enough as a bound.', 'Sizing a factorial table.'),
      N(11, 'Starts the factorial table with 0! = 1.', 'C(c, k) = c! / (k! (c − k)!) needs these.', 'An array grown by push.', 'Pascal\'s triangle avoids inverses but costs O(n²).', 'Preparing binomial coefficients modulo a prime.'),
      N(12, 'Declares i, the index for the factorial loops.', 'Two loops below walk the factorials up and down.', 'Declared once before them.', 'A let inside each for header works too.', 'A shared loop index.'),
      N(13, 'Runs i from 1 to n.', 'Each factorial is the one before times i.', 'Ends at n inclusive.', 'Computing each factorial from scratch would be O(n²).', 'Building a prefix-product table.'),
      N(14, 'Appends i! = (i − 1)! · i mod M.', 'Keeps every factorial below M.', 'mul keeps the product exact.', 'A plain * is exact here only while values are small.', 'Factorials modulo a prime.'),
      N(16, 'Starts inv, the table of modular inverses 1/i mod M, with 1/1 = 1.', 'Dividing by k! modulo M means multiplying by inverses, and every inverse up to n is needed.', 'Index 0 is a placeholder; index 1 holds 1.', 'Fast exponentiation (Fermat) finds one inverse in about 30 rounds; this table finds all n in one pass.', 'Preparing division under a prime modulus.'),
      N(17, 'Runs i from 2 to n.', 'Each inverse is built from a smaller one already in the table.', 'M % i is below i, so inv[M % i] is ready.', 'Computing each inverse separately costs log M each.', 'Linear-time modular inverses.'),
      N(18, 'Appends 1/i = −(M div i) · 1/(M mod i), taken mod M.', 'From M = (M div i)·i + (M mod i), reduced mod M and divided through.', 'M − mul(…) turns the negative into a value in range.', 'The extended Euclidean algorithm gives the same value with more steps.', 'The classic inverse recurrence for a prime modulus.'),
      N(20, 'Starts the inverse-factorial table with 1/0! = 1.', 'C(c, k) = c! · (1/k!) · (1/(c − k)!).', 'An array grown by push.', 'Inverting each factorial directly would need one exponentiation each.', 'Preparing binomials modulo a prime.'),
      N(21, 'Runs i from 1 to n.', 'Each inverse factorial is the previous one times 1/i.', 'Ends at n inclusive.', 'Going downward from 1/n! is the other common way.', 'Building a prefix-product table.'),
      N(22, 'Appends 1/i! = 1/(i − 1)! · 1/i mod M.', 'Dividing by i! is dividing by (i − 1)! and then by i.', 'mul keeps the product exact.', 'A plain * would lose precision once values are large.', 'Inverse factorials modulo a prime.'),
      N(24, 'Keeps only the counts of letters that occur.', 'Absent letters contribute a factor of 1 and can be skipped.', 'filter keeps counts above 0.', 'Looping over all 26 every time also works, with more steps.', 'Dropping zero entries before a product.'),
      N(25, 'Finds the largest count, top.', 'The shared count k cannot exceed it.', 'Math.max over the present counts.', 'Using n as the bound works but tries useless k.', 'Bounding a loop by the data.'),
      N(26, 'Starts the total at 0.', 'Each k adds the good subsequences with that shared count.', 'A plain sum kept below M.', 'Different k give different subsequences, so the sums never overlap.', 'Summing over disjoint cases.'),
      N(27, 'Declares prod, the product for the current k.', 'It counts ways to choose, per letter, "skip" or "exactly k copies".', 'Reset to 1 for every k.', 'Storing every product in an array is not needed.', 'A running product.'),
      N(28, 'Declares k, the shared count.', 'Every letter in the subsequence appears exactly k times.', 'Declared before the loop.', 'A let in the for header works the same.', 'Splitting a count by a parameter.'),
      N(29, 'Declares c, the count of the letter being handled.', 'The number of ways depends only on c and k.', 'Declared before the loop so each step shows it.', 'A const in the for … of works too.', 'A loop variable over counts.'),
      N(30, 'Tries every shared count k from 1 to top.', 'A good subsequence has exactly one such k.', 'k = 0 would only give the empty subsequence.', 'Trying k beyond top only adds zeros.', 'The outer loop of case-by-case counting.'),
      N(31, 'Resets prod to 1 for this k.', 'Each k is counted on its own.', 'The empty product is 1.', 'Forgetting this mixes different k.', 'Starting a product.'),
      N(32, 'Walks the counts of the letters that occur.', 'Each letter makes its own independent choice.', 'for … of over present.', 'Order does not matter in a product.', 'Multiplying independent choices.'),
      N(33, 'Checks whether this letter has at least k copies.', 'Only then can it appear exactly k times; otherwise it must be skipped (factor 1).', 'A comparison c >= k.', 'C(c, k) is 0 when c < k, so the factor would be 1 anyway.', 'Skipping impossible cases.'),
      N(34, 'Multiplies prod by 1 + C(c, k).', 'The letter is either skipped (1 way) or uses k of its c copies (C(c, k) ways).', 'C(c, k) = c! · k!⁻¹ · (c − k)!⁻¹, every product through mul.', 'Building C(c, k) by Pascal\'s triangle would need O(n²) memory for big n.', 'The product rule for independent choices.'),
      N(37, 'Adds prod − 1 to the total.', 'The minus one removes the choice "skip every letter", the empty subsequence.', 'prod is at least 1, so the sum never goes negative.', 'Subtracting once at the very end would also work, as top · 1.', 'Removing the empty case from a product count.'),
      N(39, 'Returns the total modulo M.', 'Every k has been counted.', 'total is already below M.', 'Returning a BigInt would not be plain data.', 'Reporting a count under a modulus.'),
    ],
    complexity: { time: 'O(26·n)', space: 'O(n)', reason: 'Counting and the factorial and inverse tables are O(n), and for each k up to n every present letter (at most 26) does a constant number of products. The tables take O(n) memory.' },
  },
  teaching: {
    statement: 'A subsequence of s keeps some of its positions, in order (at least one). Call it good when every letter it contains appears in it the same number of times. Count the good subsequences of s, treating different sets of positions as different even if they spell the same word. Give the count modulo 1 000 000 007.',
    inputFormat: 's: a string of lowercase letters.',
    outputFormat: 'One whole number: the count of good subsequences, modulo 1 000 000 007.',
    intuition: 'Fix the shared count k. Then letters do not interact: each letter with c copies is either absent or uses exactly k of its copies, in 1 + C(c, k) ways. The product over letters counts every choice, including "all absent", so subtract 1. Different k never describe the same subsequence, so add the results.',
    bruteForce: 'Enumerate all 2ⁿ − 1 non-empty position sets with a bit mask and test whether the chosen letters all have equal counts: O(2ⁿ · n²).',
    optimal: 'Count letters; build factorials and inverse factorials modulo the prime (inverses by the linear recurrence); for each k from 1 to the largest count multiply 1 + C(c, k) over letters and add the product minus 1. About 26·n products, with each product split so it stays exact in doubles.',
    edgeCases: ['A single letter: exactly one subsequence, and it is good.', 'One repeated letter (like zzzz): every non-empty subsequence is good, 2ⁿ − 1 of them.', 'All letters different: every non-empty subsequence uses each of its letters once, so all 2ⁿ − 1 are good.', 'Large inputs: products of two numbers below the modulus exceed 2⁵³, so they must be split or done in BigInt.'],
    mistakes: ['Forgetting to subtract 1 for the empty choice in each k.', 'Counting distinct spellings instead of distinct position sets.', 'Multiplying two residues with a plain * in JavaScript, which loses precision past 2⁵³.', 'Letting k start at 0, which only adds empty subsequences.'],
    hints: ['If you knew every letter in the subsequence appears exactly k times, how many ways would one letter with c copies have?', 'Are the choices for different letters independent once k is fixed?'],
    interview: 'Clarify that subsequences are counted by positions. Show the 2ⁿ baseline, then the per-k product of 1 + C(c, k). Mention factorials with modular inverses (Fermat or the linear recurrence) for the binomials and, in JavaScript, exact modular multiplication.',
  },
  examples: [
    { name: 'Mixed counts', raw: { s: 'pqqrr' }, why: 'With k = 1 every letter may join; with k = 2 the single p must stay out, which the c >= k check handles.' },
    { name: 'One letter', raw: { s: 'b' }, why: 'The smallest input: one subsequence, and it is good.' },
    { name: 'All the same letter', raw: { s: 'zzzz' }, why: 'Every non-empty subsequence is good: 2⁴ − 1 = 15.' },
    { name: 'A longer word', raw: { s: 'cabbage' }, why: 'Two a\'s, two b\'s and three letters seen once (c, g, e): subsequences using each chosen letter once and ones using a and b twice both count.' },
  ],
  generate(rand) {
    return { s: randWord(rand, rand() < 0.15 ? MAX_LEN : randInt(rand, 1, MAX_LEN - 4)) };
  },
});
