import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, gridViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
  readonly d: number;
}

const header = solveNote(
  'returns how many downward paths from the root of the infinite k-tree weigh exactly n and use an edge of weight at least d',
  'n (the target weight), k (children per node, edge weights 1 to k) and d (the threshold)',
  'A plain function; the counting needs only numbers and small arrays.',
  'Counting ordered sums (compositions) with a "must contain something big" condition.',
);

const MOD = 1_000_000_007;

const cellsOf = (v: unknown, n: number): string[] =>
  Array.from({ length: n + 1 }, (_, s): string => (Array.isArray(v) && typeof v[s] === 'number' ? S(v[s]) : ''));

export const kTree = problem<In, number>({
  id: 'k-tree',
  title: 'k-Tree',
  source: restCredit(1270, 'k-Tree', [
    tufPage('k-tree', 'k-Tree'),
    page('Codeforces 431C "k-Tree" (similar problem)', 'https://codeforces.com/problemset/problem/431/C', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1270'],
  fields: [
    { name: 'n', label: 'Target weight n', hint: 'A whole number from 1 to 8.' },
    { name: 'k', label: 'Children per node k', hint: 'A whole number from 1 to 8. Edges to the children weigh 1, 2, …, k.' },
    { name: 'd', label: 'Threshold d', hint: 'A whole number from 1 to k. The path needs an edge weighing at least d.' },
  ],
  limits: 'n and k from 1 to 8, d from 1 to k. (The original allows n and k up to 100; small values keep the brute-force recursion short enough to watch.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 8);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    const d = intValue(raw['d'], 'd', 1, k.input);
    if (!d.ok) return d;
    return { ok: true, input: { n: n.input, k: k.input, d: d.input } };
  },
  oracle({ n, k, d }) {
    const plain: number[] = new Array<number>(n + 1).fill(0);
    const marked: number[] = new Array<number>(n + 1).fill(0);
    plain[0] = 1;
    for (let s = 0; s < n; s++) {
      for (let w = 1; w <= k && s + w <= n; w++) {
        if (w >= d) marked[s + w] = ((marked[s + w] ?? 0) + (plain[s] ?? 0) + (marked[s] ?? 0)) % MOD;
        else {
          plain[s + w] = ((plain[s + w] ?? 0) + (plain[s] ?? 0)) % MOD;
          marked[s + w] = ((marked[s + w] ?? 0) + (marked[s] ?? 0)) % MOD;
        }
      }
    }
    return marked[n] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['all'])) {
      const s = typeof v['s'] === 'number' && v['s'] <= input.n ? v['s'] : null;
      const w = typeof v['w'] === 'number' ? v['w'] : null;
      const cells = [cellsOf(v['all'], input.n), cellsOf(v['light'], input.n)];
      const deps: Array<readonly [number, number]> = s !== null && w !== null && s - w >= 0 ? [[0, s - w], [1, s - w]] : [];
      return gridViz(cells, {
        rowLabels: ['all weights', `weights < ${S(input.d)}`],
        colLabels: Array.from({ length: input.n + 1 }, (_, c): string => S(c)),
        current: s === null ? null : [0, s],
        deps,
      });
    }
    const weights: number[] = Array.from({ length: input.k }, (_, i): number => i + 1);
    const marks: Record<string, number> = {};
    if (typeof v['w'] === 'number' && v['w'] <= input.k) marks['w'] = v['w'] - 1;
    const heavy: number[] = weights.flatMap((x, i): number[] => (x >= input.d ? [i] : []));
    return arrayViz(weights, { marks, highlight: Object.values(marks), settled: heavy });
  },
  brute: {
    name: 'Walk every path down the tree',
    idea: 'From the root, try each child edge of weight 1 to k that still fits in the remaining weight, and recurse. Carry a flag that says whether an edge of weight at least d has been used. A path that lands exactly on weight n counts if the flag is set. The number of paths grows roughly like 2^n.',
    watch: ['rest', 'heavy', 'w', 'ways'],
    listing: `function solve({ n, k, d }) {
  const MOD = 1000000007;
  function paths(rest, heavy) {
    if (rest === 0) {
      return heavy ? 1 : 0;
    }
    let ways = 0;
    for (let w = 1; w <= k && w <= rest; w++) {
      ways = (ways + paths(rest - w, heavy || w >= d)) % MOD;
    }
    return ways;
  }
  return paths(n, false);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 10^9 + 7.', 'The real counts grow very fast, so the task asks for them modulo this prime.', 'Every addition is reduced with % MOD to stay small.', 'With the small limits here the counts never reach MOD, but the code stays faithful to the original.', 'Any counting problem whose answer is huge.'),
      N(3, 'Enters paths: the number of ways to finish from here.', 'rest is the weight still to cover; heavy says whether a big edge was already used.', 'It recurses once per child edge that fits.', 'Memoizing on (rest, heavy) turns this into a DP with n · 2 states.', 'Recursive counting over choices.'),
      N(4, 'Checks whether the path weighs exactly n now.', 'Then the path stops here, either counted or not.', 'rest === 0 means the chosen edges add up to the target.', 'Allowing rest below 0 and rejecting later would waste calls.', 'The base case of a counting recursion.'),
      N(5, 'Counts this finished path only if it used an edge of weight at least d.', 'The task demands at least one heavy edge on the path.', 'heavy ? 1 : 0 turns the flag into a count.', 'Counting all paths and subtracting the light ones is the optimal approach\'s idea.', 'Base case with a condition.'),
      N(7, 'Starts the count of completions from this node at zero.', 'The completions through each child will be added up.', 'ways collects the sum over children.', 'A reduce over the weights does the same with less visible steps.', 'Summing results of sub-calls.'),
      N(8, 'Tries each child edge whose weight fits in what is left.', 'Any edge of weight 1 to k could be next, but none heavier than rest.', 'w runs from 1 while it is at most k and at most rest.', 'Looping to k and skipping too-heavy weights inside does the same with more steps.', 'Branching over choices in a search.'),
      N(9, 'Adds the paths that go through the edge of weight w.', 'Taking that edge leaves rest - w to cover and may set the heavy flag.', 'heavy || w >= d becomes true once any big edge is used; the sum is reduced mod MOD.', 'Passing a count of heavy edges would work but only "any" matters.', 'Combining child counts in a recursion.'),
      N(11, 'Returns the number of completions from this node.', 'The caller adds it to its own total.', 'ways already holds the sum over all fitting edges.', 'Caching it here by (rest, heavy) would avoid recomputing identical subtrees.', 'Returning a subproblem\'s answer.'),
      N(13, 'Starts at the root with the whole weight n and no heavy edge yet.', 'Every counted path begins at the root.', 'paths(n, false) explores the whole tree below the root.', 'Starting with heavy = true would count paths without any big edge.', 'Launching a recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each composition of every prefix weight is a separate call, about 2^n of them when k is large; the recursion is at most n deep.' },
  },
  optimal: {
    name: 'Count all paths, subtract the light ones',
    idea: 'all[s] counts paths of weight s using any edge weight 1 to k; light[s] counts those using only weights below d. Each is a one-line recurrence over the last edge. Paths with a heavy edge are exactly all[n] - light[n].',
    watch: ['s', 'w', 'all', 'light'],
    listing: `function solve({ n, k, d }) {
  const MOD = 1000000007;
  const all = new Array(n + 1).fill(0);
  const light = new Array(n + 1).fill(0);
  all[0] = 1;
  light[0] = 1;
  for (let s = 1; s <= n; s++) {
    for (let w = 1; w <= k && w <= s; w++) {
      all[s] = (all[s] + all[s - w]) % MOD;
      if (w < d) {
        light[s] = (light[s] + light[s - w]) % MOD;
      }
    }
  }
  return (all[n] - light[n] + MOD) % MOD;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus 10^9 + 7.', 'The answer is asked modulo this prime because the counts explode.', 'Each table entry is reduced as it is built.', 'Reducing only at the end would overflow for large n.', 'Counting problems with a modulus.'),
      N(3, 'Makes all[s]: paths of total weight s with any edge weights.', 'It is the first of the two counts whose difference is the answer.', 'An array of n + 1 zeros, one entry per weight 0 to n.', 'A 2D table over (weight, heavy-used) also works, with two columns.', 'Tabulating a 1D DP.'),
      N(4, 'Makes light[s]: paths of weight s that use only edges lighter than d.', 'These are exactly the paths the task does not want.', 'Another array of n + 1 zeros.', 'When d = 1 no edge is light, and light stays 0 past index 0.', 'Complementary counting.'),
      N(5, 'Counts the empty path: one way to reach weight 0.', 'Every path is built from the empty one by adding edges.', 'all[0] = 1 seeds the recurrence.', 'Seeding all[1..k] by hand instead would be error-prone.', 'The base case of a composition count.'),
      N(6, 'Also counts the empty path among light paths.', 'The empty path uses no heavy edge, so it is light.', 'light[0] = 1 seeds the second recurrence.', 'Forgetting it makes every light count zero.', 'The base case of a composition count.'),
      N(7, 'Fills the tables for each total weight s from 1 to n.', 'Each entry depends only on smaller weights.', 's grows, so all[s - w] and light[s - w] are ready when needed.', 'Filling top-down with memoization gives the same values.', 'Bottom-up DP order.'),
      N(8, 'Tries each weight w for the last edge of the path.', 'A path of weight s ends with some edge of weight 1 to k that fits.', 'w runs while it is at most k and at most s.', 'A prefix-sum window would make this O(1) per s, unnecessary for k ≤ 100.', 'Splitting on the last choice.'),
      N(9, 'Adds the paths of weight s - w, each extended by an edge of weight w.', 'Every path of weight s comes from exactly one such shorter path and last edge.', 'all[s] grows by all[s - w], reduced mod MOD.', 'Choosing the first edge instead of the last gives the same recurrence.', 'The standard composition recurrence.'),
      N(10, 'Checks whether this last edge is light (weight below d).', 'Only light edges may extend light paths.', 'w < d is the opposite of the task\'s "at least d".', 'Using <= d would wrongly treat weight d as light.', 'Restricting a recurrence to allowed choices.'),
      N(11, 'Adds the light paths of weight s - w extended by this light edge.', 'A light path stays light only if every edge, including the last, is light.', 'light[s] grows by light[s - w], reduced mod MOD.', 'Running the same loop with k = d - 1 in a helper is equivalent.', 'The restricted composition recurrence.'),
      N(15, 'Returns the paths with at least one heavy edge.', 'Every path is either light or has a heavy edge, never both.', 'all[n] - light[n], with + MOD so the result is never negative after the reductions.', 'Without + MOD, a difference of reduced values can go below zero.', 'Complementary counting under a modulus.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(n)', reason: 'For each of the n weights, up to k last edges are tried, each in constant time; the two arrays have n + 1 entries.' },
  },
  teaching: {
    statement: 'Picture an endless rooted tree in which every node has k children, joined to it by edges of weight 1, 2, …, k. Count the paths that start at the root, go only downward, have a total weight of exactly n, and contain at least one edge of weight d or more. Report the count modulo 1,000,000,007.',
    inputFormat: 'n: the target weight. k: the number of children per node. d: the threshold, between 1 and k.',
    outputFormat: 'One whole number: the count of such paths modulo 1,000,000,007.',
    intuition: 'A downward path is just an ordered list of edge weights from 1 to k adding up to n. Counting lists that contain a big weight is awkward; counting all lists, and lists with only small weights, is easy. Their difference is the answer.',
    bruteForce: 'Recurse from the root over every edge weight that fits, carrying a "big edge used" flag, and count the paths that end at weight n with the flag set: about 2^n calls.',
    optimal: 'Two one-dimensional DPs over the total weight, one with weights 1 to k and one with weights 1 to d - 1, then subtract modulo 10^9 + 7: O(n · k) time.',
    edgeCases: [
      'n = 1: only the single edge of weight 1 fits, so the answer is 1 if d = 1 and 0 otherwise.',
      'k = 1: the only path is n edges of weight 1, and d must be 1, so the answer is 1.',
      'd = 1: every edge is heavy, so every path of weight n counts.',
      'd larger than n: no single edge heavy enough fits, so the answer is 0.',
    ],
    mistakes: [
      'Returning all[n] - light[n] without adding MOD first, which can give a negative number.',
      'Treating an edge of weight exactly d as light (using w <= d).',
      'Counting unordered sums: 1 + 2 and 2 + 1 are different paths in the tree.',
    ],
    hints: [
      'What does a path from the root look like if you only write down its edge weights?',
      'Is it easier to count paths with a heavy edge, or paths with no heavy edge at all?',
      'How many paths of weight s end with an edge of weight w?',
    ],
    interview: 'Recast the tree as ordered sums of weights 1 to k. Give the two-state DP (weight, heavy-used) or the complement trick all - light, both O(n · k). Mention the modulus and the + MOD before the final %.',
  },
  examples: [
    { name: 'Small tree, threshold 2', raw: { n: '3', k: '3', d: '2' }, why: 'Of the 4 ordered sums of 3, only 1 + 1 + 1 has no edge of weight 2 or more, so the answer is 3.' },
    { name: 'Threshold 1', raw: { n: '4', k: '2', d: '1' }, why: 'Every edge counts as heavy, so all 5 ordered sums of 4 with parts 1 or 2 are counted.' },
    { name: 'Smallest input', raw: { n: '1', k: '1', d: '1' }, why: 'n = 1 and k = 1: the single edge of weight 1 is heavy enough, answer 1.' },
    { name: 'Threshold too big', raw: { n: '2', k: '4', d: '3' }, why: 'Weights 3 and 4 do not fit in a total of 2, so no path has a heavy edge: answer 0.' },
    { name: 'Largest here', raw: { n: '8', k: '8', d: '3' }, why: 'All 128 ordered sums of 8 minus the 34 that use only 1s and 2s: answer 94.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, rand() < 0.7 ? 6 : 8);
    const k = rand() < 0.15 ? 1 : randInt(rand, 1, 8);
    const d = randInt(rand, 1, k);
    return { n: S(n), k: S(k), d: S(d) };
  },
});
