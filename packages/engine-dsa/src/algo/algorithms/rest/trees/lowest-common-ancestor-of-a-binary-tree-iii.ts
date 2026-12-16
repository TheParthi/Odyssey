import type { Parsed, Viz } from '../../../types.js';
import { err, intValue, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it: value, children and a pointer up to its parent. */
interface PNode {
  val: number;
  left: PNode | null;
  right: PNode | null;
  parent: PNode | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly p: PNode;
  readonly q: PNode;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

/** Nodes with parent pointers, in level order, from a level array. */
function build(level: Level): PNode[] {
  const slots = level.map((v): PNode | null => (v === null ? null : { val: v, left: null, right: null, parent: null }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    const l = slots[k] ?? null;
    const r = slots[k + 1] ?? null;
    n.left = l;
    n.right = r;
    if (l !== null) l.parent = n;
    if (r !== null) r.parent = n;
    k += 2;
  }
  return slots.filter((n): n is PNode => n !== null);
}

function picture(v: Vars, input: In): Viz {
  const idOf = (x: unknown): number | null => (typeof x === 'number' ? (input.shape.find((s) => s.value === x)?.id ?? null) : null);
  const a = idOf(v['a.val']);
  const b = idOf(v['b.val']);
  const seen = v['seen'];
  const list: unknown[] = seen instanceof Set ? [...(seen as Set<unknown>)] : Array.isArray(seen) ? seen : [];
  const visited = list.map(idOf).filter((x): x is number => x !== null);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current: a, visited, queue: b === null ? [] : [b], output: [] };
}

/** A random tree with distinct values, as text. */
function randomDistinctTree(rand: () => number, n: number): string {
  const span = rand() < 0.5 ? 20 : 99;
  const pool: number[] = [];
  for (let x = -span; x <= span; x++) pool.push(x);
  const take = (): number => pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0;
  const root: TreeNode = { val: take(), left: null, right: null };
  const all: TreeNode[] = [root];
  const chain = rand() < 0.2;
  for (let k = 1; k < n; k++) {
    const node: TreeNode = { val: take(), left: null, right: null };
    const open = chain ? [all[all.length - 1] ?? root] : all.filter((t) => t.left === null || t.right === null);
    const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
    if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
    else parent.right = node;
    all.push(node);
  }
  return writeLevelTree(root);
}

const header = solveNote(
  'returns the value of the lowest node that has both p and q below it (or is one of them)',
  'p and q (the two nodes themselves; each knows its parent)',
  'A plain function: with parent pointers the tree\'s root is not even needed.',
  'Version-control merge bases, family trees, and any hierarchy where items point to their parent.',
);

export const lowestCommonAncestorOfABinaryTreeIii = problem<In, number>({
  id: 'lowest-common-ancestor-of-a-binary-tree-iii',
  title: 'Lowest Common Ancestor of a Binary Tree III',
  source: restCredit(318, 'Lowest Common Ancestor of a Binary Tree III', [
    tufPage('lowest-common-ancestor-of-a-binary-tree-iii', 'Lowest Common Ancestor of a Binary Tree III'),
    doocs(1650, 'Lowest Common Ancestor of a Binary Tree III'),
    leetcode('lowest-common-ancestor-of-a-binary-tree-iii', 1650, 'Lowest Common Ancestor of a Binary Tree III'),
  ]),
  family: 'tree',
  catalogueIds: ['t0318'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 10, 4, 15, 2, 7. 2 to ${S(MAX_NODES)} nodes with different values from -99 to 99. Parent pointers are added for you.`,
    },
    { name: 'p', label: 'Value of node p', hint: 'A value that is in the tree.' },
    { name: 'q', label: 'Value of node q', hint: 'Another value in the tree, different from p.' },
  ],
  limits: `2–${S(MAX_NODES)} nodes with different values from -99 to 99; p and q are two different nodes of the tree. (The original allows up to 10⁵ nodes with values up to ±10⁹; nine keep both climbs visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 2, max: MAX_NODES });
    if (!t.ok) return t;
    const nodes = build(t.input);
    const seen = new Set<number>();
    for (const n of nodes) {
      if (seen.has(n.val)) return err('tree', `${S(n.val)} appears twice; every node needs its own value.`);
      seen.add(n.val);
    }
    const pv = intValue(raw['p'], 'p', -99, 99);
    if (!pv.ok) return pv;
    const qv = intValue(raw['q'], 'q', -99, 99);
    if (!qv.ok) return qv;
    const p = nodes.find((n) => n.val === pv.input);
    if (p === undefined) return err('p', `${S(pv.input)} is not a value in the tree.`);
    const q = nodes.find((n) => n.val === qv.input);
    if (q === undefined) return err('q', `${S(qv.input)} is not a value in the tree.`);
    if (p === q) return err('q', 'p and q must be two different nodes.');
    const index = new Map(nodes.map((n, i) => [n, i] as const));
    const shape = nodes.map((n, i) => ({ id: i, value: n.val, left: n.left === null ? null : (index.get(n.left) ?? null), right: n.right === null ? null : (index.get(n.right) ?? null) }));
    return { ok: true, input: { p, q, shape } };
  },
  oracle({ p, q, shape }) {
    const up = new Map<number, number>();
    for (const s of shape) {
      if (s.left !== null) up.set(s.left, s.id);
      if (s.right !== null) up.set(s.right, s.id);
    }
    const idOf = (val: number): number => shape.find((s) => s.value === val)?.id ?? -1;
    const path = (id: number): number[] => {
      const out = [id];
      let cur = up.get(id);
      while (cur !== undefined) {
        out.push(cur);
        cur = up.get(cur);
      }
      return out.reverse();
    };
    const pp = path(idOf(p.val));
    const qp = path(idOf(q.val));
    let k = 0;
    while (k + 1 < pp.length && k + 1 < qp.length && pp[k + 1] === qp[k + 1]) k++;
    const id = pp[k] ?? 0;
    return shape[id]?.value ?? 0;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'For each ancestor of q, climb from p to look for it',
    idea: 'Climb from q towards the root one node at a time. For each node b on that climb, climb from p to the root and see whether b is on p\'s path. The first b that is found is the lowest shared ancestor. Each test is a whole climb, so the work is up to h × h, with no extra memory.',
    watch: ['a.val', 'b.val'],
    listing: `function solve({ p, q }) {
  let b = q;
  let a = p;
  while (b !== null) {
    a = p;
    while (a !== null) {
      if (a === b) {
        return a.val;
      }
      a = a.parent;
    }
    b = b.parent;
  }
}`,
    notes: [
      header,
      N(2, 'Starts b at q, the first candidate ancestor.', 'A node counts as its own ancestor, so q itself may be the answer.', 'b will climb from q to the root.', 'Starting at q\'s parent would miss the case where q is above p.', 'The lowest candidate first, so the first hit is the lowest.'),
      N(3, 'Declares a, the pointer that climbs from p.', 'Each candidate b is checked by climbing from p.', 'It starts at p and is reset for every candidate.', 'Declaring it inside the loop would hide it from the panel between climbs.', 'A cursor that is reused for several walks.'),
      N(4, 'Tries candidates until b climbs past the root.', 'The root is an ancestor of both, so a match always comes before b becomes null.', 'b moves up one level per pass.', 'Climbing from p in the outer loop instead works the same way, mirrored.', 'Trying candidates in order of preference.'),
      N(5, 'Resets a to p for a fresh climb.', 'Each candidate needs its own full check against p\'s path.', 'Assigns the node p to a again.', 'Remembering p\'s path in a set avoids redoing this climb; that is the next approach.', 'Restarting an inner search.'),
      N(6, 'Climbs from p until a passes the root.', 'If b is an ancestor of p, the climb meets it on the way.', 'a moves up one level per pass.', 'Stopping when a is higher than b would need depths, which are not stored.', 'Following parent pointers to the root.'),
      N(7, 'Checks whether this ancestor of p is the candidate b.', 'Meeting b on p\'s climb means b is above both p and q.', 'Compares the node objects themselves.', 'Comparing values also works here because values are distinct.', 'Testing membership in a path by walking it.'),
      N(8, 'Returns the shared ancestor\'s value.', 'b is the first candidate on q\'s climb that is also above p, so it is the lowest.', 'a and b are the same node; its value is returned.', 'Returning the node itself is what the original asks; Odyssey prints its value.', 'Stopping at the first success of an ordered search.'),
      N(10, 'Moves a up to its parent.', 'The next node on p\'s path to the root is checked next.', 'a becomes a.parent, which is null above the root.', 'Nothing else moves upward without a parent pointer.', 'Climbing a tree with parent pointers.'),
      N(12, 'Moves b up to the next candidate.', 'b was not on p\'s path, so a higher ancestor of q must be tried.', 'b becomes b.parent.', 'Skipping levels could jump past the lowest ancestor.', 'Advancing to the next candidate.'),
    ],
    complexity: { time: 'O(h²)', space: 'O(1)', reason: 'Up to h + 1 candidates on q\'s climb, each checked by a climb of up to h + 1 nodes from p (h is the height). Only two pointers are stored.' },
  },
  better: {
    name: 'Remember p\'s path in a set, then climb from q',
    idea: 'Climb once from p to the root and record every value met. Then climb from q; the first node whose value was recorded is on both paths and is the lowest such node. Two climbs instead of one per candidate, paid for with a set of up to h values.',
    watch: ['a.val', 'seen', 'b.val'],
    listing: `function solve({ p, q }) {
  const seen = new Set();
  let a = p;
  while (a !== null) {
    seen.add(a.val);
    a = a.parent;
  }
  let b = q;
  while (!seen.has(b.val)) {
    b = b.parent;
  }
  return b.val;
}`,
    notes: [
      header,
      N(2, 'Creates the set of values on p\'s path.', 'Looking a node up in a set is quick, so q\'s climb needs no inner loop.', 'An empty Set; values are unique in this tree, so they identify nodes.', 'A set of the node objects works too and does not need unique values.', 'Remembering one path to compare with another.'),
      N(3, 'Starts the climbing pointer a at p.', 'p itself is on its own path.', 'a will climb from p to the root.', 'Starting at p\'s parent would miss the case where p is above q.', 'Starting a climb.'),
      N(4, 'Climbs until a passes the root.', 'Every ancestor of p, the root included, must be recorded.', 'Stops when a becomes null.', 'Stopping early is impossible: nothing yet says where q\'s path joins.', 'Walking a parent chain to its end.'),
      N(5, 'Records the value of this ancestor of p.', 'Later, q\'s climb asks whether a node is on p\'s path.', 'add puts the value in the set.', 'Storing depth too would allow other tricks, not needed here.', 'Building a lookup table during a walk.'),
      N(6, 'Moves a up to its parent.', 'The next ancestor of p is recorded next.', 'a becomes a.parent.', 'There is no other way up without a parent pointer.', 'Climbing with parent pointers.'),
      N(8, 'Starts the second climbing pointer b at q.', 'q may itself be on p\'s path, when q is above p.', 'b will climb from q until it meets p\'s path.', 'Starting higher would skip that case.', 'Starting the second climb.'),
      N(9, 'Climbs while b is not on p\'s path.', 'The first node of q\'s climb that is on p\'s path is the lowest common ancestor.', 'seen.has looks the value up in the set.', 'Climbing from both at once needs the depths first.', 'Searching a path for the first shared item.'),
      N(10, 'Moves b up to its parent.', 'b is not above p, so a higher node must be tried.', 'b becomes b.parent; the root is always in the set, so b never becomes null.', 'Climbing further than needed is impossible: the loop stops at the first match.', 'Climbing with parent pointers.'),
      N(12, 'Returns the value where the two paths meet.', 'b is on both paths, and it is the lowest such node because q\'s climb goes upward.', 'b.val is returned.', 'Returning b itself is what the original asks; Odyssey prints the value.', 'Returning the first match of a search.'),
    ],
    complexity: { time: 'O(h)', space: 'O(h)', reason: 'Each climb visits at most h + 1 nodes, and each set lookup is constant time on average. The set holds the up to h + 1 values on p\'s path.' },
  },
  optimal: {
    name: 'Two pointers that swap starting points',
    idea: 'Climb from p and from q at the same speed. When a pointer passes the root, send it to the other start (a goes to q, b goes to p). Both then travel the same total distance — p\'s climb plus q\'s climb up to the meeting point — so they arrive at the lowest common ancestor in the same step. No set, no depths.',
    watch: ['a.val', 'b.val'],
    say: {
      4: (v, _input, cond) => `Do a and b sit on different nodes? a is on ${S(v['a.val'])}, b is on ${S(v['b.val'])}, so the answer is ${cond === true ? 'yes: keep climbing' : 'no: they have met'}.`,
    },
    listing: `function solve({ p, q }) {
  let a = p;
  let b = q;
  while (a !== b) {
    a = a.parent === null ? q : a.parent;
    b = b.parent === null ? p : b.parent;
  }
  return a.val;
}`,
    notes: [
      header,
      N(2, 'Starts pointer a at p.', 'a climbs p\'s path first and then q\'s path.', 'A plain assignment of the node p.', 'Measuring both depths first and lifting the deeper node is the other O(1)-memory method.', 'Two-pointer meeting on two paths.'),
      N(3, 'Starts pointer b at q.', 'b climbs q\'s path first and then p\'s path, the mirror of a.', 'A plain assignment of the node q.', 'Starting both at the same node would end the loop at once with a wrong answer.', 'Two-pointer meeting on two paths.'),
      N(4, 'Keeps climbing while the two pointers are on different nodes.', 'The first node they share is the lowest common ancestor.', 'Compares the node objects by identity.', 'Comparing values works too here, since values are distinct.', 'The meeting loop of a two-pointer path intersection.'),
      N(5, 'Moves a up, or sends it to q after the root.', 'After the switch, a has walked p\'s depth + 1 steps and now walks q\'s path, evening out the lengths.', 'A conditional expression: parent if there is one, else q.', 'Passing through a null step first (as in list intersection) also works.', 'Equalising two path lengths without measuring them.'),
      N(6, 'Moves b up, or sends it to p after the root.', 'b mirrors a, so both cover the same total distance before meeting.', 'A conditional expression: parent if there is one, else p.', 'Using different switch rules for a and b would break the equal-distance argument.', 'Equalising two path lengths without measuring them.'),
      N(8, 'Returns the value of the meeting node.', 'The pointers first coincide at the lowest node common to both paths.', 'a and b are the same node here; its value is returned.', 'Returning the node is what the original asks; Odyssey prints its value.', 'The end of a two-pointer meeting.'),
    ],
    complexity: { time: 'O(h)', space: 'O(1)', reason: 'Each pointer climbs at most both paths once, about 2h + 2 moves (h is the height). Only the two pointers are stored.' },
  },
  teaching: {
    statement: 'Every node of a binary tree has a value, a left child, a right child and a pointer to its parent (the root\'s parent is null). You are handed two different nodes p and q of the same tree, but not the root. Find their lowest common ancestor: the deepest node that has both p and q in its subtree, where a node counts as part of its own subtree. Odyssey prints that node\'s value.',
    inputFormat: 'tree: values level by level (null for a missing child), all different. p and q: the values of the two nodes. The listing receives the two nodes themselves, already linked to their parents.',
    outputFormat: 'One number: the value held by the lowest common ancestor of p and q.',
    intuition: 'With parent pointers each node has a single road to the root, like a linked list. The two roads join at the lowest common ancestor and run together from there to the root, so the task is finding where two linked lists merge.',
    bruteForce: 'For each node on q\'s road (lowest first), walk all of p\'s road to see if it is there: O(h²) time, O(1) memory.',
    optimal: 'Walk both roads at once; a pointer that passes the root jumps to the other start. Both cover the same distance and meet at the junction: O(h) time and O(1) memory. Recording p\'s road in a set is the O(h)-memory middle step.',
    edgeCases: [
      'p is an ancestor of q (or the other way round) → the answer is that ancestor itself.',
      'p and q on opposite sides of the root → the answer is the root.',
      'A skewed chain → the roads are as long as the tree is deep; the higher of p and q is the answer.',
      'Negative values are fine; values are all different, so a value names one node.',
    ],
    mistakes: [
      'Starting the search at the parents and missing the case where p or q is itself the answer.',
      'Stopping a pointer at null instead of sending it to the other start, so the two never meet.',
      'Assuming the root is available: here only p and q are given.',
      'Comparing values when values may repeat (they do not here, but nodes are the safer key).',
    ],
    hints: [
      'With parent pointers, what does the path from p to the root look like? Have you met two such structures that merge?',
      'If the two roads have different lengths, how could two pointers that move one step at a time end up level?',
    ],
    interview: 'Point out that this is the intersection of two linked lists in disguise. Give the set version first, then the switching two-pointer trick or the depth-difference method for O(1) memory. Confirm that both nodes are guaranteed to be in the same tree.',
  },
  examples: [
    { name: 'Meet below the root', raw: { tree: '10, 4, 15, 2, 7, null, 20, null, null, 5, 8', p: '5', q: '2' }, why: '5 sits under 7, 2 is 4\'s other child, so the roads join at 4.' },
    { name: 'Opposite sides of the root', raw: { tree: '3, -6, 8, null, 1, -9', p: '1', q: '-9' }, why: 'The two roads only join at the root 3; negative values included.' },
    { name: 'p is above q in a chain', raw: { tree: '12, 5, null, 9, null, 2', p: '5', q: '2' }, why: 'A skewed tree: p is an ancestor of q, so p itself is the answer.' },
    { name: 'Two nodes', raw: { tree: '1, 2', p: '2', q: '1' }, why: 'The smallest tree: q is the root and p\'s parent, so the answer is q.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_NODES);
    const text = randomDistinctTree(rand, n);
    const values = text.split(', ').filter((x) => x !== 'null');
    const i = randInt(rand, 0, values.length - 1);
    let j = randInt(rand, 0, values.length - 2);
    if (j >= i) j++;
    return { tree: text, p: values[i] ?? '0', q: values[j] ?? '0' };
  },
});
