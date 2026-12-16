import type { Parsed, Viz } from '../../../types.js';
import { levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, err, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly root: TreeNode;
  readonly cost: number[];
  readonly queries: Array<[number, number]>;
}

const MAX_N = 8;
const MAX_COST = 40;
const MAX_Q = 5;

const header = solveNote(
  'returns, for every city, the total fuel money paid there after all trips, where each refill at a city halves (rounding down) that city\'s next price',
  'root (the tree of cities, each node\'s value is its city number 1 to n), cost (cost[i - 1] is city i\'s first price) and queries (each [x, y], two travellers who walk toward the root until they meet)',
  'A plain function; the tree arrives as linked nodes, which are only read.',
  'Charging along tree paths with prices that drop after each use: toll roads with loyalty discounts, cache warm-up costs in a hierarchy.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In, line: number): Viz {
  const nodes: Array<{ id: number; value: number; left: number | null; right: number | null }> = [];
  const queue: TreeNode[] = [input.root];
  for (let h = 0; h < queue.length; h++) {
    const nd = queue[h] as TreeNode;
    nodes.push({ id: nd.val, value: nd.val, left: nd.left?.val ?? null, right: nd.right?.val ?? null });
    if (nd.left !== null) queue.push(nd.left);
    if (nd.right !== null) queue.push(nd.right);
  }
  const route = Array.isArray(v['route']) ? (v['route'] as unknown[]) : Array.isArray(v['order']) ? (v['order'] as unknown[]) : [];
  const walking = Array.isArray(v['py']) && (v['py'] as unknown[]).length > 0 ? v['py'] : v['px'];
  const visited = (line >= 40 || !Array.isArray(walking) ? route : (walking as unknown[])).filter((x): x is number => typeof x === 'number');
  const current = num(v['node.val']) ?? num(v['v']) ?? num(v['a']);
  const rows: number[][] = [];
  if (Array.isArray(v['total'])) rows.push((v['total'] as unknown[]).map((x) => (typeof x === 'number' ? x : 0)));
  if (Array.isArray(v['now'])) rows.push((v['now'] as unknown[]).map((x) => (typeof x === 'number' ? x : 0)));
  return { kind: 'tree', nodes, root: input.root.val, current, visited, queue: [], output: rows };
}

function readQueries(raw: string | undefined, n: number): Parsed<Array<[number, number]>> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', `Enter 1 to ${S(MAX_Q)} trips, one per line: "x y".`);
  if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} trips is over the limit of ${S(MAX_Q)}.`);
  const out: Array<[number, number]> = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/);
    if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return err('queries', `Line ${S(i + 1)} ("${line}") should be two city numbers: "x y".`);
    const [x, y] = parts.map(Number) as [number, number];
    if (x < 1 || x > n || y < 1 || y > n) return err('queries', `Line ${S(i + 1)}: cities are numbered 1 to ${S(n)}.`);
    out.push([x, y]);
  }
  return { ok: true, input: out };
}

export const minimumTravelCost = problem<In, number[]>({
  id: 'minimum-travel-cost',
  title: 'Minimum Travel Cost',
  source: restCredit(787, 'Minimum Travel Cost', [
    tufPage('minimum-travel-cost', 'Minimum Travel Cost'),
    page('LeetCode 2646. Minimize the Total Price of the Trips — related, not the same: there you choose which prices to halve once', 'https://leetcode.com/problems/minimize-the-total-price-of-the-trips/', 'related'),
  ]),
  family: 'tree',
  catalogueIds: ['t0787'],
  fields: [
    { name: 'tree', label: 'Cities (binary tree, level order)', hint: `City numbers 1 to n, each once, level by level with null for a missing child: "3, 1, 5, null, 2". Up to ${S(MAX_N)} cities.` },
    { name: 'cost', label: 'First prices', hint: `n whole numbers from 1 to ${S(MAX_COST)}: the first price at city 1, city 2, … in that order.` },
    { name: 'queries', label: 'Trips', hint: `1 to ${S(MAX_Q)} lines "x y": two travellers start at cities x and y and walk toward the root until they meet.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} cities, prices 1–${S(MAX_COST)}, 1–${S(MAX_Q)} trips. (The original allows 1,000 cities and trips and prices up to 10,000; the small sizes keep every path search on screen.)`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_N, lo: 1, hi: MAX_N });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one city.');
    const seen: number[] = [];
    const stack: TreeNode[] = [t.input];
    while (stack.length > 0) {
      const nd = stack.pop() as TreeNode;
      seen.push(nd.val);
      if (nd.left !== null) stack.push(nd.left);
      if (nd.right !== null) stack.push(nd.right);
    }
    const n = seen.length;
    for (let k = 1; k <= n; k++) if (!seen.includes(k)) return err('tree', `With ${S(n)} cities the numbers must be 1 to ${S(n)}, each once; ${S(k)} is missing.`);
    const c = intList(raw['cost'], 'cost', { min: n, max: n, lo: 1, hi: MAX_COST });
    if (!c.ok) return c;
    const q = readQueries(raw['queries'], n);
    if (!q.ok) return q;
    return { ok: true, input: { root: t.input, cost: c.input, queries: q.input } };
  },
  oracle({ root, cost, queries }) {
    const parentOf = new Map<number, number>();
    const visit = (nd: TreeNode | null, from: number): void => {
      if (nd === null) return;
      parentOf.set(nd.val, from);
      visit(nd.left, nd.val);
      visit(nd.right, nd.val);
    };
    visit(root, 0);
    const chain = (c: number): number[] => (c === 0 ? [] : [c, ...chain(parentOf.get(c) ?? 0)]);
    const times = new Array<number>(cost.length + 1).fill(0);
    for (const [x, y] of queries) {
      const cx = chain(x);
      const cy = chain(y);
      const meet = cx.find((c) => cy.includes(c)) as number;
      const onPath = new Set([...cx.slice(0, cx.indexOf(meet) + 1), ...cy.slice(0, cy.indexOf(meet) + 1)]);
      for (const c of onPath) times[c] = (times[c] as number) + 1;
    }
    return cost.map((c, k) => {
      let paid = 0;
      for (let j = 0; j < (times[k + 1] as number); j++) paid += Math.floor(c / 2 ** j);
      return paid;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic,
  brute: {
    name: 'Find both root paths for every trip and charge as you go',
    idea: 'For each trip, search the tree from the root for city x, keeping the path, and the same for y. The two paths agree from the root down to the meeting city; after that they split. The cities on the trip are x\'s path plus the part of y\'s path after the shared part. Charge each one its current price and halve that price.',
    watch: ['x', 'y', 'node.val', 'px', 'py', 'found', 'same', 'route', 'v', 'now', 'total'],
    listing: `function solve({ root, cost, queries }) {
  const now = cost.slice();
  const total = new Array(cost.length).fill(0);
  let px = [];
  let py = [];
  let found = false;
  let same = 0;
  let route = [];
  let x = 0;
  let y = 0;
  let v = 0;
  function pathTo(node, target, path) {
    if (node === null) {
      return false;
    }
    path.push(node.val);
    if (node.val === target) {
      return true;
    }
    found = pathTo(node.left, target, path);
    if (found) {
      return true;
    }
    found = pathTo(node.right, target, path);
    if (found) {
      return true;
    }
    path.pop();
    return false;
  }
  for ([x, y] of queries) {
    px = [];
    py = [];
    pathTo(root, x, px);
    pathTo(root, y, py);
    same = 0;
    while (same < px.length && same < py.length && px[same] === py[same]) {
      same++;
    }
    route = px.slice(same - 1).concat(py.slice(same));
    for (v of route) {
      total[v - 1] += now[v - 1];
      now[v - 1] = Math.floor(now[v - 1] / 2);
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Copies the first prices into now, the current prices.', 'Prices drop as cities are used, but the input must stay as given.', 'slice() makes an independent copy.', 'Changing cost directly would alter the caller\'s data.', 'Keeping mutable state apart from the input.'),
      N(3, 'Starts every city\'s money paid at 0.', 'The answer is the total paid at each city.', 'One zero per city; city i uses index i - 1.', 'A map from city to total also works but an array is simpler.', 'Per-item accumulators.'),
      N(4, 'Declares px, the path from the root to x.', 'Declared up front so the trace shows it.', 'Refilled by the search for every trip.', 'A const inside the loop would hide it between trips.', 'Loop variables declared up front.'),
      N(5, 'Declares py, the path from the root to y.', 'The second traveller\'s path is compared with the first.', 'Refilled for every trip.', 'Reusing one array for both would lose x\'s path.', 'Loop variables declared up front.'),
      N(6, 'Declares found, the result of a search below the current node.', 'The search must know whether the target lies in a child\'s subtree.', 'Overwritten right after each recursive call and read at once.', 'A local const per call is the usual style; one shared variable is safe here because it is read immediately.', 'Recursive search results.'),
      N(7, 'Declares same, the length of the shared start of both paths.', 'Both paths start at the root and agree down to the meeting city.', 'Counted afresh for every trip.', 'Comparing sets of cities would lose the order.', 'Comparing two root paths.'),
      N(8, 'Declares route, the cities this trip passes through.', 'Every city on it pays once for this trip.', 'Rebuilt for every trip.', 'Charging during the two searches would charge shared cities twice.', 'Collecting a path before acting on it.'),
      N(9, 'Declares x, the first traveller\'s start.', 'Declared up front so the trace shows it.', 'Set from each trip in turn.', 'A const in the loop header would hide it between trips.', 'Loop variables declared up front.'),
      N(10, 'Declares y, the second traveller\'s start.', 'Same reason: visible to the trace.', 'Set from each trip in turn.', 'Reading queries[i][1] each time is noisier.', 'Loop variables declared up front.'),
      N(11, 'Declares v, the city being charged.', 'Visible to the trace while charging.', 'Runs over the route.', 'An index loop over route works the same.', 'Loop variables declared up front.'),
      N(12, 'Defines pathTo, which fills path with the cities from node down to target.', 'Without parent links, the only way to the target is to search from the root.', 'It returns true when target was found; path then holds the way to it.', 'Storing every node\'s parent first is faster: that is the optimal method.', 'Root-to-node path search in a tree.'),
      N(13, 'Checks for a missing child.', 'There is nothing to search below an empty spot.', 'node === null for a missing child.', 'Checking the children before calling would spread the test around.', 'The base case of a tree recursion.'),
      N(14, 'Reports that the target is not here.', 'An empty subtree cannot hold any city.', 'return false ends this call.', 'Throwing would be wrong: not finding is normal.', 'The base case of a search.'),
      N(16, 'Adds this city to the path being tried.', 'If the target is below, this city is on the way to it.', 'push adds node.val to the path array.', 'Building the path on the way back up avoids the pop but reverses it.', 'Backtracking with a shared path.'),
      N(17, 'Checks whether this is the target city.', 'The search stops as soon as the target is reached.', 'Compares node.val with target.', 'Continuing below the target would add wrong cities.', 'The success case of a search.'),
      N(18, 'Reports success; the path ends at the target.', 'The path now runs from the root to the target.', 'return true keeps the path as it is.', 'Returning a copy of the path costs more.', 'Ending a successful search.'),
      N(20, 'Searches the left subtree.', 'The target may lie on the left.', 'The result is stored in found.', 'Searching both sides and merging would waste work.', 'Depth-first search in a binary tree.'),
      N(21, 'Checks whether the left search succeeded.', 'Then the path is complete and nothing else needs searching.', 'found was just set by the left search.', 'Putting the call inside the condition would run it twice in the trace; a condition must not have side effects.', 'Stopping early in a search.'),
      N(22, 'Reports success up the chain.', 'The target lies in the left subtree.', 'return true keeps the path.', 'Searching the right side anyway would be wasted.', 'Passing success up a recursion.'),
      N(24, 'Searches the right subtree.', 'The target was not on the left, so it may be on the right.', 'The result is stored in found.', 'Same pattern as the left search.', 'Depth-first search in a binary tree.'),
      N(25, 'Checks whether the right search succeeded.', 'Then the path is complete.', 'found was just set by the right search.', 'The same check as for the left side.', 'Stopping early in a search.'),
      N(26, 'Reports success up the chain.', 'The target lies in the right subtree.', 'return true keeps the path.', 'Nothing else to search.', 'Passing success up a recursion.'),
      N(28, 'Takes this city off the path.', 'The target is not below it, so it is not on the way.', 'pop() removes the city added on entry.', 'Copying the path for each call avoids the pop but costs memory.', 'Backtracking: undoing a choice.'),
      N(29, 'Reports that the target is not below this city.', 'The caller will try elsewhere.', 'return false; the path is already undone.', 'Returning null with a path is another style.', 'Failing a search branch.'),
      N(31, 'Takes each trip [x, y] in order.', 'Prices depend on how often a city was used before, so trips are applied one by one.', 'for...of with array destructuring sets x and y.', 'An index loop over queries works the same.', 'Processing queries in order.'),
      N(32, 'Clears x\'s path.', 'The search fills it from scratch for this trip.', 'px = [] makes a new empty array.', 'Setting px.length = 0 also clears it.', 'Resetting per-query state.'),
      N(33, 'Clears y\'s path.', 'Same for the second traveller.', 'py = [] makes a new empty array.', 'Setting py.length = 0 also clears it.', 'Resetting per-query state.'),
      N(34, 'Finds the path from the root to x.', 'x\'s traveller walks this path backwards, toward the root.', 'pathTo fills px; x always exists, so the result is not needed.', 'Following stored parent links from x is the faster way.', 'Root-to-node path search.'),
      N(35, 'Finds the path from the root to y.', 'The second traveller walks this one backwards.', 'pathTo fills py.', 'The same search, a second time.', 'Root-to-node path search.'),
      N(36, 'Starts the shared-part counter at 0.', 'The two paths are compared from the root.', 'same counts matching positions.', 'Comparing from the end would need the paths aligned first.', 'Finding a common prefix.'),
      N(37, 'Walks both paths while they agree.', 'They agree from the root down to the meeting city, then split.', 'Stops at the first difference or the end of a path.', 'Using a set of x\'s cities finds the meeting city too, with more memory.', 'Lowest common ancestor by comparing root paths.'),
      N(38, 'Counts one more shared city.', 'This city lies above (or at) the meeting point.', 'same grows by one.', 'Recording the meeting city here works as well.', 'Extending a common prefix.'),
      N(40, 'Builds the list of cities on this trip.', 'The x side runs from the meeting city (position same - 1 of px) down to x; the y side is py after the shared part.', 'slice keeps each side below the meeting city, the meeting city once; concat joins them.', 'Charging px and py whole would charge the cities above the meeting point, and the shared part twice.', 'Joining two paths at their meeting point.'),
      N(41, 'Takes each city on the trip.', 'Every city passed refuels once.', 'for...of over route.', 'An index loop works the same.', 'Applying a charge along a path.'),
      N(42, 'Pays the city\'s current price.', 'This refill costs whatever the price is now.', 'total[v - 1] += now[v - 1]; cities start at 1, arrays at 0.', 'Using v as the index without - 1 would shift every city.', 'Accumulating per-item totals.'),
      N(43, 'Halves the city\'s price for next time, rounding down.', 'The rule: after a refill, the next one costs half, floored.', 'Math.floor(now / 2).', 'Using >> 1 gives the same for positive whole numbers.', 'Decaying prices.'),
      N(46, 'Returns the total paid at every city.', 'All trips have been charged.', 'total[i - 1] is city i\'s total; unvisited cities stay 0.', 'Returning only the sum would lose the per-city breakdown.', 'Returning per-item results.'),
    ],
    complexity: { time: 'O(q·n)', space: 'O(n)', reason: 'Each of the q trips searches the whole tree twice (O(n) each) and charges at most n cities. The paths, the recursion and the price arrays take O(n).' },
  },
  optimal: {
    name: 'Parent links, meeting city by climbing, then count visits per city',
    idea: 'One breadth-first walk records every city\'s parent and depth. For a trip, lift the deeper traveller until both are level, then lift both together until they meet. Instead of walking the route, mark it: +1 at x and y, -1 at the meeting city and -1 at its parent; adding these marks up each subtree gives how many trips passed every city. A city visited m times pays its price, then half, then a quarter, … m times.',
    watch: ['head', 'node.val', 'order', 'up', 'depth', 'x', 'y', 'a', 'b', 'visits', 'k', 'v', 'price', 't', 'total'],
    listing: `function solve({ root, cost, queries }) {
  const n = cost.length;
  const up = new Array(n + 1).fill(0);
  const depth = new Array(n + 1).fill(0);
  const order = [];
  const queue = [root];
  let head = 0;
  let node = null;
  while (head < queue.length) {
    node = queue[head];
    head++;
    order.push(node.val);
    if (node.left !== null) {
      up[node.left.val] = node.val;
      depth[node.left.val] = depth[node.val] + 1;
      queue.push(node.left);
    }
    if (node.right !== null) {
      up[node.right.val] = node.val;
      depth[node.right.val] = depth[node.val] + 1;
      queue.push(node.right);
    }
  }
  const visits = new Array(n + 1).fill(0);
  let x = 0;
  let y = 0;
  let a = 0;
  let b = 0;
  for ([x, y] of queries) {
    a = x;
    b = y;
    while (depth[a] > depth[b]) {
      a = up[a];
    }
    while (depth[b] > depth[a]) {
      b = up[b];
    }
    while (a !== b) {
      a = up[a];
      b = up[b];
    }
    visits[x]++;
    visits[y]++;
    visits[a]--;
    if (up[a] !== 0) {
      visits[up[a]]--;
    }
  }
  const total = new Array(n).fill(0);
  let k = 0;
  let v = 0;
  let price = 0;
  let t = 0;
  for (k = n - 1; k >= 0; k--) {
    v = order[k];
    if (up[v] !== 0) {
      visits[up[v]] += visits[v];
    }
    price = cost[v - 1];
    for (t = 0; t < visits[v] && price > 0; t++) {
      total[v - 1] += price;
      price = Math.floor(price / 2);
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Counts the cities.', 'Cities are numbered 1 to n, one price each.', 'cost has one entry per city.', 'Counting tree nodes gives the same number.', 'Sizing per-city tables.'),
      N(3, 'Makes a parent table, 0 meaning "no parent".', 'Travellers walk toward the root, so each city needs its parent.', 'Index = city number (1 to n); index 0 is unused, and 0 marks the root.', 'A Map would also work; an array is simpler for numbers 1 to n.', 'Adding parent links to a tree.'),
      N(4, 'Makes a depth table, the root at depth 0.', 'Depths tell which traveller must climb first to be level with the other.', 'Filled in as each child is found.', 'Climbing without depths needs a set of one side\'s ancestors.', 'Depths for a lowest-common-ancestor search.'),
      N(5, 'Starts the breadth-first order of cities.', 'Reading it backwards later puts every child before its parent.', 'An empty list of city numbers.', 'A recursive post-order would give that order directly but can overflow.', 'Recording a traversal order for later.'),
      N(6, 'Starts a queue with the root node.', 'Breadth-first order visits parents before children.', 'A one-element array read by position.', 'A stack would also reach every node, but not level by level.', 'Breadth-first traversal.'),
      N(7, 'Sets head, the queue\'s read position, to 0.', 'Reading by position avoids shift().', 'head moves forward as nodes are taken.', 'queue.shift() also works but costs more.', 'An array used as a queue.'),
      N(8, 'Declares node, the tree node being read.', 'Declared up front so the trace shows its city.', 'Holds each node in turn.', 'A const inside the loop would hide it between passes.', 'Loop variables declared up front.'),
      N(9, 'Keeps going while nodes are waiting.', 'Every city must get its parent and depth.', 'head < queue.length.', 'Checking queue.length > 0 would need shift().', 'The main loop of a breadth-first walk.'),
      N(10, 'Takes the next node.', 'Its children get their parent and depth from it.', 'node = queue[head].', 'shift() gives the same node.', 'Dequeuing in a breadth-first walk.'),
      N(11, 'Moves the read position on.', 'This node must not be read again.', 'head grows by one, to the next waiting node.', 'Forgetting this loops forever.', 'Advancing a queue head.'),
      N(12, 'Appends this city to the order.', 'The backward pass will need every city, parents first in this list.', 'push adds node.val.', 'Storing nodes instead of numbers is not needed later.', 'Recording a traversal order.'),
      N(13, 'Checks for a left child.', 'Only an existing child gets a parent and depth.', 'node.left !== null.', 'Reading node.left.val on null would crash.', 'Visiting children of a binary node.'),
      N(14, 'Records this city as the left child\'s parent.', 'The left child\'s traveller climbs to here.', 'up[child city] = this city.', 'Storing the node object would carry the whole subtree around.', 'Adding parent links to a tree.'),
      N(15, 'Sets the left child\'s depth one below this city.', 'Depth counts steps from the root.', 'depth[child] = depth[this] + 1.', 'Computing depth later by climbing costs O(h) each time.', 'Depths in breadth-first order.'),
      N(16, 'Queues the left child.', 'Its own children are handled later.', 'push adds node.left.', 'Recursing here would be depth-first.', 'Enqueuing in a breadth-first walk.'),
      N(18, 'Checks for a right child.', 'Same as for the left one.', 'node.right !== null.', 'A loop over [left, right] would merge the two blocks.', 'Visiting children of a binary node.'),
      N(19, 'Records this city as the right child\'s parent.', 'The right child\'s traveller climbs to here.', 'up[child city] = this city.', 'Same choice as for the left child.', 'Adding parent links to a tree.'),
      N(20, 'Sets the right child\'s depth one below this city.', 'Depth counts steps from the root.', 'depth[child] = depth[this] + 1.', 'Same choice as for the left child.', 'Depths in breadth-first order.'),
      N(21, 'Queues the right child.', 'Its own children are handled later.', 'push adds node.right.', 'Same choice as for the left child.', 'Enqueuing in a breadth-first walk.'),
      N(24, 'Starts every city\'s visit marks at 0.', 'Trips are recorded as marks first and only added up at the end.', 'Index = city number; one spare slot at 0.', 'Walking every route and adding 1 per city is the slower way.', 'A difference array on a tree.'),
      N(25, 'Declares x, the first traveller\'s start.', 'Declared up front so the trace shows it.', 'Set by each trip.', 'A const in the loop header would hide it.', 'Loop variables declared up front.'),
      N(26, 'Declares y, the second traveller\'s start.', 'Visible to the trace throughout.', 'Set by each trip.', 'Reading queries[i][1] is noisier.', 'Loop variables declared up front.'),
      N(27, 'Declares a, where the first traveller has climbed to.', 'Climbing changes a, not x, so x stays for the marks.', 'Starts at x each trip.', 'Climbing x itself would lose the start.', 'Two pointers climbing a tree.'),
      N(28, 'Declares b, where the second traveller has climbed to.', 'Same reason, for y.', 'Starts at y each trip.', 'Climbing y itself would lose the start.', 'Two pointers climbing a tree.'),
      N(29, 'Takes each trip [x, y].', 'Every trip adds its marks; the order of trips does not change the totals.', 'for...of with destructuring sets x and y.', 'An index loop works the same.', 'Processing queries.'),
      N(30, 'Puts the first climber at x.', 'The climb starts at the traveller\'s city.', 'a = x, the starting city.', 'No other start makes sense.', 'Initialising a pointer.'),
      N(31, 'Puts the second climber at y.', 'The climb starts at the traveller\'s city.', 'b = y, the starting city.', 'No other start makes sense.', 'Initialising a pointer.'),
      N(32, 'Checks whether the first climber is deeper.', 'Both must be at the same depth before climbing together.', 'Compares depth[a] with depth[b].', 'Binary lifting does this in O(log n) jumps for many queries.', 'Levelling two nodes for an LCA search.'),
      N(33, 'Lifts the first climber one level.', 'It is still deeper than the second.', 'a = up[a], one step toward the root.', 'Jumping several levels at once needs precomputed tables.', 'Climbing parent links.'),
      N(35, 'Checks whether the second climber is deeper.', 'Only one of the two loops can run for a trip.', 'Compares depth[b] with depth[a].', 'Swapping a and b first would need only one loop.', 'Levelling two nodes for an LCA search.'),
      N(36, 'Lifts the second climber one level.', 'It is still deeper than the first.', 'b = up[b], one step toward the root.', 'Same choice as for the first climber.', 'Climbing parent links.'),
      N(38, 'Checks whether the two climbers have met.', 'At equal depth they reach the meeting city at the same moment.', 'a !== b while they are on different branches.', 'Comparing depths again is not needed: they stay level.', 'Finding the lowest common ancestor.'),
      N(39, 'Lifts the first climber.', 'They have not met yet.', 'a = up[a], one step toward the root.', 'Lifting both keeps them level.', 'Climbing parent links in step.'),
      N(40, 'Lifts the second climber.', 'Same level as the first, one step higher.', 'b = up[b], one step toward the root.', 'Lifting only one would break the level.', 'Climbing parent links in step.'),
      N(42, 'Marks +1 at x, the first start.', 'x and every city above it up to the meeting city are on this trip.', 'visits[x] grows by one.', 'Walking the route and marking each city is the brute force.', 'A difference array on a tree: path start.'),
      N(43, 'Marks +1 at y, the second start.', 'y and every city above it up to the meeting city are on this trip.', 'visits[y] grows by one.', 'Same idea as the mark at x.', 'A difference array on a tree: path start.'),
      N(44, 'Marks -1 at the meeting city.', 'It got +1 from both sides but is passed only once.', 'visits[a] shrinks by one; a is the meeting city now.', 'Forgetting this would charge the meeting city twice.', 'A difference array on a tree: the meeting point.'),
      N(45, 'Checks whether the meeting city has a parent.', 'The marks must stop above the meeting city.', 'up[a] is 0 only for the root.', 'A sentinel city 0 above the root would let the line run always.', 'Guarding the top of a tree.'),
      N(46, 'Marks -1 at the meeting city\'s parent.', 'The trip does not go above the meeting city; this cancels the remaining +1.', 'visits[up[a]] shrinks by one.', 'Leaving it out would charge every city up to the root.', 'A difference array on a tree: the path end.'),
      N(49, 'Starts every city\'s money paid at 0.', 'The answer is the total paid per city.', 'Index i - 1 for city i.', 'A map would also work.', 'Per-item accumulators.'),
      N(50, 'Declares k, the position in the order.', 'Declared up front so the trace shows it.', 'Runs from the end of order back to 0.', 'A let in the loop header would hide it.', 'Loop variables declared up front.'),
      N(51, 'Declares v, the city being finished.', 'Visible to the trace throughout.', 'Set from the order each pass.', 'Reading order[k] everywhere is noisier.', 'Loop variables declared up front.'),
      N(52, 'Declares price, the city\'s current price.', 'It is halved after every refill.', 'Reset to the first price for each city.', 'Using 2 ** t division also works.', 'Loop variables declared up front.'),
      N(53, 'Declares t, the refill number at this city.', 'A city pays once per trip that passes it.', 'Counts from 0 up to the visits.', 'A while loop with a counter is the same.', 'Loop variables declared up front.'),
      N(54, 'Walks the order backwards, children before parents.', 'A city\'s visit count is the sum of the marks in its subtree, so its children must be done first.', 'k runs from n - 1 down to 0.', 'A recursive post-order does the same but can overflow.', 'Bottom-up processing of a rooted tree.'),
      N(55, 'Picks the city to finish.', 'All its children have already passed their counts up.', 'v = order[k], read backwards.', 'Sorting by depth gives the same guarantee.', 'Post-order without recursion.'),
      N(56, 'Checks whether this city has a parent.', 'Only then is there someone to pass the count to.', 'up[v] is 0 for the root only.', 'Testing k > 0 is the same, since the root is first in the order.', 'Guarding the top of a tree.'),
      N(57, 'Passes this city\'s count up to its parent.', 'A trip that passes a child continues to the parent unless a -1 mark cancels it.', 'visits[parent] += visits[v].', 'Recounting each subtree from scratch would be O(n²).', 'Prefix sums on a tree.'),
      N(59, 'Starts at the city\'s first price.', 'Its refills are paid in order: full, half, quarter, …', 'price = cost[v - 1].', 'Recomputing Math.floor(cost / 2 ** t) each time is the same.', 'Decaying prices.'),
      N(60, 'Repeats once per visit, while the price is still above 0.', 'Each visit pays the current price; once it reaches 0 all later visits are free.', 't counts refills; stopping at 0 keeps the loop short (at most about log₂ price + 1 rounds).', 'Looping all visits wastes steps once the price is 0.', 'Summing a halving sequence.'),
      N(61, 'Pays the current price at this city.', 'One refill at today\'s price.', 'total[v - 1] += price.', 'Using index v would shift every city by one.', 'Accumulating per-item totals.'),
      N(62, 'Halves the price, rounding down.', 'The rule for the next refill here.', 'Math.floor(price / 2).', 'price >> 1 gives the same for positive whole numbers.', 'Decaying prices.'),
      N(65, 'Returns the total paid at every city.', 'Every city has been finished.', 'total[i - 1] is city i; never-visited cities stay 0.', 'Returning only the grand total would lose the breakdown.', 'Returning per-item results.'),
    ],
    complexity: { time: 'O(n + q·h + n·log C)', space: 'O(n)', reason: 'One walk sets parents and depths (O(n)); each trip climbs at most the height h; the backward pass is O(n) plus at most about log₂ C halvings per city, C the largest price. The tables take O(n).' },
  },
  teaching: {
    statement: 'Cities form a binary tree whose nodes carry the city numbers 1 to n. Each trip names two cities x and y; one traveller starts at each and both walk toward the root until they meet. Every city on the trip (both walks and the meeting city, each once) sells one refill at its current price, and after each sale its price is halved, rounded down. Process all trips and report the total money paid at each city.',
    inputFormat: 'tree: the city numbers level by level, null for a missing child. cost: n prices, cost[i - 1] for city i. queries: one trip per line, "x y".',
    outputFormat: 'n whole numbers: the total paid at city 1, city 2, …, city n (0 for a city no trip passed).',
    intuition: 'A city\'s total depends only on how many trips passed it: m visits pay p + ⌊p/2⌋ + ⌊p/4⌋ + … (m terms). So count visits per city. A trip covers x → meeting city ← y; marking +1, +1, -1, -1 at x, y, the meeting city and its parent, then adding up each subtree, counts every trip at once.',
    bruteForce: 'For every trip search the tree for x and y, join their root paths at the meeting city, and charge each city on the route: O(q·n).',
    optimal: 'Record parents and depths once, find each meeting city by climbing, mark the trip with four +1/-1 marks, add the marks up from the leaves, then sum each city\'s halving prices: O(n + q·h + n·log C).',
    edgeCases: ['A single city: every trip is "1 1" and charges it once.', 'x = y: only that city is passed (once).', 'x is an ancestor of y: the meeting city is x itself.', 'A skewed tree (a chain): depth equals the number of cities.', 'A price reaches 0: every later visit is free.'],
    mistakes: ['Charging the meeting city twice (once for each traveller).', 'Charging every city up to the root instead of stopping at the meeting city.', 'Halving before paying, or rounding up instead of down.', 'Mixing 1-based city numbers with 0-based array positions.'],
    hints: ['Does the order of the trips change any city\'s total?', 'If you knew how many trips passed a city, could you compute its total without replaying them?'],
    interview: 'Pin down whether the meeting city pays once and whether halving rounds down. Start with per-trip path finding, then show that only visit counts matter and count them with the tree difference trick (+1, +1, -1, -1).',
  },
  examples: [
    { name: 'Five cities, mixed trips', raw: { tree: '3, 1, 5, null, 2, 4', cost: '10, 7, 1, 5, 9', queries: '2 4\n4 5\n1 2\n1 5' }, why: 'Trips meet at the root, below the root (4 and 5 meet at 5) and at an ancestor (1 is above 2); the root\'s price 1 drops to 0 after its first sale.' },
    { name: 'One city, three refills', raw: { tree: '1', cost: '6', queries: '1 1\n1 1\n1 1' }, why: 'The smallest tree. The same city pays 6, then 3, then 1.' },
    { name: 'A chain of four', raw: { tree: '2, 4, null, 1, null, 3', cost: '8, 20, 3, 16', queries: '3 4\n1 3' }, why: 'A skewed tree: depth equals the number of cities, and each trip runs straight up one line.' },
  ],
  generate(rand) {
    const big = rand() < 0.25;
    const n = big ? randInt(rand, MAX_N - 3, MAX_N) : randInt(rand, 1, 4);
    const label = Array.from({ length: n }, (_, k) => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [label[k], label[j]] = [label[j] as number, label[k] as number];
    }
    const nodes: TreeNode[] = label.map((val) => ({ val, left: null, right: null }));
    for (let k = 1; k < n; k++) {
      const open = nodes.slice(0, k).filter((nd) => nd.left === null || nd.right === null);
      const p = open[randInt(rand, 0, open.length - 1)] as TreeNode;
      const side = p.left === null && (p.right !== null || rand() < 0.5) ? 'left' : 'right';
      p[side] = nodes[k] as TreeNode;
    }
    const cost = Array.from({ length: n }, () => randInt(rand, 1, rand() < 0.3 ? 3 : MAX_COST));
    const q = randInt(rand, 1, big ? MAX_Q : 2);
    const queries = Array.from({ length: q }, () => `${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))}`);
    return { tree: writeLevelTree(nodes[0] ?? null), cost: cost.join(', '), queries: queries.join('\n') };
  },
});
