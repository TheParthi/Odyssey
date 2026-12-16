import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number[];
  readonly p: number[];
}

const MAX_N = 7;
const MAX_A = 5;

const header = solveNote(
  'returns the largest value the root can reach with the subtree operation',
  'a (the value of each node; node 0 is the root) and p (p[i] is the parent of node i + 1)',
  'A plain function over two arrays; nothing here needs a class.',
  'Pulling resources up a hierarchy where a manager can take one unit only by charging every person below them one unit.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The rooted tree, each node labelled with need (brute) or best (optimal). */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.a.length;
  const label = Array.isArray(v['need']) ? (v['need'] as unknown[]) : Array.isArray(v['best']) ? (v['best'] as unknown[]) : input.a;
  const u = num(v['u']);
  const q = num(v['q']);
  const edges = input.p.map((par, i) => ({ u: par, v: i + 1, w: input.a[i + 1] ?? 0 }));
  return {
    kind: 'graph',
    n,
    edges,
    directed: true,
    current: u,
    settled: u === null ? [] : Array.from({ length: n }, (_, k) => k).filter((k) => (Array.isArray(v['best']) ? k > u : k > 0 && k < u)),
    frontier: [`a = [${input.a.join(', ')}]`, `x = ${S(v['x'] ?? '-')}`],
    frontierLabel: Array.isArray(v['need']) ? 'labels: least value each node must keep' : 'labels: most each subtree can hand up',
    dist: Array.from({ length: n }, (_, k) => {
      const t = label[k];
      return typeof t === 'number' && t >= 0 ? t : null;
    }),
    edge: u !== null && q !== null ? [q, u] : null,
    treeEdges: input.p.map((par, i) => [par, i + 1] as const),
  };
}

export const maximizeTheRoot = problem<In, number>({
  id: 'maximize-the-root',
  title: 'Maximize the Root',
  source: restCredit(1282, 'Maximize the Root', [
    tufPage('maximize-the-root-', 'Maximize the Root'),
    page('Codeforces 1997D (a similar problem with the same operation)', 'https://codeforces.com/problemset/problem/1997/D', 'related'),
  ]),
  family: 'tree',
  catalogueIds: ['t1282'],
  fields: [
    { name: 'a', label: 'Values a', hint: `2 to ${S(MAX_N)} whole numbers from 0 to ${S(MAX_A)}; a[0] is the root.` },
    { name: 'p', label: 'Parents p', hint: 'n - 1 whole numbers: p[i] is the parent of node i + 1 and must be between 0 and i (a parent always has a smaller number).' },
  ],
  limits: `2–${S(MAX_N)} nodes numbered from 0 (node 0 is the root), values 0–${S(MAX_A)}, and each parent numbered below its child. (The original numbers nodes from 1 and allows 200,000 nodes with values up to 10^9; tiny values keep the independent exhaustive check fast.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['a'], 'a', { min: 2, max: MAX_N, lo: 0, hi: MAX_A });
    if (!a.ok) return a;
    const n = a.input.length;
    const p = intList(raw['p'], 'p', { min: n - 1, max: n - 1, lo: 0, hi: n - 2 });
    if (!p.ok) return p;
    for (const [i, par] of p.input.entries()) {
      if (par > i) return err('p', `p[${S(i)}] = ${S(par)}: the parent of node ${S(i + 1)} must be a node numbered from 0 to ${S(i)}.`);
    }
    return { ok: true, input: { a: a.input, p: p.input } };
  },
  oracle({ a, p }) {
    const n = a.length;
    const internal: boolean[] = Array.from({ length: n }, (): boolean => false);
    for (const par of p) internal[par] = true;
    const c: number[] = Array.from({ length: n }, (): number => 0);
    const above = (u: number): number => {
      let s = 0;
      let w = u;
      while (w !== 0) {
        w = p[w - 1] ?? 0;
        s += c[w] ?? 0;
      }
      return s;
    };
    let best = -1;
    const tryNode = (u: number): void => {
      if (u === n) {
        best = Math.max(best, (a[0] ?? 0) + (c[0] ?? 0));
        return;
      }
      const limit = internal[u] ? MAX_A : 0;
      for (let t = 0; t <= limit; t++) {
        c[u] = t;
        if (above(u) + t <= MAX_A && (u === 0 || (a[u] ?? 0) + t - above(u) >= 0)) tryNode(u + 1);
      }
      c[u] = 0;
    };
    tryNode(0);
    return best;
  },
  format: (o) => S(o),
  pic: treePic,
  brute: {
    name: 'Raise the root one step at a time',
    idea: 'To give the root t extra, every other node must keep at least t. Walking down from the root, a node that holds less than it must keep has to run the operation itself to make up the gap, which raises what its children must keep by that gap. A leaf cannot run it, so a leaf below its requirement means t is impossible. Try t = 1, 2, … until it fails. O(n · answer).',
    watch: ['n', 'leaf', 'i', 'x', 't', 'need', 'ok', 'u', 'q'],
    listing: `function solve({ a, p }) {
  const n = a.length;
  const leaf = Array(n).fill(true);
  for (let i = 1; i < n; i++) {
    leaf[p[i - 1]] = false;
  }
  let x = 0;
  while (true) {
    const t = x + 1;
    const need = Array(n).fill(0);
    let ok = true;
    for (let u = 1; u < n; u++) {
      const q = p[u - 1];
      need[u] = q === 0 ? t : need[q] + Math.max(0, need[q] - a[q]);
      if (leaf[u] && a[u] < need[u]) ok = false;
    }
    if (!ok) break;
    x = t;
  }
  return a[0] + x;
}`,
    notes: [
      header,
      N(2, 'Reads n, the number of nodes.', 'Every loop below runs over the nodes.', 'a has one value per node.', 'Passing n separately would allow it to disagree with a.', 'Reading a size from the data itself.'),
      N(3, 'Marks every node as a leaf to begin with.', 'Only leaves can never run the operation, so they decide whether a target fails.', 'Array(n).fill(true); nodes with a child are cleared next.', 'Building full child lists would also tell leaves apart, with more memory.', 'Finding the leaves of a parent-array tree.'),
      N(4, 'Visits every node i except the root.', 'Each such node names its parent.', 'i runs from 1 to n - 1; its parent is p[i - 1].', 'Looping over p directly gives the same pairs.', 'Reading a parent array.'),
      N(5, 'Clears the leaf mark of the parent of i.', 'A node with at least one child is not a leaf.', 'Assigning false; doing it twice is harmless.', 'Counting children would give more detail than needed.', 'Telling internal nodes from leaves.'),
      N(7, 'Starts x, the extra the root has surely gained, at 0.', 'Gaining nothing is always possible.', 'x only grows after a target passes the check.', 'Starting from an upper bound and going down works too but needs that bound.', 'Linear search over the answer.'),
      N(8, 'Repeats until some target fails.', 'Each pass tests one more unit for the root.', 'The loop is left only by the break below.', 'A for loop up to a known bound would make the end explicit.', 'Searching upward for the first failing value.'),
      N(9, 'Sets t, the target to test: one more than x.', 'If the root can gain t, it can also gain everything below t.', 'Computed as x + 1 from the last success.', 'Jumping by larger steps would need binary search to recover.', 'Probing the next candidate answer.'),
      N(10, 'Creates need, the least value each node must keep.', 'Every node below the root loses one each time the root runs the operation.', 'A fresh array of zeros; entries are filled top-down.', 'Recomputing need only for changed nodes is possible but fiddly.', 'Requirements pushed down a tree.'),
      N(11, 'Starts ok as true for this target.', 'Any leaf below its requirement will turn it false.', 'A boolean flag, true until a leaf fails.', 'Breaking out of the inner loop at once would save a few steps.', 'Collecting a pass/fail result.'),
      N(12, 'Visits the nodes u = 1 .. n - 1 in number order.', 'Parents always have smaller numbers, so a parent\'s need is ready first.', 'u counts up from 1 to n - 1.', 'A BFS from the root gives the same top-down order for any numbering.', 'Top-down processing of a parent-array tree.'),
      N(13, 'Reads q, the parent of u.', 'What u must keep depends on what q must keep.', 'p[u - 1] because p starts at node 1.', 'Shifting p by one at the start would remove the - 1.', 'Looking up a parent.'),
      N(14, 'Sets what u must keep: t under the root, else q\'s need plus q\'s shortfall.', 'If q holds less than its need it runs the operation for the gap, and each run takes one more from u.', 'need[q] + max(0, need[q] - a[q]).', 'A node with enough already runs nothing, so its children only keep the same amount.', 'Propagating a requirement downwards.'),
      N(15, 'Fails the target when a leaf holds less than it must keep.', 'A leaf cannot run the operation to top itself up.', 'Sets ok to false; the loop simply carries on.', 'Internal nodes never fail here: they can always make up the gap themselves.', 'Checking the only nodes that cannot adapt.'),
      N(17, 'Stops at the first target that fails.', 'Larger targets need even more, so they fail too.', 'break leaves the while loop with x unchanged.', 'Continuing would only waste passes.', 'Ending an upward linear search.'),
      N(18, 'Accepts t: the root can surely gain this much.', 'The check passed for t.', 'x = t, ready for the next probe.', 'Remembering the last passing value in a separate variable is equivalent.', 'Advancing a linear search.'),
      N(20, 'Returns the root\'s value plus the extra it can gain.', 'The root runs the operation x times, each adding one.', 'a[0] + x, the final value of the root.', 'Returning x alone would answer a different question.', 'The end of the search.'),
    ],
    complexity: { time: 'O(n·A)', space: 'O(n)', reason: 'Each of up to A tried targets (A the answer, at most the smallest leaf value + 1) walks all n nodes once; need has one entry per node.' },
  },
  optimal: {
    name: 'Bottom-up: the most each subtree can hand up',
    idea: 'Let f(v) be the largest amount every node in v\'s subtree can keep, i.e. what v can pass up. A leaf gives its own value. For an internal node with m = the smallest f of its children: if a[v] ≥ m it just gives m; otherwise it runs the operation some times, raising itself and lowering the children, and the best balance is ⌊(a[v] + m) / 2⌋. So f(v) = min(m, ⌊(a[v] + m) / 2⌋), and the root gains the smallest f of its children. One pass from the highest number down: O(n).',
    watch: ['n', 'best', 'u', 'f', 'q'],
    listing: `function solve({ a, p }) {
  const n = a.length;
  const best = Array(n).fill(-1);
  for (let u = n - 1; u >= 1; u--) {
    let f = a[u];
    if (best[u] !== -1) {
      f = Math.min(best[u], Math.floor((a[u] + best[u]) / 2));
    }
    const q = p[u - 1];
    if (best[q] === -1 || f < best[q]) best[q] = f;
  }
  return a[0] + best[0];
}`,
    notes: [
      header,
      N(2, 'Reads n, the number of nodes.', 'The loop below runs over the nodes.', 'a has one value per node.', 'Passing n separately would allow it to disagree with a.', 'Reading a size from the data itself.'),
      N(3, 'Creates best: for each node, the smallest f among its children so far (-1 = none yet).', 'A node can only hand up as much as its weakest child subtree allows.', 'Array(n).fill(-1); values are never negative, so -1 is a safe "empty".', 'Infinity would also work as empty but prints badly.', 'Folding child results into a parent.'),
      N(4, 'Visits nodes from the highest number down to 1.', 'A child always has a larger number than its parent, so children finish first.', 'u counts down from n - 1 to 1.', 'A recursive post-order does the same without relying on the numbering.', 'Bottom-up order of a parent-array tree.'),
      N(5, 'Starts f, what u can hand up, at its own value.', 'For a leaf that is the whole answer.', 'let, because an internal node overwrites it next.', 'A separate leaf test would say the same thing.', 'The base case of a tree DP.'),
      N(6, 'Checks whether u has any children.', 'Only then must u balance itself against its children.', 'best[u] is still -1 exactly for leaves.', 'A leaf array would give the same test.', 'Separating leaves from internal nodes.'),
      N(7, 'Sets f to min(m, ⌊(a[u] + m) / 2⌋) with m = best[u].', 'If a[u] ≥ m the minimum is m; otherwise each operation moves one unit from the children\'s floor to u, and they meet in the middle.', 'Math.floor halves; Math.min covers both cases in one line.', 'An if/else on a[u] >= m spells out the two cases.', 'Balancing a parent against its children.'),
      N(9, 'Reads q, the parent of u.', 'u\'s result is folded into q.', 'p[u - 1] because p starts at node 1.', 'Shifting p by one at the start would remove the - 1.', 'Looking up a parent.'),
      N(10, 'Lowers best[q] to f when f is smaller (or the first child).', 'Every node below q must keep the amount, so the weakest child decides.', 'The -1 test lets the first child set the value.', 'Collecting all child values and taking Math.min later uses more memory.', 'Keeping a running minimum over children.'),
      N(12, 'Returns the root\'s value plus the weakest child subtree\'s f.', 'The root runs the operation exactly that many times.', 'best[0] is set because the root has at least one child.', 'Running the root step like the others would cap it wrongly by its own value.', 'Reading the DP at the root.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once and its parent updated once; best holds one number per node.' },
  },
  teaching: {
    statement: 'A rooted tree has n nodes; node 0 is the root and node i has a value a[i] ≥ 0. One operation picks a node v that has at least one child, adds 1 to a[v] and subtracts 1 from every other node in v\'s subtree. No value may ever drop below 0. Using any number of operations, make the root\'s value as large as possible and return it. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'a: n values, a[0] belonging to the root. p: n - 1 numbers, p[i] the parent of node i + 1, always smaller than i + 1.',
    outputFormat: 'One number: the largest value the root can reach.',
    intuition: 'The root gains one per operation, and each of its operations costs every other node one. So the question is how much every node below the root can afford to lose. A node short of that amount can run the operation itself, but that charges its own subtree, so the amounts are decided by balancing each node against its weakest child.',
    bruteForce: 'Try gains t = 1, 2, … and for each push the "must keep at least" requirement down from the root, failing when a leaf falls short: O(n · answer), hopeless for values up to 10^9 unless binary searched.',
    optimal: 'Bottom-up DP: f(leaf) = a[leaf]; f(v) = min(m, ⌊(a[v] + m) / 2⌋) with m the smallest child f; answer a[0] + min over the root\'s children of f. O(n) time and memory.',
    edgeCases: ['A leaf directly under the root holding 0 → the root cannot gain anything.', 'A node richer than its children → it passes up only the children\'s minimum.', 'A poor node above rich children → it meets them halfway, rounded down.', 'Values up to 10^9 along long chains → the requirement version can overflow 64 bits unless capped.'],
    mistakes: ['Applying the halving rule to the root as well: the root just adds the minimum.', 'Taking the maximum instead of the minimum over children; every child subtree pays for each operation.', 'Forgetting that an internal node may need to run the operation itself before passing anything up.', 'Ignoring the "never below 0" rule by allowing a temporary negative value.'],
    hints: ['How much does each root operation cost the other nodes?', 'If a node holds less than its children, what can it do about it, and what does that cost them?', 'Work out, from the leaves up, how much each subtree can afford to give.'],
    interview: 'Present the requirement view first (gain t is possible if every non-root node can keep t), note it is monotone so binary search works, then derive the O(n) bottom-up formula and justify the floor of the average. Mention capping requirements to avoid overflow in the binary-search version.',
  },
  examples: [
    { name: 'Poor middle node', raw: { a: '1, 0, 4, 3, 5', p: '0, 1, 1, 0' }, why: 'Node 1 holds 0 above children with 4 and 3; it meets them at 1, and node 4 allows more, so the root gains 1.' },
    { name: 'A zero leaf under the root', raw: { a: '3, 0, 5', p: '0, 0' }, why: 'Leaf 1 holds 0, so the very first target fails and the root stays at 3.' },
    { name: 'A chain', raw: { a: '2, 5, 4, 4', p: '0, 1, 2' }, why: 'Every node is rich enough to pass the leaf\'s 4 straight up, so the root reaches 6.' },
    { name: 'Rich node above poor leaves', raw: { a: '0, 5, 2, 3, 1, 4', p: '0, 1, 1, 0, 4' }, why: 'Node 1 passes only its weakest child\'s 2; node 4 meets its child halfway at 2; the root gains 2.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 2 : randInt(rand, 3, MAX_N);
    const a = Array.from({ length: n }, (): number => (rand() < 0.1 ? 0 : randInt(rand, 0, MAX_A)));
    const p = Array.from({ length: n - 1 }, (_, i): number => (rand() < 0.4 ? i : randInt(rand, 0, i)));
    return { a: a.join(', '), p: p.join(', ') };
  },
});
