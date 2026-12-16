import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Query = [1, number, number] | [2, number];

interface In {
  readonly price: number[];
  readonly queries: Query[];
}

const TITLE = 'Minimum Pizza Delivery Cost';
const MAX_N = 8;
const MAX_Q = 6;
const MAX_PRICE = 50;

const header = solveNote(
  'replays the price changes and cheapest-delivery questions in order and returns one answer per question',
  'price, the pizza price of each building, and queries, the list of operations',
  'solve stands in for the judge: it keeps the prices and answers each query as it comes.',
  'Point-update, range-minimum problems where a cost grows with distance.',
);

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (parts.length === 0) return err('queries', 'Enter at least one query, separated by ; or new lines, such as "2 3" or "1 2 7".');
  if (parts.length > MAX_Q) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Query[] = [];
  for (const [idx, line] of parts.entries()) {
    const p = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Query ${S(idx + 1)} ("${line}")`;
    if (!p.every((x) => /^\d+$/.test(x))) return err('queries', `${at}: use whole numbers only.`);
    const v = p.map(Number);
    const k = v[1] ?? 0;
    if (v[0] === 1 && v.length === 3) {
      if (k < 1 || k > n) return err('queries', `${at}: building k must be from 1 to ${S(n)}.`);
      const x = v[2] ?? 0;
      if (x < 1 || x > MAX_PRICE) return err('queries', `${at}: the new price must be from 1 to ${S(MAX_PRICE)}.`);
      out.push([1, k, x]);
    } else if (v[0] === 2 && v.length === 2) {
      if (k < 1 || k > n) return err('queries', `${at}: building k must be from 1 to ${S(n)}.`);
      out.push([2, k]);
    } else {
      return err('queries', `${at}: write "1 k x" to set building k's price to x, or "2 k" to ask for building k's cheapest delivery.`);
    }
  }
  return { ok: true, input: out };
}

function pricesNow(v: Readonly<Record<string, unknown>>, input: In): number[] {
  if (Array.isArray(v['p'])) return (v['p'] as number[]).slice();
  const n = input.price.length;
  if (Array.isArray(v['left'])) {
    const left = v['left'] as Array<number | null>;
    return input.price.map((orig, i): number => {
      const leaf = left[n + i];
      return typeof leaf === 'number' && Number.isFinite(leaf) ? leaf + i : orig;
    });
  }
  return input.price.slice();
}

export const minimumPizzaDeliveryCost = problem<In, number[]>({
  id: 'minimum-pizza-delivery-cost',
  title: TITLE,
  source: restCredit(1274, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/minimum-pizza-delivery-cost')]),
  family: 'range-tree',
  catalogueIds: ['t1274'],
  fields: [
    { name: 'price', label: 'Prices', hint: `Pizza price at buildings 1, 2, …: whole numbers from 1 to ${S(MAX_PRICE)}, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'queries', label: 'Queries', hint: `1 to ${S(MAX_Q)} queries separated by ;. "1 k x" sets building k's price to x; "2 k" asks for the cheapest delivery to building k.` },
  ],
  limits: `1–${S(MAX_N)} buildings, prices 1–${S(MAX_PRICE)}, 1–${S(MAX_Q)} queries. (The original allows 200,000 buildings and 200,000 queries with prices up to 10^9; a few keep every step readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['price'], 'price', { min: 1, max: MAX_N, lo: 1, hi: MAX_PRICE });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { price: a.input, queries: q.input } };
  },
  oracle({ price, queries }) {
    const p = price.slice();
    const answers: number[] = [];
    for (const q of queries) {
      if (q[0] === 1) {
        p[q[1] - 1] = q[2];
        continue;
      }
      const fwd: number[] = p.slice();
      for (let i = 1; i < fwd.length; i++) fwd[i] = Math.min(fwd[i] ?? 0, (fwd[i - 1] ?? 0) + 1);
      const back: number[] = p.slice();
      for (let i = back.length - 2; i >= 0; i--) back[i] = Math.min(back[i] ?? 0, (back[i + 1] ?? 0) + 1);
      answers.push(Math.min(fwd[q[1] - 1] ?? 0, back[q[1] - 1] ?? 0));
    }
    return answers;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const values = pricesNow(v, input);
    const marks: Record<string, number> = {};
    const q = v['q'];
    if (Array.isArray(q) && typeof q[1] === 'number') marks[q[0] === 1 ? 'set' : 'k'] = q[1] - 1;
    if (typeof v['a'] === 'number' && v['a'] >= 1 && v['a'] <= values.length) marks['a'] = v['a'] - 1;
    return arrayViz(values, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every pizzeria for each question',
    idea: 'Keep the prices in an array. A price change is one assignment; a question walks all n buildings, works out price plus distance for each, and keeps the smallest. Each question costs O(n).',
    watch: ['p', 'out', 'q', 'a', 'best'],
    listing: `function solve({ price, queries }) {
  const p = price.slice();
  const out = [];
  for (const q of queries) {
    if (q[0] === 1) {
      p[q[1] - 1] = q[2];
    } else {
      let best = Infinity;
      for (let a = 1; a <= p.length; a++) {
        best = Math.min(best, p[a - 1] + Math.abs(a - q[1]));
      }
      out.push(best);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Copies the prices into p.', 'Price changes must not alter the caller\'s array.', 'slice makes a shallow copy of the number list.', 'Changing price directly would also work here but surprises the caller.', 'Keeping mutable state apart from the input.'),
      N(3, 'Starts the list of answers.', 'Each question adds one number, in the order the questions come.', 'An empty array that only grows by push.', 'Printing answers as they come would be the same in a judge with streaming output.', 'Collecting the results of query operations.'),
      N(4, 'Takes the queries one at a time, in order.', 'A question must see every price change made before it and none after.', 'for...of walks the queries list.', 'Sorting or batching queries would break the time order.', 'Replaying an online sequence of operations.'),
      N(5, 'Checks whether this query is a price change.', 'Type 1 updates a price; type 2 asks for a cheapest delivery.', 'q[0] holds the query type.', 'Checking q.length === 3 would work too but reads less clearly.', 'Dispatching on an operation code.'),
      N(6, 'Sets building k\'s price to x.', 'Later questions must use the new price.', 'Buildings are numbered from 1, so index q[1] - 1 holds building q[1].', 'Forgetting the - 1 would change the neighbour\'s price.', 'A point update in a plain array.'),
      N(8, 'Starts the cheapest cost at infinity.', 'Any real delivery cost is smaller, so the first one replaces it.', 'Infinity is larger than every number.', 'Starting at p[0] + distance would also work but needs special care.', 'A running minimum with a sentinel.'),
      N(9, 'Tries every building a as the pizzeria.', 'The cheapest source could be anywhere, near or far.', 'a runs from 1 to n, matching the building numbers.', 'Stopping early is unsafe: a far building may be much cheaper.', 'Exhaustive search over all sources.'),
      N(10, 'Keeps the smaller of best and the cost from building a.', 'Cost is the pizza price at a plus the distance |a - k| to the target.', 'Math.abs gives the distance; Math.min keeps the minimum.', 'An if comparing the two does the same in more lines.', 'Updating a running minimum over candidates.'),
      N(12, 'Saves the cheapest cost for this question.', 'Every building has been tried, so best is the answer.', 'push appends it to out.', 'Returning early would skip the later queries.', 'Answering one query of a batch.'),
      N(15, 'Returns the answers in question order.', 'All queries have been replayed.', 'out holds one number per type 2 query.', 'Returning the final prices answers a different question.', 'The end of an offline replay.'),
    ],
    complexity: { time: 'O(n · q)', space: 'O(n + q)', reason: 'Each of the q questions walks all n buildings; the copy of the prices and the answer list are the only storage.' },
  },
  optimal: {
    name: 'Split |a - k| and keep two minimum segment trees',
    idea: 'For a source a left of k the cost is (price[a] - a) + k; for a source right of k it is (price[a] + a) - k. So keep one segment tree of price - a and one of price + a: a question takes the minimum of the first over [1, k] and of the second over [k, n], and a price change updates one leaf in each.',
    watch: ['n', 'left', 'right', 'out', 'i', 'v', 'at', 'lo', 'hi', 'l', 'r', 'best', 'q', 'k', 'fromLeft', 'fromRight'],
    listing: `function solve({ price, queries }) {
  const n = price.length;
  const left = new Array(2 * n).fill(Infinity);
  const right = new Array(2 * n).fill(Infinity);
  const out = [];
  function update(i, v) {
    let at = i + n;
    left[at] = v - i;
    right[at] = v + i;
    while (at > 1) {
      at = at >> 1;
      left[at] = Math.min(left[2 * at], left[2 * at + 1]);
      right[at] = Math.min(right[2 * at], right[2 * at + 1]);
    }
  }
  function lowest(tree, lo, hi) {
    let best = Infinity;
    let l = lo + n;
    let r = hi + n + 1;
    while (l < r) {
      if (l % 2 === 1) {
        best = Math.min(best, tree[l]);
        l++;
      }
      if (r % 2 === 1) {
        r--;
        best = Math.min(best, tree[r]);
      }
      l = l >> 1;
      r = r >> 1;
    }
    return best;
  }
  for (let i = 0; i < n; i++) {
    update(i, price[i]);
  }
  for (const q of queries) {
    if (q[0] === 1) {
      update(q[1] - 1, q[2]);
    } else {
      const k = q[1] - 1;
      const fromLeft = lowest(left, 0, k) + k;
      const fromRight = lowest(right, k, n - 1) - k;
      out.push(Math.min(fromLeft, fromRight));
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Reads the number of buildings, n.', 'Leaves of both trees sit at positions n to 2n - 1.', 'price.length is n.', 'Rounding n up to a power of two also works but is not needed for this layout.', 'Sizing a bottom-up segment tree.'),
      N(3, 'Creates the tree of price[a] - a values, all infinite for now.', 'Sources left of k cost (price[a] - a) + k, so their minimum is what a question needs.', 'An array of 2n cells: leaves at n + a, parents at a / 2.', 'A recursive tree with 4n cells works the same with more code.', 'A minimum tree for one side of an absolute value.'),
      N(4, 'Creates the tree of price[a] + a values, all infinite for now.', 'Sources right of k cost (price[a] + a) - k, a different quantity to minimise.', 'Same layout as left; Infinity means "no building here yet".', 'One tree of pairs would save a line but mix the two sides.', 'The other side of the absolute-value split.'),
      N(5, 'Starts the list of answers.', 'Each question adds one number in order.', 'An empty array filled by push.', 'Nothing smarter is needed to collect answers.', 'Collecting query results.'),
      N(6, 'Defines update, which writes building i\'s price into both trees.', 'Both the initial build and every type 1 query change one leaf.', 'i is the 0-based building index, v its new price.', 'Writing all leaves then building parents bottom-up builds faster, O(n), but needs a second routine.', 'A point update in a segment tree.'),
      N(7, 'Finds the leaf of building i.', 'Leaves start at position n in this layout.', 'at = i + n, the leaf offset plus the index.', 'A recursive descent from the root would find the same leaf in log n calls.', 'Locating a leaf in an array-backed tree.'),
      N(8, 'Stores price - i at the leaf of the left tree.', 'This is the part of a left-side cost that does not depend on k.', 'v - i with 0-based positions; adding k later gives v + (k - i).', 'Storing v and subtracting later would need the index of the minimum.', 'Splitting |a - k| into a fixed part and a k part.'),
      N(9, 'Stores price + i at the leaf of the right tree.', 'For sources right of k the cost is v + (i - k), so v + i is the fixed part.', 'v + i; subtracting k later gives the cost.', 'Using one tree with a sign trick would be harder to read.', 'The second half of the absolute-value split.'),
      N(10, 'Climbs while the current node has a parent.', 'Every ancestor\'s minimum may change when one leaf changes.', 'Node 1 is the root, so the climb stops there.', 'Rebuilding the whole tree would cost O(n) per change.', 'Repairing ancestors after a point update.'),
      N(11, 'Moves up to the parent node.', 'The parent of node at is at / 2, rounded down.', 'A right shift by one halves and drops the remainder.', 'Math.floor(at / 2) gives the same number.', 'Walking upward in a heap-indexed tree.'),
      N(12, 'Recomputes the parent\'s minimum in the left tree.', 'Its range is the union of its two children\'s ranges.', 'Children of node at sit at 2·at and 2·at + 1.', 'Comparing only with the changed child is wrong when a price went up.', 'Pull-up step of a minimum segment tree.'),
      N(13, 'Recomputes the parent\'s minimum in the right tree.', 'The right tree changed at the same leaf, so it needs the same repair.', 'Same children formula as the left tree.', 'A second while loop for the right tree would repeat the climb.', 'Updating two parallel trees in one pass.'),
      N(16, 'Defines lowest, the minimum of tree over buildings lo to hi.', 'A question needs one range minimum from each tree.', 'tree is left or right; lo and hi are 0-based and inclusive.', 'A sparse table answers faster but cannot take updates.', 'A range-minimum query on a segment tree.'),
      N(17, 'Starts the range minimum at infinity.', 'Any stored value is smaller, so the first node read replaces it.', 'Infinity is the identity for Math.min.', 'Starting from tree[lo + n] would need an extra step.', 'Neutral start for a minimum.'),
      N(18, 'Moves l to the leaf of the first building in the range.', 'The bottom-up query works on leaf positions.', 'Leaves start at n, so lo + n.', 'A top-down recursive query starts at the root instead.', 'Opening a bottom-up range query.'),
      N(19, 'Moves r just past the leaf of the last building.', 'A half-open range [l, r) makes the odd/even rules simple.', 'hi + n + 1, one past the last leaf.', 'An inclusive r works too but with different rules.', 'Half-open bounds in an iterative segment tree.'),
      N(20, 'Keeps going while the range still covers some nodes.', 'When l meets r every part of the range has been read.', 'Each pass climbs one level, so at most log n passes.', 'A recursive query visits up to 4 log n nodes instead.', 'The main loop of a bottom-up range query.'),
      N(21, 'Checks whether l is a right child.', 'A right child\'s parent also covers a node left of the range, so l must be read on its own.', 'Odd positions are right children.', 'Testing l & 1 is the same check written with bits.', 'Handling the left border of the range.'),
      N(22, 'Takes node l into the minimum.', 'Node l lies wholly inside the range.', 'Math.min with tree[l].', 'Collecting nodes and taking the minimum later wastes memory.', 'Reading a covering node.'),
      N(23, 'Steps l past the node just read.', 'Its parent would cover too much, so the range continues from the next node.', 'l grows by one, making it a left child.', 'Forgetting this step would read node l twice.', 'Shrinking the range from the left.'),
      N(25, 'Checks whether r is a right child, so r - 1 is a left child.', 'Then node r - 1 is inside the range but its parent also covers r, which is outside.', 'Odd r means the node just before it is a left child.', 'Testing r & 1 is the same.', 'Handling the right border of the range.'),
      N(26, 'Steps r back onto that left child.', 'The node at r - 1 must be read on its own.', 'r shrinks by one.', 'Reading tree[r - 1] without moving r would leave it inside the range.', 'Shrinking the range from the right.'),
      N(27, 'Takes node r into the minimum.', 'It lies wholly inside the range.', 'Math.min with tree[r].', 'Nothing simpler combines it.', 'Reading a covering node.'),
      N(29, 'Moves l up one level.', 'The remaining left part is now covered by parents.', 'A right shift halves l.', 'Math.floor(l / 2) gives the same.', 'Climbing in a bottom-up query.'),
      N(30, 'Moves r up one level.', 'The remaining right part is now covered by parents.', 'A right shift halves r.', 'Math.floor(r / 2) gives the same.', 'Climbing in a bottom-up query.'),
      N(32, 'Returns the minimum over the range.', 'Every node fully inside the range has been read once.', 'best holds the smallest value seen.', 'Returning the index too would tell which pizzeria to use.', 'The end of a range-minimum query.'),
      N(34, 'Goes over every building to fill the trees.', 'Each tree needs every leaf before the first question.', 'i runs from 0 to n - 1.', 'Filling leaves first and building parents once is O(n) rather than O(n log n).', 'Building a segment tree by point updates.'),
      N(35, 'Writes building i\'s starting price into both trees.', 'Leaves and their ancestors must hold real values before questions come.', 'update does the leaf and the climb.', 'Skipping this leaves every node infinite.', 'Initial build by repeated updates.'),
      N(37, 'Takes the queries one at a time, in order.', 'Each question must see exactly the changes made before it.', 'for...of walks the queries list.', 'Processing out of order would need an offline method.', 'Replaying an online sequence of operations.'),
      N(38, 'Checks whether this query is a price change.', 'Type 1 changes a price; type 2 asks a question.', 'q[0] is the type code.', 'Checking the length of q also works.', 'Dispatching on an operation code.'),
      N(39, 'Writes the new price of building k into both trees.', 'Both sides\' minima may change.', 'q[1] - 1 is the 0-based index; q[2] the new price.', 'Changing only one tree would make one side\'s costs stale.', 'A point update on both trees at once.'),
      N(41, 'Turns the target building into a 0-based index k.', 'The trees use 0-based positions.', 'q[1] - 1, since building 1 is index 0.', 'Storing 1-based leaves would shift every formula by one.', 'Converting between 1-based input and 0-based arrays.'),
      N(42, 'Finds the cheapest delivery from a building at or left of k.', 'For a ≤ k the cost is price[a] - a + k, so the minimum of price - a over [0, k], plus k.', 'lowest over the left tree, then + k.', 'Scanning all a ≤ k is the brute force this replaces.', 'Answering one side of an absolute-value minimum.'),
      N(43, 'Finds the cheapest delivery from a building at or right of k.', 'For a ≥ k the cost is price[a] + a - k, so the minimum of price + a over [k, n - 1], minus k.', 'lowest over the right tree, then - k.', 'Including k in both ranges is harmless: both give price[k].', 'Answering the other side of the split.'),
      N(44, 'Saves the cheaper of the two sides.', 'The best source is on one side or the other.', 'Math.min of the two, pushed to out.', 'Comparing three cases (left, k, right) adds nothing.', 'Combining the two halves of the split.'),
      N(47, 'Returns the answers in question order.', 'All queries have been replayed.', 'out holds one number per question.', 'Returning the trees would expose internals.', 'The end of an online replay.'),
    ],
    complexity: { time: 'O((n + q) log n)', space: 'O(n + q)', reason: 'Building the trees is n updates and each query costs one update or two range minima, each O(log n); the two trees have 2n cells each.' },
  },
  teaching: {
    statement: 'Buildings 1 to n stand in a row, each with a pizzeria. Ordering from building a to building b costs the price at a plus the walking distance |a - b|. Process a list of queries in order: "1 k x" changes building k\'s price to x, and "2 k" asks for the cheapest way to get a pizza delivered to building k (from any building, including k itself). Return the answers to the "2 k" queries.',
    inputFormat: 'price: the starting price of each building, in order. queries: a list where each entry is either [1, k, x] or [2, k].',
    outputFormat: 'A list with one number per [2, k] query, in the order those queries appear.',
    intuition: 'The absolute value is the only thing that couples a and k. Split by side: from the left, the cost is (price[a] - a) + k; from the right, (price[a] + a) - k. Inside each side the part that depends on a no longer mentions k, so it is a plain range minimum, which a segment tree keeps under point updates.',
    bruteForce: 'Keep the prices in an array, and for each question try every building: O(n) per question, O(n · q) overall.',
    optimal: 'Two minimum segment trees, one over price[a] - a and one over price[a] + a. A change updates one leaf in each; a question is min(left-tree min over [1, k] + k, right-tree min over [k, n] - k): O(log n) per query.',
    edgeCases: ['One building: every answer is that building\'s current price.', 'Raising the price of the building that used to be cheapest: the answer must move to another source.', 'Prices near 10^9 plus a distance near 2·10^5 still fit a 64-bit integer; in C++ or Java use long for the sums.', 'Queries that only change prices give an empty answer list.'],
    mistakes: ['Mixing 1-based building numbers with 0-based array positions.', 'Taking only the minimum price and ignoring the distance.', 'Updating one tree on a price change and forgetting the other.'],
    hints: ['Write |a - k| as (k - a) when a ≤ k and as (a - k) when a ≥ k. What part of each cost depends on a only?', 'Which structure gives a range minimum and accepts point updates in log n?'],
    interview: 'Explain the split of the absolute value first; it is the whole trick. Then name the data structure: two segment trees (or Fenwick trees for prefix and suffix minima only if prices never rise, which they can here). Mention long arithmetic for the original limits.',
  },
  examples: [
    { name: 'Cheaper source far away, then a price drop', raw: { price: '6, 2, 9, 4, 7', queries: '2 1; 2 3; 1 4 1; 2 5; 2 3' }, why: 'Building 1 is served by building 2 (2 + 1), and after building 4 drops to 1 it serves both building 5 and building 3.' },
    { name: 'One building', raw: { price: '5', queries: '2 1; 1 1 3; 2 1' }, why: 'The smallest case: the only source is the building itself, before and after its price changes.' },
    { name: 'Cheapest source gets dearer', raw: { price: '8, 1, 8, 8', queries: '2 4; 1 2 9; 2 4' }, why: 'At first building 2 serves building 4 for 1 + 2 = 3; after its price rises the own building wins with 8.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX_N);
    const hi = rand() < 0.5 ? 10 : MAX_PRICE;
    const price = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const qn = randInt(rand, 1, MAX_Q);
    const qs = Array.from({ length: qn }, (): string => (rand() < 0.4 ? `1 ${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, hi))}` : `2 ${S(randInt(rand, 1, n))}`));
    return { price: price.join(', '), queries: qs.join('; ') };
  },
});
