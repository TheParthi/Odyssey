import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly edges: Array<[number, number]>;
}

const MAX_N = 7;
const MAX_W = 9;

const header = solveNote(
  'returns the largest total weight of tree edges that can be chosen so that no two chosen edges share a node (choosing none scores 0)',
  'edges (edges[i] = [parent of i, weight of the edge from that parent to i]; edges[0] = [-1, -1] for the root)',
  'A plain function over the edge array; no node objects are needed.',
  'Pairing up neighbours in a hierarchy so nobody is in two pairs: mentor–mentee matching, pairing adjacent tasks for a bonus.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.edges.length;
  const edges = input.edges.flatMap(([p, w], k) => (k > 0 ? [{ u: p, v: k, w }] : []));
  const mask = num(v['mask']);
  const used = Array.isArray(v['used']) ? (v['used'] as unknown[]) : [];
  const chosen =
    mask === null
      ? []
      : edges.filter((ed) => ((mask >> (ed.v - 1)) & 1) === 1).map((ed) => [ed.u, ed.v] as const);
  const best = Array.isArray(v['best']) ? (v['best'] as unknown[]) : null;
  const free = Array.isArray(v['free']) ? (v['free'] as unknown[]) : null;
  const facts: string[] = [];
  if (typeof v['best'] === 'number') facts.push(`best = ${S(v['best'])}`);
  if (typeof v['sum'] === 'number') facts.push(`sum = ${S(v['sum'])}`);
  if (typeof v['ok'] === 'boolean') facts.push(`no shared node so far = ${v['ok'] ? 'yes' : 'no'}`);
  if (free !== null) facts.push(`free (node left unmatched): ${free.map((f, k) => `${S(k)}:${S(f)}`).join(' ')}`);
  if (typeof v['gain'] === 'number') facts.push(`gain = ${S(v['gain'])}`);
  const e = num(v['e']);
  const c = num(v['c']);
  const x = num(v['x']);
  const look = e !== null && e > 0 && e < n ? e : c !== null && c > 0 && c < n ? c : null;
  return {
    kind: 'graph',
    n,
    edges,
    directed: true,
    current: x ?? look,
    settled: used.flatMap((u, k) => (u === true ? [k] : [])),
    frontier: facts,
    frontierLabel: best === null ? 'arrows run parent → child, labelled with the edge weight' : 'numbers on nodes: best score inside that node\'s subtree',
    dist: Array.from({ length: n }, (_, k) => (best === null ? null : num(best[k]))),
    edge: look === null ? null : [input.edges[look]?.[0] ?? 0, look],
    treeEdges: chosen,
  };
}

export const chooseEdgesToMaximizeScoreInATree = problem<In, number>({
  id: 'choose-edges-to-maximize-score-in-a-tree',
  title: 'Choose Edges to Maximize Score in a Tree',
  source: restCredit(591, 'Choose Edges to Maximize Score in a Tree', [
    tufPage('choose-edges-to-maximize-score-in-a-tree', 'Choose Edges to Maximize Score in a Tree'),
    doocs(2378, 'Choose Edges to Maximize Score in a Tree'),
    leetcode('choose-edges-to-maximize-score-in-a-tree', 2378, 'Choose Edges to Maximize Score in a Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0591'],
  fields: [
    { name: 'edges', label: 'Edges (parent weight per node)', hint: `One line per node i, in order: "parent weight". Line 0 is "-1 -1" (the root). Weights -${S(MAX_W)} to ${S(MAX_W)}. 1 to ${S(MAX_N)} nodes.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} nodes, weights -${S(MAX_W)} to ${S(MAX_W)}. (The original allows 100,000 nodes and weights up to ±1,000,000; seven nodes keep the try-every-subset brute force at 64 subsets.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['edges'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('edges', 'Enter one line per node, "parent weight", starting with "-1 -1" for the root.');
    if (lines.length > MAX_N) return err('edges', `${S(lines.length)} nodes is over the limit of ${S(MAX_N)}.`);
    const n = lines.length;
    const out: Array<[number, number]> = [];
    for (const [i, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => /^-?\d+$/.test(p))) return err('edges', `Line ${S(i + 1)} ("${line}") should be two whole numbers: "parent weight".`);
      const [p, w] = parts.map(Number) as [number, number];
      if (i === 0) {
        if (p !== -1 || w !== -1) return err('edges', 'The first line is node 0, the root: it must be "-1 -1".');
      } else {
        if (p < 0 || p >= n) return err('edges', `Line ${S(i + 1)}: the parent of node ${S(i)} must be a node from 0 to ${S(n - 1)}.`);
        if (p === i) return err('edges', `Line ${S(i + 1)}: node ${S(i)} cannot be its own parent.`);
        if (w < -MAX_W || w > MAX_W) return err('edges', `Line ${S(i + 1)}: weight ${S(w)} is outside -${S(MAX_W)} to ${S(MAX_W)}.`);
      }
      out.push([p, w]);
    }
    for (let k = 1; k < n; k++) {
      let a = k;
      let hops = 0;
      while (a !== 0 && hops <= n) {
        a = (out[a] as [number, number])[0];
        hops += 1;
      }
      if (a !== 0) return err('edges', `Following parents from node ${S(k)} never reaches the root: the parents form a loop.`);
    }
    return { ok: true, input: { edges: out } };
  },
  oracle({ edges }) {
    const n = edges.length;
    const taken = new Set<number>();
    const search = (k: number): number => {
      if (k >= n) return 0;
      const skip = search(k + 1);
      const p = (edges[k] as [number, number])[0];
      if (taken.has(k) || taken.has(p)) return skip;
      taken.add(k);
      taken.add(p);
      const take = (edges[k] as [number, number])[1] + search(k + 1);
      taken.delete(k);
      taken.delete(p);
      return Math.max(skip, take);
    };
    return search(1);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every set of edges',
    idea: 'A tree with n nodes has n - 1 edges, so there are 2^(n - 1) sets of edges. Write each set as a bit mask, check that no node is touched by two chosen edges, and keep the best total among the valid sets. The empty set (score 0) is always valid.',
    watch: ['mask', 'e', 'used', 'ok', 'sum', 'best'],
    listing: `function solve({ edges }) {
  const n = edges.length;
  let best = 0;
  let mask = 0;
  let e = 0;
  let ok = true;
  let sum = 0;
  let used = [];
  for (mask = 0; mask < 2 ** (n - 1); mask++) {
    used = new Array(n).fill(false);
    ok = true;
    sum = 0;
    for (e = 1; e < n && ok; e++) {
      if (((mask >> (e - 1)) & 1) === 1) {
        if (used[e] || used[edges[e][0]]) {
          ok = false;
        }
        used[e] = true;
        used[edges[e][0]] = true;
        sum += edges[e][1];
      }
    }
    if (ok && sum > best) {
      best = sum;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Counts the nodes: one line per node.', 'The number of edges, n - 1, fixes how many sets there are.', 'edges has one entry per node, the root included.', 'Counting the non-root entries gives n - 1 directly.', 'Sizing a subset search.'),
      N(3, 'Starts the best score at 0.', 'Choosing no edge is allowed and scores 0, so the answer is never below 0.', 'Any valid set with a larger total replaces it.', 'Starting at -Infinity would wrongly allow a negative answer.', 'A running maximum with a safe floor.'),
      N(4, 'Declares mask, the set of edges being tried.', 'Bit e - 1 of mask says whether edge e (parent of e → e) is chosen.', 'Declared up front so the trace shows it.', 'A list of chosen edges per set is clearer but slower to step through.', 'Bit masks as subsets.'),
      N(5, 'Declares e, the edge being checked.', 'Edge e joins node e to its parent.', 'Declared up front so the trace shows it.', 'A let in the loop header would hide it between sets.', 'Loop variables declared up front.'),
      N(6, 'Declares ok, whether the set shares no node so far.', 'One shared node makes the whole set invalid.', 'Reset for every set.', 'Counting conflicts would also work; a flag is enough.', 'A validity flag per candidate.'),
      N(7, 'Declares sum, the total weight of the set.', 'A valid set scores its total.', 'Reset for every set.', 'Adding up after the check needs a second loop.', 'Scoring a candidate.'),
      N(8, 'Declares used, which nodes the chosen edges touch.', 'Two chosen edges conflict exactly when they touch the same node.', 'Rebuilt for every set.', 'A bit mask of nodes would be smaller, but harder to read.', 'Marking resources taken.'),
      N(9, 'Tries every set of edges, as numbers 0 to 2^(n - 1) - 1.', 'Every combination of chosen edges is one of these numbers.', 'mask counts up; its bits name the chosen edges.', 'Recursion choosing or skipping each edge visits the same sets.', 'Enumerating all subsets.'),
      N(10, 'Marks every node as untouched.', 'This set starts with no edges placed.', 'A fresh array of false values.', 'Reusing the old array would carry marks from the last set.', 'Resetting per-candidate state.'),
      N(11, 'Assumes the set is valid until a conflict appears.', 'Nothing has been placed yet.', 'ok = true before any edge is placed.', 'A conflict counter would also work.', 'Resetting per-candidate state.'),
      N(12, 'Starts this set\'s total at 0.', 'The previous set\'s total must not leak in.', 'sum = 0 before any edge is added.', 'Keeping a total per mask in an array uses memory for nothing.', 'Resetting per-candidate state.'),
      N(13, 'Goes through edges 1 to n - 1, stopping early once the set is invalid.', 'Each chosen edge must be checked against the nodes already touched.', 'e runs from 1 while ok is still true.', 'Checking every pair of chosen edges is slower.', 'Scanning a subset with early exit.'),
      N(14, 'Checks whether edge e is in this set.', 'Only chosen edges touch nodes and add weight.', 'Bit e - 1 of mask, isolated with a shift and & 1.', 'mask & (1 << (e - 1)) tests the same bit.', 'Testing a bit of a mask.'),
      N(15, 'Checks whether node e or its parent is already touched.', 'If so, two chosen edges share a node, which is not allowed.', 'Looks up both ends of the edge in used.', 'Comparing with every earlier chosen edge is the slow way.', 'Detecting a conflict.'),
      N(16, 'Marks the set as invalid.', 'Two chosen edges meet at a node.', 'ok = false ends the edge loop.', 'Throwing the set away right here would need a labelled continue.', 'Switching off a flag on the first failure.'),
      N(18, 'Marks node e as touched.', 'No other chosen edge may use it now.', 'used[e] = true for the child end.', 'Marking the edge instead would not catch shared nodes.', 'Taking a resource.'),
      N(19, 'Marks the parent of e as touched.', 'The parent end of the edge is used too.', 'used[parent of e] = true.', 'Forgetting it would allow two children\'s edges to share the parent.', 'Taking a resource.'),
      N(20, 'Adds the edge\'s weight to the total.', 'A valid set scores the sum of its weights.', 'sum += the weight of edge e.', 'Adding only positive weights is a shortcut the brute force does not need.', 'Scoring a candidate.'),
      N(23, 'Checks that the set is valid and beats the best.', 'Only sets with no shared node count, and only a larger total helps.', 'Both conditions must hold.', 'Math.max inside if (ok) does the same.', 'Updating a running maximum under a condition.'),
      N(24, 'Records this set\'s total as the best.', 'It is the best valid set seen so far.', 'best = sum, replacing the old value.', 'Also saving mask would let us show which edges.', 'Updating a running maximum.'),
      N(27, 'Returns the best total.', 'Every set has been tried.', 'best is 0 when every useful set is invalid or negative.', 'Returning the chosen edges is a small extension.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'There are 2^(n - 1) edge sets and each is checked in O(n). Only the used array and a few numbers are stored.' },
  },
  optimal: {
    name: 'Tree DP: best with the node free, best overall',
    idea: 'For each node keep two numbers about its subtree: free, the best score when the node itself is not used by an edge to a child, and best, the best score overall. free is the sum of the children\'s best. best is free, or free improved by taking one child edge: swap that child\'s best for its free value and add the edge weight. Children are finished before parents by walking a breadth-first order backwards.',
    watch: ['i', 'kids', 'order', 'h', 'x', 'c', 'k', 'free', 'best', 'gain'],
    listing: `function solve({ edges }) {
  const n = edges.length;
  const kids = Array.from({ length: n }, () => []);
  let i = 0;
  for (i = 1; i < n; i++) {
    kids[edges[i][0]].push(i);
  }
  const order = [0];
  let h = 0;
  let x = 0;
  let c = 0;
  while (h < order.length) {
    x = order[h];
    h++;
    for (c of kids[x]) {
      order.push(c);
    }
  }
  const free = new Array(n).fill(0);
  const best = new Array(n).fill(0);
  let k = 0;
  let gain = 0;
  for (k = n - 1; k >= 0; k--) {
    x = order[k];
    for (c of kids[x]) {
      free[x] += best[c];
    }
    best[x] = free[x];
    for (c of kids[x]) {
      gain = free[x] - best[c] + free[c] + edges[c][1];
      if (gain > best[x]) {
        best[x] = gain;
      }
    }
  }
  return best[0];
}`,
    notes: [
      header,
      N(2, 'Counts the nodes: one entry per node.', 'Every table below has one slot per node.', 'edges includes the root\'s [-1, -1] entry.', 'Counting non-root entries gives the number of edges instead.', 'Sizing per-node tables.'),
      N(3, 'Makes an empty children list for every node.', 'The input says who is above each node; the DP needs who is below.', 'Array.from builds n separate empty arrays.', 'fill([]) would share one array between all nodes.', 'Turning a parent array into child lists.'),
      N(4, 'Declares i, the node being attached to its parent.', 'Declared up front so the trace shows it.', 'The loop starts it at 1, skipping the root.', 'A let in the loop header would hide it afterwards.', 'Loop variables declared up front.'),
      N(5, 'Goes through every node except the root.', 'Every non-root node hangs below exactly one parent.', 'i runs from 1 to n - 1.', 'Starting at 0 would try the root\'s parent -1.', 'Inverting a parent array.'),
      N(6, 'Adds i to its parent\'s children.', 'The parent will combine i\'s results later.', 'kids[edges[i][0]].push(i).', 'Storing the weight here too is possible; it is read from edges instead.', 'Building child lists.'),
      N(8, 'Starts the breadth-first order with the root.', 'Read backwards, it finishes children before parents.', 'A one-element array used as a queue.', 'Recursion gives post-order directly but can overflow on a long chain.', 'Breadth-first search from a root.'),
      N(9, 'Sets h, the queue\'s read position, to 0.', 'Reading by position keeps the order intact for later.', 'h moves forward as nodes are taken.', 'shift() would destroy the order we need.', 'An array used as a queue with a head pointer.'),
      N(10, 'Declares x, the node being handled.', 'Declared up front so the trace shows it.', 'Reused by the walk and by the DP pass.', 'A const per pass would hide it.', 'Loop variables declared up front.'),
      N(11, 'Declares c, a child of x.', 'Visible to the trace throughout.', 'Reused by every children loop.', 'A const in the loop header would vanish between loops.', 'Loop variables declared up front.'),
      N(12, 'Keeps going while the queue has unread nodes.', 'Every node must appear in the order.', 'h < order.length.', 'Checking order.length > 0 would need shift().', 'The main loop of a breadth-first search.'),
      N(13, 'Takes the next node from the queue.', 'Its children are queued next.', 'Reads the entry at position h of order.', 'shift() returns it too but empties the order.', 'Dequeuing in a breadth-first search.'),
      N(14, 'Moves the read position past x.', 'x must not be read again.', 'h grows by one, to the next waiting node.', 'Forgetting this loops forever.', 'Advancing a queue head.'),
      N(15, 'Visits each child c of x.', 'Every child must come after its parent in the order.', 'for...of over kids[x].', 'An index loop works the same.', 'Expanding a node in a tree walk.'),
      N(16, 'Queues the child.', 'It lands after its parent, as the backward pass needs.', 'push adds c to the end of order.', 'A stack would also keep parents before children.', 'Enqueuing in a breadth-first search.'),
      N(19, 'Starts free at 0 for every node.', 'free[x] = best score in x\'s subtree with no chosen edge from x down to a child.', 'Children add their best values to it.', 'A two-column table dp[x][0] is the same thing.', 'Tree DP with a state per node.'),
      N(20, 'Starts best at 0 for every node.', 'best[x] = best score anywhere in x\'s subtree; 0 is always reachable by choosing nothing.', 'Raised as better options are found.', 'Starting at -Infinity would allow negative answers, which choosing nothing beats.', 'Tree DP with a state per node.'),
      N(21, 'Declares k, the position in the order.', 'Declared up front so the trace shows it.', 'It will run from the end of order back to 0.', 'A let in the loop header would hide it.', 'Loop variables declared up front.'),
      N(22, 'Declares gain, the score when x takes the edge to one child.', 'Each child edge is one candidate for x\'s single matched edge.', 'Recomputed for every child.', 'Computing it inline in the comparison is harder to read.', 'Naming an intermediate value.'),
      N(23, 'Walks the order backwards.', 'Children sit after their parents, so backwards each child is finished first.', 'k runs from n - 1 down to 0.', 'Recursion does the same but can overflow on a long chain.', 'Bottom-up processing of a rooted tree.'),
      N(24, 'Picks the node to finish now.', 'All its children already have their free and best values.', 'Reads the entry at position k of order.', 'Sorting by depth would also put children first.', 'Post-order without recursion.'),
      N(25, 'Visits each child to build free[x].', 'If x takes no child edge, every child subtree can do its best independently.', 'for...of over kids[x].', 'A reduce over the children does the same.', 'Combining independent subproblems.'),
      N(26, 'Adds the child\'s best to free[x].', 'With x unused, the child is free to use its own edge downward.', 'free[x] += best[c].', 'Adding free[c] would forbid the child\'s own edge for no reason.', 'Summing children\'s answers.'),
      N(28, 'Starts best[x] at free[x], taking no edge from x.', 'Not using x is always allowed.', 'best[x] = free[x].', 'Comparing with 0 is unnecessary: free[x] is never below 0.', 'The "skip" option of a DP.'),
      N(29, 'Tries each child edge as x\'s one chosen edge.', 'x can be in at most one chosen edge, so at most one child edge is taken.', 'for...of over kids[x] again.', 'Trying pairs of child edges is pointless: they would share x.', 'The "take one" option of a DP.'),
      N(30, 'Scores taking the edge x–c.', 'c is then used, so its subtree drops from best[c] to free[c]; the edge weight is added.', 'free[x] - best[c] + free[c] + weight of edge c.', 'Recomputing the sum of the other children each time costs O(children²).', 'Swapping one term of a sum.'),
      N(31, 'Checks whether taking this edge beats the best so far.', 'Only an improvement is kept; a negative weight never helps.', 'Compares gain with the current best[x].', 'Math.max does the same in one line.', 'Keeping the best option.'),
      N(32, 'Records the better score for x\'s subtree.', 'Taking edge x–c is the best choice found for x so far.', 'best[x] = gain, replacing the old value.', 'Remembering c too would let us list the chosen edges.', 'Updating a running maximum.'),
      N(36, 'Returns the best score for the whole tree.', 'The root\'s subtree is the whole tree.', 'best[0], at least 0.', 'free[0] could be smaller when the root\'s edge helps.', 'Reading the answer at the root of a tree DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node is queued once and every child is looked at twice in the backward pass. kids, order, free and best take O(n).' },
  },
  teaching: {
    statement: 'A tree has n nodes, node 0 the root. For every other node i you are given its parent and the weight of the edge between them (weights may be negative). Choose some edges so that no two chosen edges share a node, and make the total weight as large as possible. Choosing no edges is allowed and scores 0.',
    inputFormat: 'edges: n lines "parent weight", line i for node i. Line 0 is "-1 -1" (the root has no parent and no edge).',
    outputFormat: 'One whole number: the largest total weight of a set of edges in which no two edges share a node (0 or more).',
    intuition: 'This is a maximum-weight matching on a tree. Each node is in at most one chosen edge. For a node, either it takes no edge to a child (children do their best freely), or it takes exactly one child edge, which forces that child to stay free.',
    bruteForce: 'Try all 2^(n - 1) sets of edges, check each for a shared node, keep the best valid total: O(2^n · n).',
    optimal: 'Bottom-up tree DP with two values per node, free and best, filled children first: O(n) time and memory.',
    edgeCases: ['A single node: no edges, answer 0.', 'All weights negative: choose nothing, answer 0.', 'A node listed before its parent (the parent has a larger number).', 'A star (one centre, many leaves): only one edge can be chosen.'],
    mistakes: ['Letting a node take two child edges, which share that node.', 'Forgetting that taking edge x–c forbids c\'s own edge to its child (use free[c], not best[c]).', 'Starting with a negative answer instead of 0 when all weights are negative.'],
    hints: ['If a node does not use any edge to a child, how do its children\'s best scores combine?', 'If it does use the edge to child c, what changes for c?'],
    interview: 'Recognise it as maximum-weight matching on a tree and confirm that choosing nothing is allowed. Define the two DP states clearly, show the O(1)-per-child swap trick, and mention an explicit order to avoid deep recursion at 100,000 nodes.',
  },
  examples: [
    { name: 'Two edges beat the heaviest pair at the root', raw: { edges: '-1 -1\n0 5\n0 6\n1 4\n1 -3\n2 2' }, why: 'The root can take only one of its edges; taking 0–2 (6) and 1–3 (4) gives 10, more than 0–1 (5) plus 2–5 (2).' },
    { name: 'Single node', raw: { edges: '-1 -1' }, why: 'No edges at all, so the answer is 0.' },
    { name: 'All weights negative', raw: { edges: '-1 -1\n0 -4\n1 -2' }, why: 'Every edge lowers the score, so choosing none (0) is best.' },
    { name: 'Parent listed after its children', raw: { edges: '-1 -1\n2 3\n0 8\n2 7\n2 -1' }, why: 'Node 2 is the parent of 1, 3 and 4 but comes later in the list; only one edge at node 2 can be chosen, and 0–2 (8) wins.' },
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
    const lines = parent.map((p, k) => (k === 0 ? '-1 -1' : `${S(p)} ${S(randInt(rand, -MAX_W, MAX_W))}`));
    return { edges: lines.join('\n') };
  },
});
