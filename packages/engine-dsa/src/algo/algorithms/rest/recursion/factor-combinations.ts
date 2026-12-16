import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns every way to write n as a product of two or more factors, each list non-decreasing and the lists in lexicographic order',
  'n',
  'A plain function with one recursive helper; the shared path array is undone after each try.',
  'Listing factorizations, e.g. every way to split a quantity into equal-sized nested groups.',
);

/** Independent answer: every non-decreasing factorization of m with factors ≥ lo (m itself included), memo-free. */
function lists(m: number, lo: number): number[][] {
  const out: number[][] = [[m]];
  for (let d = lo; d < m; d++) if (m % d === 0 && m / d >= d) for (const rest of lists(m / d, d)) out.push([d, ...rest]);
  return out;
}

function lexCompare(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number {
  for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return (a[k] ?? 0) - (b[k] ?? 0);
  return a.length - b.length;
}

export const factorCombinations = problem<In, number[][]>({
  id: 'factor-combinations',
  title: 'Factor Combinations',
  source: restCredit(444, 'Factor Combinations', [
    page('TakeUForward practice page: "Factor Combinations"', 'https://takeuforward.org/practice/dsa/factor-combinations'),
    doocs(254, 'Factor Combinations'),
    leetcode('factor-combinations', 254, 'Factor Combinations'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0444'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 1 to 120.' }],
  limits: 'n from 1 to 120. (The original allows n up to 10,000,000; 120 keeps every recursive call on screen within the step budget.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 120);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    return lists(n, 2)
      .filter((l) => l.length >= 2)
      .sort(lexCompare);
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const path = Array.isArray(v['path']) ? (v['path'] as number[]) : [];
    if (typeof v['rem'] !== 'number') return arrayViz([input.n], { marks: { n: 0 }, highlight: [0] });
    const marks: Record<string, number> = { rem: path.length };
    if (typeof v['f'] === 'number') return arrayViz([...path, v['rem'], v['f']], { marks: { ...marks, f: path.length + 1 }, highlight: [path.length + 1], settled: path.map((_, k) => k) });
    return arrayViz([...path, v['rem']], { marks, highlight: [path.length], settled: path.map((_, k) => k) });
  },
  brute: {
    name: 'Try every candidate factor up to the remainder',
    idea: 'Build the list one factor at a time, never smaller than the previous one. At each step try every number from the last factor up to the remaining value; a factor equal to the remainder closes the list. Simple, but it tests many numbers that cannot divide.',
    watch: ['start', 'rem', 'f', 'path', 'res'],
    listing: `function solve({ n }) {
  const res = [];
  const path = [];
  function build(start, rem) {
    for (let f = start; f <= rem; f++) {
      if (rem % f !== 0) {
        continue;
      }
      path.push(f);
      if (f === rem) {
        if (path.length >= 2) {
          res.push([...path]);
        }
      } else {
        build(f, rem / f);
      }
      path.pop();
    }
  }
  build(2, n);
  return res;
}`,
    notes: [
      header,
      N(2, 'Creates res, the list of finished factor lists.', 'Each complete factorization found is one answer.', 'An empty array that the search appends copies to.', 'A Set of strings would also dedupe, but the order rule already prevents repeats.', 'Collecting the outputs of a backtracking search.'),
      N(3, 'Creates path, the factors chosen so far.', 'The product of path times the remainder is always n.', 'Factors are pushed when chosen and popped when undone.', 'Passing a fresh array to each call avoids undoing but copies more.', 'The current path of a backtracking search.'),
      N(4, 'Declares build(start, rem): finish the list, using factors ≥ start whose product is rem.', 'Requiring factors ≥ start keeps every list non-decreasing, so each set of factors appears once.', 'rem is what still has to be factored.', 'Allowing any order would produce 2×6 and 6×2 as different lists.', 'Backtracking with a lower bound to avoid duplicate orderings.'),
      N(5, 'Tries every candidate f from start up to rem.', 'Any divisor of rem in that range could be the next factor.', 'f counts up one at a time.', 'Stopping at √rem is the optimal version\'s saving; this version checks them all.', 'The branching loop of a brute-force search.'),
      N(6, 'Checks whether f fails to divide rem.', 'Only a divisor can be the next factor.', 'rem % f is the remainder of the division.', 'Listing divisors first would avoid the test but needs its own loop.', 'Filtering candidates in a search.'),
      N(7, 'Skips this candidate f.', 'It does not divide rem, so no list can use it here.', 'continue moves to the next f.', 'Wrapping the rest in an if block works the same.', 'Pruning a branch that cannot lead anywhere.'),
      N(9, 'Chooses f as the next factor.', 'The deeper step or the record below needs f in the path.', 'push adds f to the end of path.', 'Writing to path[depth] avoids the pop but needs a depth counter.', 'The "choose" step of backtracking.'),
      N(10, 'Checks whether f uses up all of rem.', 'Then the list is complete: its product is exactly n.', 'f === rem means rem / f is 1.', 'Recursing with rem = 1 and testing there adds an extra call per list.', 'Detecting a complete solution.'),
      N(11, 'Checks that the list has at least two factors.', 'n on its own (the list [n]) is not a factorization the problem wants.', 'path.length counts the factors.', 'Excluding f === n up front is the same rule written differently.', 'Rejecting a trivial solution.'),
      N(12, 'Saves a copy of the finished list.', 'path keeps changing, so the answer needs its own copy.', 'The spread [...path] makes a new array.', 'Pushing path itself would leave every answer pointing to one emptied array.', 'Recording a solution at a leaf.'),
      N(15, 'Factors the rest, rem / f, with factors at least f.', 'The remaining part still has to be split; f is the new lower bound.', 'A recursive call with the smaller remainder.', 'An explicit stack could replace the recursion.', 'The "explore" step of backtracking.'),
      N(17, 'Undoes the choice of f.', 'The next candidate must start from the same path as f did.', 'pop removes the last factor.', 'Forgetting this leaves old factors in later lists.', 'The "unchoose" step of backtracking.'),
      N(20, 'Starts with the smallest possible factor, 2, and all of n left.', '1 is never a useful factor, so 2 is the lowest start.', 'build(2, n) explores every list.', 'Starting at 1 would loop forever: 1 divides everything without shrinking it.', 'The first call of a recursive search.'),
      N(21, 'Returns every factor list in lexicographic order.', 'Trying factors in increasing order emits the lists sorted, first factor first.', 'res is returned as built.', 'Sorting at the end would be needed if factors were tried in another order.', 'Returning a backtracking result.'),
    ],
    complexity: { time: 'O(n · F)', space: 'O(log n)', reason: 'Every call of the F calls in the search scans candidates up to its remainder, at most n of them. The path and the call stack hold at most log₂ n factors (outside the output).' },
  },
  optimal: {
    name: 'Backtrack with factors only up to the square root',
    idea: 'The smaller factor of any split of rem is at most √rem. So try only f with f × f ≤ rem: each divisor gives the finished list path + [f, rem / f], and recursing on rem / f with lower bound f gives the longer lists. Recursing before recording keeps the lists in lexicographic order.',
    watch: ['start', 'rem', 'f', 'path', 'res'],
    listing: `function solve({ n }) {
  const res = [];
  const path = [];
  function build(start, rem) {
    for (let f = start; f * f <= rem; f++) {
      if (rem % f !== 0) {
        continue;
      }
      path.push(f);
      build(f, rem / f);
      res.push([...path, rem / f]);
      path.pop();
    }
  }
  build(2, n);
  return res;
}`,
    notes: [
      header,
      N(2, 'Creates res, the list of finished factor lists.', 'Each complete factorization found is one answer.', 'An empty array that the search appends copies to.', 'A Set of strings is not needed: the lower bound rules out repeats.', 'Collecting the outputs of a backtracking search.'),
      N(3, 'Creates path, the factors chosen so far.', 'The product of path times the remainder is always n.', 'Factors are pushed when chosen and popped when undone.', 'Passing a fresh array to each call avoids undoing but copies more.', 'The current path of a backtracking search.'),
      N(4, 'Declares build(start, rem): list every split of rem into factors ≥ start, after path.', 'The lower bound start keeps each list non-decreasing, so no list repeats in another order.', 'rem is the part of n still to be split.', 'Without a lower bound, 2×6 and 6×2 would both appear.', 'Backtracking with a lower bound to avoid duplicate orderings.'),
      N(5, 'Tries f from start while f × f ≤ rem.', 'If f > √rem, the partner rem / f would be smaller than f and break the order.', 'f * f <= rem avoids a square root and its rounding.', 'Looping to rem (the brute version) tests many useless candidates.', 'Bounding a divisor search by the square root.'),
      N(6, 'Checks whether f fails to divide rem.', 'Only a divisor can be the next factor.', 'rem % f is the remainder of the division.', 'Precomputing divisors would avoid the test but costs its own loop.', 'Filtering candidates in a search.'),
      N(7, 'Skips this candidate f.', 'It does not divide rem, so no list can use it here.', 'continue moves to the next f.', 'Wrapping the rest in an if block works the same.', 'Pruning a branch that cannot lead anywhere.'),
      N(9, 'Chooses f as the next factor.', 'Both the deeper lists and the two-factor finish below start with f.', 'push adds f to path.', 'Writing to path[depth] avoids the pop but needs a depth counter.', 'The "choose" step of backtracking.'),
      N(10, 'Splits rem / f further, with factors at least f.', 'Lists with more factors after f all come from splitting rem / f.', 'A recursive call with the partner as the new remainder.', 'Recording first, then recursing, gives a valid but non-lexicographic order.', 'The "explore" step of backtracking.'),
      N(11, 'Records path + [f, rem / f]: f times its partner finishes the list.', 'rem / f ≥ f, so the list stays non-decreasing; it comes after the longer lists that start with the same f.', 'A new array: the path copy plus the partner.', 'Pushing [...path] after a push(rem / f) and pop does the same in more lines.', 'Recording a solution without an extra call.'),
      N(12, 'Undoes the choice of f.', 'The next candidate must start from the same path as f did.', 'pop removes the last factor.', 'Forgetting this leaves old factors in later lists.', 'The "unchoose" step of backtracking.'),
      N(15, 'Starts with the smallest factor, 2, and all of n left.', '1 is never a useful factor, so 2 is the lowest start; [n] alone is never recorded.', 'build(2, n) explores every list.', 'Starting at 1 would loop forever.', 'The first call of a recursive search.'),
      N(16, 'Returns every factor list in lexicographic order.', 'Increasing f plus recurse-then-record emits the lists already sorted.', 'res is returned as built.', 'A final sort with a list comparator would be needed for any other emit order.', 'Returning a backtracking result.'),
    ],
    complexity: { time: 'O(√n · F)', space: 'O(log n)', reason: 'Each of the F calls scans candidates only up to √rem ≤ √n. The path and the call stack hold at most log₂ n factors (outside the output).' },
  },
  teaching: {
    statement: 'Given a whole number n, list every way to write it as a product of two or more whole factors, each factor between 2 and n − 1. Write each way with its factors in non-decreasing order, and list the ways in lexicographic order (compare first factors, then second factors, and so on). A prime n, or n = 1, has no ways.',
    inputFormat: 'n: one whole number (here 1 to 120).',
    outputFormat: 'A list of factor lists, each non-decreasing, the lists sorted lexicographically; [] when there are none.',
    intuition: 'Pick the first factor, then the problem repeats on what is left. Forcing every factor to be at least the one before it stops the same factors appearing in another order.',
    bruteForce: 'Backtrack, trying every candidate from the last factor up to the remainder; a candidate equal to the remainder closes the list (if it has at least two factors).',
    optimal: 'Backtrack, but try candidates only while f × f ≤ remainder: each divisor closes a list with its partner, and recursing on the partner finds the longer lists.',
    edgeCases: ['n = 1 → no factors at all: [].', 'A prime n → [] (n itself does not count).', 'A perfect square like 16 → the list [4, 4] uses the square root twice.', 'A power of two has the most lists for its size.'],
    mistakes: ['Including [n] itself as a factorization.', 'Producing both [2, 6] and [6, 2] by not keeping factors non-decreasing.', 'Pushing the shared path array instead of a copy.', 'Using f < √rem instead of f × f ≤ rem and missing squares like [4, 4].'],
    hints: ['If the factors must be non-decreasing, what is the smallest the next factor can be?', 'If f is the smaller of two factors of rem, how large can f be?'],
    interview: 'Clarify whether n itself counts and what order is expected. Present the backtracking with a lower bound, then the √rem bound. The output itself can be large, so explain cost per list rather than a closed formula.',
  },
  examples: [
    { name: 'Many divisors', raw: { n: '36' }, why: 'Thirty-six splits many ways, including squares ([6, 6]) and long lists ([2, 2, 3, 3]).' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'n = 1 has no factors from 2 up, so the answer is empty.' },
    { name: 'A prime', raw: { n: '13' }, why: 'Only 1 × 13 exists, which does not count: the answer is empty.' },
    { name: 'A power of two', raw: { n: '16' }, why: 'Every list uses only 2s, 4s and 8s; [4, 4] tests the square-root boundary.' },
  ],
  generate(rand) {
    if (rand() < 0.15) return { n: S(randInt(rand, 1, 12)) };
    return { n: S(randInt(rand, 1, 120)) };
  },
});
