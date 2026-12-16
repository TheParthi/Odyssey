import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const MAX = 7;

const header = solveNote(
  'returns how many ways a tower 2 units wide and n units tall can be built from rectangular blocks at most 2 wide, modulo 1,000,000,007',
  'n (the height of the tower)',
  'A plain function is enough; two running counts carry all the state.',
  'Counting tilings of a narrow strip, such as ways to lay paving slabs along a two-slab-wide path.',
);

function picture(v: Vars, input: In, line: number): Viz {
  const recursive = typeof v['wide'] === 'boolean';
  let layer = 0;
  if (recursive && typeof v['layer'] === 'number') layer = v['layer'] - 1;
  else if (typeof v['h'] === 'number') layer = Math.min(v['h'], input.n) - 1;
  else if (!recursive && line >= 10) layer = input.n - 1;
  const rows = Array.from({ length: input.n }, (_, i) => input.n - 1 - i);
  const cells = rows.map((r): string[] => {
    if (r !== layer) return r < layer ? ['built', 'built'] : ['', ''];
    if (recursive) return v['wide'] === true ? ['one wide', 'block'] : ['narrow', 'narrow'];
    return [`wide ${S(v['wide'] ?? '')}`, `split ${S(v['split'] ?? '')}`];
  });
  const tone = (r: number): Array<'on' | 'done' | 'plain'> => (r === layer ? ['on', 'on'] : r < layer ? ['done', 'done'] : ['plain', 'plain']);
  const tones = rows.map(tone);
  const current: readonly [number, number] | null = layer >= 0 && layer < input.n ? [input.n - 1 - layer, 0] : null;
  return gridViz(cells, { rowLabels: rows.map((r) => `layer ${S(r + 1)}`), colLabels: ['left', 'right'], tones, current, deps: [], depsLabel: 'layers below are already decided' });
}

export const countingTowers = problem<In, number>({
  id: 'counting-towers',
  title: 'Counting Towers',
  source: restCredit(1129, 'Counting Towers', [
    tufPage('counting-towers', 'Counting Towers'),
    page('CSES Problem Set: "Counting Towers" (a related statement)', 'https://cses.fi/problemset/task/2413', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1129'],
  fields: [{ name: 'n', label: 'Height n', hint: `A whole number from 1 to ${S(MAX)}.` }],
  limits: `n from 1 to ${S(MAX)}. (The original allows n up to 10^6, which is why the count is taken modulo 10^9 + 7; a small n keeps the plain recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let count = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      let ways = 1;
      for (let r = 1; r < n; r++) {
        const below = (mask >> (r - 1)) & 1;
        const here = (mask >> r) & 1;
        if (below === 1 && here === 1) ways *= 4;
        else if (below === 0 && here === 0) ways *= 2;
      }
      count += ways;
    }
    return count % 1000000007;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Decide every layer recursively',
    idea: 'Build the tower one unit layer at a time. A layer is either covered by one wide piece or by two narrow pieces. Each piece in the layer below either grows up into this layer or ends, which gives 2 ways onto a wide layer from a wide one, 4 ways onto a split layer from a split one, and 1 way to switch. Recursing on both choices at every layer, without remembering results, makes about 2ⁿ calls.',
    watch: ['layer', 'wide', 'toWide', 'toSplit'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  function go(layer, wide) {
    if (layer === n) return 1;
    const toWide = go(layer + 1, true);
    const toSplit = go(layer + 1, false);
    if (wide) return (2 * toWide + toSplit) % MOD;
    return (toWide + 4 * toSplit) % MOD;
  }
  return (go(1, true) + go(1, false)) % MOD;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The number of towers grows roughly five-fold per layer, so it is kept modulo this prime.', 'Every combination below is reduced with % MOD.', 'Exact BigInt counts would be correct but the problem asks for the remainder.', 'Counting problems with exponential answers.'),
      N(3, 'Defines go(layer, wide): ways to build layers layer..n-1 when the layer below is wide or split.', 'How the next layer can start depends only on whether the layer below is one piece or two.', 'wide is true for one 2-wide piece, false for two 1-wide pieces.', 'Remembering the exact shapes below would carry information that never matters.', 'Recursion over layers with a tiny state.'),
      N(4, 'Stops when all n layers are placed.', 'A finished tower is exactly one way.', 'Returns 1 when layer reaches n.', 'Returning 0 would make every count zero.', 'The base case of a counting recursion.'),
      N(5, 'Counts the towers whose next layer is one wide piece.', 'Every finished tower continues with either a wide or a split layer; this is the wide branch.', 'Recurses on layer + 1 with wide = true.', 'Memoising go by (layer, wide) would turn this into the DP below.', 'Branching on the shape of the next layer.'),
      N(6, 'Counts the towers whose next layer is two narrow pieces.', 'This is the other branch of the choice for the next layer.', 'Recurses on layer + 1 with wide = false.', 'The same two calls are made again from many places, which is what makes this slow.', 'Branching on the shape of the next layer.'),
      N(7, 'Combines the branches when the layer below is wide.', 'A wide piece below can grow into a wide layer or stop under a new wide piece: 2 ways. It must stop under a split layer: 1 way.', 'Weights the two branch counts by 2 and 1.', 'Listing the four cases separately says the same thing at greater length.', 'Weighted transitions in a counting recursion.'),
      N(8, 'Combines the branches when the layer below is split.', 'Two narrow pieces can each grow or stop independently: 4 ways into a split layer. Both must stop under a wide piece: 1 way.', 'Weights the two branch counts by 1 and 4.', 'An else around this line would be the same; the return above already ends the wide case.', 'Weighted transitions in a counting recursion.'),
      N(10, 'Adds the towers that start wide and those that start split.', 'The bottom layer has nothing below it, so each of its two shapes starts exactly one way.', 'Calls go(1, true) and go(1, false) and adds them modulo MOD.', 'A fake layer 0 would need its own weights; starting at layer 1 avoids that.', 'Starting a recursion from both possible first states.'),
    ],
    complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call below the top makes two more calls, for about 2ⁿ⁺¹ calls; the recursion is n deep.' },
  },
  optimal: {
    name: 'Two running counts, layer by layer',
    idea: 'Keep wide = number of towers of the current height whose top layer is one wide piece, and split = those whose top layer is two narrow pieces. The next layer gives wide\' = 2·wide + split and split\' = wide + 4·split. Start both at 1 for height 1; the answer is wide + split.',
    watch: ['h', 'wide', 'split', 'nextWide', 'nextSplit'],
    listing: `function solve({ n }) {
  const MOD = 1000000007;
  let wide = 1;
  let split = 1;
  for (let h = 2; h <= n; h++) {
    const nextWide = (2 * wide + split) % MOD;
    const nextSplit = (wide + 4 * split) % MOD;
    wide = nextWide;
    split = nextSplit;
  }
  return (wide + split) % MOD;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts are kept small by reducing them modulo this prime.', 'Every new count is taken % MOD.', 'Reducing only at the end would overflow long before n = 10^6.', 'Any DP with huge counts.'),
      N(3, 'Counts towers of height 1 with a wide top: 1.', 'A single wide block is the only such tower.', 'wide starts at 1.', 'A table indexed by height would hold the same values with more memory.', 'Base case of a two-state DP.'),
      N(4, 'Counts towers of height 1 with a split top: 1.', 'Two unit blocks side by side are the only such tower.', 'split starts at 1.', 'Starting both at height 0 needs an extra, less obvious base case.', 'Base case of a two-state DP.'),
      N(5, 'Grows the tower one layer at a time up to height n.', 'Each height\'s counts depend only on the height just below.', 'h runs from 2 to n; for n = 1 the loop is skipped.', 'Matrix powers of [[2,1],[1,4]] give O(log n), useful only for far larger n.', 'Row-by-row DP over a height.'),
      N(6, 'Computes towers one layer taller with a wide top.', 'From a wide top: grow the piece or stop it (2 ways). From a split top: both pieces stop (1 way).', '2 · wide + split, reduced modulo MOD.', 'Writing it into wide directly would spoil the value line 7 still needs.', 'A transition that mixes both states.'),
      N(7, 'Computes towers one layer taller with a split top.', 'From a wide top it must stop (1 way). From a split top each narrow piece grows or stops (4 ways).', 'wide + 4 · split, reduced modulo MOD; both terms use the old counts.', 'Swapping the order of lines 6 and 7 is fine because both read only old values.', 'A transition that mixes both states.'),
      N(8, 'Stores the new wide count.', 'The old one is no longer needed.', 'Copies nextWide into wide.', 'A destructuring swap [wide, split] = [...] does both updates at once.', 'Rolling DP state forward.'),
      N(9, 'Stores the new split count.', 'The old one is no longer needed.', 'Copies nextSplit into split.', 'Keeping arrays of every height would allow printing the whole table.', 'Rolling DP state forward.'),
      N(11, 'Returns all towers of height n.', 'Every tower has either a wide or a split top layer, never both.', 'Adds the two counts modulo MOD.', 'Returning just wide would miss every tower with a split top.', 'Combining the final states of a DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One constant-time step per layer, and only four numbers are kept.' },
  },
  teaching: {
    statement: 'A tower is 2 units wide and n units tall. It must be filled completely with rectangular blocks whose sides are whole numbers, and no block may be wider than 2. Two towers count as different if their blocks are laid out differently. How many different towers are there? Give the count modulo 1,000,000,007.',
    inputFormat: 'n: the height of the tower, a positive whole number.',
    outputFormat: 'One number: the number of different towers modulo 1,000,000,007.',
    intuition: 'Cut the tower into unit layers. Each layer is either one wide block or two narrow ones. Going up one layer, each block below either continues upward or ends. Only the shape of the top layer matters for what comes next, so two counts are enough.',
    bruteForce: 'Recurse on the shape of every layer: about 2ⁿ calls, hopeless for large n.',
    optimal: 'Two running counts with wide\' = 2·wide + split and split\' = wide + 4·split: O(n) time, O(1) memory.',
    edgeCases: ['n = 1 → 2 towers: one wide block, or two unit blocks.', 'n = 2 → 8 towers.', 'With n up to 1,000,000 anything quadratic is too slow; the loop is linear.', 'Counts must be reduced every step; 4 · split stays well below 2^53 in JavaScript but needs 64-bit integers in Java or C++.'],
    mistakes: ['Counting only 1 way to continue from a wide layer to a wide layer, forgetting that the wide block can also end there.', 'Treating a split-to-split step as 2 ways instead of 4 (each narrow block grows or ends independently).', 'Overwriting wide before computing the new split.'],
    hints: ['Look at one unit layer of the tower. What shapes can it have?', 'Going up one layer, what can each block underneath do?'],
    interview: 'Draw the two layer shapes and the four kinds of moves between them. Give the recursion, memoise it, then roll it into two variables. Mention matrix exponentiation for astronomically large n.',
  },
  examples: [
    { name: 'Height 2', raw: { n: '2' }, why: 'Small enough to list by hand: 8 towers. It uses every transition.' },
    { name: 'Height 1', raw: { n: '1' }, why: 'The smallest case: one wide block or two narrow blocks, 2 towers.' },
    { name: 'Height 3', raw: { n: '3' }, why: 'The counts start growing quickly: 34 towers.' },
    { name: 'Height 7', raw: { n: '7' }, why: 'The tallest tower allowed here; the recursion makes over two hundred calls.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX)) };
  },
});
