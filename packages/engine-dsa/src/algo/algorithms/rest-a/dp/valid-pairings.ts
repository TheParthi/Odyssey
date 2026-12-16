import type { Parsed } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, arrayViz, err, gridViz, nums, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly comp: number[][];
}

const MAX = 4;

const header = solveNote(
  'counts the ways to pair every element of set A with a different compatible element of set B, modulo 1,000,000,007',
  'comp, the square 0/1 compatibility matrix (row = element of A, column = element of B)',
  'A plain function; n is read from the number of rows.',
  'Counting perfect assignments: workers to jobs, students to projects, keys to locks when only some fit.',
);

export const validPairings = problem<In, number>({
  id: 'valid-pairings',
  title: 'Valid Pairings',
  source: restCredit(1198, 'Valid Pairings', [tufPage('valid-pairings', 'Valid Pairings')]),
  family: 'dp',
  catalogueIds: ['t1198'],
  fields: [{ name: 'comp', label: 'Compatibility matrix', hint: `One row per line of 0s and 1s, e.g. "0110". The matrix must be square, 1×1 up to ${String(MAX)}×${String(MAX)}; row i, column j is 1 when A[i] and B[j] may be paired.` }],
  limits: `1 ≤ n ≤ ${String(MAX)}, every cell 0 or 1. (The original allows n up to 21, where the bitmask DP's 2^21 states are still fast; ${String(MAX)} keeps the plain backtracking within the step budget.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['comp'], 'comp', MAX, MAX);
    if (!g.ok) return g;
    const n = g.input.length;
    if ((g.input[0]?.length ?? 0) !== n) return err('comp', `The matrix has ${String(n)} rows but ${String(g.input[0]?.length ?? 0)} columns; it must be square.`);
    return { ok: true, input: { comp: g.input } };
  },
  oracle({ comp }) {
    const n = comp.length;
    let total = 0;
    for (let set = 1; set < 1 << n; set++) {
      let product = 1;
      let size = 0;
      for (let j = 0; j < n; j++) if ((set >> j) & 1) size++;
      for (const row of comp) {
        let sum = 0;
        for (let j = 0; j < n; j++) if ((set >> j) & 1) sum += row[j] ?? 0;
        product *= sum;
      }
      total += (n - size) % 2 === 0 ? product : -product;
    }
    return total % 1000000007;
  },
  format: (o) => S(o),
  pic(v, input) {
    const used = Array.isArray(v['used']) ? (v['used'] as unknown[]) : [];
    const i = v['i'];
    const j = v['j'];
    const cells = input.comp.map((r) => r.map((x) => S(x)));
    const tones = input.comp.map((r) => r.map((x, c) => (used[c] === true ? ('muted' as const) : x === 1 ? ('on' as const) : ('off' as const))));
    const current: [number, number] | null = typeof i === 'number' && typeof j === 'number' && i < input.comp.length && j < input.comp.length ? [i, j] : null;
    return gridViz(cells, { tones, current, rowLabels: input.comp.map((_, k) => `A${S(k)}`), colLabels: input.comp.map((_, k) => `B${S(k)}`) });
  },
  brute: {
    name: 'Backtrack row by row',
    idea: 'Pair A[0] first, then A[1], and so on. For the current row try every column that is compatible and not used yet, mark it, count the pairings of the remaining rows, then unmark it. Each complete walk to the last row is one valid pairing.',
    watch: ['i', 'j', 'ways', 'used'],
    listing: `function solve({ comp }) {
  const n = comp.length;
  const used = new Array(n).fill(false);
  function count(i) {
    if (i === n) return 1;
    let ways = 0;
    for (let j = 0; j < n; j++) {
      if (comp[i][j] === 1 && !used[j]) {
        used[j] = true;
        ways = (ways + count(i + 1)) % 1000000007;
        used[j] = false;
      }
    }
    return ways;
  }
  return count(0);
}`,
    notes: [
      header,
      N(2, 'Reads the size of both sets.', 'The matrix is n by n: n elements in A and n in B.', 'Takes the number of rows.', 'Passing n separately (as the original does) only repeats this number.', 'Reading a dimension from the data itself.'),
      N(3, 'Marks every element of B as still free.', 'Each element of B may be used in only one pair.', 'An array of n false values, one per column.', 'A bitmask number does the same job; the optimal approach uses one.', 'Tracking which choices are taken in a backtracking search.'),
      N(4, 'Defines count(i): the ways to pair rows i..n-1 with the free columns.', 'Rows are paired one at a time, so i is all the position the search needs.', 'It reads comp and used from solve and calls itself with i + 1.', 'Generating all n! orderings first and filtering wastes work on dead branches.', 'The recursive step of a permutation search with pruning.'),
      N(5, 'Counts one finished pairing when every row is paired.', 'Reaching past the last row means each A element has a partner.', 'Returns 1 when i equals n.', 'Returning 0 here would make every count zero.', 'The base case of a counting recursion.'),
      N(6, 'Starts this row\'s total at zero.', 'The ways from each possible partner are added up.', 'A local counter, separate in every call.', 'A shared global counter also works but hides what each call contributes.', 'Summing over choices in a counting recursion.'),
      N(7, 'Tries every column as a partner for row i.', 'Any element of B could be the partner of A[i].', 'j runs over the columns 0..n-1.', 'Skipping columns before i would miss pairings where A[i] takes an earlier B.', 'Enumerating the options at one level of a search.'),
      N(8, 'Checks that A[i] and B[j] are compatible and B[j] is still free.', 'Only those choices can lead to a valid pairing.', 'Reads the matrix cell and the used flag.', 'Checking compatibility only at the end would explore far more dead branches.', 'Pruning a search as early as possible.'),
      N(9, 'Takes B[j] for row i.', 'Later rows must not use it again.', 'Sets used[j] to true.', 'Copying the used array for each call costs O(n) per step.', 'The "choose" step of backtracking.'),
      N(10, 'Adds the pairings of the remaining rows.', 'Every completion of the rest with B[j] taken is a different valid pairing.', 'Recurses on i + 1 and adds the result modulo 1,000,000,007.', 'Leaving out the modulo is fine for tiny n but overflows for n near 21.', 'Accumulating counts from sub-searches.'),
      N(11, 'Frees B[j] again.', 'Other choices for row i (and other branches) must be able to use it.', 'Sets used[j] back to false.', 'Forgetting this undo makes later branches see a wrong state.', 'The "un-choose" step of backtracking.'),
      N(14, 'Returns the number of pairings for rows i..n-1.', 'The caller adds it to its own total.', 'Returns the local total ways.', 'Returning early after the first success would answer "is there one?" instead.', 'Finishing a counting call.'),
      N(16, 'Starts with row 0 and all of B free.', 'That is the whole problem.', 'Calls count(0) and returns it.', 'Starting from the last row works the same way.', 'Launching a backtracking search.'),
    ],
    complexity: { time: 'O(n!·n)', space: 'O(n)', reason: 'With every cell 1 the search walks all n! pairings, trying n columns at each level; the recursion and used array are O(n).' },
  },
  optimal: {
    name: 'Bitmask DP over used columns',
    idea: 'Pair rows in order. Which columns are used says how many rows are done (its number of 1 bits), so dp[mask] = the number of ways to pair the first popcount(mask) rows with exactly the columns in mask. Extend each mask by every free compatible column of the next row.',
    watch: ['mask', 'i', 'b', 'j', 'dp'],
    listing: `function solve({ comp }) {
  const n = comp.length;
  const full = (1 << n) - 1;
  const dp = new Array(full + 1).fill(0);
  dp[0] = 1;
  for (let mask = 0; mask < full; mask++) {
    if (dp[mask] === 0) continue;
    let i = 0;
    for (let b = 0; b < n; b++) {
      if ((mask >> b) & 1) i++;
    }
    for (let j = 0; j < n; j++) {
      if (comp[i][j] === 1 && !((mask >> j) & 1)) {
        dp[mask | (1 << j)] = (dp[mask | (1 << j)] + dp[mask]) % 1000000007;
      }
    }
  }
  return dp[full];
}`,
    pic(v) {
      const dp = nums(v['dp']);
      const mask = v['mask'];
      return arrayViz(dp, { marks: typeof mask === 'number' && mask < dp.length ? { mask } : {} });
    },
    notes: [
      header,
      N(2, 'Reads the size of both sets.', 'The masks have one bit per element of B.', 'Takes the number of rows.', 'Reading the row length would give the same number.', 'Reading a dimension from the data.'),
      N(3, 'Builds the mask with every column used.', 'Its dp value is the final answer, and the loop stops before it.', 'n one-bits: (1 << n) - 1.', 'Writing 2 ** n - 1 is the same number.', 'Naming the "everything chosen" state of a subset DP.'),
      N(4, 'Creates one counter per subset of columns.', 'Every set of used columns is a state of the DP.', 'An array of 2^n zeros.', 'A Map keyed by mask would only help when few masks are reachable.', 'Allocating a bitmask DP table.'),
      N(5, 'Counts one way to pair zero rows with zero columns.', 'Every pairing is built from the empty start.', 'Sets dp[0] to 1.', 'Leaving it at 0 would make every count zero.', 'Seeding a counting DP.'),
      N(6, 'Visits the masks in increasing order.', 'Adding a column only makes a mask larger, so each mask is final before it is used.', 'mask runs from 0 up to full - 1.', 'Ordering by number of bits works too but needs extra sorting.', 'Topological order of a subset DP.'),
      N(7, 'Skips masks no pairing can reach.', 'Nothing can be built from zero ways.', 'continue when dp[mask] is 0.', 'Processing them anyway just adds zeros.', 'Pruning unreachable states.'),
      N(8, 'Starts counting the bits of mask.', 'The number of used columns is the number of rows already paired.', 'i will become the popcount.', 'Storing the row in the state would double the table for no gain.', 'Deriving the row index from the subset size.'),
      N(9, 'Looks at every bit of mask.', 'Each set bit is one row already paired.', 'b runs over the column positions.', 'A built-in popcount is not available in plain JavaScript.', 'Counting bits with a short loop.'),
      N(10, 'Counts bit b if it is set.', 'Each used column means one more row done.', 'Shifts and masks with 1, then adds 1 to i.', 'The trick mask & (mask - 1) clears one bit per step and is faster.', 'Testing a single bit of a mask.'),
      N(12, 'Tries every column for the next row, row i.', 'Row i may take any free compatible column.', 'j runs over the columns.', 'Choosing columns for any row in any order would count each pairing many times.', 'Extending a subset by one element.'),
      N(13, 'Checks that A[i] likes B[j] and that B[j] is not used yet.', 'Only then is the bigger state a valid partial pairing.', 'Reads the matrix cell and tests bit j of mask.', 'Forgetting the bit test would let two rows share a column.', 'Filtering transitions in a bitmask DP.'),
      N(14, 'Adds this mask\'s ways to the mask with column j added.', 'Each way to reach mask extends to one way to reach the bigger mask.', 'dp[mask | 1 << j] += dp[mask], modulo 1,000,000,007.', 'Overwriting instead of adding would lose the other routes into that mask.', 'Pushing counts forward in a counting DP.'),
      N(18, 'Returns the ways to use every column.', 'With all n columns used, all n rows are paired.', 'Reads the table at index full.', 'Summing all dp values would count partial pairings too.', 'Reading the goal state of a subset DP.'),
    ],
    complexity: { time: 'O(2^n·n)', space: 'O(2^n)', reason: 'Each of the 2^n masks counts its bits and tries n columns; the table holds one number per mask.' },
  },
  teaching: {
    statement: 'Two groups, A and B, each have n members. A square grid of 0s and 1s says which pairs get along: the cell in row i and column j is 1 when A[i] and B[j] can be paired. Count the ways to split everyone into n pairs, each pair one member of A with one member of B, so that every pair gets along. Return the count modulo 1,000,000,007.',
    inputFormat: 'comp: n lines of n characters 0 or 1 (1 ≤ n ≤ 4 here).',
    outputFormat: 'One number: the count of complete valid pairings, modulo 1,000,000,007.',
    intuition: 'Pair the members of A in order. When the first k are paired, only the set of B members they took matters for the future, not who took whom. That set is a bitmask, and there are only 2^n of them.',
    bruteForce: 'Backtrack: give A[0] each free compatible partner in turn, recurse for A[1], and undo. Up to n! complete pairings.',
    optimal: 'dp[mask] = ways to pair the first popcount(mask) rows with the columns in mask; push each mask to mask | 1 << j for free compatible j. O(2^n · n) time, O(2^n) space.',
    edgeCases: ['n = 1: the answer is the single cell (1 or 0).', 'A row or a column of all zeros makes the answer 0.', 'All ones: every ordering works, so the answer is n!.', 'For n = 21, 21! is far beyond 64 bits, which is why the answer is taken modulo 10^9 + 7.'],
    mistakes: ['Storing the row index in the state as well, which wastes memory.', 'Letting any row choose next, which counts each pairing many times over.', 'Forgetting to undo the used mark when backtracking.'],
    hints: ['After pairing the first k members of A, what do you need to remember to finish?', 'How can you tell k from the set of used B members alone?'],
    interview: 'Say that this counts perfect matchings of a bipartite graph (the permanent of the matrix), which has no known polynomial algorithm, so 2^n · n is the expected answer for n ≤ 21. Mention the pruning of unreachable masks.',
  },
  examples: [
    { name: 'Three valid pairings', raw: { comp: '011\n101\n111' }, why: 'Several partial choices dead-end; three complete pairings survive.' },
    { name: 'Everyone gets along', raw: { comp: '1111\n1111\n1111\n1111' }, why: 'Every ordering works, so the count is 4! = 24.' },
    { name: 'One forced pairing', raw: { comp: '0010\n1000\n0001\n0100' }, why: 'Each row has a single 1, so there is exactly one pairing.' },
    { name: 'Nobody fits B[1]', raw: { comp: '10\n10' }, why: 'Column 1 is all zeros, so no complete pairing exists.' },
    { name: 'Smallest case', raw: { comp: '1' }, why: 'n = 1 with a compatible pair: one way.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const p = rand() < 0.5 ? 0.5 : 0.8;
    const rows = Array.from({ length: n }, (): string => Array.from({ length: n }, (): string => (rand() < p ? '1' : '0')).join(''));
    return { comp: rows.join('\n') };
  },
});
