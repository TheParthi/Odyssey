import type { Parsed } from '../../../types.js';
import { graphViz } from '../../graph/kit.js';
import { N, S, doocs, leetcode, listCredit, problem, randInt, solveNote } from '../../rest/kit.js';

type Pair = [number, number];

interface In {
  readonly pairs: Pair[];
}

const TITLE = 'Valid Arrangement of Pairs';
const MAX_PAIRS = 6;
const MAX_VALUE = 7;

const header = solveNote(
  'returns the pairs reordered so each pair ends where the next one starts, choosing the lexicographically smallest such order',
  'pairs',
  'A plain function is enough; the directed graph is built inside it from the list of pairs.',
  'Chaining tickets, dominoes or DNA fragments end to start so every piece is used exactly once.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const pairList = (v: unknown): Pair[] =>
  Array.isArray(v) ? v.filter((x): x is Pair => Array.isArray(x) && x.length === 2 && typeof x[0] === 'number' && typeof x[1] === 'number') : [];

function parsePairs(raw: string | undefined): Parsed<In> {
  const field = 'pairs';
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return { ok: false, errors: [{ field, message: 'Enter at least one pair, one "start end" per line.' }] };
  if (lines.length > MAX_PAIRS) return { ok: false, errors: [{ field, message: `${S(lines.length)} pairs is over the limit of ${S(MAX_PAIRS)}.` }] };
  const pairs: Pair[] = [];
  const seen = new Set<string>();
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/);
    if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)} ("${line}") should be two whole numbers, "start end".` }] };
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    if (a > MAX_VALUE || b > MAX_VALUE) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)}: values must be between 0 and ${S(MAX_VALUE)}.` }] };
    if (a === b) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)}: a pair's start and end must differ.` }] };
    const key = `${S(a)} ${S(b)}`;
    if (seen.has(key)) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)}: the pair ${key} is listed twice; pairs must be distinct.` }] };
    seen.add(key);
    pairs.push([a, b]);
  }
  const diff = new Map<number, number>();
  for (const [a, b] of pairs) {
    diff.set(a, (diff.get(a) ?? 0) + 1);
    diff.set(b, (diff.get(b) ?? 0) - 1);
  }
  const extraOut = [...diff].filter(([, d]) => d !== 0 && d !== 1 && d !== -1);
  if (extraOut.length > 0) {
    const [x, d] = extraOut[0] ?? [0, 0];
    return { ok: false, errors: [{ field, message: `No arrangement exists: ${S(x)} starts ${S(Math.abs(d))} ${d > 0 ? 'more' : 'fewer'} pairs than it ends, but a chain allows a difference of at most 1.` }] };
  }
  if ([...diff.values()].filter((d) => d === 1).length > 1) return { ok: false, errors: [{ field, message: 'No arrangement exists: more than one value starts one pair more than it ends, but a chain has only one first value.' }] };
  const link = new Map<number, number[]>();
  for (const [a, b] of pairs) {
    link.set(a, [...(link.get(a) ?? []), b]);
    link.set(b, [...(link.get(b) ?? []), a]);
  }
  const first = pairs[0]?.[0] ?? 0;
  const reached = new Set<number>([first]);
  const todo: number[] = [first];
  while (todo.length > 0) {
    const x = todo.pop() ?? first;
    for (const y of link.get(x) ?? []) {
      if (!reached.has(y)) {
        reached.add(y);
        todo.push(y);
      }
    }
  }
  if (reached.size !== link.size) return { ok: false, errors: [{ field, message: 'No arrangement exists: the pairs split into separate groups that share no value, so they cannot form one chain.' }] };
  return { ok: true, input: { pairs } };
}

/** Odyssey's rule: compare two arrangements value by value (start, end, next start, ...). */
function smaller(x: ReadonlyArray<Pair>, y: ReadonlyArray<Pair>): boolean {
  const fx = x.flat();
  const fy = y.flat();
  for (let k = 0; k < fx.length; k++) {
    const p = fx[k] ?? 0;
    const q = fy[k] ?? 0;
    if (p !== q) return p < q;
  }
  return false;
}

export const validArrangementOfPairs = problem<In, Pair[]>({
  id: 'valid-arrangement-of-pairs',
  title: TITLE,
  source: listCredit(TITLE, "row 93 of the owner's SQL checklist (not a database problem, so it is filed with the DSA problems); the problem is LeetCode 2097", [leetcode('valid-arrangement-of-pairs', 2097, TITLE), doocs(2097, TITLE)]),
  family: 'graph',
  catalogueIds: ['lc2097'],
  fields: [{ name: 'pairs', label: 'Pairs', hint: `One pair per line as "start end". 1 to ${S(MAX_PAIRS)} distinct pairs, values 0 to ${S(MAX_VALUE)}, start different from end, and some chain must use them all.`, multiline: true }],
  limits: `1–${S(MAX_PAIRS)} distinct pairs, values 0–${S(MAX_VALUE)}, start ≠ end, and an arrangement must exist. (The original allows up to 10^5 pairs with values up to 10^9; six keeps the backtracking search readable.)`,
  parse: (raw) => parsePairs(raw['pairs']),
  oracle({ pairs }) {
    const m = pairs.length;
    const idx: number[] = Array.from({ length: m }, (_, i): number => i);
    let best: Pair[] | null = null;
    for (;;) {
      const cand: Pair[] = idx.map((i): Pair => [pairs[i]?.[0] ?? 0, pairs[i]?.[1] ?? 0]);
      let ok = true;
      for (let k = 1; k < m; k++) if ((cand[k - 1]?.[1] ?? -1) !== (cand[k]?.[0] ?? -2)) ok = false;
      if (ok && (best === null || smaller(cand, best))) best = cand;
      let p = m - 2;
      while (p >= 0 && (idx[p] ?? 0) >= (idx[p + 1] ?? 0)) p--;
      if (p < 0) break;
      let q = m - 1;
      while ((idx[q] ?? 0) <= (idx[p] ?? 0)) q--;
      [idx[p], idx[q]] = [idx[q] ?? 0, idx[p] ?? 0];
      const tail = idx.splice(p + 1).reverse();
      idx.push(...tail);
    }
    return best ?? [];
  },
  format: (o) => `[${o.map(([a, b]) => `[${S(a)}, ${S(b)}]`).join(', ')}]`,
  pic(v, input) {
    const top = Math.max(...input.pairs.flat());
    const route = pairList(v['route']);
    const bal = v['balance'] instanceof Map ? (v['balance'] as Map<unknown, unknown>) : null;
    const node = at(v['node']) ?? at(v['last']);
    const to = at(v['to']);
    const i = at(v['i']);
    const tried = i !== null ? input.pairs[i] : undefined;
    const edge: Pair | null = node !== null && to !== null && to >= 0 ? [node, to] : tried !== undefined ? [tried[0], tried[1]] : null;
    return graphViz(top + 1, input.pairs, {
      directed: true,
      current: node !== null && node >= 0 ? node : null,
      settled: route.map(([a]) => a),
      frontier: v['next'] !== undefined ? nums(v['next']) : route.map(([a, b]) => `${S(a)}→${S(b)}`),
      frontierLabel: v['next'] !== undefined ? 'Unused exits of this value (smallest popped next)' : 'Chain so far',
      dist: bal !== null ? Array.from({ length: top + 1 }, (_, k): number | null => { const d = bal.get(k); return typeof d === 'number' ? d : null; }) : undefined,
      edge,
      treeEdges: route,
    });
  },
  brute: {
    name: 'Backtracking over orderings',
    idea: 'Build the chain one pair at a time. Try the unused pairs in sorted order; a pair may follow only if it starts where the chain ends. When no pair fits, undo the last choice and try the next one. Because pairs are tried in sorted order, the first complete chain found is the lexicographically smallest. In the worst case this explores every ordering, O(m!).',
    watch: ['order', 'used', 'route', 'last', 'done', 'i'],
    listing: `function solve({ pairs }) {
  const order = pairs.map((p, i) => i);
  order.sort((x, y) => pairs[x][0] - pairs[y][0] || pairs[x][1] - pairs[y][1]);
  const used = pairs.map(() => false);
  const route = [];
  function place(last) {
    if (route.length === pairs.length) return true;
    let done = false;
    for (const i of order) {
      if (used[i]) continue;
      if (last !== -1 && pairs[i][0] !== last) continue;
      used[i] = true;
      route.push(pairs[i]);
      done = place(pairs[i][1]);
      if (done) return true;
      route.pop();
      used[i] = false;
    }
    return false;
  }
  place(-1);
  return route;
}`,
    notes: [
      header,
      N(2, 'Lists the indexes of all pairs, 0 to m - 1.', 'The search will try pairs through this index list rather than moving the pairs themselves.', 'map ignores each pair and keeps only its position i.', 'Sorting copies of the pairs works too, but indexes make the used flags easy to keep.', 'Preparing a candidate order for a backtracking search.'),
      N(3, 'Sorts the indexes by their pair, start first and end second.', 'Trying smaller pairs first makes the first complete chain the lexicographically smallest one.', 'The comparator subtracts starts and, on a tie, subtracts ends.', 'Collecting every chain and picking the smallest afterwards is far slower.', 'Making a backtracking search return a canonical answer.'),
      N(4, 'Marks every pair as not used yet.', 'Each pair must appear in the chain exactly once.', 'map turns each pair into false.', 'A Set of used indexes works equally well.', 'Tracking which pieces a search has already placed.'),
      N(5, 'Starts the chain empty.', 'Pairs are appended as they are placed and removed when the search backs up.', 'An array used as a stack of placed pairs.', 'Passing a fresh copy into each call costs O(m) per call.', 'Holding the current partial solution in backtracking.'),
      N(6, 'Declares place(last), which tries to finish the chain from the value last.', 'Each call places one more pair, so the recursion depth equals the chain length.', 'last is the end of the chain so far, or -1 when the chain is still empty.', 'An explicit stack of choices avoids recursion but is harder to read.', 'The recursive step of a backtracking search.'),
      N(7, 'Stops with success once every pair is in the chain.', 'A full chain is a valid arrangement, and it is the smallest one because of the sorted order.', 'Compares the chain length with the number of pairs.', 'Counting used flags instead gives the same answer more slowly.', 'The success base case of a backtracking search.'),
      N(8, 'Starts the "finished below" flag as false.', 'It records whether the recursive call managed to complete the chain.', 'A let declared before the loop so it is in scope on every pass.', 'Testing the call directly inside if would run it twice when traced.', 'Remembering the result of a recursive call.'),
      N(9, 'Tries each pair index in sorted order.', 'Any unused pair that starts at last could be the next piece.', 'for-of walks the sorted index list.', 'Looking pairs up by start value would skip non-matching ones faster.', 'Enumerating the choices at one level of backtracking.'),
      N(10, 'Skips a pair already in the chain.', 'Using a pair twice would break the rule that each appears once.', 'continue moves on when used[i] is true.', 'Removing used pairs from a list costs more bookkeeping.', 'Excluding placed pieces in a search.'),
      N(11, 'Skips a pair that does not start where the chain ends.', 'The chain needs each pair to begin at the previous pair\'s end; the first pair can be anything.', 'last === -1 means the chain is empty, so any start is allowed.', 'Checking the whole chain only at the end would explore far more orderings.', 'Pruning a search as early as possible.'),
      N(12, 'Marks pair i as used.', 'Deeper calls must not place it again.', 'Sets used[i] to true.', 'Swapping the pair to the front of a list is another way to mark it.', 'Making a choice in backtracking.'),
      N(13, 'Appends pair i to the chain.', 'It is now the last piece, so the next one must start at its end.', 'push puts the pair on the end of route.', 'Writing into a fixed slot by depth avoids push and pop.', 'Recording a choice in the partial solution.'),
      N(14, 'Tries to finish the chain from this pair\'s end.', 'The rest of the pairs must continue from pairs[i][1].', 'Calls place recursively and stores whether it succeeded.', 'Returning the finished chain instead of a flag works too.', 'Recursing into the next level of a search.'),
      N(15, 'Stops if the deeper calls completed the chain.', 'The first complete chain is the answer, so nothing else needs trying.', 'Returns true straight up the call chain.', 'Continuing would list every arrangement, which is not needed.', 'Early exit on the first solution.'),
      N(16, 'Removes pair i from the end of the chain.', 'Placing it here led to a dead end, so the chain goes back to how it was.', 'pop drops the last placed pair.', 'Rebuilding the chain from scratch would cost O(m).', 'Undoing a choice in backtracking.'),
      N(17, 'Marks pair i as free again.', 'It may still fit at a later position in another ordering.', 'Sets used[i] back to false.', 'Forgetting this loses pairs for the rest of the search.', 'Undoing a choice in backtracking.'),
      N(19, 'Reports that no ordering works from here.', 'Every remaining pair was tried and none led to a full chain.', 'Returns false so the caller can undo its own choice.', 'Throwing would also unwind, but a flag is clearer.', 'The failure case of a backtracking search.'),
      N(21, 'Starts the search with an empty chain.', 'Any pair may come first, which -1 signals.', 'Calls place(-1); the answer is left in route.', 'Looping over first pairs outside the function duplicates the loop.', 'Launching a recursive search.'),
      N(22, 'Returns the chain that was found.', 'route holds every pair in the smallest valid order.', 'The array built by the search.', 'An input that passed parsing always has a chain, so route is full.', 'Returning the result of a search.'),
    ],
    complexity: { time: 'O(m!·m)', space: 'O(m)', reason: 'In the worst case the search tries every ordering of the m pairs and scans all m pairs at each level; the chain, flags and recursion depth each hold at most m items.' },
  },
  optimal: {
    name: 'Hierholzer\'s algorithm (Eulerian path)',
    idea: 'Treat each pair as a directed edge start → end; a valid arrangement is a walk using every edge once, an Eulerian path. Start at the value that begins one more pair than it ends (or, if every value is balanced, at the smallest start). Walk along unused edges, smallest first; each edge is added to the route only when the walk returns from it, so the route comes out reversed. O(m log m) with the sorting.',
    watch: ['out', 'balance', 'a', 'b', 'list', 'start', 'node', 'diff', 'route', 'next', 'to'],
    listing: `function solve({ pairs }) {
  const out = new Map();
  const balance = new Map();
  for (const [a, b] of pairs) {
    if (!out.has(a)) out.set(a, []);
    out.get(a).push(b);
    balance.set(a, (balance.get(a) ?? 0) + 1);
    balance.set(b, (balance.get(b) ?? 0) - 1);
  }
  for (const list of out.values()) {
    list.sort((x, y) => y - x);
  }
  let start = Math.min(...out.keys());
  for (const [node, diff] of balance) {
    if (diff === 1) start = node;
  }
  const route = [];
  function visit(node) {
    const next = out.get(node) ?? [];
    let to = -1;
    while (next.length > 0) {
      to = next.pop();
      visit(to);
      route.push([node, to]);
    }
  }
  visit(start);
  route.reverse();
  return route;
}`,
    notes: [
      header,
      N(2, 'Creates a map from each value to the ends of its outgoing pairs.', 'The walk needs to know, at every value, which pairs can leave from there.', 'A Map keyed by value, because values can be large and sparse.', 'An array indexed by value would need 10^9 slots in the original limits.', 'Building a directed adjacency list from edges.'),
      N(3, 'Creates a map of starts minus ends for each value.', 'The value that starts one more pair than it ends must be the chain\'s first value.', 'Each value maps to out-degree minus in-degree.', 'Two separate degree maps work too but need a subtraction later.', 'Finding where an Eulerian path begins.'),
      N(4, 'Visits every pair as an edge a → b.', 'Each pair contributes one exit at a and one entry at b.', 'for-of with destructuring gives a and b.', 'An index loop does the same with more noise.', 'Turning an edge list into a graph.'),
      N(5, 'Creates an empty exit list for a the first time a is seen.', 'get would return undefined for a new value, and push would fail.', 'has checks the key and set stores a new array.', 'A default-dict helper hides the check but is not built into JavaScript.', 'Lazily creating adjacency lists in a Map.'),
      N(6, 'Adds b to the exits of a.', 'Later the walk can follow the pair a → b.', 'get returns the list and push appends b.', 'Storing the pair index instead lets duplicates be told apart, not needed here.', 'Recording a directed edge.'),
      N(7, 'Counts one more start at a.', 'Every pair leaves from its start value.', 'Adds 1 to a\'s balance, treating a missing entry as 0.', 'Counting out-degrees separately needs a second map.', 'Tracking degrees for an Eulerian path.'),
      N(8, 'Counts one more end at b.', 'Every pair arrives at its end value.', 'Subtracts 1 from b\'s balance, treating a missing entry as 0.', 'Counting in-degrees separately needs a second map.', 'Tracking degrees for an Eulerian path.'),
      N(10, 'Visits each value\'s list of exits.', 'Each list is sorted so the walk always takes the smallest exit first.', 'for-of over out.values() gives the arrays themselves.', 'Any order would give some valid chain; sorting fixes one answer.', 'Making Hierholzer\'s walk deterministic.'),
      N(11, 'Sorts the exits from largest to smallest.', 'pop takes from the end, so the smallest exit is used first in O(1).', 'The comparator y - x puts large values first.', 'Sorting ascending and using shift costs O(k) per removal.', 'Preparing a stack that yields its smallest item.'),
      N(13, 'Starts at the smallest value that begins a pair.', 'If every value is balanced the chain is a loop, and starting at the smallest gives the smallest chain.', 'Math.min over the keys of out, the values that start pairs.', 'Starting at pairs[0][0] is enough when any chain is accepted.', 'Choosing a start for an Eulerian circuit.'),
      N(14, 'Looks at every value\'s balance.', 'A value with one extra start forces where the chain begins.', 'for-of over the Map gives value and balance.', 'Tracking this during the first loop saves a pass but mixes two jobs.', 'Scanning degrees for an Eulerian path start.'),
      N(15, 'Moves the start to a value with one more start than end.', 'Only that value can be first: it has an exit with no matching entry.', 'Assigns node to start when diff is 1.', 'Ignoring this would strand that extra exit and break the chain.', 'Starting an Eulerian path at the right vertex.'),
      N(17, 'Starts the route empty.', 'Pairs are added as the walk finishes with them, last pair first.', 'An array that is reversed at the end.', 'Adding to the front with unshift avoids the reverse but costs O(m) each time.', 'Collecting edges in post-order.'),
      N(18, 'Declares visit(node), which uses up every exit reachable from node.', 'This is Hierholzer\'s walk: go as far as possible, then splice loops in on the way back.', 'Recursive depth-first walk over unused edges.', 'An explicit stack version avoids deep recursion on 10^5 pairs.', 'The core of Hierholzer\'s algorithm.'),
      N(19, 'Gets the unused exits of node.', 'A value with no outgoing pairs has nothing to walk.', 'out.get(node), or an empty list when node starts no pair.', 'Checking has first is the same with one more line.', 'Reading a vertex\'s remaining edges.'),
      N(20, 'Prepares the next value to walk to.', 'It holds the end of the pair taken on each pass.', 'A let set to -1 so it is in scope before the loop.', 'Declaring it inside the loop works but hides it from the first step.', 'Holding the current edge\'s target.'),
      N(21, 'Keeps walking while node still has unused exits.', 'Every pair leaving node must be used exactly once.', 'Checks the length of the exit list.', 'A for loop over a copy would reuse pairs already taken deeper down.', 'Consuming edges in Hierholzer\'s algorithm.'),
      N(22, 'Takes the smallest unused exit of node.', 'Removing it from the list marks the pair as used.', 'pop removes the last element, which is the smallest after the sort.', 'A used flag per pair needs an extra array and index.', 'Using up an edge exactly once.'),
      N(23, 'Walks on from that value.', 'Everything reachable from to is used up before this pair is written down.', 'A recursive call to visit(to).', 'An explicit stack does the same without recursion.', 'Going deep first in Hierholzer\'s algorithm.'),
      N(24, 'Writes the pair node → to into the route.', 'The walk from to is finished, so this pair comes right before everything recorded after it in the final order.', 'push appends; the route is in reverse order for now.', 'Recording before the recursive call breaks when the walk hits a dead end early.', 'Post-order recording of edges.'),
      N(27, 'Starts the walk at the chosen start.', 'From the correct start one walk with splicing covers every pair.', 'Calls visit(start).', 'Starting elsewhere can leave pairs unused.', 'Launching Hierholzer\'s algorithm.'),
      N(28, 'Reverses the route.', 'Pairs were written down last-first as the walk unwound.', 'reverse flips the array in place.', 'Building with unshift avoids this line but is slower.', 'Turning a post-order edge list into a path.'),
      N(29, 'Returns the arrangement.', 'Each pair now ends where the next begins, and every pair appears once.', 'The reversed route.', 'Returning the list of values instead would lose the pair form asked for.', 'Returning an Eulerian path.'),
    ],
    complexity: { time: 'O(m log m)', space: 'O(m)', reason: 'Building the maps and walking use each of the m pairs a constant number of times; sorting the exit lists adds O(m log m), which only the fixed tie-breaking needs. The maps, route and recursion hold O(m) items.' },
  },
  teaching: {
    statement: 'You get a list of distinct pairs [start, end] of whole numbers, where start and end differ in every pair. Reorder the pairs so that every pair ends with the same number the next pair starts with. Such an order is guaranteed to exist. The original accepts any valid order; Odyssey returns the one that is smallest when the pairs are compared one after another, start first and then end.',
    inputFormat: 'pairs: one "start end" per line.',
    outputFormat: 'The pairs in the chosen order, as [[start, end], ...].',
    intuition: 'Draw each pair as an arrow from its start to its end. A valid arrangement walks along every arrow exactly once, which is an Eulerian path. Such a walk begins at the value that sends out one more arrow than it receives, or anywhere when every value is balanced.',
    bruteForce: 'Backtracking: place pairs one at a time, each starting where the chain ends, undoing dead ends. Trying pairs in sorted order makes the first full chain the smallest one. Worst case O(m!).',
    optimal: 'Hierholzer\'s algorithm: choose the start from the in/out balance, walk along unused edges smallest first, record each edge after its walk returns, and reverse at the end. O(m log m) with the sorting, O(m) without the tie-breaking.',
    edgeCases: ['A single pair → it is the whole arrangement.', 'Every value is balanced, so the chain is a loop → it starts at the smallest start value.', 'Taking the smallest exit first walks into a dead end → Hierholzer still splices the other loop in before it.', 'A value that starts and ends several pairs → it is visited several times in the chain.'],
    mistakes: ['Starting the walk at pairs[0][0] when another value has one extra outgoing pair: some pairs are left over.', 'Writing a pair into the route before the recursive walk, which breaks when the greedy walk hits a dead end.', 'Forgetting to reverse the post-order route at the end.', 'Using recursion on 10^5 pairs in a language with a small stack; an explicit stack avoids overflow.'],
    hints: ['What does a chain look like if you draw each pair as an arrow?', 'Which value must the chain begin at, judging by arrows in and out?', 'If a greedy walk gets stuck early, can the leftover loops be inserted into it?'],
    interview: 'Name it as an Eulerian path problem at once, state the degree condition for the start, and explain why edges are recorded in post-order. Mention that the problem guarantees a path exists, and offer the iterative stack version for large inputs. Related: Reconstruct Itinerary (LeetCode 332) uses the same walk with smallest-first order.',
  },
  examples: [
    { name: 'Greedy walk hits a dead end', raw: { pairs: '4 1\n1 3\n3 4\n1 2' }, why: 'Value 1 starts two pairs and ends one, so the chain starts there; taking 1 → 2 first gets stuck, so 2 must come last after the loop 1 → 3 → 4 → 1.' },
    { name: 'A closed loop', raw: { pairs: '5 2\n2 0\n0 5' }, why: 'Every value is balanced, so the chain is a loop and starts at the smallest start value, 0.' },
    { name: 'Forced start and backtracking', raw: { pairs: '1 2\n2 3\n2 1' }, why: 'Value 2 has one extra exit and must be first; the brute force first tries 1 → 2 and has to undo it.' },
    { name: 'A single pair', raw: { pairs: '6 3' }, why: 'The smallest input: one pair is already a valid arrangement.' },
    { name: 'A value visited three times', raw: { pairs: '0 1\n1 0\n0 2\n2 0\n0 3\n3 6' }, why: 'Value 0 starts three pairs; the chain returns to it twice before leaving for good through 3.' },
  ],
  generate(rand) {
    const top = randInt(rand, 2, MAX_VALUE);
    const len = randInt(rand, 1, MAX_PAIRS);
    const pairs: Pair[] = [];
    const has = new Set<string>();
    let cur = randInt(rand, 0, top);
    for (let k = 0; k < len; k++) {
      const options: number[] = [];
      for (let v = 0; v <= top; v++) if (v !== cur && !has.has(`${S(cur)} ${S(v)}`)) options.push(v);
      if (options.length === 0) break;
      const next = options[randInt(rand, 0, options.length - 1)] ?? 0;
      pairs.push([cur, next]);
      has.add(`${S(cur)} ${S(next)}`);
      cur = next;
    }
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const tmp = pairs[i] ?? [0, 1];
      pairs[i] = pairs[j] ?? [0, 1];
      pairs[j] = tmp;
    }
    return { pairs: pairs.map(([a, b]) => `${S(a)} ${S(b)}`).join('\n') };
  },
});
