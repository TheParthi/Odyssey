import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly w: number;
  readonly weights: number[];
  readonly values: number[];
}

const MAX_N = 6;
const MAX_VALUE = 12;
const MAX_W = 1_000_000_000;

const header = solveNote(
  'returns the largest total value of items whose total weight fits within the capacity w',
  'n (items), w (capacity), weights and values (item i weighs weights[i] and is worth values[i])',
  'A plain function; the brute force nests a recursive helper, the DP fills one table.',
  'Packing the most valuable cargo, budget or file set into a fixed limit when weights are huge but values are small.',
);

export const optimalItemSelection = problem<In, number>({
  id: 'optimal-item-selection',
  title: 'Optimal Item Selection',
  source: restCredit(1183, 'Optimal Item Selection', [tufPage('optimal-item-selection', 'Optimal Item Selection')]),
  family: 'dp',
  catalogueIds: ['t1183'],
  fields: [
    { name: 'n', label: 'Items n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'w', label: 'Capacity w', hint: 'A whole number from 1 to 1000000000.' },
    { name: 'weights', label: 'Weights', hint: 'Exactly n whole numbers from 1 to 1000000000, separated by commas.' },
    { name: 'values', label: 'Values', hint: `Exactly n whole numbers from 1 to ${S(MAX_VALUE)}, separated by commas.` },
  ],
  limits: `1–${S(MAX_N)} items; capacity and weights up to 10^9; values 1–${S(MAX_VALUE)}. (The original allows 100 items with values up to 1000; weights here may also exceed the capacity, in which case that item never fits.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const w = intValue(raw['w'], 'w', 1, MAX_W);
    if (!w.ok) return w;
    const ws = intList(raw['weights'], 'weights', { min: 1, max: MAX_N, lo: 1, hi: MAX_W });
    if (!ws.ok) return ws;
    if (ws.input.length !== n.input) return err('weights', `n is ${S(n.input)}, but ${S(ws.input.length)} weights were given.`);
    const vs = intList(raw['values'], 'values', { min: 1, max: MAX_N, lo: 1, hi: MAX_VALUE });
    if (!vs.ok) return vs;
    if (vs.input.length !== n.input) return err('values', `n is ${S(n.input)}, but ${S(vs.input.length)} values were given.`);
    return { ok: true, input: { n: n.input, w: w.input, weights: ws.input, values: vs.input } };
  },
  oracle({ w, weights, values }) {
    let states = new Map<number, number>([[0, 0]]);
    weights.forEach((wt, x) => {
      const next = new Map(states);
      for (const [load, worth] of states) {
        const nl = load + wt;
        const nv = worth + (values[x] ?? 0);
        if (nl <= w && (next.get(nl) ?? -1) < nv) next.set(nl, nv);
      }
      states = next;
    });
    return Math.max(...states.values());
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['least'])) {
      const least = (v['least'] as number[]).map((x): number => (x > input.w ? -1 : x));
      const at = typeof v['v'] === 'number' && v['v'] >= 0 && v['v'] < least.length ? v['v'] : null;
      return arrayViz(least, { marks: at === null ? {} : { v: at }, highlight: at === null ? [] : [at] });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.n ? v['i'] : null;
    return arrayViz(input.weights, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i] });
  },
  brute: {
    name: 'Take or skip each item',
    idea: 'Decide item by item whether it goes in, carrying the weight and value so far. Abandon a branch as soon as it is over capacity; when every item is decided, keep the best value. 2^n choices, so only small n is feasible.',
    watch: ['best', 'i', 'load', 'worth'],
    listing: `function solve({ n, w, weights, values }) {
  let best = 0;
  function pick(i, load, worth) {
    if (load > w) {
      return;
    }
    if (i === n) {
      best = Math.max(best, worth);
      return;
    }
    pick(i + 1, load + weights[i], worth + values[i]);
    pick(i + 1, load, worth);
  }
  pick(0, 0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the value of taking nothing.', 'Taking no item is always allowed, so 0 is the answer when nothing fits.', 'Every real choice can only match or beat it.', 'Starting at -1 would need a special case for "nothing fits".', 'Seeding a running maximum with the empty choice.'),
      N(3, 'Defines pick(i, load, worth): items before i are decided, weighing load and worth worth.', 'Each call makes one take-or-skip decision for item i.', 'Two recursive calls, one per choice.', 'Looping over bitmasks 0 to 2^n - 1 visits the same subsets.', 'Include/exclude recursion over a list.'),
      N(4, 'Checks whether the chosen items are already too heavy.', 'Adding more items never makes the load smaller, so this branch can only fail.', 'Compares load with the capacity w.', 'Checking only at the end would explore many hopeless branches.', 'Pruning a subset search with a monotone bound.'),
      N(5, 'Abandons this branch.', 'No completion of an overweight choice is valid.', 'A bare return goes back to the caller.', 'Returning a value like -1 would need the caller to check it.', 'Cutting a dead branch.'),
      N(7, 'Checks whether every item has been decided.', 'Only then is worth the value of one complete valid selection.', 'i equals n after the last item.', 'Updating best at every call works too, since load already fits.', 'The base case of a subset recursion.'),
      N(8, 'Keeps the larger of best and this selection\'s value.', 'The answer is the most valuable selection that fits.', 'Math.max returns the bigger of the two.', 'An if (worth > best) assignment does the same.', 'Updating a running maximum at a leaf.'),
      N(9, 'Ends this branch of the search.', 'There are no more items to decide.', 'A bare return goes back to the caller.', 'Falling through would read weights[n], which does not exist.', 'Leaving a base case.'),
      N(11, 'Takes item i and moves on to the next item.', 'Every selection either contains item i or not; this explores "contains".', 'load and worth grow by the item\'s weight and value for this branch only.', 'Changing shared totals would need undoing after the call.', 'The include branch.'),
      N(12, 'Skips item i and moves on to the next item.', 'This explores the selections without item i.', 'load and worth are passed on unchanged.', 'The order of the two calls does not change the answer.', 'The exclude branch.'),
      N(14, 'Starts the search at item 0 with nothing taken.', 'Nothing has been decided yet.', 'One call explores all 2^n selections that stay within capacity.', 'Starting from the last item works the same.', 'Launching a recursive search.'),
      N(15, 'Returns the best value found.', 'Every valid selection has been scored.', 'best is 0 if no item fits at all.', 'Returning the chosen items would need the path recorded.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each of the n items is taken or skipped, giving up to 2^n leaves; the recursion is n deep.' },
  },
  optimal: {
    name: 'Least weight for each total value (knapsack by value)',
    idea: 'The capacity can be 10^9, far too big to index a table, but the total value is at most 100 × 1000. So let least[v] be the smallest weight that reaches total value exactly v. Update it once per item, walking v downwards; the answer is the largest v whose least weight fits.',
    watch: ['total', 'least', 'top', 'i', 'v', 'cand', 'best'],
    listing: `function solve({ n, w, weights, values }) {
  const total = values.reduce((acc, v) => acc + v, 0);
  const least = Array(total + 1).fill(w + 1);
  least[0] = 0;
  let top = 0;
  for (let i = 0; i < n; i++) {
    top += values[i];
    for (let v = top; v >= values[i]; v--) {
      const cand = least[v - values[i]] + weights[i];
      if (cand < least[v]) {
        least[v] = cand;
      }
    }
  }
  let best = 0;
  for (let v = total; v >= 0; v--) {
    if (least[v] <= w) {
      best = v;
      break;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Adds up all values into total, the largest value any selection can reach.', 'The table needs one cell per possible total value.', 'reduce sums the list, starting from 0.', 'Using the original bound 100 × 1000 also works but wastes cells.', 'Sizing a knapsack table by value instead of weight.'),
      N(3, 'Creates least, with every value marked as needing more than w.', 'least[v] will be the smallest weight that reaches value exactly v; w + 1 means "does not fit".', 'An array of total + 1 copies of w + 1.', 'Infinity would also work, but a plain number is easier to show and store.', 'The table of a value-indexed knapsack.'),
      N(4, 'Records that value 0 needs weight 0.', 'Taking nothing reaches value 0 for free; every other total grows from it.', 'A single assignment.', 'Without it no cell could ever become reachable.', 'Seeding a DP table.'),
      N(5, 'Starts top, the largest value reachable so far, at 0.', 'The inner loop only needs cells up to top.', 'top grows by each item\'s value.', 'Starting every pass at total also works, with more empty steps.', 'Trimming the range a DP pass visits.'),
      N(6, 'Takes item i into consideration.', 'After this pass, least covers every selection of the first i + 1 items.', 'i runs over every item once.', 'The item order does not change the final table.', 'The outer loop of a 0/1 knapsack.'),
      N(7, 'Raises top by this item\'s value.', 'Taking every item so far reaches at most this value.', 'top += values[i].', 'Skipping this would make the inner loop scan cells that cannot change.', 'Tracking the reachable range.'),
      N(8, 'Walks value v from top down to this item\'s value.', 'Going downwards reads cells from before this item, so it is used at most once.', 'v stops at values[i], the smallest total this item can complete.', 'Going upwards would let one item be taken again and again.', 'The inner loop of a 0/1 knapsack.'),
      N(9, 'Computes cand, the weight of reaching v by adding item i.', 'Reach v - values[i] as cheaply as possible, then add this item.', 'least[v - values[i]] still holds the value from earlier items.', 'A second copy of the table also works, at twice the memory.', 'The transition of a knapsack DP.'),
      N(10, 'Checks whether this way is lighter than the best known.', 'least[v] must keep the smallest weight for value v.', 'A plain comparison of two weights.', 'Math.min in one assignment does the same.', 'Relaxing a DP cell.'),
      N(11, 'Stores the lighter weight for value v.', 'A lighter way to reach v leaves more room for other items.', 'A plain assignment into the table.', 'Also storing which item was used would allow rebuilding the selection.', 'Filling a DP table.'),
      N(15, 'Starts best at 0, the value of taking nothing.', 'Value 0 always fits, so the answer is at least 0.', 'A plain number, raised when a fitting value is found.', 'Returning straight from the loop would also work.', 'Preparing to read the DP answer.'),
      N(16, 'Walks value v from total down to 0.', 'The first value that fits on the way down is the largest one.', 'v decreases by one each pass.', 'Walking upwards would need to keep scanning to the end.', 'Searching a table from the best end.'),
      N(17, 'Checks whether value v can be reached within the capacity.', 'Only selections weighing at most w are allowed.', 'least[v] is the lightest way to reach v.', 'Checking least[v] < w would wrongly refuse an exact fit.', 'Reading a feasibility condition from a DP table.'),
      N(18, 'Records v as the best value.', 'It is the largest value whose lightest selection fits.', 'A plain assignment.', 'Returning v here directly would skip the break.', 'Recording the answer of a scan.'),
      N(19, 'Stops scanning the table here.', 'Every smaller value is worse, so there is no need to look further.', 'break leaves the loop.', 'Scanning on would give the same answer more slowly.', 'Early exit once the best is found.'),
      N(22, 'Returns the best value.', 'It is the largest total value that fits in the capacity.', 'best is at least 0, since value 0 always fits.', 'Returning least would expose the table, not the answer.', 'The end of a value-indexed knapsack.'),
    ],
    complexity: { time: 'O(n · V)', space: 'O(V)', reason: 'Each of the n items makes one pass over at most V + 1 values, V the sum of all values (at most 10^5); the table has V + 1 cells, independent of the capacity.' },
  },
  teaching: {
    statement: 'There are n items; item i has a weight and a value. Choose some of them (each at most once) so that their total weight is at most the capacity w, and the total value is as large as possible. Return that largest total value (0 if nothing fits).',
    inputFormat: 'n: number of items. w: the capacity. weights and values: n numbers each; item i weighs weights[i] and is worth values[i].',
    outputFormat: 'One number: the largest total value that fits.',
    intuition: 'The usual knapsack table is indexed by weight, but here the capacity can be 10^9. Values are small, though: n × max value is at most 100,000. Flip the table: for each total value, remember the lightest way to reach it.',
    bruteForce: 'Try every subset by take-or-skip recursion, pruning overweight branches: O(2^n), impossible for 100 items.',
    optimal: 'least[v] = smallest weight reaching value v, updated per item with v walking down; answer = largest v with least[v] ≤ w. O(n · V) time and O(V) memory, V = sum of values.',
    edgeCases: ['n = 1 → the answer is that item\'s value if it fits, else 0.', 'No item fits → the answer is 0.', 'All items fit together → the answer is the sum of all values.', 'Capacity up to 10^9 → a weight-indexed table is far too large; that is why the table is indexed by value.'],
    mistakes: ['Building a table of size w + 1 when w is 10^9.', 'Walking v upwards, which takes one item several times.', 'Forgetting that least[0] = 0 must be set, so nothing ever becomes reachable.'],
    hints: ['Which number in the input is small enough to index a table?', 'For a fixed total value, which selection would you prefer to keep?'],
    interview: 'Start from 0/1 knapsack, point out that W = 10^9 rules out the weight table, then swap the roles of weight and value. Mention the sizes: 100 items × 100,000 values is 10^7 steps.',
  },
  examples: [
    { name: 'Lighter pair beats the most valuable item', raw: { n: '4', w: '9', weights: '2, 7, 4, 5', values: '3, 9, 6, 7' }, why: 'The 9-value item plus the 2-weight item is worth 12, but the 4- and 5-weight items fill the capacity exactly for 13.' },
    { name: 'One item that does not fit', raw: { n: '1', w: '5', weights: '8', values: '4' }, why: 'The smallest case, and nothing fits, so the answer is 0.' },
    { name: 'Huge capacity', raw: { n: '3', w: '1000000000', weights: '400000000, 350000000, 300000000', values: '5, 4, 6' }, why: 'Weights in the hundreds of millions: a weight table is impossible, but the value table has only 16 cells. Two items fit, worth 11.' },
    { name: 'Everything fits', raw: { n: '3', w: '20', weights: '3, 4, 5', values: '1, 2, 3' }, why: 'All items together weigh 12, so the answer is the sum of all values.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const big = rand() < 0.3;
    const hiW = big ? MAX_W : 10;
    const w = big ? randInt(rand, 1, MAX_W) : randInt(rand, 1, 20);
    const hiV = rand() < 0.5 ? 4 : MAX_VALUE;
    const weights: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hiW));
    const values: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hiV));
    return { n: S(n), w: S(w), weights: weights.join(', '), values: values.join(', ') };
  },
});
