import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly parent: number[];
  readonly value: number[];
}

const MAX_N = 10;
const MAX_V = 9;

const header = solveNote(
  'returns how many nodes are left after every subtree whose values add up to zero is removed',
  'parent (parent[i] is the node above i; parent[0] is -1, the root) and value (the number on each node)',
  'A plain function over two arrays; no node objects are needed.',
  'Pruning a hierarchy whose branches cancel out: accounts whose sub-ledgers net to zero, cost centres with no net effect.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.parent.length;
  const sums = Array.isArray(v['sum']) ? (v['sum'] as unknown[]) : null;
  const count = Array.isArray(v['count']) ? (v['count'] as unknown[]) : null;
  const order = Array.isArray(v['order']) ? (v['order'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const edges = input.parent.flatMap((p, k) => (p >= 0 ? [{ u: p, v: k, w: input.value[k] ?? 0 }] : []));
  const facts: string[] = [];
  if (typeof v['left'] === 'number') facts.push(`nodes kept = ${S(v['left'])}`);
  if (typeof v['gone'] === 'boolean') facts.push(`inside a zero-sum subtree = ${v['gone'] ? 'yes' : 'no'}`);
  if (count !== null) facts.push(`kept per subtree: ${count.map((c, k) => `${S(k)}:${S(c)}`).join(' ')}`);
  facts.push(`values: ${input.value.map((x, k) => `${S(k)}:${S(x)}`).join(' ')}`);
  const x = num(v['x']);
  const a = num(v['a']);
  const cur = x ?? (a !== null && a >= 0 ? a : num(v['u']));
  const p = cur !== null ? (input.parent[cur] ?? -1) : -1;
  return {
    kind: 'graph',
    n,
    edges,
    directed: true,
    current: cur,
    settled: order,
    frontier: facts,
    frontierLabel: sums === null ? 'numbers on nodes: none yet (arrows point from parent to child)' : 'numbers on nodes: subtree sum so far (arrows point from parent to child)',
    dist: Array.from({ length: n }, (_, k) => (sums === null ? null : num(sums[k]))),
    edge: cur !== null && p >= 0 ? [p, cur] : null,
    treeEdges: [],
  };
}

export const deleteTreeNodes = problem<In, number>({
  id: 'delete-tree-nodes',
  title: 'Delete Tree Nodes',
  source: restCredit(754, 'Delete Tree Nodes', [
    tufPage('delete-tree-nodes', 'Delete Tree Nodes'),
    doocs(1273, 'Delete Tree Nodes'),
    leetcode('delete-tree-nodes', 1273, 'Delete Tree Nodes'),
  ]),
  family: 'tree',
  catalogueIds: ['t0754'],
  fields: [
    { name: 'parent', label: 'Parents', hint: `parent[i] for each node i, separated by commas. Node 0 is the root and has -1. 1 to ${S(MAX_N)} nodes.` },
    { name: 'value', label: 'Values', hint: `One whole number from -${S(MAX_V)} to ${S(MAX_V)} per node, in the same order.` },
  ],
  limits: `1–${S(MAX_N)} nodes, values -${S(MAX_V)} to ${S(MAX_V)}. (The original allows 10,000 nodes and values up to ±100,000; small values make zero sums easy to spot.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['parent'], 'parent', { min: 1, max: MAX_N, lo: -1, hi: MAX_N - 1 });
    if (!p.ok) return p;
    const n = p.input.length;
    const v = intList(raw['value'], 'value', { min: n, max: n, lo: -MAX_V, hi: MAX_V });
    if (!v.ok) return v;
    if (p.input[0] !== -1) return err('parent', 'parent[0] must be -1: node 0 is the root.');
    for (let k = 1; k < n; k++) {
      const q = p.input[k] as number;
      if (q < 0 || q >= n) return err('parent', `parent[${S(k)}] = ${S(q)} is not a node: use 0 to ${S(n - 1)} (only node 0 has -1).`);
      if (q === k) return err('parent', `Node ${S(k)} cannot be its own parent.`);
    }
    for (let k = 1; k < n; k++) {
      let a = k;
      let hops = 0;
      while (a !== 0 && hops <= n) {
        a = p.input[a] as number;
        hops += 1;
      }
      if (a !== 0) return err('parent', `Following parents from node ${S(k)} never reaches the root: the parents form a loop.`);
    }
    return { ok: true, input: { parent: p.input, value: v.input } };
  },
  oracle({ parent, value }) {
    const kids = parent.map((_, k) => parent.flatMap((q, j) => (q === k ? [j] : [])));
    const total = (k: number): number => (value[k] as number) + (kids[k] ?? []).reduce((s, j) => s + total(j), 0);
    const kept = (k: number): number => (total(k) === 0 ? 0 : 1 + (kids[k] ?? []).reduce((s, j) => s + kept(j), 0));
    return kept(0);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Walk up from every node',
    idea: 'A node\'s value belongs to the subtree of every node on its way up to the root. So walk up from each node, adding its value to every ancestor\'s sum (itself included). Then walk up from each node again: if any node on the way has a zero sum, this node sits inside a removed subtree. Count the rest.',
    watch: ['u', 'a', 'sum', 'gone', 'left'],
    listing: `function solve({ parent, value }) {
  const n = parent.length;
  const sum = new Array(n).fill(0);
  let u = 0;
  let a = 0;
  let gone = false;
  let left = 0;
  for (u = 0; u < n; u++) {
    for (a = u; a !== -1; a = parent[a]) {
      sum[a] += value[u];
    }
  }
  for (u = 0; u < n; u++) {
    gone = false;
    for (a = u; a !== -1; a = parent[a]) {
      if (sum[a] === 0) {
        gone = true;
      }
    }
    if (!gone) {
      left++;
    }
  }
  return left;
}`,
    notes: [
      header,
      N(2, 'Counts the nodes.', 'Every array below has one entry per node.', 'parent has one entry per node, so its length is n.', 'value.length is the same number.', 'Sizing per-node tables.'),
      N(3, 'Starts every subtree sum at 0.', 'Values will be added to it from below.', 'fill(0) for all n nodes.', 'Starting at the node\'s own value works if the walk then skips the node itself.', 'Accumulating totals per node.'),
      N(4, 'Declares u, the node whose value is being spread.', 'Declared up front so the trace shows it in every step.', 'It runs over every node twice.', 'A const in the loop header would hide it between loops.', 'Loop variables declared up front.'),
      N(5, 'Declares a, the node reached while climbing.', 'Climbing from u visits u and all its ancestors.', 'It ends at -1, past the root.', 'A separate climbing helper would read more slowly.', 'Loop variables declared up front.'),
      N(6, 'Declares gone, whether the current node is removed.', 'A node is removed if any subtree containing it sums to zero.', 'Reset for every node in the second pass.', 'A removed[] array would also work.', 'A flag per candidate.'),
      N(7, 'Starts the count of kept nodes at 0.', 'This count is the answer.', 'Grows by one for each node that survives.', 'Counting removed nodes and subtracting works too.', 'Counting survivors.'),
      N(8, 'Takes each node u in turn.', 'Every value must reach every subtree that contains it.', 'u runs from 0 to n - 1.', 'Processing children before parents avoids the climb: that is the optimal method.', 'The outer loop of a brute force.'),
      N(9, 'Climbs from u up to the root, one parent at a time.', 'u lies in the subtree of exactly these nodes.', 'a starts at u and follows parent[] until it falls off at -1.', 'Storing each node\'s ancestors in advance costs O(n²) memory.', 'Walking a parent-pointer chain.'),
      N(10, 'Adds u\'s value to the subtree sum of a.', 'u is inside a\'s subtree, so its value counts there.', 'sum[a] += value[u].', 'Adding each node\'s sum once to its parent is the faster way.', 'Building subtree totals by brute force.'),
      N(13, 'Takes each node u again, to decide if it stays.', 'All subtree sums are final now.', 'u runs from 0 to n - 1.', 'Marking removed subtrees top-down from the root is the other way.', 'A second pass after totals are known.'),
      N(14, 'Assumes u stays until a zero-sum subtree above it is found.', 'Nothing has been checked for this node yet.', 'gone = false before the climb.', 'A counter of zero sums would also work.', 'Resetting per-candidate state.'),
      N(15, 'Climbs from u up to the root again.', 'u is removed if any subtree containing it sums to zero.', 'Same chain as before: u, its parent, and so on.', 'Stopping at the first zero would save a few steps.', 'Walking a parent-pointer chain.'),
      N(16, 'Checks whether the subtree of a sums to zero.', 'A zero-sum subtree is removed whole, u included.', 'Compares sum[a], already final, with 0.', 'Removed subtrees still count toward their ancestors\' sums, so no sum is changed.', 'Testing the removal rule.'),
      N(17, 'Marks u as removed.', 'It lies inside a zero-sum subtree.', 'gone = true and stays true.', 'Breaking out of the climb here would also be correct.', 'Switching on a flag.'),
      N(20, 'Checks whether u survived.', 'Only nodes outside every zero-sum subtree are counted.', 'gone is still false.', 'Counting with left += gone ? 0 : 1 is the same.', 'Counting survivors.'),
      N(21, 'Counts u as kept.', 'It is not inside any removed subtree.', 'left grows by one.', 'Collecting the kept nodes in a list also works.', 'Counting survivors.'),
      N(24, 'Returns the number of nodes left.', 'Every node has been judged.', 'left can be 0 when the whole tree sums to zero.', 'Returning the kept nodes themselves is a different question.', 'The end of a brute force.'),
    ],
    complexity: { time: 'O(n·h)', space: 'O(n)', reason: 'Each node climbs to the root twice, h steps each, where h is the height: up to O(n²) for a long chain. Only the sum array and a few counters are stored.' },
  },
  optimal: {
    name: 'Children before parents (one bottom-up pass)',
    idea: 'List each node\'s children, put the nodes in breadth-first order from the root, then go through that order backwards so every child is finished before its parent. A finished node knows its subtree sum and how many of its nodes survive; if the sum is zero, none survive. It then adds both numbers to its parent.',
    watch: ['i', 'kids', 'order', 'h', 'x', 'y', 'k', 'sum', 'count'],
    listing: `function solve({ parent, value }) {
  const n = parent.length;
  const kids = Array.from({ length: n }, () => []);
  let i = 0;
  for (i = 1; i < n; i++) {
    kids[parent[i]].push(i);
  }
  const order = [0];
  let h = 0;
  let x = 0;
  let y = 0;
  while (h < order.length) {
    x = order[h];
    h++;
    for (y of kids[x]) {
      order.push(y);
    }
  }
  const sum = value.slice();
  const count = new Array(n).fill(1);
  let k = 0;
  for (k = n - 1; k >= 0; k--) {
    x = order[k];
    if (sum[x] === 0) {
      count[x] = 0;
    }
    if (x > 0) {
      sum[parent[x]] += sum[x];
      count[parent[x]] += count[x];
    }
  }
  return count[0];
}`,
    notes: [
      header,
      N(2, 'Counts the nodes.', 'Every array below has one entry per node.', 'parent has one entry per node, so its length is n.', 'value.length is the same number.', 'Sizing per-node tables.'),
      N(3, 'Makes an empty children list for every node.', 'The parent array says who is above; walking down needs who is below.', 'Array.from builds n separate empty arrays.', 'fill([]) would share one array between all nodes.', 'Turning a parent array into child lists.'),
      N(4, 'Declares i, the node being attached to its parent.', 'Declared up front so the trace shows it.', 'Starts at 0; the loop begins at 1.', 'A let in the loop header would hide it afterwards.', 'Loop variables declared up front.'),
      N(5, 'Goes through every node except the root.', 'Each non-root node is the child of exactly one node.', 'i runs from 1 to n - 1; node 0 has parent -1.', 'Starting at 0 would try kids[-1].', 'Inverting a parent array.'),
      N(6, 'Adds i to its parent\'s children list.', 'Now the parent can find i when walking down.', 'kids[parent[i]].push(i).', 'A sorted structure is not needed; any child order works.', 'Building an adjacency list from parents.'),
      N(8, 'Starts the visiting order with the root, node 0.', 'Breadth-first order puts every parent before its children.', 'A one-element array used as a queue.', 'A recursive walk gives a post-order directly but can overflow.', 'Breadth-first search from a root.'),
      N(9, 'Sets h, the queue\'s read position, to 0.', 'Reading by position avoids shift().', 'h moves forward as nodes are taken.', 'order.shift() would also work, but it destroys the order we need later.', 'An array used as a queue with a head pointer.'),
      N(10, 'Declares x, the node being handled.', 'Declared once so the trace shows it in every step.', 'Reused by the walk and by the backward pass.', 'A const per pass would hide it.', 'Loop variables declared up front.'),
      N(11, 'Declares y, a child of x.', 'Visible to the trace throughout.', 'Reused by the children loop.', 'A const in the loop header would vanish between loops.', 'Loop variables declared up front.'),
      N(12, 'Keeps going while the queue has unread nodes.', 'Every node is reached once from the root.', 'h < order.length.', 'Checking order.length > 0 would need shift().', 'The main loop of a breadth-first search.'),
      N(13, 'Takes the next node from the queue.', 'Its children are queued next.', 'Reads the entry at position h of order.', 'shift() returns it too but empties the order.', 'Dequeuing in a breadth-first search.'),
      N(14, 'Moves the read position past x.', 'x must not be read again.', 'h grows by one, to the next waiting node.', 'Forgetting this loops forever.', 'Advancing a queue head.'),
      N(15, 'Visits each child y of x.', 'Every child must come after its parent in the order.', 'for...of over kids[x].', 'An index loop works the same.', 'Expanding a node in a tree walk.'),
      N(16, 'Queues the child.', 'It is placed after its parent, as the backward pass needs.', 'push adds y to the end of order.', 'A stack would also keep parents before children.', 'Enqueuing in a breadth-first search.'),
      N(19, 'Starts each subtree sum at the node\'s own value.', 'Children will add their totals as they finish.', 'slice() copies value so the input is not changed.', 'Writing into value directly would change the caller\'s data.', 'Accumulating totals bottom-up.'),
      N(20, 'Starts each surviving count at 1, the node itself.', 'Children will add their surviving counts.', 'fill(1) for every node.', 'Starting at 0 and adding 1 later is one more step.', 'Counting survivors bottom-up.'),
      N(21, 'Declares k, the position in the order.', 'Declared up front so the trace shows it.', 'It will run from the end of order back to 0.', 'A let in the loop header would hide it between steps.', 'Loop variables declared up front.'),
      N(22, 'Walks the order backwards.', 'Children sit after their parent in breadth-first order, so backwards each child is finished first.', 'k runs from n - 1 down to 0.', 'A recursive post-order does the same but can overflow on a long chain.', 'Bottom-up processing of a rooted tree.'),
      N(23, 'Picks the node to finish now.', 'All of its children have already reported to it.', 'Reads the entry at position k of order.', 'Sorting by depth would also put children first.', 'Post-order without recursion.'),
      N(24, 'Checks whether x\'s whole subtree sums to zero.', 'Its sum is final: every child has added its total.', 'Compares the finished sum[x] with 0.', 'Checking before the children report would use a partial sum.', 'Testing the removal rule.'),
      N(25, 'Removes x\'s whole subtree from the count.', 'A zero-sum subtree goes entirely, including descendants that survived on their own.', 'count[x] = 0 wipes its survivors.', 'Its sum is kept: the removed values still count toward the ancestors\' sums.', 'Pruning a subtree in tree DP.'),
      N(27, 'Checks that x has a parent.', 'Only the root, node 0, has nobody to report to.', 'x > 0 is true for every node except the root.', 'Testing parent[x] !== -1 is the same.', 'Guarding the top of a tree.'),
      N(28, 'Adds x\'s subtree sum to its parent\'s.', 'The parent\'s subtree contains all of x\'s.', 'sum[parent[x]] += sum[x].', 'Recomputing the parent\'s sum from scratch is the brute force.', 'Summing up a tree bottom-up.'),
      N(29, 'Adds x\'s surviving nodes to its parent\'s count.', 'Survivors of x\'s subtree are survivors of the parent\'s, unless the parent\'s sum is zero too.', 'count[parent[x]] += count[x].', 'Counting removed nodes instead and subtracting from n also works.', 'Combining children\'s answers in tree DP.'),
      N(32, 'Returns how many nodes survive in the root\'s subtree, the whole tree.', 'The root was finished last.', 'count[0] is 0 when the whole tree sums to zero.', 'Summing a kept[] array would need another pass.', 'Reading the answer at the root of a tree DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building child lists, the breadth-first order and the backward pass each touch every node once. kids, order, sum and count take O(n).' },
  },
  teaching: {
    statement: 'A tree of n nodes is given by a parent array (node 0 is the root, with parent -1) and a value on every node. Remove every subtree whose values add up to zero, where a node\'s subtree is the node and everything below it. Return how many nodes are left.',
    inputFormat: 'parent: n whole numbers, parent[0] = -1 and parent[i] the node directly above node i. value: n whole numbers (negative allowed), value[i] on node i.',
    outputFormat: 'One whole number: the number of nodes that are not inside any zero-sum subtree (0 if the whole tree sums to zero).',
    intuition: 'A subtree\'s sum is its own value plus its children\'s subtree sums, and a subtree\'s survivors are its children\'s survivors plus itself, unless its sum is zero. Finishing children before parents gives both numbers in one pass.',
    bruteForce: 'Climb from every node to the root, adding its value to each ancestor\'s sum; climb again to see if any ancestor\'s sum is zero: O(n·h), O(n²) on a chain.',
    optimal: 'Build child lists, get a breadth-first order, then pass sums and survivor counts upward in reverse order: O(n) time and memory.',
    edgeCases: ['A single node with value 0: the whole tree is removed, answer 0.', 'A single node with a non-zero value: answer 1.', 'Negative values can cancel positive ones higher up.', 'A subtree with sum zero is removed even if a smaller subtree inside it does not sum to zero.', 'A zero-sum subtree still counts toward its ancestors\' sums.'],
    mistakes: ['Subtracting a removed subtree\'s values from its ancestors\' sums (removal does not change the sums).', 'Removing only the node whose subtree sums to zero, not everything below it.', 'Assuming parent[i] < i, so a forward loop over the indices would process children first.'],
    hints: ['How can you get a node\'s subtree sum from its children\'s subtree sums?', 'If a subtree is removed, what happens to the survivors counted inside it?'],
    interview: 'Ask whether removed values still count toward ancestors (they do: the sums are of the original tree). Then do a post-order pass that returns (sum, kept) per node, done with an explicit order to avoid deep recursion.',
  },
  examples: [
    { name: 'A branch cancels out', raw: { parent: '-1, 0, 0, 1, 1, 2', value: '5, 3, 2, -4, 1, -1' }, why: 'Node 1\'s subtree is 3 - 4 + 1 = 0, so nodes 1, 3 and 4 go even though 3 and 4 do not sum to zero alone; 0, 2 and 5 stay.' },
    { name: 'Single zero node', raw: { parent: '-1', value: '0' }, why: 'The smallest tree, and it sums to zero, so nothing is left.' },
    { name: 'Whole tree sums to zero', raw: { parent: '-1, 0, 1', value: '2, -5, 3' }, why: 'Only the root\'s subtree sums to zero, but that removes everything: answer 0.' },
    { name: 'Parents listed after their children', raw: { parent: '-1, 3, 3, 0, 0', value: '4, 6, -2, 1, 0' }, why: 'Node 3 is the parent of 1 and 2 but has a larger number; the zero leaf 4 is removed alone. Nothing else sums to zero.' },
    { name: 'Single non-zero node', raw: { parent: '-1', value: '-7' }, why: 'A lone node with a non-zero value survives: answer 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const label = Array.from({ length: n }, (_, k) => k);
    for (let k = n - 1; k > 1; k--) {
      const j = randInt(rand, 1, k);
      [label[k], label[j]] = [label[j] as number, label[k] as number];
    }
    const parent = new Array<number>(n).fill(-1);
    for (let k = 1; k < n; k++) parent[label[k] as number] = label[randInt(rand, 0, k - 1)] as number;
    const span = rand() < 0.5 ? 2 : MAX_V;
    const value = Array.from({ length: n }, () => randInt(rand, -span, span));
    return { parent: parent.join(', '), value: value.join(', ') };
  },
});
