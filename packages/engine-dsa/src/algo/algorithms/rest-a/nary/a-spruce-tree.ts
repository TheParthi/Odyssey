import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly p: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns "Yes" when every node that has children has at least three children that are leaves, and "No" otherwise',
  'n (nodes 1 to n, root 1) and p (p[i] is the parent of node i + 2)',
  'A plain function over arrays; a parent list needs no node objects.',
  'Checking a shape rule on a hierarchy, such as "every manager directly leads at least three individual contributors".',
);

/** A table: one column per node, with its parent and the counts found so far. */
function spruceTable(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.n;
  const kids = Array.isArray(v['kids']) ? (v['kids'] as unknown[]) : null;
  const leaf = Array.isArray(v['leafKids']) ? (v['leafKids'] as unknown[]) : null;
  const cells: string[][] = [
    Array.from({ length: n }, (_, k): string => (k === 0 ? 'root' : S(input.p[k - 1] ?? ''))),
    Array.from({ length: n }, (_, k): string => (kids === null ? '' : S(kids[k + 1] ?? ''))),
    Array.from({ length: n }, (_, k): string => (leaf === null ? '' : S(leaf[k + 1] ?? ''))),
  ];
  const col = typeof v['c'] === 'number' && v['c'] >= 1 && v['c'] <= n ? v['c'] - 1 : typeof v['v'] === 'number' && v['v'] >= 1 && v['v'] <= n ? v['v'] - 1 : null;
  if (kids === null && typeof v['v'] === 'number' && v['v'] >= 1 && v['v'] <= n) {
    const at = v['v'] - 1;
    if (cells[1] !== undefined) cells[1][at] = S(v['kids'] ?? '');
    if (cells[2] !== undefined) cells[2][at] = S(v['leafKids'] ?? '');
  }
  return gridViz(cells, {
    rowLabels: ['parent', 'children', 'leaf children'],
    colLabels: Array.from({ length: n }, (_, k): string => S(k + 1)),
    current: col === null ? null : [0, col],
    depsLabel: 'the node being examined',
  });
}

export const aSpruceTree = problem<In, string>({
  id: 'a-spruce-tree',
  title: 'A Spruce Tree',
  source: restCredit(1285, 'A Spruce Tree', [tufPage('a-spruce-tree', 'A Spruce Tree')]),
  family: 'tree',
  catalogueIds: ['t1285'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 3 to ${S(MAX_N)}. Nodes are numbered 1 to n; node 1 is the root.` },
    { name: 'p', label: 'Parents p', hint: 'n - 1 whole numbers: the parent of node 2, of node 3, and so on. Each parent has a smaller number than its child; node 1 needs at least two children.' },
  ],
  limits: `3–${S(MAX_N)} nodes; p has n - 1 entries, the parent of node i + 2 is between 1 and i + 1, and the root has at least two children. (The original allows 1,000 nodes; ten keep the table readable.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 3, MAX_N);
    if (!n.ok) return n;
    const p = intList(raw['p'], 'p', { min: 1, max: MAX_N - 1, lo: 1, hi: MAX_N });
    if (!p.ok) return p;
    if (p.input.length !== n.input - 1) return err('p', `With n = ${S(n.input)} there must be ${S(n.input - 1)} parents (one for each of nodes 2 to n); ${S(p.input.length)} given.`);
    const bad = p.input.findIndex((x, i) => x > i + 1);
    if (bad !== -1) return err('p', `Node ${S(bad + 2)} has parent ${S(p.input[bad] ?? 0)}, but a parent must have a smaller number than its child (1 to ${S(bad + 1)}).`);
    if (p.input.filter((x) => x === 1).length < 2) return err('p', 'The root (node 1) must have at least two children.');
    return { ok: true, input: { n: n.input, p: p.input } };
  },
  oracle({ n, p }) {
    const children = new Map<number, number[]>();
    for (let node = 2; node <= n; node++) {
      const par = p[node - 2] ?? 1;
      children.set(par, [...(children.get(par) ?? []), node]);
    }
    const fine = (x: number): boolean => {
      const list = children.get(x) ?? [];
      if (list.length === 0) return true;
      const leaves = list.filter((c) => !children.has(c)).length;
      return leaves >= 3 && list.every(fine);
    };
    return fine(1) ? 'Yes' : 'No';
  },
  format: (o) => o,
  pic: spruceTable,
  brute: {
    name: 'Rescan the parent list for every node',
    idea: 'For each node v, scan the whole parent list to find its children; for each child, scan the parent list again to see whether that child has children of its own. If v has children but fewer than three of them are leaves, the answer is No. The repeated scans cost O(n²).',
    watch: ['v', 'kids', 'leafKids', 'c', 'isLeaf', 'd'],
    listing: `function solve({ n, p }) {
  for (let v = 1; v <= n; v++) {
    let kids = 0;
    let leafKids = 0;
    for (let c = 2; c <= n; c++) {
      if (p[c - 2] !== v) continue;
      kids++;
      let isLeaf = true;
      for (let d = 2; d <= n; d++) {
        if (p[d - 2] === c) isLeaf = false;
      }
      if (isLeaf) leafKids++;
    }
    if (kids > 0 && leafKids < 3) return 'No';
  }
  return 'Yes';
}`,
    notes: [
      header,
      N(2, 'Visits every node v from 1 to n.', 'The rule applies to every node that has children, so each one is checked.', 'v runs over the node numbers 1..n.', 'Visiting only nodes that appear in p would skip leaves, which are fine anyway.', 'Checking a property node by node.'),
      N(3, 'Starts v\'s child count kids at 0.', 'Leaves (no children) are exempt from the rule, so the count is needed.', 'A counter reset for every v.', 'A boolean "has a child" would be enough for that part.', 'Counting with a per-node counter.'),
      N(4, 'Starts v\'s leaf-child count leafKids at 0.', 'A non-leaf node needs at least three leaf children.', 'A counter reset for every v.', 'Collecting the leaf children in a list shows which they are.', 'Counting with a per-node counter.'),
      N(5, 'Scans every possible child c from 2 to n.', 'Without child lists, the only way to find v\'s children is to scan p.', 'c runs over every non-root node.', 'Building child lists once removes this repeated scan.', 'A linear search inside a loop: the O(n²) pattern.'),
      N(6, 'Skips c when its parent is not v.', 'Only v\'s own children count.', 'p[c - 2] is c\'s parent because p starts at node 2.', 'Forgetting the - 2 shift reads the wrong parent.', 'Filtering by a relation.'),
      N(7, 'Counts c as a child of v.', 'Any child makes v a non-leaf that must meet the rule.', 'kids grows by one.', 'Counting the children once per node in an array avoids rescanning.', 'Counting matches of a filter.'),
      N(8, 'Assumes c is a leaf until a child of c is found.', 'Only leaf children count toward the three.', 'A fresh flag for every child.', 'A children-count array answers this in O(1).', 'A flag that one counter-example can clear.'),
      N(9, 'Scans every node d to see whether c is its parent.', 'c is a leaf exactly when no node names it as parent.', 'd runs over 2..n again: a second full scan.', 'Stopping at the first hit would save some steps.', 'A nested linear search.'),
      N(10, 'Clears isLeaf when d is a child of c.', 'One child is enough to make c a non-leaf.', 'Compares p[d - 2] with c.', 'Breaking out of the loop here is a small speed-up.', 'Detecting a counter-example.'),
      N(12, 'Counts c as a leaf child of v when it has no children.', 'The rule counts only children that are leaves.', 'leafKids grows by one when isLeaf stayed true.', 'Counting all children here would accept trees the rule refuses.', 'Counting the items that pass a test.'),
      N(14, 'Returns No when v has children but fewer than three are leaves.', 'One failing node is enough to break the spruce rule.', 'kids > 0 exempts leaves; leafKids < 3 is the failure.', 'Collecting all failures first is unnecessary for a yes/no answer.', 'Failing fast in an all-must-pass check.'),
      N(16, 'Returns Yes once every node has passed.', 'No node with children broke the rule.', 'The loop finished without returning No.', 'Returning a boolean and mapping it later works too.', 'The success exit of an all-must-pass check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every node scans all n entries of p, and every child scans them again; the children of all nodes total n - 1, so both parts are O(n²). Only counters are stored.' },
  },
  optimal: {
    name: 'Count children, then leaf children, in two passes',
    idea: 'One pass over p counts each node\'s children. A node with zero children is a leaf, so a second pass adds one to its parent\'s leaf-child count. A last pass checks that every node with children has at least three leaf children. Each pass is O(n).',
    watch: ['kids', 'leafKids', 'c', 'v'],
    listing: `function solve({ n, p }) {
  const kids = new Array(n + 1).fill(0);
  const leafKids = new Array(n + 1).fill(0);
  for (let c = 2; c <= n; c++) {
    kids[p[c - 2]]++;
  }
  for (let c = 2; c <= n; c++) {
    if (kids[c] === 0) leafKids[p[c - 2]]++;
  }
  for (let v = 1; v <= n; v++) {
    if (kids[v] > 0 && leafKids[v] < 3) return 'No';
  }
  return 'Yes';
}`,
    notes: [
      header,
      N(2, 'Creates kids, a child count for every node, all 0.', 'A node is a leaf exactly when its count stays 0.', 'Size n + 1 so node numbers 1..n can be used as indices directly.', 'Building full child lists would also work but stores more.', 'Counting by index in an array.'),
      N(3, 'Creates leafKids, a leaf-child count for every node, all 0.', 'The rule needs the number of leaf children of each node.', 'Size n + 1, indexed by node number.', 'A Map would also work but an array is simpler for numbers 1..n.', 'Counting by index in an array.'),
      N(4, 'Visits every non-root node c.', 'Each non-root node is a child of exactly one parent.', 'c runs over 2..n, the nodes that p describes.', 'Iterating over p with an index does the same.', 'One pass over a parent list.'),
      N(5, 'Adds one child to c\'s parent.', 'After the pass, kids[v] is the number of children of v.', 'p[c - 2] is c\'s parent; its count goes up.', 'Pushing c onto a child list would keep the children themselves.', 'Turning a parent list into child counts.'),
      N(7, 'Visits every non-root node c again.', 'Now that every child count is final, each c can be judged a leaf or not.', 'c runs over 2..n.', 'Doing this in the first pass would test counts that are not finished yet.', 'A second pass that needs the first one complete.'),
      N(8, 'Adds one leaf child to c\'s parent when c has no children.', 'Only leaf children count toward the three.', 'kids[c] === 0 means leaf; then leafKids of p[c - 2] grows.', 'Checking kids[c] before the first pass ends would be wrong.', 'Counting the items that pass a test, per group.'),
      N(10, 'Visits every node v.', 'The rule must hold at every non-leaf node.', 'v runs over 1..n, the root included.', 'Checking only nodes that appear in p skips leaves, which are exempt anyway.', 'The final check of an all-must-pass rule.'),
      N(11, 'Returns No when v has children but fewer than three leaf children.', 'One failing node breaks the spruce rule.', 'kids[v] > 0 exempts leaves; leafKids[v] < 3 is the failure.', 'Testing leafKids alone would wrongly fail every leaf.', 'Failing fast in an all-must-pass check.'),
      N(13, 'Returns Yes once every node has passed.', 'No node with children broke the rule.', 'The loop ended without returning No.', 'Returning a boolean and formatting later works too.', 'The success exit of an all-must-pass check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes of at most n steps each; two count arrays of n + 1 entries.' },
  },
  teaching: {
    statement: 'A rooted tree has n nodes numbered 1 to n, with node 1 as the root. A node with no children is a leaf. The tree is a spruce if every node that is not a leaf has at least three children that are leaves. Given the parent of every node except the root, answer "Yes" if the tree is a spruce and "No" otherwise.',
    inputFormat: 'n: the number of nodes. p: n - 1 numbers, where the first is the parent of node 2, the next the parent of node 3, and so on. Every parent has a smaller number than its child.',
    outputFormat: 'The word Yes if the tree is a spruce, otherwise No.',
    intuition: 'The rule only needs two numbers per node: how many children it has, and how many of those are leaves. Both come from the parent list: count children first; then every node with zero children adds one leaf to its parent.',
    bruteForce: 'For each node, scan the parent list for its children, and for each child scan again to see if it is a leaf: O(n²) time, O(1) memory.',
    optimal: 'Count children per node in one pass, count leaf children per node in a second pass, then check every non-leaf: O(n) time, O(n) memory.',
    edgeCases: ['n = 3 → the root has exactly two leaf children, so the answer is No.', 'The root alone has every other node as a leaf child: Yes when there are at least three.', 'The root can fail even when a deeper node passes, because a child with children is not a leaf.', 'A deeper node with only one or two leaves fails even when the root passes.'],
    mistakes: ['Counting all children instead of only leaf children.', 'Applying the rule to leaves, which have no children and are exempt.', 'Reading p with the wrong offset: p[0] is the parent of node 2, not of node 1.'],
    hints: ['Which two numbers per node decide whether that node follows the rule?', 'How can you tell from child counts alone whether a node is a leaf?'],
    interview: 'Restate the rule (non-leaf → at least three leaf children) and the indexing of p. Give the two counting passes and the final check, O(n). Mention that because parents have smaller numbers, a single backward pass could also do it.',
  },
  examples: [
    { name: 'Root with four leaves', raw: { n: '5', p: '1, 1, 1, 1' }, why: 'Node 1 is the only non-leaf and has four leaf children: Yes.' },
    { name: 'Root loses a leaf', raw: { n: '8', p: '1, 1, 1, 2, 2, 2, 2' }, why: 'Node 2 has four leaves, but node 1 has only two leaf children (3 and 4) because node 2 has children: No.' },
    { name: 'Two levels, both fine', raw: { n: '9', p: '1, 1, 1, 1, 2, 2, 2, 2' }, why: 'Node 1 has leaf children 3, 4, 5 and node 2 has leaf children 6 to 9: Yes.' },
    { name: 'Smallest tree', raw: { n: '3', p: '1, 1' }, why: 'The root has just two leaf children, one short of three: No.' },
    { name: 'A deeper node fails', raw: { n: '9', p: '1, 1, 1, 1, 1, 2, 2, 6' }, why: 'The root has leaf children 3, 4, 5, but node 2 has only two (7 and 8): No.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 3 : randInt(rand, 4, MAX_N);
    const p: number[] = [1, 1];
    const star = rand() < 0.5;
    for (let node = 4; node <= n; node++) p.push(star && rand() < 0.6 ? randInt(rand, 1, Math.min(2, node - 1)) : randInt(rand, 1, node - 1));
    return { n: S(n), p: p.join(', ') };
  },
});
