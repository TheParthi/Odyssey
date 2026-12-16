import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 5;

const header = solveNote(
  'counts the orderings of 1..n in which every value shares no common factor with its 1-based position',
  'n',
  'A plain function with one inner recursive helper keeps the search readable.',
  'Counting arrangements that must obey a rule at every slot.',
);

const gcdNote = (line: number) =>
  N(line, 'Defines gcd, the greatest common divisor of two whole numbers.', 'Value v may sit at position i only when gcd(v, i) is 1, so this test is asked many times.', 'Euclid\'s rule on one line: gcd(a, 0) is a, otherwise gcd(b, a mod b).', 'A loop version would add several traced lines to every single test.', 'Any rule that needs two numbers to be coprime.');

function gcdOf(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

export const numberOfSelfDivisiblePermutations = problem<In, number>({
  id: 'number-of-self-divisible-permutations',
  title: 'Number of Self-Divisible Permutations',
  source: restCredit(589, 'Number of Self-Divisible Permutations', [
    page('TakeUForward practice page: "Number of Self-Divisible Permutations"', 'https://takeuforward.org/practice/dsa/number-of-self-divisible-permutations'),
    doocs(2992, 'Number of Self-Divisible Permutations'),
    leetcode('number-of-self-divisible-permutations', 2992, 'Number of Self-Divisible Permutations'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0589'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}. The values 1..n are arranged.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 12; ${S(MAX_N)} keeps every placement of the plain search readable within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const a = Array.from({ length: n }, (_, k) => k + 1);
    let count = 0;
    const visit = (): void => {
      if (a.every((v, k) => gcdOf(v, k + 1) === 1)) count++;
    };
    const c = new Array<number>(n).fill(0);
    visit();
    let k = 1;
    while (k < n) {
      if ((c[k] ?? 0) < k) {
        const j = k % 2 === 0 ? 0 : (c[k] ?? 0);
        const t = a[j] ?? 0;
        a[j] = a[k] ?? 0;
        a[k] = t;
        visit();
        c[k] = (c[k] ?? 0) + 1;
        k = 1;
      } else {
        c[k] = 0;
        k++;
      }
    }
    return count;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (typeof v['mask'] === 'number') {
      const mask = v['mask'];
      const bits = Array.from({ length: input.n }, (_, k) => ((mask >> k) & 1));
      const marks: Record<string, number> = {};
      if (typeof v['v'] === 'number' && v['v'] >= 1 && v['v'] <= input.n) marks['v'] = v['v'] - 1;
      return arrayViz(bits, { marks, highlight: Object.values(marks), settled: bits.flatMap((b, k) => (b === 1 ? [k] : [])) });
    }
    const perm = Array.isArray(v['perm']) ? (v['perm'] as number[]) : [];
    const marks: Record<string, number> = {};
    if (perm.length > 0) marks['last'] = perm.length - 1;
    return arrayViz(perm, { marks, settled: perm.map((_, k) => k) });
  },
  brute: {
    name: 'Backtracking: fill positions one by one',
    idea: 'Fill position 1, then 2, and so on. At each position try every unused value whose gcd with the position is 1, go deeper, then take it back. Every time all n positions are filled, one valid ordering has been found.',
    watch: ['i', 'v', 'perm', 'count'],
    listing: `function solve({ n }) {
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const used = new Array(n + 1).fill(false);
  const perm = [];
  let count = 0;
  function place(i) {
    if (i > n) {
      count++;
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (!used[v] && gcd(v, i) === 1) {
        used[v] = true;
        perm.push(v);
        place(i + 1);
        perm.pop();
        used[v] = false;
      }
    }
  }
  place(1);
  return count;
}`,
    notes: [
      header,
      gcdNote(2),
      N(3, 'Makes a used flag for every value 1..n, all false.', 'A value may appear only once in an ordering.', 'Index v of the array answers "is v already placed?" in one look.', 'Searching perm for v would cost a scan at every test.', 'Backtracking over permutations.'),
      N(4, 'Starts the ordering being built, perm, empty.', 'perm shows which value sits at each filled position so far.', 'push adds at the next position; pop takes the last one back.', 'The count alone does not need perm; it is kept so each step can be seen.', 'Building a candidate piece by piece.'),
      N(5, 'Starts the count of complete valid orderings at 0.', 'Each time all positions are filled, the count goes up by one.', 'A plain number shared by every recursive call.', 'Returning counts from each call also works; this is the simplest form.', 'Counting the leaves of a search.'),
      N(6, 'Declares place(i), which fills position i and everything after it.', 'Positions are filled left to right, so i is the next empty one.', 'Positions are 1-based, matching the rule gcd(value, position) = 1.', 'Filling by value instead of by position gives the same count.', 'The recursive step of a backtracking search.'),
      N(7, 'Checks whether every position is already filled.', 'Past position n, perm is a complete ordering that obeyed the rule everywhere.', 'i grows by one per level, so i > n means n values were placed.', 'Checking perm.length === n says the same thing.', 'The base case of a backtracking search.'),
      N(8, 'Counts this complete ordering.', 'Every placement was checked as it was made, so the ordering is valid.', 'count grows by one.', 'Re-checking the whole ordering here would repeat work already done.', 'Recording a found solution.'),
      N(9, 'Goes back to the caller to try other choices.', 'Nothing more can be added to a full ordering.', 'A bare return ends this call.', 'Falling through would try to place a value at position n + 1.', 'Ending a branch of the search.'),
      N(11, 'Tries each value v from 1 to n at position i.', 'Any unused value might start a valid completion.', 'v runs upward, so orderings are explored in increasing order.', 'A list of the unused values would skip the used ones without testing.', 'The choice loop of a backtracking search.'),
      N(12, 'Checks that v is unused and coprime with position i.', 'Placing a value that breaks the rule can never lead to a valid ordering, so it is skipped now.', 'used[v] is false and gcd(v, i) is 1.', 'Testing the rule only at the end would explore many dead orderings.', 'Pruning a search as soon as a rule fails.'),
      N(13, 'Marks v as used.', 'Deeper positions must not place v again.', 'used[v] becomes true.', 'Passing a copied set down would cost a copy per call.', 'Choosing in backtracking.'),
      N(14, 'Puts v at position i of the ordering.', 'perm now shows the choice just made.', 'push appends to the end, which is position i.', 'Writing perm[i - 1] = v works the same.', 'Recording a partial solution.'),
      N(15, 'Fills the remaining positions from i + 1.', 'Every completion of this prefix is counted by the deeper calls.', 'A recursive call one position further.', 'A loop with an explicit stack does the same with more bookkeeping.', 'Exploring a choice in depth.'),
      N(16, 'Takes v back out of the ordering.', 'The next value tried at position i needs a clean prefix.', 'pop removes the last entry.', 'Copying perm into each call avoids undoing but costs more memory.', 'Undoing a choice in backtracking.'),
      N(17, 'Marks v as free again.', 'Other branches may place v at a later position.', 'used[v] goes back to false.', 'Forgetting this would undercount badly.', 'Undoing a choice in backtracking.'),
      N(21, 'Starts the search at position 1.', 'Positions are 1-based in the rule.', 'The first call fills the whole ordering.', 'Starting at 0 would make gcd(v, 0) = v and break the rule.', 'Launching a recursive search.'),
      N(22, 'Returns how many valid orderings were found.', 'Every branch has been explored.', 'count holds one for each complete ordering.', 'Returning the orderings themselves answers a different question.', 'The end of a counting search.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n)', reason: 'In the worst case the search visits close to every ordering, n! of them, and each step tries up to n values; the recursion is n levels deep.' },
  },
  optimal: {
    name: 'Memoise on the set of used values (bitmask)',
    idea: 'The values already placed decide which position comes next (their count plus one), so the number of ways to finish depends only on that set. Store the set as a bitmask and remember each answer: at most 2^n different sets, each trying n values.',
    watch: ['mask', 'i', 'v', 'total', 'memo.size'],
    listing: `function solve({ n }) {
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const memo = new Map();
  function ways(mask, i) {
    if (i > n) {
      return 1;
    }
    if (memo.has(mask)) {
      return memo.get(mask);
    }
    let total = 0;
    for (let v = 1; v <= n; v++) {
      if ((mask & (1 << (v - 1))) === 0 && gcd(v, i) === 1) {
        total += ways(mask | (1 << (v - 1)), i + 1);
      }
    }
    memo.set(mask, total);
    return total;
  }
  return ways(0, 1);
}`,
    notes: [
      header,
      gcdNote(2),
      N(3, 'Makes memo, a map from a set of used values to its number of completions.', 'The same set of used values is reached by many different prefixes; each is solved once.', 'The key is the bitmask number, the value the count.', 'An array of size 2^n works too and is faster for large n.', 'Memoising a recursion over subsets.'),
      N(4, 'Declares ways(mask, i): the number of valid ways to fill positions i..n.', 'mask says which values are taken; i is the next position.', 'Bit v - 1 of mask is 1 when value v is used; i always equals the number of set bits plus one.', 'i could be recomputed from mask; passing it saves a bit count.', 'Bitmask dynamic programming.'),
      N(5, 'Checks whether every position is filled.', 'A full ordering that got here obeyed the rule at every step.', 'i > n means all n values are in mask.', 'mask === (1 << n) - 1 is the same test.', 'The base case of a subset recursion.'),
      N(6, 'Returns 1: one complete valid ordering.', 'The caller adds these ones up into its total.', 'A literal 1 for "exactly one way to finish nothing".', 'Returning 0 here would make every count zero.', 'The base value of a counting recursion.'),
      N(8, 'Checks whether this set of used values was already solved.', 'If so, its count is known and the whole subtree can be skipped.', 'Map.has looks the key up in constant time.', 'Without this check the search is the plain backtracking again.', 'The memo lookup of top-down DP.'),
      N(9, 'Returns the remembered count.', 'Same set of used values means same remaining positions and same remaining values.', 'Map.get reads the stored number.', 'Recomputing would give the same number, only slower.', 'Reusing a solved subproblem.'),
      N(11, 'Starts this state\'s count at 0.', 'It will add up the completions of every allowed choice for position i.', 'A local number, one per call.', 'A shared global counter cannot be memoised per state.', 'Summing over choices in a counting DP.'),
      N(12, 'Tries each value v from 1 to n at position i.', 'Every unused value that fits the rule leads to a different set of orderings.', 'v runs from 1 to n.', 'Looping over the zero bits of mask directly is faster but harder to read.', 'The choice loop of a subset DP.'),
      N(13, 'Checks that v is unused and coprime with i.', 'Only such a value may sit at position i.', 'The bit for v is 0 in mask, and gcd(v, i) is 1.', 'A precomputed table of allowed (v, i) pairs would avoid repeated gcds.', 'Filtering choices in a subset DP.'),
      N(14, 'Adds the number of ways to finish after placing v.', 'Different v give disjoint sets of orderings, so their counts add.', 'Setting v\'s bit gives the new mask; the next position is i + 1.', 'Multiplying would be wrong: the choices are alternatives, not combined.', 'The recurrence of a counting DP.'),
      N(17, 'Remembers this set\'s count.', 'Any later call with the same mask returns at once.', 'Map.set stores total under mask.', 'Storing before the loop would save a wrong 0.', 'Filling the memo table.'),
      N(18, 'Returns the count for this set of used values.', 'The caller adds it into its own total.', 'total is the sum over every allowed v.', 'Returning memo.get(mask) gives the same number.', 'Returning a DP value.'),
      N(20, 'Starts with no value used and position 1 next.', 'That state\'s count is the number of valid orderings of all n values.', 'mask 0 has no bits set.', 'A bottom-up loop over masks in increasing order gives the same table.', 'Launching a top-down DP.'),
    ],
    complexity: { time: 'O(n · 2^n)', space: 'O(2^n)', reason: 'There are at most 2^n different masks; each is computed once and tries n values. The memo holds one number per mask.' },
  },
  teaching: {
    statement: 'Arrange the numbers 1, 2, …, n in a row, positions counted from 1. An arrangement is good when, at every position i, the number placed there and i have no common factor larger than 1 (their gcd is 1). Count the good arrangements.',
    inputFormat: 'n: one whole number, the size of the arrangement.',
    outputFormat: 'One whole number: how many good arrangements of 1..n exist.',
    intuition: 'Fill positions from left to right and only place a number that already fits its position; dead ends are cut early. The work left depends only on which numbers are used, not on their order, so that set can be remembered.',
    bruteForce: 'Backtrack: at each position try every unused coprime value and count the complete fillings. Close to n! orderings in the worst case: O(n · n!).',
    optimal: 'Memoise on the bitmask of used values; the next position is the number of set bits plus one. 2^n states, n choices each: O(n · 2^n) time, O(2^n) memory.',
    edgeCases: ['n = 1 → gcd(1, 1) = 1, so the single arrangement is good: 1.', 'Value 1 is coprime with every position, so it can go anywhere.', 'Position 1 accepts every value, since gcd(v, 1) = 1.'],
    mistakes: ['Reading "self-divisible" as "value divides position"; the rule here is gcd(value, position) = 1.', 'Counting positions from 0, which makes gcd(v, 0) = v and breaks the rule.', 'Memoising on the position alone instead of the set of used values.'],
    hints: ['Once you know which values are already used, does it matter in what order they were placed?', 'How many different sets of used values can there be for n numbers?'],
    interview: 'Clarify the rule (gcd equals 1, positions from 1). Start with pruned backtracking, then notice the state is just the used set and memoise on a bitmask: O(n · 2^n), fine for n up to about 20.',
  },
  examples: [
    { name: 'n = 4', raw: { n: '4' }, why: 'Positions 2 and 4 refuse the even values, so the evens must sit at positions 1 and 3: the count is 4.' },
    { name: 'n = 1, smallest', raw: { n: '1' }, why: 'One arrangement, and gcd(1, 1) = 1, so the answer is 1.' },
    { name: 'n = 5, the largest here', raw: { n: '5' }, why: 'Many prefixes share the same used set, so the memo is reused many times.' },
    { name: 'n = 3', raw: { n: '3' }, why: 'Position 2 cannot take 2 and position 3 cannot take 3; three arrangements survive.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
