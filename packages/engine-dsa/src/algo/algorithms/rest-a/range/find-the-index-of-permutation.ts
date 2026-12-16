import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly perm: number[];
}

const header = solveNote(
  'returns how many permutations of 1..n come before perm in dictionary order, modulo 1 000 000 007',
  'perm',
  'A plain function is enough; the only structures are a factorial table and a counting array.',
  'Ranking an arrangement: numbering every ordering of n items so each one gets a unique index.',
);

const MOD = 1000000007;

const factNote = [
  N(2, 'Names the modulus, 1 000 000 007.', 'With n up to 100 000 the rank is astronomically large, so it is reported modulo this prime.', 'A constant read by every later multiplication and addition.', 'Using BigInt would give the exact rank but is slower and the problem asks for the remainder.', 'Any counting answer that overflows ordinary integers.'),
  N(3, 'Stores the length n of the permutation.', 'n decides how many positions there are and how big the factorials get.', 'perm.length, read once.', 'Writing perm.length everywhere works too; a name reads better.', 'Naming a size used in several loops.'),
  N(4, 'Starts the factorial table with 0! = 1.', 'Fixing a value at position i leaves n - 1 - i places that can be filled in (n - 1 - i)! ways.', 'An array whose entry j will hold j! modulo MOD.', 'Recomputing a factorial for every position would repeat work.', 'Precomputing factorials for permutation counting.'),
  N(5, 'Walks i = 1..n to fill the factorial table.', 'Each factorial is the previous one times i.', 'A counting loop; i is also the table index being filled.', 'Only factorials up to (n - 1)! are read, but computing n! as well is harmless.', 'Building a prefix-product table.'),
  N(6, 'Appends i! = (i - 1)! × i, reduced modulo MOD.', 'Reducing at every step keeps the numbers small enough for exact arithmetic.', 'fact[i - 1] is below MOD and i is at most 100 000, so the product stays under 2^53.', 'Reducing only at the end would overflow long before n reaches 20.', 'Modular factorial tables.'),
];

export const findTheIndexOfPermutation = problem<In, number>({
  id: 'find-the-index-of-permutation',
  title: 'Find the Index of Permutation',
  source: restCredit(949, 'Find the Index of Permutation', [
    page('TakeUForward practice page: "Find the Index of Permutation"', 'https://takeuforward.org/practice/dsa/find-the-index-of-permutation'),
    doocs(3109, 'Find the Index of Permutation'),
    leetcode('find-the-index-of-permutation', 3109, 'Find the Index of Permutation'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0949'],
  fields: [{ name: 'perm', label: 'Permutation', hint: 'The numbers 1 to n, each exactly once, in any order. n from 1 to 8.' }],
  limits: 'n from 1 to 8 (the original allows up to 100 000); perm holds each of 1..n exactly once. The answer is taken modulo 1 000 000 007.',
  parse(raw): Parsed<In> {
    const a = intList(raw['perm'], 'perm', { min: 1, max: 8, lo: 1, hi: 8 });
    if (!a.ok) return a;
    const sorted = [...a.input].sort((x, y) => x - y);
    if (sorted.some((x, i) => x !== i + 1)) return err('perm', `perm must use each of 1 to ${S(a.input.length)} exactly once.`);
    return { ok: true, input: { perm: a.input } };
  },
  oracle({ perm }) {
    const cur = perm.map((_, i) => i + 1);
    let index = 0;
    while (cur.join(',') !== perm.join(',')) {
      let i = cur.length - 2;
      while (i >= 0 && (cur[i] ?? 0) > (cur[i + 1] ?? 0)) i--;
      let j = cur.length - 1;
      while ((cur[j] ?? 0) < (cur[i] ?? 0)) j--;
      [cur[i], cur[j]] = [cur[j] ?? 0, cur[i] ?? 0];
      const tail = cur.splice(i + 1).reverse();
      cur.push(...tail);
      index++;
    }
    return index % MOD;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.perm.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.perm.length) marks['j'] = v['j'];
    const i = typeof v['i'] === 'number' ? v['i'] : 0;
    const settled = Array.isArray(v['fact']) && v['rank'] !== undefined ? Array.from({ length: Math.min(i, input.perm.length) }, (_, k) => k) : [];
    return arrayViz(input.perm, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Count smaller later values by scanning',
    idea: 'At each position i, every smaller value that appears later could have been placed here instead, and each such choice is followed by (n - 1 - i)! orderings of the rest. Count those smaller later values with a plain inner scan and add count × (n - 1 - i)!.',
    watch: ['n', 'fact', 'i', 'rank', 'smaller', 'j'],
    listing: `function solve({ perm }) {
  const MOD = 1000000007;
  const n = perm.length;
  const fact = [1];
  for (let i = 1; i <= n; i++) {
    fact.push((fact[i - 1] * i) % MOD);
  }
  let rank = 0;
  for (let i = 0; i < n; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) {
      if (perm[j] < perm[i]) {
        smaller++;
      }
    }
    rank = (rank + smaller * fact[n - 1 - i]) % MOD;
  }
  return rank;
}`,
    notes: [
      header,
      ...factNote,
      N(8, 'Starts the rank at 0, the index of the sorted order 1, 2, …, n.', 'Ranks are counted from 0, so nothing has been counted before the first position.', 'A running total that each position adds to.', 'Starting at 1 would give a 1-based rank, which this problem does not use.', 'Summing contributions position by position.'),
      N(9, 'Visits each position i from left to right.', 'Position i decides how many whole blocks of permutations come before perm.', 'i runs from 0 to n - 1.', 'Going right to left also works if the counting is turned around.', 'Lehmer-code style ranking.'),
      N(10, 'Resets the count of smaller later values for this position.', 'Each position has its own count.', 'A fresh counter declared inside the loop.', 'Keeping one counter outside would carry over the last position\'s count.', 'Per-iteration counters.'),
      N(11, 'Scans every later position j.', 'Only values after i are still free to have been placed at i.', 'j runs from i + 1 to n - 1.', 'A Fenwick tree answers the same count in O(log n), which the optimal approach does.', 'The inner loop of an O(n²) pair count.'),
      N(12, 'Checks whether the later value is smaller than perm[i].', 'Each smaller free value would start a block of permutations that sorts before perm.', 'A plain comparison of two entries.', 'Counting larger values instead would rank from the other end.', 'Counting inversions that start at one index.'),
      N(13, 'Counts this smaller later value.', 'It is one more value that could have stood at position i.', 'smaller grows by one.', 'Collecting the values in a list would also work but only the count matters.', 'Tallying matches inside a scan.'),
      N(16, 'Adds smaller × (n - 1 - i)! to the rank, modulo MOD.', 'Each smaller choice at i is followed by every ordering of the remaining n - 1 - i values, all of which sort before perm.', 'smaller is at most n and the factorial is below MOD, so the product fits before the reduction.', 'Multiplying with BigInt would avoid any size worry at a speed cost.', 'Turning a mixed-radix digit into its weight.'),
      N(18, 'Returns the rank.', 'Every position has added its block of earlier permutations.', 'rank is already reduced modulo MOD.', 'Returning rank + 1 would give a 1-based index.', 'The end of a ranking computation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n positions the inner loop scans all later positions; the factorial table takes n + 1 entries.' },
  },
  optimal: {
    name: 'Fenwick tree of values already seen',
    idea: 'The values smaller than perm[i] that come later are all smaller values (perm[i] - 1 of them) minus those already used on the left. A Fenwick tree over values counts the used ones below perm[i] in O(log n), so each position costs O(log n).',
    watch: ['n', 'fact', 'tree', 'i', 'rank', 'p', 'seen', 'smaller'],
    listing: `function solve({ perm }) {
  const MOD = 1000000007;
  const n = perm.length;
  const fact = [1];
  for (let i = 1; i <= n; i++) {
    fact.push((fact[i - 1] * i) % MOD);
  }
  const tree = new Array(n + 1).fill(0);
  let rank = 0;
  for (let i = 0; i < n; i++) {
    let seen = 0;
    for (let p = perm[i] - 1; p > 0; p -= p & -p) {
      seen += tree[p];
    }
    const smaller = perm[i] - 1 - seen;
    rank = (rank + smaller * fact[n - 1 - i]) % MOD;
    for (let p = perm[i]; p <= n; p += p & -p) {
      tree[p]++;
    }
  }
  return rank;
}`,
    notes: [
      header,
      ...factNote,
      N(8, 'Creates an empty Fenwick tree over the values 1..n.', 'It will answer "how many values below x have been used already?" quickly.', 'Index 0 is unused; tree[p] holds the count for a block of values ending at p.', 'A plain boolean array would need an O(n) scan per question.', 'Prefix counts that change as items are added.'),
      N(9, 'Starts the rank at 0, the index of the sorted order.', 'Ranks count from 0 and nothing has been added yet.', 'A running total built position by position.', 'Starting at 1 would answer a 1-based question.', 'Summing weighted digits.'),
      N(10, 'Visits each position i from left to right.', 'Position i adds the block of permutations that differ first at i.', 'i runs from 0 to n - 1.', 'A right-to-left pass could count smaller values directly instead of subtracting.', 'Ranking a permutation with a Fenwick tree.'),
      N(11, 'Resets the count of used values below perm[i].', 'Each position asks its own question of the tree.', 'A fresh counter for the prefix query.', 'Reusing a counter from the last position would add stale counts.', 'Accumulating a Fenwick prefix sum.'),
      N(12, 'Walks the tree from perm[i] - 1 down to 0, dropping the lowest set bit each time.', 'Those nodes together cover the values 1..perm[i] - 1 exactly once.', 'p -= p & -p removes the lowest set bit, so at most about log2 n nodes are read.', 'Scanning every smaller value one by one would be O(n).', 'The query half of a Fenwick tree.'),
      N(13, 'Adds this node\'s count of used values.', 'The node covers a block of values below perm[i].', 'tree[p] is the number of used values in that block.', 'Storing presence per value would need the whole range read.', 'Summing a Fenwick prefix.'),
      N(15, 'Works out how many smaller values are still unused.', 'Those are exactly the smaller values that appear later in perm.', 'There are perm[i] - 1 values below perm[i]; seen of them are on the left.', 'Counting the later ones directly needs the O(n) scan of the brute force.', 'Turning a prefix count into a remaining count.'),
      N(16, 'Adds smaller × (n - 1 - i)! to the rank, modulo MOD.', 'Each unused smaller value at i starts (n - 1 - i)! permutations that sort before perm.', 'The product stays below 2^53 because smaller ≤ n and the factorial is below MOD.', 'BigInt would also work, more slowly.', 'Weighting a Lehmer-code digit.'),
      N(17, 'Walks the tree upward from perm[i], adding the lowest set bit each time.', 'Every node whose block contains perm[i] must count it as used.', 'p += p & -p jumps to the next covering node, at most about log2 n times.', 'Marking only tree[perm[i]] would break the prefix queries.', 'The update half of a Fenwick tree.'),
      N(18, 'Counts perm[i] as used in this node.', 'Later positions must not count perm[i] as a free smaller value.', 'tree[p] grows by one.', 'A segment tree could do the same update in O(log n) with more code.', 'Point updates in a Fenwick tree.'),
      N(21, 'Returns the rank.', 'All positions have contributed their blocks.', 'rank is already reduced modulo MOD.', 'Adding 1 would turn it into a 1-based index.', 'The end of a ranking computation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n positions does one Fenwick query and one update, each touching O(log n) nodes; the tree and factorial table take O(n) memory.' },
    pic(v, input) {
      if (Array.isArray(v['tree']) && typeof v['p'] === 'number') {
        const tree = v['tree'] as number[];
        const p = v['p'];
        return arrayViz(tree, { marks: p >= 1 && p < tree.length ? { p } : {}, highlight: p >= 1 && p < tree.length ? [p] : [] });
      }
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < input.perm.length) marks['i'] = v['i'];
      return arrayViz(input.perm, { marks, highlight: Object.values(marks) });
    },
  },
  teaching: {
    statement: 'You are given an ordering of the numbers 1 to n, each used once. List every ordering of 1..n in dictionary order (compare first elements, then second, and so on), numbering them from 0. Return the number of the given ordering, modulo 1 000 000 007.',
    inputFormat: 'perm: the numbers 1..n in some order, each exactly once.',
    outputFormat: 'One number: the 0-based position of perm in dictionary order, modulo 1 000 000 007.',
    intuition: 'Orderings that come before perm agree with it up to some position i and then put a smaller value there. At position i the smaller value must be one not used on the left, and the rest can follow in (n - 1 - i)! ways. So the rank is the sum over i of (unused values smaller than perm[i]) × (n - 1 - i)!.',
    bruteForce: 'Listing all n! orderings until perm turns up costs O(n! · n) and is hopeless past n ≈ 10. The counting formula with a plain inner scan for "smaller values later" is O(n²): fine for small n, too slow at n = 100 000.',
    optimal: 'Keep a Fenwick tree over values. For each position, ask it how many values below perm[i] are already used, subtract from perm[i] - 1, multiply by the factorial, then mark perm[i] as used. O(n log n) time, O(n) memory.',
    edgeCases: ['n = 1: the only ordering has index 0.', 'The sorted ordering 1, 2, …, n always has index 0.', 'The fully reversed ordering has index n! - 1 (before the modulus).', 'For large n the true rank is enormous, so every product and sum is reduced modulo 1 000 000 007.'],
    mistakes: ['Counting all smaller values instead of only those not yet used on the left.', 'Using n - i instead of n - 1 - i for the factorial.', 'Forgetting to reduce modulo after each multiplication, so the numbers overflow.', 'Returning a 1-based index.'],
    hints: ['Which orderings agree with perm on the first i values and then put something smaller at position i?', 'How many ways can the remaining values be arranged after position i?', 'Can a structure tell you quickly how many values below x have already appeared?'],
    interview: 'Say the counting formula first (it is the Lehmer code), then point out the O(n²) inner count is the bottleneck. Offer a Fenwick tree (or a merge-sort inversion count, or an ordered set) to get O(n log n), and mention the modulus early.',
  },
  examples: [
    { name: 'Mixed order of four', raw: { perm: '4, 1, 3, 2' }, why: '4 has three smaller later values (3 × 3! = 18) and 3 has one (1 × 1! = 1): index 19.' },
    { name: 'Smallest input', raw: { perm: '1' }, why: 'n = 1: the only ordering is number 0, and the Fenwick query loop never runs.' },
    { name: 'Sorted is first', raw: { perm: '1, 2, 3' }, why: 'Nothing smaller ever comes later, so every position adds 0.' },
    { name: 'Reversed is last', raw: { perm: '5, 4, 3, 2, 1' }, why: 'The largest index for n = 5 is 5! - 1 = 119.' },
    { name: 'Three values', raw: { perm: '3, 1, 2' }, why: 'Orderings starting with 1 or 2 (four of them) come first, so the index is 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const a = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      [a[i], a[j]] = [a[j] ?? 1, a[i] ?? 1];
    }
    return { perm: a.join(', ') };
  },
});
