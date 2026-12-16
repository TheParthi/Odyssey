import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import {
  BUILD,
  BUILD_BRACE,
  N,
  TREE_HINT,
  type Level,
  type TreeIn,
  type TreeNode,
  TreeWorld,
  buildNotes,
  credit,
  fnNote,
  levelArray,
  parseTree,
  randInt,
  randomTree,
  rootOf,
  solveFn,
  traceBuild,
  treeText,
  worldOf,
} from './kit.js';

/**
 * The Odyssey Sheet's binary-tree "medium problems", first part (positions 318–323): identical
 * trees, balanced check, diameter, maximum path sum, symmetry and the children-sum check.
 * Single-tree listings build their tree with the kit's BUILD lines 2–9; the two-tree problem
 * (318) wraps the same eight lines in a build(tree) function, lines 2–11.
 */

const S = String;

const treeInput = (min: number, original: string) => ({
  fields: [{ name: 'tree', label: 'Tree, level by level', hint: TREE_HINT }],
  limits: `${S(min)}–15 nodes, each from -99 to 99. (${original})`,
  parse(raw: Readonly<Record<string, string>>): Parsed<TreeIn> {
    const tree = parseTree(raw, { min });
    return tree.ok ? { ok: true as const, input: { tree: tree.input } } : tree;
  },
  generate: (rand: () => number) => ({ tree: randomTree(rand, min, 15) }),
});

/** The level array of a tree typed as text (for generators). */
function levelOf(text: string): Level {
  const p = parseTree({ tree: text });
  return p.ok ? p.input : [];
}

/** The call stack as the waiting row: innermost call first. */
const innermostFirst = (frames: ReadonlyArray<number>) => [...frames].reverse();

/**
 * Independent check used by the oracles of 320 and 321: every path between two nodes (a node
 * alone included), found by walking outwards from every node over an undirected copy of the
 * tree. Returns the longest path in edges and the largest path sum.
 */
function allPaths(tree: ReadonlyArray<number | null>): { edges: number; sum: number } {
  const w = worldOf(tree);
  const adj = new Map<number, number[]>(w.nodes.map((n) => [n.id, []]));
  for (const n of w.nodes) {
    for (const c of [n.left, n.right]) {
      if (c === null) continue;
      adj.get(n.id)?.push(c);
      adj.get(c)?.push(n.id);
    }
  }
  let edges = 0;
  let sum = -Infinity;
  for (const start of w.nodes) {
    const todo: Array<[number, number, number, number]> = [[start.id, -1, 0, start.value]];
    for (let top = todo.pop(); top !== undefined; top = todo.pop()) {
      const [at, from, len, total] = top;
      edges = Math.max(edges, len);
      sum = Math.max(sum, total);
      for (const nx of adj.get(at) ?? []) if (nx !== from) todo.push([nx, at, len + 1, total + w.val(nx)]);
    }
  }
  return { edges, sum };
}

// ───────────────────────────── 318 Identical trees ─────────────────────────────

export interface TwoTrees {
  readonly p: Level;
  readonly q: Level;
}

/** Lines 2–13 of the two-tree listings: build(tree) (2–11), then both roots (12, 13). */
const TWO_BUILD = `  function build(tree) {
${BUILD.split('\n')
  .slice(0, 7)
  .map((l) => `  ${l}`)
  .join('\n')}
    return nodes.length > 0 ? nodes[0] : null;
  }
  const rootP = build(p);
  const rootQ = build(q);`;

const twoBuildNotes: LineNote[] = [
  N(1, 'Declares solve, which takes two trees and answers whether they are the same tree.', 'The playground and the tests call solve with both parsed trees, each as its level-by-level values.', 'The input object is destructured into p and q; the node objects are built from them inside solve.', 'Taking the level arrays and building the nodes in the listing keeps the whole program visible and runnable.', 'Any exercise that compares or merges two binary trees.'),
  N(2, 'Defines build, which turns one level-by-level array into linked nodes.', 'There are two trees to build, so the eight building lines live in a function called twice.', 'build returns the root node, or null for an empty array.', 'A function instead of copying the same lines twice keeps the two builds identical by construction.', 'Reading several trees written in level order.'),
  ...buildNotes(3).filter((n) => n.line !== 10),
  N(10, 'Returns the root of the tree just built: slot 0, or null when empty.', 'The caller only needs the root; every other node hangs below it.', 'An empty array has no slot 0, so the answer is null.', 'Checking the length keeps an empty tree from reading undefined.', 'The last step of building a tree from level-order input.'),
  N(12, 'Builds the first tree and names its root rootP.', 'Both trees must exist as nodes before they can be compared.', 'build(p) runs lines 3–10 on the first array.', 'Naming the roots after their arrays keeps the two trees easy to tell apart.', 'Setting up a two-tree comparison.'),
  N(13, 'Builds the second tree and names its root rootQ.', 'The comparison walks both trees side by side, so both roots are needed.', 'build(q) runs lines 3–10 on the second array.', 'The same build function guarantees both trees are linked by the same rule.', 'Setting up a two-tree comparison.'),
];

/** Steps for lines 2 and 12–13 (with build's own steps between): returns both worlds. */
function traceTwo(t: Tracer, p: Level, q: Level): [TreeWorld, TreeWorld] {
  t.emit('define', 2, 'build(tree) is defined: it links one level-by-level array into nodes and returns the root.', new TreeWorld().viz());
  t.emit('call', 12, 'Build the first tree from p. The picture shows the tree being built.', new TreeWorld().viz());
  const wp = traceBuild(t, p, 3);
  t.emit('call', 13, `rootP is ${wp.label(wp.root)}. Now build the second tree from q.`, new TreeWorld().viz(), [['rootP', wp.root === null ? null : wp.val(wp.root)]]);
  const wq = traceBuild(t, q, 3);
  t.emit('built', 13, `rootQ is ${wq.label(wq.root)}. Both trees are built; from here the picture shows the first tree.`, wp.viz(), [['rootQ', wq.root === null ? null : wq.val(wq.root)]]);
  return [wp, wq];
}

const twoInput = {
  fields: [
    { name: 'p', label: 'First tree, level by level', hint: TREE_HINT },
    { name: 'q', label: 'Second tree, level by level', hint: TREE_HINT },
  ],
  limits: '0–15 nodes in each tree, each value from -99 to 99. (The original allows up to 100 nodes per tree and values up to 10,000 in size.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<TwoTrees> {
    const p = parseTree(raw, {}, 'p');
    if (!p.ok) return p;
    const q = parseTree(raw, {}, 'q');
    if (!q.ok) return q;
    return { ok: true, input: { p: p.input, q: q.input } };
  },
  generate(rand: () => number) {
    const p = randomTree(rand, 0, 15);
    const r = rand();
    if (r < 0.4) return { p, q: p };
    const lv = levelOf(p);
    const filled = lv.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0);
    if (r < 0.65 && filled.length > 0) {
      // Same shape, one value changed.
      const at = filled[randInt(rand, 0, filled.length - 1)] ?? 0;
      const changed = lv.map((v, i) => (i === at && v !== null ? (v >= 99 ? v - 1 : v + 1) : v));
      return { p, q: treeText(changed) };
    }
    if (r < 0.85 && filled.length > 1) {
      // Same values, one leaf moved: mirror the whole tree.
      const mirror = (n: TreeNode | null): TreeNode | null => (n === null ? null : { val: n.val, left: mirror(n.right), right: mirror(n.left) });
      return { p, q: treeText(levelArray(mirror(rootOf(lv)))) };
    }
    return { p, q: randomTree(rand, 0, 15) };
  },
};

const identicalBrute: Approach<TwoTrees, boolean> = {
  key: 'brute',
  name: 'Write both trees out and compare the text',
  idea: 'Write each tree as one line of text in preorder, putting a marker # wherever a child is missing, then compare the two lines. The markers matter: without them two different shapes can produce the same values in the same order. Linear time, but it stores both whole tree descriptions and keeps comparing after the first difference already happened.',
  listing: solveFn(
    'p, q',
    TWO_BUILD,
    `  function write(node, parts) {
    if (node === null) {
      parts.push('#');
      return;
    }
    parts.push(String(node.val));
    write(node.left, parts);
    write(node.right, parts);
  }
  const a = [];
  const b = [];
  write(rootP, a);
  write(rootQ, b);
  return a.join(',') === b.join(',');`,
  ),
  syntaxLines: [9, 11, 18, 22, 28],
  notes: [
    ...twoBuildNotes,
    N(14, 'Defines write, which records one subtree into a list of pieces.', 'A tree written in preorder with empty spots marked is a complete description: two trees match exactly when their descriptions match.', 'write appends to the parts list it is given, so the same function fills a for one tree and b for the other.', 'Passing the list in, rather than returning strings and joining them, avoids building many partial strings.', 'Serialising a tree, for hashing, saving or comparing.'),
    N(15, 'Checks for an empty spot.', 'A missing child must still leave a trace, or a left child and a right child would look the same.', 'Only null takes this branch; a real node skips to line 19.', 'Testing the node itself, not its children, keeps one base case for every call.', 'The base case of a recursive serialiser.'),
    N(16, 'Writes the marker # for the empty spot.', 'The marker pins down the shape: 4 with only a left child writes "4,7,#,#,#", with only a right child "4,#,7,#,#".', 'push appends one piece to the list.', 'Any symbol that can never be a value works; # cannot be mistaken for a number.', 'Encoding missing children in a tree serialisation.'),
    N(17, 'Ends this call after the marker.', 'An empty spot has no value and no children to write.', 'return goes back to the caller, which continues with its next child.', 'Returning early keeps the rest of the function about real nodes only.', 'Leaving a recursive base case.'),
    N(19, 'Writes this node’s value.', 'Preorder: the node comes before both of its subtrees.', 'String turns the number into text so it can be joined later.', 'Writing the node first means the root is always the first piece.', 'The visit step of a preorder serialiser.'),
    N(20, 'Writes the whole left subtree.', 'The left subtree comes right after the node in preorder.', 'The call returns once every piece of the left subtree, markers included, is in the list.', 'Recursion keeps the way back up on the call stack.', 'Walking into a child subtree.'),
    N(21, 'Writes the whole right subtree.', 'The right subtree finishes this node’s part of the description.', 'Same as the left side, on the other child.', 'Left then right, always, so equal trees always give equal text.', 'Walking into the second subtree.'),
    N(23, 'Starts the pieces for the first tree, empty.', 'Each tree gets its own list so the two descriptions stay apart.', 'An array that write appends to.', 'Lists of pieces, joined once at the end, are cheaper than growing strings.', 'Collecting output from a recursive walk.'),
    N(24, 'Starts the pieces for the second tree, empty.', 'The second description must be built the same way, separately.', 'Another empty array.', 'Two lists, so the comparison happens only after both are complete.', 'Collecting output from a recursive walk.'),
    N(25, 'Writes the first tree into a.', 'The whole first tree is turned into pieces before anything is compared.', 'An empty tree writes a single #.', 'Writing everything first is what makes this the slow approach: no early stop.', 'Running a serialiser on a whole tree.'),
    N(26, 'Writes the second tree into b.', 'The second description is built in exactly the same order.', 'Same call, other root and other list.', 'Both trees are always written in full, even if they differ at the root.', 'Running a serialiser on a whole tree.'),
    N(27, 'Compares the two descriptions.', 'Equal text means equal values in equal places, which is what identical means.', 'join(",") makes one string per tree; === compares them character by character.', 'The commas keep "1,23" and "12,3" apart.', 'Comparing two serialised structures.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Each tree is written in full, one piece per node and per empty spot, so both time and the two lists grow with the sizes n and m of the trees. Nothing stops early when the roots already differ.' },
  run({ p, q }, t) {
    const [wp, wq] = traceTwo(t, p, q);
    const a: string[] = [];
    const b: string[] = [];
    t.emit('define', 14, 'write(node, parts) is defined: it records a subtree in preorder, with # for each empty spot.', wp.viz());
    const write = (w: TreeWorld, id: number | null, parts: string[], frames: number[], done: number[], name: string) => {
      const pic = (cur: number | null) => w.viz({ current: cur, visited: done, waiting: innermostFirst(frames) });
      const top = frames[frames.length - 1] ?? null;
      if (id === null) {
        t.emit('base', 15, 'write(null): an empty spot, so a marker goes in.', pic(top));
        parts.push('#');
        t.emit('mark', 16, `Write #; ${name} is now [${parts.join(', ')}].`, pic(top), [[name, [...parts]]]);
        t.emit('return', 17, 'The marker is written; this call returns to its parent.', pic(top));
        return;
      }
      frames.push(id);
      t.emit('enter', 15, `write(${w.label(id)}): a real node. The waiting row is the call stack, innermost first.`, pic(id));
      parts.push(S(w.val(id)));
      done.push(id);
      t.emit('value', 19, `Write ${S(w.val(id))}; ${name} is now [${parts.join(', ')}].`, pic(id), [[name, [...parts]]]);
      t.emit('recurse', 20, `Write the left subtree of ${w.label(id)}: write(${w.label(w.left(id))}).`, pic(id));
      write(w, w.left(id), parts, frames, done, name);
      t.emit('recurse', 21, `Back at ${w.label(id)}: write its right subtree, write(${w.label(w.right(id))}).`, pic(id));
      write(w, w.right(id), parts, frames, done, name);
      frames.pop();
    };
    t.emit('init', 23, 'a starts empty: it will hold the first tree’s pieces.', wp.viz(), [['a', []]]);
    t.emit('init', 24, 'b starts empty: it will hold the second tree’s pieces.', wp.viz(), [['b', []]]);
    t.emit('call', 25, `Write the first tree into a, starting at ${wp.label(wp.root)}.`, wp.viz({ current: wp.root }));
    write(wp, wp.root, a, [], [], 'a');
    t.emit('call', 26, `a is complete. Now write the second tree into b, starting at ${wq.label(wq.root)}; the picture switches to the second tree.`, wq.viz({ current: wq.root }));
    write(wq, wq.root, b, [], [], 'b');
    const sa = a.join(',');
    const sb = b.join(',');
    const ans = sa === sb;
    t.emit('return', 27, `"${sa}" ${ans ? '===' : '!=='} "${sb}": return ${S(ans)}.`, wq.viz(), [['answer', ans]]);
    return ans;
  },
};

export const treeIdentical: AlgorithmDef<TwoTrees, boolean> = {
  id: 'tree-identical',
  title: 'Check if two trees are identical',
  source: credit(80, 'Check if two trees are identical or not', 318, 'check-if-two-trees-are-identical-or-not'),
  family: 'tree',
  catalogueIds: ['t0080'],
  optimalName: 'Walk both trees together',
  approaches: [identicalBrute],
  ...twoInput,
  listing: solveFn(
    'p, q',
    TWO_BUILD,
    `  function same(a, b) {
    if (a === null || b === null) return a === b;
    if (a.val !== b.val) return false;
    return same(a.left, b.left) && same(a.right, b.right);
  }
  return same(rootP, rootQ);`,
  ),
  syntaxLines: [9, 11, 18, 20],
  notes: [
    ...twoBuildNotes,
    N(14, 'Defines same, which compares one subtree of each tree.', 'Two trees are identical when their roots match and their left subtrees and right subtrees are identical in turn.', 'same calls itself on the matching pair of children.', 'Walking both trees in step lets the walk stop at the first difference.', 'Any problem that compares two trees node by node.'),
    N(15, 'Handles an empty spot on either side.', 'If one side is empty, the pair matches only when the other side is empty too.', 'a === b is true only when both are null; a node against null gives false.', 'One line covers all three cases: both empty, only left empty, only right empty.', 'The base case of a paired tree recursion.'),
    N(16, 'Compares the two values.', 'Two real nodes with different values already make the trees different.', 'Returns false at once, without looking at any child.', 'Checking the value before recursing is what makes the early stop possible.', 'Rejecting a mismatch as early as possible.'),
    N(17, 'Compares the left pair, then the right pair.', 'Both pairs of subtrees must match for this pair of nodes to match.', '&& skips the right pair when the left pair already failed.', 'Short-circuiting means a difference near the left stops the whole walk.', 'Combining the answers of two recursive calls.'),
    N(19, 'Compares the two whole trees from their roots.', 'The trees are identical exactly when the pair of roots passes.', 'Two empty trees reach line 15 and give true.', 'No separate empty checks are needed, thanks to line 15.', 'Kicking off a paired recursion.'),
  ],
  complexity: { time: 'O(min(n, m))', space: 'O(h)', reason: 'Each pair of nodes is compared at most once and the walk stops at the first difference, so it never looks past the smaller tree. The call stack holds one frame per level of the current path, up to the height h.' },
  run({ p, q }, t) {
    const [wp, wq] = traceTwo(t, p, q);
    const frames: number[] = [];
    const matched: number[] = [];
    const pic = (cur: number | null) => wp.viz({ current: cur, visited: matched, waiting: innermostFirst(frames), output: [matched.map((id) => wp.val(id))] });
    t.emit('define', 14, 'same(a, b) is defined: a walks the first tree, b the second, always in the same place. The output row lists values matched so far.', pic(null));
    const same = (a: number | null, b: number | null): boolean => {
      const top = frames[frames.length - 1] ?? null;
      if (a === null || b === null) {
        const r = a === b;
        t.emit('base', 15, a === null && b === null ? 'same(null, null): both spots are empty, so they match.' : `same(${wp.label(a)}, ${wq.label(b)}): one side is empty and the other is not, so they differ.`, pic(a ?? top), [['returns', r]]);
        return r;
      }
      frames.push(a);
      t.emit('enter', 15, `same(${wp.label(a)}, ${wq.label(b)}): both are real nodes.`, pic(a), [['a', wp.val(a)], ['b', wq.val(b)]]);
      if (wp.val(a) !== wq.val(b)) {
        t.emit('differ', 16, `${S(wp.val(a))} !== ${S(wq.val(b))}: the values differ, return false.`, pic(a), [['returns', false]]);
        frames.pop();
        return false;
      }
      matched.push(a);
      t.emit('equal', 16, `Both hold ${S(wp.val(a))}: the values match, so compare the children.`, pic(a));
      t.emit('recurse', 17, `Compare the left children: same(${wp.label(wp.left(a))}, ${wq.label(wq.left(b))}).`, pic(a));
      const l = same(wp.left(a), wq.left(b));
      if (!l) {
        t.emit('stop', 17, `The left pair under ${S(wp.val(a))} differs, so && skips the right pair: return false.`, pic(a), [['returns', false]]);
        frames.pop();
        return false;
      }
      t.emit('recurse', 17, `The left pair under ${S(wp.val(a))} matches. Compare the right children: same(${wp.label(wp.right(a))}, ${wq.label(wq.right(b))}).`, pic(a));
      const r = same(wp.right(a), wq.right(b));
      t.emit('combine', 17, `The right pair under ${S(wp.val(a))} ${r ? 'matches too: return true' : 'differs: return false'}.`, pic(a), [['returns', r]]);
      frames.pop();
      return r;
    };
    t.emit('call', 19, `Compare the two roots: same(${wp.label(wp.root)}, ${wq.label(wq.root)}).`, pic(wp.root));
    const ans = same(wp.root, wq.root);
    t.emit('return', 19, ans ? 'Every pair matched: the trees are identical, return true.' : 'A difference was found: return false.', pic(null), [['answer', ans]]);
    return ans;
  },
  // Independent check: the canonical level arrays are equal exactly when the trees are.
  oracle: ({ p, q }) => JSON.stringify(p) === JSON.stringify(q),
  format: (o) => S(o),
  teaching: {
    statement: 'Given two binary trees, decide whether they are identical: the same shape, with the same value in every matching position. Two empty trees are identical.',
    inputFormat: 'Two trees, each written level by level with null (or #) for a missing child, e.g. 4, 7, -2, null, 5. Write null alone for an empty tree.',
    outputFormat: 'true if the trees are identical, otherwise false.',
    intuition: 'Stand on the two roots at once. They match if both are empty, or both hold the same value and their left children match and their right children match. Walk both trees in step and stop at the first difference.',
    bruteForce: 'Write each tree as text in preorder with a # for every empty spot, then compare the two strings. O(n + m) time and memory, and both trees are always written in full.',
    optimal: 'Paired recursion same(a, b): empty pairs decide by emptiness, different values give false, otherwise compare left pairs and then right pairs. O(n) time, O(h) stack, stops at the first difference.',
    edgeCases: ['Two empty trees are identical; one empty and one not are not.', 'The same values in a different shape (a left child against a right child) are not identical.', 'Trees that differ only in one deep value must be walked all the way down to that value.'],
    mistakes: ['Comparing only the values in some traversal order, without null markers, so different shapes look equal.', 'Reading a.val before checking for null, which crashes on an empty spot.', 'Comparing a.left with b.right, which checks for mirror images instead of equality.'],
    hints: ['When do two empty spots match? A node and an empty spot?', 'If the two roots hold the same value, what is left to check?', 'Can you stop as soon as you find one difference?'],
    interview: 'Give the paired recursion directly; it is the template for symmetric trees, subtree checks and tree merging. Mention that serialising with null markers also works and is the basis of "is this a subtree" with string matching.',
  },
  examples: [
    { name: 'Same tree', raw: { p: '9, -3, 6, null, 2, 4', q: '9, -3, 6, null, 2, 4' }, why: 'Every pair matches, so the walk visits every node and every empty spot.' },
    { name: 'One value differs', raw: { p: '9, -3, 6, null, 2, 4', q: '9, -3, 6, null, 2, 5' }, why: 'Same shape; the walk only finds the difference at the last leaf.' },
    { name: 'Same values, other side', raw: { p: '1, 8', q: '1, null, 8' }, why: 'Both trees hold 1 and 8, but the 8 hangs on different sides; the # markers tell them apart.' },
    { name: 'Roots differ', raw: { p: '3, 3, 3', q: '2, 3, 3' }, why: 'The roots already differ: the paired walk stops at once while the text version still writes both trees.' },
    { name: 'Both empty', raw: { p: 'null', q: 'null' }, why: 'Two empty trees are identical.' },
    { name: 'One empty', raw: { p: '0', q: 'null' }, why: 'A single node against nothing: not identical.' },
  ],
};

// ───────────────────────────── 319 Balanced binary tree ─────────────────────────────

/** A complete tree of n random values as text: every level full except the last, filled from the left. */
function completeTree(rand: () => number, n: number): string {
  return n === 0 ? 'null' : Array.from({ length: n }, () => S(randInt(rand, 1, 99))).join(', ');
}

const balancedBrute: Approach<TreeIn, boolean> = {
  key: 'brute',
  name: 'Measure both heights at every node',
  idea: 'Visit every node and measure the heights of its two subtrees from scratch with a separate height function; fail if they differ by more than one. Correct, but a node deep in the tree is measured again for every ancestor above it, so a tall tree costs O(n²).',
  listing: solveFn(
    'tree',
    BUILD,
    `  function height(node) {
    if (node === null) return 0;
    return 1 + Math.max(height(node.left), height(node.right));
  }
  function balanced(node) {
    if (node === null) return true;
    const lh = height(node.left);
    const rh = height(node.right);
    if (Math.abs(lh - rh) > 1) return false;
    return balanced(node.left) && balanced(node.right);
  }
  return balanced(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 20, 22],
  notes: [
    fnNote('decides whether every node’s two subtrees differ in height by at most one'),
    ...buildNotes(2),
    N(10, 'Defines height, which counts the levels of one subtree.', 'Balance is a statement about heights, so a way to measure a height is needed first.', 'height calls itself on both children and keeps the larger answer.', 'A separate measuring function is the most direct reading of the definition, and the source of the repeated work.', 'Any check that compares the sizes of two subtrees.'),
    N(11, 'An empty subtree has height 0.', 'This base case stops the measuring below every leaf.', 'A leaf then measures 1 + max(0, 0) = 1.', 'Returning 0 for null keeps leaves from needing their own case.', 'The base case of a bottom-up tree measure.'),
    N(12, 'A real node is one level plus its taller subtree.', 'The longest way down from here goes through this node and then the taller side.', 'Both children are measured in full before Math.max picks the larger.', 'The whole subtree is walked every time this is called, which is the cost of the brute force.', 'Computing a tree’s height recursively.'),
    N(14, 'Defines balanced, which checks one subtree.', 'A tree is balanced when its root is balanced and both of its subtrees are balanced.', 'balanced calls height twice for the node itself, then itself on both children.', 'Checking top-down reads like the definition; the next approach checks bottom-up instead.', 'Top-down validation of a tree property.'),
    N(15, 'An empty subtree is balanced.', 'There are no nodes in it that could break the rule.', 'Returns true and stops the recursion below every leaf.', 'Treating null as balanced means a leaf needs no special case.', 'The base case of a recursive check.'),
    N(16, 'Measures the left subtree’s height.', 'The rule compares the two heights below this node.', 'This walks the whole left subtree, even if it was measured before for an ancestor.', 'Nothing is remembered between calls, so the same subtree is measured again and again.', 'Comparing two subtrees by a measure.'),
    N(17, 'Measures the right subtree’s height.', 'The other side of the comparison.', 'Walks the whole right subtree.', 'Same as the left side, and just as repeated.', 'Comparing two subtrees by a measure.'),
    N(18, 'Fails if the heights differ by more than one.', 'That is exactly what makes a node unbalanced.', 'Math.abs takes the size of the difference regardless of which side is taller.', 'One unbalanced node makes the whole tree unbalanced, so false can be returned at once.', 'Checking a local condition inside a recursive validation.'),
    N(19, 'Checks every node of the left subtree, then of the right.', 'This node is fine, but the rule must hold at every node below it too.', '&& skips the right subtree once the left one has failed.', 'Short-circuiting stops early, but each call still pays for its own height measurements.', 'Combining the answers of two recursive checks.'),
    N(21, 'Checks the whole tree from the root.', 'The tree is balanced exactly when the root’s subtree is.', 'An empty tree reaches line 15 and gives true.', 'No separate empty check is needed.', 'Kicking off a recursive check.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(h)', reason: 'balanced runs height on both children of every node, and each height call walks its whole subtree. A node at depth d is measured once for each of its d ancestors, so a chain costs about n²/2 visits (n log n when the tree is already balanced). The call stack stays within the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const ok: number[] = [];
    const pic = (cur: number | null) => w.viz({ current: cur, visited: ok, waiting: innermostFirst(frames), output: [ok.map((id) => w.val(id))] });
    t.emit('define', 10, 'height(node) is defined: it counts the levels of one subtree.', pic(null));
    const height = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'height(null) = 0: an empty subtree has no levels.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 11, `height(${w.label(id)}): a real node, so measure both of its subtrees.`, pic(id));
      const h = 1 + Math.max(height(w.left(id)), height(w.right(id)));
      t.emit('combine', 12, `height(${w.label(id)}) = ${S(h)}.`, pic(id), [['returns', h]]);
      frames.pop();
      return h;
    };
    t.emit('define', 14, 'balanced(node) is defined: it checks the rule at node, then below it. The waiting row is the call stack, innermost first; the output row lists nodes found balanced.', pic(null));
    const balanced = (id: number | null): boolean => {
      if (id === null) {
        t.emit('base', 15, 'balanced(null): an empty subtree is balanced.', pic(frames[frames.length - 1] ?? null), [['returns', true]]);
        return true;
      }
      frames.push(id);
      t.emit('enter', 15, `balanced(${w.label(id)}): check the heights below it.`, pic(id));
      t.emit('measure', 16, `Measure the left subtree of ${w.label(id)} from scratch: height(${w.label(w.left(id))}).`, pic(id));
      const lh = height(w.left(id));
      t.emit('measure', 17, `lh = ${S(lh)}. Now measure the right subtree from scratch: height(${w.label(w.right(id))}).`, pic(id), [['lh', lh]]);
      const rh = height(w.right(id));
      const bad = Math.abs(lh - rh) > 1;
      t.emit('compare', 18, bad ? `|${S(lh)} − ${S(rh)}| = ${S(Math.abs(lh - rh))} > 1: ${w.label(id)} is unbalanced, return false.` : `|${S(lh)} − ${S(rh)}| = ${S(Math.abs(lh - rh))} ≤ 1: ${w.label(id)} itself is fine.`, pic(id), [['lh', lh], ['rh', rh]]);
      if (bad) {
        frames.pop();
        return false;
      }
      t.emit('recurse', 19, `Check every node in the left subtree of ${w.label(id)}: balanced(${w.label(w.left(id))}).`, pic(id));
      const l = balanced(w.left(id));
      if (!l) {
        t.emit('stop', 19, `The left subtree of ${w.label(id)} is unbalanced, so && skips the right: return false.`, pic(id), [['returns', false]]);
        frames.pop();
        return false;
      }
      t.emit('recurse', 19, `The left subtree of ${w.label(id)} is balanced. Check the right: balanced(${w.label(w.right(id))}).`, pic(id));
      const r = balanced(w.right(id));
      frames.pop();
      if (r) ok.push(id);
      t.emit('combine', 19, r ? `Both subtrees of ${w.label(id)} are balanced: return true.` : `The right subtree of ${w.label(id)} is unbalanced: return false.`, pic(id), [['returns', r]]);
      return r;
    };
    t.emit('call', 21, `Check the whole tree: balanced(${w.label(w.root)}).`, pic(w.root));
    const ans = balanced(w.root);
    t.emit('return', 21, ans ? 'Every node passed: the tree is balanced, return true.' : 'Some node failed: return false.', pic(null), [['answer', ans]]);
    return ans;
  },
};

/** Independent check: every node's subtree heights, measured level by level with a queue. */
function balancedOracle(tree: ReadonlyArray<number | null>): boolean {
  const levels = (n: TreeNode | null): number => {
    let count = 0;
    let row = n === null ? [] : [n];
    while (row.length > 0) {
      count++;
      row = row.flatMap((x) => [x.left, x.right].filter((c): c is TreeNode => c !== null));
    }
    return count;
  };
  const all: TreeNode[] = [];
  const stack: Array<TreeNode | null> = [rootOf(tree)];
  for (let n = stack.pop(); n !== undefined; n = stack.pop()) {
    if (n === null) continue;
    all.push(n);
    stack.push(n.left, n.right);
  }
  return all.every((n) => Math.abs(levels(n.left) - levels(n.right)) <= 1);
}

export const treeBalanced: AlgorithmDef<TreeIn, boolean> = {
  id: 'tree-balanced',
  title: 'Check for a balanced binary tree',
  source: credit(53, 'Check for balanced binary tree', 319, 'check-for-balanced-binary-tree'),
  family: 'tree',
  catalogueIds: ['t0053'],
  optimalName: 'Heights bottom-up, −1 means unbalanced',
  approaches: [balancedBrute],
  ...treeInput(0, 'The original allows up to 100,000 nodes with values from 1; negative values are accepted here too.'),
  generate: (rand: () => number) => ({ tree: rand() < 0.3 ? completeTree(rand, randInt(rand, 0, 15)) : randomTree(rand, 0, 15) }),
  listing: solveFn(
    'tree',
    BUILD,
    `  function check(node) {
    if (node === null) return 0;
    const lh = check(node.left);
    if (lh === -1) return -1;
    const rh = check(node.right);
    if (rh === -1) return -1;
    if (Math.abs(lh - rh) > 1) return -1;
    return 1 + Math.max(lh, rh);
  }
  return check(root) !== -1;`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 20],
  notes: [
    fnNote('decides whether every node’s two subtrees differ in height by at most one, in one pass'),
    ...buildNotes(2),
    N(10, 'Defines check, which returns a subtree’s height, or −1 if it is unbalanced.', 'One number carries both answers: a real height means "balanced so far", −1 means "already failed".', 'Heights are never negative, so −1 cannot be mistaken for one.', 'Returning a pair [balanced, height] works too; the sentinel keeps it to one number.', 'Bottom-up checks that need a measure and a verdict together.'),
    N(11, 'An empty subtree is balanced with height 0.', 'The base case under every leaf.', 'A leaf then gets 1 + max(0, 0) = 1.', 'Returning 0, not −1, because empty is perfectly balanced.', 'The base case of a bottom-up tree measure.'),
    N(12, 'Gets the left subtree’s height, or −1.', 'Children are finished before their parent: this is postorder.', 'The call checks the whole left subtree once and reports back.', 'Each subtree is measured exactly once, by the call that owns it.', 'Asking a child subtree for its answer.'),
    N(13, 'Passes a failure straight up.', 'If anything below on the left is unbalanced, the whole tree is, and the right side need not be looked at.', 'Returns −1 at once, so every ancestor also returns −1.', 'Stopping here saves walking the right subtree for nothing.', 'Propagating a failure out of a recursion.'),
    N(14, 'Gets the right subtree’s height, or −1.', 'The left side passed, so the right side decides the rest.', 'Same call on the other child.', 'Only reached when the left side was balanced.', 'Asking the second child for its answer.'),
    N(15, 'Passes a failure from the right straight up.', 'An unbalanced node anywhere on the right also makes the whole tree unbalanced.', 'Returns −1 at once.', 'The same early exit as on the left.', 'Propagating a failure out of a recursion.'),
    N(16, 'Fails if this node’s two heights differ by more than one.', 'Both subtrees are balanced, so this node is the only place left to break the rule.', 'Math.abs gives the size of the difference.', 'Checking here, with heights already in hand, costs O(1) instead of two new walks.', 'Checking a local condition on the way back up.'),
    N(17, 'Returns this subtree’s height.', 'The parent needs the height to check its own balance.', '1 for this node plus the taller side.', 'The height comes for free from the answers already returned.', 'The combine step of a postorder computation.'),
    N(19, 'The tree is balanced unless the root’s check returned −1.', 'Any −1 anywhere has been carried up to the root.', 'An empty tree returns 0, which is not −1, so it is balanced.', 'Comparing with −1 turns the height back into a yes/no answer.', 'Reading the verdict out of a sentinel value.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Every node is checked once, after its children, and each check is constant work on two returned numbers; a failure stops the walk early. The call stack is as deep as the tree’s height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const done: number[] = [];
    const heights: number[] = [];
    const pic = (cur: number | null) => w.viz({ current: cur, visited: done, waiting: innermostFirst(frames), output: [heights] });
    t.emit('define', 10, 'check(node) is defined: it returns the height of node’s subtree, or −1 if something in it is unbalanced. The output row lists heights as calls finish.', pic(null));
    const check = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'check(null) = 0: an empty subtree is balanced and has no levels.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 11, `check(${w.label(id)}): a real node. The waiting row is the call stack, innermost first.`, pic(id));
      t.emit('recurse', 12, `Check the left subtree of ${w.label(id)}: check(${w.label(w.left(id))}).`, pic(id));
      const lh = check(w.left(id));
      t.emit('left', 13, lh === -1 ? `The left side of ${w.label(id)} returned −1: pass the failure up, return −1.` : `lh = ${S(lh)}: the left side of ${w.label(id)} is balanced, carry on.`, pic(id), [['lh', lh]]);
      if (lh === -1) {
        frames.pop();
        return -1;
      }
      t.emit('recurse', 14, `Check the right subtree of ${w.label(id)}: check(${w.label(w.right(id))}).`, pic(id));
      const rh = check(w.right(id));
      t.emit('right', 15, rh === -1 ? `The right side of ${w.label(id)} returned −1: pass the failure up, return −1.` : `rh = ${S(rh)}: the right side of ${w.label(id)} is balanced too.`, pic(id), [['rh', rh]]);
      if (rh === -1) {
        frames.pop();
        return -1;
      }
      const bad = Math.abs(lh - rh) > 1;
      t.emit('compare', 16, bad ? `|${S(lh)} − ${S(rh)}| = ${S(Math.abs(lh - rh))} > 1: ${w.label(id)} is unbalanced, return −1.` : `|${S(lh)} − ${S(rh)}| = ${S(Math.abs(lh - rh))} ≤ 1: ${w.label(id)} is balanced.`, pic(id), [['lh', lh], ['rh', rh]]);
      frames.pop();
      if (bad) return -1;
      const h = 1 + Math.max(lh, rh);
      done.push(id);
      heights.push(h);
      t.emit('combine', 17, `Return the height of ${w.label(id)}: 1 + max(${S(lh)}, ${S(rh)}) = ${S(h)}.`, pic(id), [['returns', h]]);
      return h;
    };
    t.emit('call', 19, `Check the whole tree: check(${w.label(w.root)}).`, pic(w.root));
    const res = check(w.root);
    const ans = res !== -1;
    t.emit('return', 19, ans ? `check returned the height ${S(res)}, not −1: the tree is balanced, return true.` : 'check returned −1: the tree is not balanced, return false.', pic(null), [['answer', ans]]);
    return ans;
  },
  oracle: ({ tree }) => balancedOracle(tree),
  format: (o) => S(o),
  teaching: {
    statement: 'Given a binary tree, decide whether it is height-balanced: at every node, the heights of the left and right subtrees differ by at most one. An empty tree is balanced.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 6, 2, 9, 4, null, 7, 1. Write null alone for an empty tree.',
    outputFormat: 'true if the tree is balanced, otherwise false.',
    intuition: 'Balance needs heights, and heights are built bottom-up. So compute each subtree’s height once, on the way back up, and check the rule right there; if a subtree fails, report −1 instead of a height so everyone above knows.',
    bruteForce: 'At every node, call a separate height function on both children and compare; then recurse into both children. Heights are recomputed for every ancestor, so O(n²) for a tall tree.',
    optimal: 'One postorder pass returning the height, or −1 as soon as any node breaks the rule. O(n) time, O(h) stack.',
    edgeCases: ['An empty tree, and a single node, are balanced.', 'The root can look fine (equal heights on both sides) while a node lower down is unbalanced.', 'A chain of three nodes is already unbalanced at its top.'],
    mistakes: ['Checking the rule only at the root, which misses unbalanced nodes lower down.', 'Forgetting to pass −1 up, so a failure deep in the tree is lost when its parent computes a height from it.', 'Using the count of nodes instead of the height of each subtree.'],
    hints: ['What do you need to know about both subtrees to judge one node?', 'Can you get each height while checking, instead of measuring again?', 'How can one returned number also say "this already failed"?'],
    interview: 'Say why the naive version is O(n²) (heights recomputed for every ancestor) and how returning the height from the check removes the repetition. The −1 sentinel is a common trick; a [ok, height] pair is the clearer alternative.',
  },
  examples: [
    { name: 'Balanced, not full', raw: { tree: '6, 2, 9, 4, null, 7, 1' }, why: 'Node 2 has only one child, yet every node is within one level: balanced.' },
    { name: 'Root looks fine', raw: { tree: '10, 4, 12, 2, null, null, 15, 1, null, null, 20' }, why: 'Both sides of the root have height 3, but node 4 has height 2 on its left and 0 on its right.' },
    { name: 'Fails on the right', raw: { tree: '5, 8, 3, null, null, null, 1, 2' }, why: 'The left side is a single leaf; node 3 on the right is unbalanced, so the right check returns −1.' },
    { name: 'Short chain', raw: { tree: '7, null, 7, null, 7' }, why: 'Three nodes in a line with repeated values: the root has heights 0 and 2.' },
    { name: 'Single node', raw: { tree: '42' }, why: 'One node: both subtrees are empty, so it is balanced.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes at all: balanced by definition.' },
  ],
};

// ───────────────────────────── 320 Diameter ─────────────────────────────

const diameterBrute: Approach<TreeIn, number> = {
  key: 'brute',
  name: 'Measure both heights at every node',
  idea: 'The longest path bends at some highest node, and its length there is the left height plus the right height. So visit every node, measure both heights from scratch, and keep the largest sum. Correct, but every subtree is measured again for each ancestor: O(n²) on a tall tree.',
  listing: solveFn(
    'tree',
    BUILD,
    `  function height(node) {
    if (node === null) return 0;
    return 1 + Math.max(height(node.left), height(node.right));
  }
  let best = 0;
  function visit(node) {
    if (node === null) return;
    best = Math.max(best, height(node.left) + height(node.right));
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 20, 23],
  notes: [
    fnNote('returns the number of edges on the longest path between any two nodes'),
    ...buildNotes(2),
    N(10, 'Defines height, which counts the levels of one subtree.', 'The longest path through a node goes down its left side as far as possible and down its right side as far as possible.', 'height calls itself on both children and keeps the larger answer.', 'A separate measuring function is the plain reading of the idea, and the source of the repeated work.', 'Any computation that needs the depth of a subtree.'),
    N(11, 'An empty subtree has height 0.', 'Below a leaf there is nothing to go down into.', 'A leaf then measures 1, so the edge from a parent to that leaf counts once.', 'Counting levels makes height(child) exactly the number of edges from the parent down to the deepest node there.', 'The base case of a bottom-up tree measure.'),
    N(12, 'A real node is one level plus its taller subtree.', 'The deepest point below this node is down its taller side.', 'Both children are measured in full before Math.max picks the larger.', 'Every call walks its whole subtree, which is why calling it for every node is slow.', 'Computing a tree’s height recursively.'),
    N(14, 'best holds the longest path found so far, in edges.', 'Every node is tried as the bend of the path; the answer is the best of them.', 'It starts at 0: a single node is a path of no edges.', 'A variable outside visit lets every call update the same record.', 'Keeping a running maximum during a tree walk.'),
    N(15, 'Defines visit, which tries every node of a subtree as the bend.', 'The longest path has one highest node; trying all of them is sure to find it.', 'visit handles the node, then calls itself on both children.', 'Plain preorder; the order does not matter because each node is measured from scratch.', 'Trying every node as a candidate.'),
    N(16, 'Stops at an empty subtree.', 'An empty spot cannot be the bend of a path.', 'Returns at once.', 'Checking the node itself keeps one base case.', 'The base case of a recursive walk.'),
    N(17, 'Measures the path bending here and keeps it if it is the longest.', 'Going down the left as far as possible and down the right as far as possible gives height(left) + height(right) edges.', 'Two fresh height walks, then Math.max with the record.', 'This line is the cost: it walks the whole subtree below the node every time.', 'Scoring one candidate in an exhaustive search.'),
    N(18, 'Tries every node in the left subtree as the bend.', 'The longest path may sit entirely on the left, never touching this node.', 'Recursion covers that whole subtree.', 'Every node must be tried; there is no way to know which one wins.', 'Walking into a child subtree.'),
    N(19, 'Tries every node in the right subtree as the bend.', 'Or it may sit entirely on the right.', 'Same as the left side, on the other child.', 'Left then right; the order does not change the maximum.', 'Walking into the second subtree.'),
    N(21, 'Starts the search at the root.', 'Every node of the tree is under the root.', 'An empty tree returns at once and best stays 0.', 'No special case for an empty tree is needed.', 'Kicking off a recursive helper.'),
    N(22, 'Returns the longest path found, in edges.', 'Every node has been tried as the bend.', 'A single node gives 0.', 'The diameter counts edges, not nodes, so a two-node path is 1.', 'Reading the result of a running maximum.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(h)', reason: 'visit calls height on both children of every node, and each call walks that whole subtree. A node at depth d is measured once for every ancestor, about n²/2 work on a chain (n log n when balanced). The call stack stays within the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const tried: number[] = [];
    let best = 0;
    const pic = (cur: number | null) => w.viz({ current: cur, visited: tried, waiting: innermostFirst(frames), output: [[best]] });
    t.emit('define', 10, 'height(node) is defined: it counts the levels of one subtree.', pic(null));
    const height = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'height(null) = 0: nothing below this spot.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 11, `height(${w.label(id)}): a real node, so measure both of its subtrees.`, pic(id));
      const h = 1 + Math.max(height(w.left(id)), height(w.right(id)));
      t.emit('combine', 12, `height(${w.label(id)}) = ${S(h)}.`, pic(id), [['returns', h]]);
      frames.pop();
      return h;
    };
    t.emit('init', 14, 'best = 0: no path found yet. The output row shows best.', pic(null), [['best', 0]]);
    t.emit('define', 15, 'visit(node) is defined: it tries every node below as the bend of the path. The waiting row is the call stack, innermost first.', pic(null));
    const visit = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 16, 'visit(null): an empty spot cannot be the bend of a path.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 16, `visit(${w.label(id)}): try it as the bend. Measure both sides from scratch.`, pic(id));
      const lh = height(w.left(id));
      const rh = height(w.right(id));
      const old = best;
      best = Math.max(best, lh + rh);
      tried.push(id);
      t.emit('score', 17, `Through ${w.label(id)}: ${S(lh)} + ${S(rh)} = ${S(lh + rh)} edge(s). ${lh + rh > old ? `New best: ${S(best)}.` : `best stays ${S(best)}.`}`, pic(id), [['lh', lh], ['rh', rh], ['best', best]]);
      t.emit('recurse', 18, `Try every node in the left subtree of ${w.label(id)}: visit(${w.label(w.left(id))}).`, pic(id));
      visit(w.left(id));
      t.emit('recurse', 19, `Back at ${w.label(id)}: try the right subtree, visit(${w.label(w.right(id))}).`, pic(id));
      visit(w.right(id));
      frames.pop();
    };
    t.emit('call', 21, `Start at the root: visit(${w.label(w.root)}).`, pic(w.root));
    visit(w.root);
    t.emit('return', 22, `Every node was tried: the diameter is ${S(best)} edge(s).`, pic(null), [['answer', best]]);
    return best;
  },
};

export const treeDiameter: AlgorithmDef<TreeIn, number> = {
  id: 'tree-diameter',
  title: 'Diameter of a binary tree',
  source: credit(29, 'Diameter of Binary Tree', 320, 'diameter-of-binary-tree'),
  family: 'tree',
  catalogueIds: ['t0029'],
  optimalName: 'One pass: heights up, best bend on the side',
  approaches: [diameterBrute],
  ...treeInput(0, 'The original allows up to 10,000 nodes with values from -100 to 100 and guarantees at least one; an empty tree is accepted here and has diameter 0.'),
  listing: solveFn(
    'tree',
    BUILD,
    `  let best = 0;
  function height(node) {
    if (node === null) return 0;
    const lh = height(node.left);
    const rh = height(node.right);
    best = Math.max(best, lh + rh);
    return 1 + Math.max(lh, rh);
  }
  height(root);
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 20],
  notes: [
    fnNote('returns the number of edges on the longest path between any two nodes, in one pass'),
    ...buildNotes(2),
    N(10, 'best holds the longest path found so far, in edges.', 'The answer is not the root’s height but the best bend anywhere, so it is recorded on the side.', 'It starts at 0: a single node is a path of no edges.', 'A variable outside the recursion lets every call update one record while returning something else.', 'Recursions that return one thing and collect another.'),
    N(11, 'Defines height, which returns a subtree’s height and scores its root as a bend.', 'The height a node needs for its own score is exactly what its children return anyway.', 'Postorder: both children first, then this node.', 'Merging the measuring and the scoring is what removes the repeated walks.', 'Postorder computations that also track a global best.'),
    N(12, 'An empty subtree has height 0.', 'The base case under every leaf.', 'A leaf then has height 1 and scores 0 + 0 = 0.', 'Returning 0 for null means a leaf needs no special case.', 'The base case of a bottom-up tree measure.'),
    N(13, 'Gets the left subtree’s height.', 'The deepest point on the left decides how far a path can go down that side.', 'This call also scores every node on the left as a bend.', 'Each subtree is measured once, by the call that owns it.', 'Asking a child subtree for its answer.'),
    N(14, 'Gets the right subtree’s height.', 'The same for the right side.', 'Same call on the other child.', 'Both heights are needed; neither side can be skipped.', 'Asking the second child for its answer.'),
    N(15, 'Scores this node as the bend and keeps the record.', 'A path bending here goes lh edges down the left and rh edges down the right.', 'Math.max keeps the larger of the record and lh + rh.', 'The score uses heights already in hand, so it costs O(1).', 'Updating a running maximum on the way back up.'),
    N(16, 'Returns this subtree’s height to the parent.', 'The parent’s own score needs to know how deep it can go through this child.', '1 for this node plus the taller side.', 'Returning the height, not the diameter, is the key: a path through the parent can use only one side of this node.', 'The combine step of a postorder computation.'),
    N(18, 'Runs the pass from the root.', 'Every node gets scored while the heights come back up.', 'The returned height of the root is not needed, only the side effect on best.', 'Ignoring the return value is fine; best already holds the answer.', 'Running a recursion for its side effect.'),
    N(19, 'Returns the longest path found, in edges.', 'Every node has been scored as a bend.', 'An empty tree and a single node both give 0.', 'Edges, not nodes: a three-node chain has diameter 2.', 'Reading the result of a running maximum.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and does constant work with the two heights its children return. The call stack is as deep as the height h (n for a chain).' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const done: number[] = [];
    let best = 0;
    const pic = (cur: number | null) => w.viz({ current: cur, visited: done, waiting: innermostFirst(frames), output: [[best]] });
    t.emit('init', 10, 'best = 0: no path found yet. The output row shows best.', pic(null), [['best', 0]]);
    t.emit('define', 11, 'height(node) is defined: it returns the subtree’s height and scores node as the bend of a path. The waiting row is the call stack, innermost first.', pic(null));
    const height = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 12, 'height(null) = 0: nothing below this spot.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 12, `height(${w.label(id)}): a real node.`, pic(id));
      t.emit('recurse', 13, `Measure the left subtree of ${w.label(id)}: height(${w.label(w.left(id))}).`, pic(id));
      const lh = height(w.left(id));
      t.emit('recurse', 14, `lh = ${S(lh)}. Measure the right subtree of ${w.label(id)}: height(${w.label(w.right(id))}).`, pic(id), [['lh', lh]]);
      const rh = height(w.right(id));
      const old = best;
      best = Math.max(best, lh + rh);
      t.emit('score', 15, `Bend at ${w.label(id)}: ${S(lh)} + ${S(rh)} = ${S(lh + rh)} edge(s). ${lh + rh > old ? `New best: ${S(best)}.` : `best stays ${S(best)}.`}`, pic(id), [['lh', lh], ['rh', rh], ['best', best]]);
      const h = 1 + Math.max(lh, rh);
      frames.pop();
      done.push(id);
      t.emit('combine', 16, `Return the height of ${w.label(id)}: 1 + max(${S(lh)}, ${S(rh)}) = ${S(h)}.`, pic(id), [['returns', h]]);
      return h;
    };
    t.emit('call', 18, `Run the pass from the root: height(${w.label(w.root)}).`, pic(w.root));
    height(w.root);
    t.emit('return', 19, `Every node was scored: the diameter is ${S(best)} edge(s).`, pic(null), [['answer', best]]);
    return best;
  },
  oracle: ({ tree }) => allPaths(tree).edges,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a binary tree, return its diameter: the number of edges on the longest path between any two nodes. The path does not have to pass through the root. An empty tree or a single node has diameter 0.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 1, 2, null, 3, 4, 5, null, null, 6. Write null alone for an empty tree.',
    outputFormat: 'One whole number: the length of the longest path, counted in edges.',
    intuition: 'Any path has one highest node where it bends. From there it runs down the left as deep as possible and down the right as deep as possible, so its length is height(left) + height(right). Compute heights bottom-up and score every node as you pass it.',
    bruteForce: 'For every node, measure both subtree heights with a separate function and keep the largest sum. O(n²) for a tall tree, because subtrees are measured again for each ancestor.',
    optimal: 'One postorder pass: each call returns its height, and before returning updates best with left height + right height. O(n) time, O(h) stack.',
    edgeCases: ['A single node, or an empty tree, has diameter 0.', 'The longest path may sit entirely inside one subtree and never touch the root.', 'A chain of k nodes has diameter k − 1.'],
    mistakes: ['Returning the diameter instead of the height from the recursion, so a parent combines two whole paths.', 'Counting nodes instead of edges, which is off by one.', 'Only scoring the root, which misses a longer path deep in one subtree.'],
    hints: ['Where does the longest path turn around?', 'If you know both subtree heights at a node, how long is the path bending there?', 'What should each call return so its parent can do the same?'],
    interview: 'Point out the split between what the recursion returns (height) and what it records (best). The same pattern solves maximum path sum and longest univalue path.',
  },
  examples: [
    { name: 'Path avoids the root', raw: { tree: '1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8' }, why: 'Everything hangs under node 2; the longest path bends at 2 and never uses the root.' },
    { name: 'Through the root', raw: { tree: '-4, 9, 0, 11, null, null, -6' }, why: 'Negative values; the longest path runs leaf to leaf across the root: 4 edges.' },
    { name: 'Chain', raw: { tree: '5, 5, null, 5, null, 5' }, why: 'Four nodes in a line with equal values: the diameter is 3 edges, not 4 nodes.' },
    { name: 'Single node', raw: { tree: '13' }, why: 'One node: no edges at all.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: diameter 0.' },
  ],
};

// ───────────────────────────── 321 Maximum path sum ─────────────────────────────

const pathSumInput = treeInput(1, 'The original allows up to 30,000 nodes with values from -1,000 to 1,000 and always has at least one node.');

const maxPathBrute: Approach<TreeIn, number> = {
  key: 'brute',
  name: 'Every node as the top, gains measured from scratch',
  idea: 'Every path has one highest node. For each node, compute from scratch the best sum of a path going straight down its left side and its right side (taking a side only if it adds something), add the node, and keep the largest. Correct, but each subtree is walked again for every ancestor: O(n²) on a tall tree.',
  listing: solveFn(
    'tree',
    BUILD,
    `  function down(node) {
    if (node === null) return 0;
    return node.val + Math.max(0, down(node.left), down(node.right));
  }
  let best = -Infinity;
  function visit(node) {
    if (node === null) return;
    const through = node.val + Math.max(0, down(node.left)) + Math.max(0, down(node.right));
    best = Math.max(best, through);
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 21, 24],
  notes: [
    fnNote('returns the largest sum of values along any path between two nodes'),
    ...buildNotes(2),
    N(10, 'Defines down, the best sum of a path that starts at node and only goes downwards.', 'A path through a top node is two such downward paths glued at the top.', 'down calls itself on both children and keeps the better one, or neither.', 'A separate function is the direct reading of the idea, and the cause of the repeated work.', 'Best-path-from-here measures in trees.'),
    N(11, 'An empty spot adds 0.', 'A downward path can stop at any node; stopping adds nothing.', 'Returns 0 below every leaf.', 'Returning 0, not −Infinity, makes "go no further" a choice that is always allowed.', 'The base case of a bottom-up tree measure.'),
    N(12, 'Takes this node, plus the better child path if it helps.', 'Going further down is worth it only when the best continuation is positive.', 'Math.max with 0 drops both children when both continuations are negative.', 'Each call walks its whole subtree, which is why calling it for every node is slow.', 'Choosing the best continuation in a tree.'),
    N(14, 'best holds the largest path sum found so far.', 'Every node is tried as the top; the answer is the best of them.', 'It starts at −Infinity because every value may be negative.', 'Starting at 0 would wrongly report 0 for a tree of negative values.', 'Keeping a running maximum that must accept negative answers.'),
    N(15, 'Defines visit, which tries every node of a subtree as the top.', 'The best path has one highest node; trying all of them is sure to find it.', 'visit handles the node, then calls itself on both children.', 'Plain preorder; the order does not matter since each node is measured from scratch.', 'Trying every node as a candidate.'),
    N(16, 'Stops at an empty subtree.', 'An empty spot cannot be the top of a path.', 'Returns at once.', 'Checking the node itself keeps one base case.', 'The base case of a recursive walk.'),
    N(17, 'Scores the best path whose highest node is this one.', 'It is this node plus the best downward path on each side, each side used only when positive.', 'Two fresh down walks, each clipped at 0.', 'This line is the cost: it walks both subtrees in full every time.', 'Scoring one candidate in an exhaustive search.'),
    N(18, 'Keeps the score if it is the best so far.', 'The answer is the maximum over all tops.', 'Math.max keeps the larger of the record and the new score.', 'A single number is enough; the path itself is not asked for.', 'Updating a running maximum.'),
    N(19, 'Tries every node in the left subtree as the top.', 'The best path may lie entirely on the left.', 'Recursion covers that whole subtree.', 'Every node must be tried; there is no way to know which one wins.', 'Walking into a child subtree.'),
    N(20, 'Tries every node in the right subtree as the top.', 'Or it may lie entirely on the right.', 'Same as the left side, on the other child.', 'Left then right; the order does not change the maximum.', 'Walking into the second subtree.'),
    N(22, 'Starts the search at the root.', 'Every node of the tree is under the root.', 'The tree always has at least one node here.', 'No special case is needed.', 'Kicking off a recursive helper.'),
    N(23, 'Returns the largest path sum found.', 'Every node has been tried as the top.', 'For a tree of only negative values this is the largest single value.', 'Returning the number only, as the problem asks.', 'Reading the result of a running maximum.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(h)', reason: 'visit calls down on both children of every node, and each call walks that whole subtree. A node at depth d is walked once for every ancestor, about n²/2 work on a chain. The call stack stays within the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const tried: number[] = [];
    let best = -Infinity;
    const pic = (cur: number | null) => w.viz({ current: cur, visited: tried, waiting: innermostFirst(frames), output: best === -Infinity ? [] : [[best]] });
    t.emit('define', 10, 'down(node) is defined: the best sum going straight down from node.', pic(null));
    const down = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'down(null) = 0: stopping here adds nothing.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 11, `down(${w.label(id)}): a real node, so look at both continuations.`, pic(id));
      const l = down(w.left(id));
      const r = down(w.right(id));
      const g = w.val(id) + Math.max(0, l, r);
      t.emit('combine', 12, `down(${w.label(id)}) = ${S(w.val(id))} + max(0, ${S(l)}, ${S(r)}) = ${S(g)}.`, pic(id), [['returns', g]]);
      frames.pop();
      return g;
    };
    t.emit('init', 14, 'best = −Infinity: nothing scored yet, and the answer may be negative. The output row shows best once set.', pic(null), [['best', '-Infinity']]);
    t.emit('define', 15, 'visit(node) is defined: it tries every node below as the top of a path. The waiting row is the call stack, innermost first.', pic(null));
    const visit = (id: number | null): void => {
      if (id === null) {
        t.emit('base', 16, 'visit(null): an empty spot cannot be the top of a path.', pic(frames[frames.length - 1] ?? null));
        return;
      }
      frames.push(id);
      t.emit('enter', 16, `visit(${w.label(id)}): try it as the top. Measure both sides from scratch.`, pic(id));
      const l = Math.max(0, down(w.left(id)));
      const r = Math.max(0, down(w.right(id)));
      const through = w.val(id) + l + r;
      t.emit('score', 17, `Top at ${w.label(id)}: ${S(w.val(id))} + ${S(l)} + ${S(r)} = ${S(through)} (a side counts only if positive).`, pic(id), [['left', l], ['right', r], ['through', through]]);
      const old = best;
      best = Math.max(best, through);
      tried.push(id);
      t.emit('best', 18, through > old ? `New best: ${S(best)}.` : `${S(through)} does not beat ${S(best)}; best stays.`, pic(id), [['best', best]]);
      t.emit('recurse', 19, `Try every node in the left subtree of ${w.label(id)}: visit(${w.label(w.left(id))}).`, pic(id));
      visit(w.left(id));
      t.emit('recurse', 20, `Back at ${w.label(id)}: try the right subtree, visit(${w.label(w.right(id))}).`, pic(id));
      visit(w.right(id));
      frames.pop();
    };
    t.emit('call', 22, `Start at the root: visit(${w.label(w.root)}).`, pic(w.root));
    visit(w.root);
    t.emit('return', 23, `Every node was tried as the top: the largest path sum is ${S(best)}.`, pic(null), [['answer', best]]);
    return best;
  },
};

export const treeMaxPathSum: AlgorithmDef<TreeIn, number> = {
  id: 'tree-max-path-sum',
  title: 'Maximum path sum in a binary tree',
  source: credit(20, 'Maximum path sum', 321, 'maximum-path-sum-'),
  family: 'tree',
  catalogueIds: ['t0020'],
  optimalName: 'One pass: best gain up, best bend on the side',
  approaches: [maxPathBrute],
  ...pathSumInput,
  listing: solveFn(
    'tree',
    BUILD,
    `  let best = -Infinity;
  function gain(node) {
    if (node === null) return 0;
    const left = Math.max(0, gain(node.left));
    const right = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + left + right);
    return node.val + Math.max(left, right);
  }
  gain(root);
  return best;`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 20],
  notes: [
    fnNote('returns the largest sum of values along any path between two nodes, in one pass'),
    ...buildNotes(2),
    N(10, 'best holds the largest path sum found so far.', 'The best path can bend at any node, so it is recorded on the side while the recursion returns something else.', 'It starts at −Infinity because every value may be negative.', 'Starting at 0 would wrongly report 0 for a tree of negative values.', 'Recursions that return one thing and collect another.'),
    N(11, 'Defines gain, the best sum of a path that starts at node and goes straight down.', 'A parent can extend only a straight-down path from its child; a bent path cannot be continued upwards.', 'gain also scores node as the top of a bent path before returning.', 'Merging the measuring and the scoring is what removes the repeated walks.', 'Postorder computations that also track a global best.'),
    N(12, 'An empty spot gains 0.', 'Stopping a path adds nothing.', 'Returns 0 below every leaf.', 'Returning 0 makes "go no further" always allowed.', 'The base case of a bottom-up tree measure.'),
    N(13, 'Best gain from the left side, or 0 if it would only lose.', 'A negative continuation is never worth taking; leaving it out is allowed.', 'Math.max with 0 clips a negative gain to 0.', 'Clipping here means the later lines never have to decide again.', 'Dropping harmful parts in a best-path search.'),
    N(14, 'Best gain from the right side, clipped the same way.', 'The other half of a path that bends here.', 'Same call on the other child, then Math.max with 0.', 'Both sides are needed to score this node as a top.', 'Dropping harmful parts in a best-path search.'),
    N(15, 'Scores the path whose highest node is this one.', 'It uses this node plus both clipped sides: the bent path through here.', 'Math.max keeps the larger of the record and the new score.', 'The score uses gains already in hand, so it costs O(1).', 'Updating a running maximum on the way back up.'),
    N(16, 'Returns the best straight-down path from this node.', 'The parent can continue through this node into only one side.', 'This node plus the better of the two clipped sides.', 'Returning the bent sum here would let the parent build a path that forks, which is not a path.', 'The combine step of a postorder computation.'),
    N(18, 'Runs the pass from the root.', 'Every node is scored while the gains come back up.', 'The root’s own gain is not needed, only the effect on best.', 'Ignoring the return value is fine; best already holds the answer.', 'Running a recursion for its side effect.'),
    N(19, 'Returns the largest path sum found.', 'Every node has been scored as a top.', 'For a tree of only negative values this is the largest single value.', 'Returning the number only, as the problem asks.', 'Reading the result of a running maximum.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and does constant work with the two gains its children return. The call stack is as deep as the height h (n for a chain).' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const done: number[] = [];
    let best = -Infinity;
    const pic = (cur: number | null) => w.viz({ current: cur, visited: done, waiting: innermostFirst(frames), output: best === -Infinity ? [] : [[best]] });
    t.emit('init', 10, 'best = −Infinity: nothing scored yet, and the answer may be negative. The output row shows best once set.', pic(null), [['best', '-Infinity']]);
    t.emit('define', 11, 'gain(node) is defined: it returns the best straight-down sum from node, and scores node as the top of a bent path. The waiting row is the call stack, innermost first.', pic(null));
    const gain = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 12, 'gain(null) = 0: stopping here adds nothing.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 12, `gain(${w.label(id)}): a real node.`, pic(id));
      const lg = gain(w.left(id));
      const left = Math.max(0, lg);
      t.emit('left', 13, lg < 0 ? `The left side of ${w.label(id)} gains ${S(lg)}, which would only lose: use 0.` : `The left side of ${w.label(id)} gains ${S(left)}.`, pic(id), [['left', left]]);
      const rg = gain(w.right(id));
      const right = Math.max(0, rg);
      t.emit('right', 14, rg < 0 ? `The right side of ${w.label(id)} gains ${S(rg)}, which would only lose: use 0.` : `The right side of ${w.label(id)} gains ${S(right)}.`, pic(id), [['right', right]]);
      const through = w.val(id) + left + right;
      const old = best;
      best = Math.max(best, through);
      t.emit('score', 15, `Top at ${w.label(id)}: ${S(w.val(id))} + ${S(left)} + ${S(right)} = ${S(through)}. ${through > old ? `New best: ${S(best)}.` : `best stays ${S(best)}.`}`, pic(id), [['through', through], ['best', best]]);
      const g = w.val(id) + Math.max(left, right);
      frames.pop();
      done.push(id);
      t.emit('combine', 16, `Return gain(${w.label(id)}) = ${S(w.val(id))} + max(${S(left)}, ${S(right)}) = ${S(g)}: one side only, so the parent can extend it.`, pic(id), [['returns', g]]);
      return g;
    };
    t.emit('call', 18, `Run the pass from the root: gain(${w.label(w.root)}).`, pic(w.root));
    gain(w.root);
    t.emit('return', 19, `Every node was scored: the largest path sum is ${S(best)}.`, pic(null), [['answer', best]]);
    return best;
  },
  oracle: ({ tree }) => allPaths(tree).sum,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a non-empty binary tree, return the largest sum of node values along any path. A path is a sequence of nodes joined by edges, each node used at most once; it needs at least one node and does not have to pass through the root.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. -3, 8, 6, null, null, -1, 12. At least one node.',
    outputFormat: 'One whole number: the largest path sum (negative when every value is negative).',
    intuition: 'Every path has one highest node; below it the path goes straight down on the left and straight down on the right. So compute, bottom-up, the best straight-down gain from each node, dropping a side when it is negative, and score each node as the top on the way.',
    bruteForce: 'For every node as the top, compute the best downward sums of both sides from scratch and keep the best total. O(n²) for a tall tree.',
    optimal: 'One postorder pass: gain(node) clips both child gains at 0, updates best with node + left + right, and returns node + the larger side. O(n) time, O(h) stack.',
    edgeCases: ['All values negative: the answer is the single largest value, not 0.', 'A single node: the answer is its value.', 'The best path may bend inside one subtree and never touch the root.'],
    mistakes: ['Starting best at 0, which gives 0 for an all-negative tree.', 'Returning node + left + right to the parent, which lets a path fork.', 'Not clipping negative gains, so a bad subtree drags the sum down.'],
    hints: ['Where is the highest node of any path?', 'What can a parent use from its child: a bent path or a straight one?', 'When is it better to stop a path than to extend it?'],
    interview: 'Show the split between what is returned (best straight-down gain) and what is recorded (best bent path), exactly as in the diameter problem, with clipping at 0 as the extra twist.',
  },
  examples: [
    { name: 'Across a negative root', raw: { tree: '-3, 8, 6, null, null, -1, 12' }, why: 'The root is −3, yet crossing it joins 8 with 6 and 12: 8 − 3 + 6 + 12 = 23. The −1 leaf is left out.' },
    { name: 'Bends below the root', raw: { tree: '-10, 3, 5, 6, 7' }, why: 'The best path 6, 3, 7 = 16 bends at node 3; going up through −10 would only lose.' },
    { name: 'All negative', raw: { tree: '-8, -2, -5' }, why: 'Every value is negative, so the best path is the single node −2.' },
    { name: 'Skip a bad side', raw: { tree: '4, -20, 7, 9, 9, 3' }, why: 'The left child is −20, which kills any path using it; the best path stays on the right: 4 + 7 + 3.' },
    { name: 'Deep zigzag', raw: { tree: '2, null, -1, 6, null, null, 5' }, why: 'A bent chain: 2 − 1 + 6 + 5 = 12 uses every node.' },
    { name: 'Single node', raw: { tree: '-7' }, why: 'One node: the only path is the node itself.' },
  ],
};

// ───────────────────────────── 322 Symmetric tree ─────────────────────────────

/** Random trees that are often mirror-symmetric: a random half, its mirror, sometimes one value nudged. */
function symmetricTree(rand: () => number): string {
  const r = rand();
  if (r < 0.3) return randomTree(rand, 0, 15);
  const half = rootOf(levelOf(randomTree(rand, 0, 7)));
  const mirror = (n: TreeNode | null): TreeNode | null => (n === null ? null : { val: n.val, left: mirror(n.right), right: mirror(n.left) });
  const copy = (n: TreeNode | null): TreeNode | null => (n === null ? null : { val: n.val, left: copy(n.left), right: copy(n.right) });
  const root: TreeNode = { val: randInt(rand, -99, 99), left: copy(half), right: mirror(half) };
  const lv = levelArray(root);
  if (r < 0.5) {
    const filled = lv.map((v, i) => (v === null || i === 0 ? -1 : i)).filter((i) => i > 0);
    const at = filled[randInt(rand, 0, Math.max(0, filled.length - 1))];
    if (at !== undefined) return treeText(lv.map((v, i) => (i === at && v !== null ? (v >= 99 ? v - 1 : v + 1) : v)));
  }
  return treeText(lv);
}

const symmetricBrute: Approach<TreeIn, boolean> = {
  key: 'brute',
  name: 'Build a mirror copy and compare',
  idea: 'A tree is symmetric when it is identical to its own mirror image. So build a mirrored copy (every left and right swapped) and run the identical-trees check on the original and the copy. Linear time, but it allocates a whole second tree and compares every pair twice, once from each side.',
  listing: solveFn(
    'tree',
    BUILD,
    `  function mirror(node) {
    if (node === null) return null;
    return { val: node.val, left: mirror(node.right), right: mirror(node.left) };
  }
  function same(a, b) {
    if (a === null || b === null) return a === b;
    if (a.val !== b.val) return false;
    return same(a.left, b.left) && same(a.right, b.right);
  }
  return same(root, mirror(root));`,
  ),
  syntaxLines: [BUILD_BRACE, 13, 18, 20],
  notes: [
    fnNote('decides whether the tree is a mirror image of itself around its centre'),
    ...buildNotes(2),
    N(10, 'Defines mirror, which returns a new tree with every left and right swapped.', 'Symmetric means "equal to its own mirror", so making the mirror turns this into a problem already solved.', 'mirror copies each node and builds its children from the opposite sides.', 'A copy leaves the original untouched; swapping in place would destroy what is being compared against.', 'Reducing a new problem to a known one.'),
    N(11, 'The mirror of an empty spot is an empty spot.', 'This base case stops the copying below every leaf.', 'Returns null, which becomes a missing child in the copy.', 'Testing the node itself keeps one base case.', 'The base case of a recursive tree copy.'),
    N(12, 'Copies the node with its sides swapped.', 'In the mirror, what was on the right appears on the left, all the way down.', 'The new left child is the mirror of the old right child, and the other way round.', 'Building a fresh object costs memory for the whole tree; that is the price of this approach.', 'Copying or transforming a tree recursively.'),
    N(14, 'Defines same, the identical-trees check.', 'The original and its mirror must match in shape and values everywhere.', 'same walks both trees in step.', 'Reusing the identical check keeps this approach easy to trust.', 'Comparing two trees node by node.'),
    N(15, 'Handles an empty spot on either side.', 'A pair matches here only when both spots are empty.', 'a === b is true only for null against null.', 'One line covers all three cases.', 'The base case of a paired tree recursion.'),
    N(16, 'Compares the two values.', 'Different values at matching places make the trees differ.', 'Returns false at once.', 'Checking before recursing allows an early stop.', 'Rejecting a mismatch as early as possible.'),
    N(17, 'Compares the left pair, then the right pair.', 'Both pairs of subtrees must match.', '&& skips the right pair when the left pair failed.', 'The same short-circuit as in the identical check.', 'Combining two recursive answers.'),
    N(19, 'Builds the mirror and compares it with the original.', 'The tree is symmetric exactly when it equals its mirror.', 'mirror(root) runs first, in full; then same walks both trees.', 'Simple and correct, but every pair is effectively checked twice: once from each side.', 'Checking a property by comparing with a transformed copy.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'mirror copies every node once and same compares every pair at most once, so the time is linear. The copy is a whole second tree, so the memory is O(n), beyond the O(h) call stack.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const m = new TreeWorld();
    const frames: number[] = [];
    const copied: number[] = [];
    const matched: number[] = [];
    const pic = (cur: number | null, visited: number[]) => w.viz({ current: cur, visited, waiting: innermostFirst(frames) });
    t.emit('define', 10, 'mirror(node) is defined: it returns a copy of the subtree with every left and right swapped.', pic(null, []));
    const mirror = (id: number | null): number | null => {
      if (id === null) {
        t.emit('base', 11, 'mirror(null) = null: an empty spot stays empty in the copy.', pic(frames[frames.length - 1] ?? null, copied), [['returns', null]]);
        return null;
      }
      frames.push(id);
      t.emit('enter', 11, `mirror(${w.label(id)}): copy it, building its new left from its old right first. The waiting row is the call stack, innermost first.`, pic(id, copied));
      const left = mirror(w.right(id));
      const right = mirror(w.left(id));
      const copy = 100 + id;
      m.nodes.push({ id: copy, value: w.val(id), left, right });
      copied.push(id);
      frames.pop();
      t.emit('copy', 12, `Copy of ${w.label(id)} made: left = ${m.label(left)} (from its right), right = ${m.label(right)} (from its left).`, pic(id, copied), [['returns', w.val(id)]]);
      return copy;
    };
    t.emit('define', 14, 'same(a, b) is defined: the identical-trees check, a in the original and b in the mirror.', pic(null, copied));
    const same = (a: number | null, b: number | null): boolean => {
      const top = frames[frames.length - 1] ?? null;
      if (a === null || b === null) {
        const r = a === b;
        t.emit('base', 15, a === null && b === null ? 'same(null, null): both spots are empty, so they match.' : `same(${w.label(a)}, ${m.label(b)}): one side is empty and the other is not, so they differ.`, pic(a ?? top, matched), [['returns', r]]);
        return r;
      }
      frames.push(a);
      t.emit('enter', 15, `same(${w.label(a)} in the original, ${m.label(b)} in the mirror): both are real nodes.`, pic(a, matched));
      if (w.val(a) !== m.val(b)) {
        t.emit('differ', 16, `${S(w.val(a))} !== ${S(m.val(b))}: the tree differs from its mirror here, return false.`, pic(a, matched), [['returns', false]]);
        frames.pop();
        return false;
      }
      matched.push(a);
      t.emit('equal', 16, `Both hold ${S(w.val(a))}: compare their children.`, pic(a, matched));
      t.emit('recurse', 17, `Compare the left children: same(${w.label(w.left(a))}, ${m.label(m.left(b))}).`, pic(a, matched));
      const l = same(w.left(a), m.left(b));
      if (!l) {
        t.emit('stop', 17, `The left pair under ${S(w.val(a))} differs, so && skips the right pair: return false.`, pic(a, matched), [['returns', false]]);
        frames.pop();
        return false;
      }
      t.emit('recurse', 17, `The left pair under ${S(w.val(a))} matches. Compare the right children: same(${w.label(w.right(a))}, ${m.label(m.right(b))}).`, pic(a, matched));
      const r = same(w.right(a), m.right(b));
      t.emit('combine', 17, `The right pair under ${S(w.val(a))} ${r ? 'matches too: return true' : 'differs: return false'}.`, pic(a, matched), [['returns', r]]);
      frames.pop();
      return r;
    };
    t.emit('call', 19, `First build the mirror copy: mirror(${w.label(w.root)}).`, pic(w.root, copied));
    m.root = mirror(w.root);
    t.emit('built', 19, m.root === null ? 'The mirror of an empty tree is empty. Now compare: same(null, null).' : 'The mirror copy is built (shown here). Now compare it with the original: same(root, mirror).', m.viz({ visited: m.nodes.map((n) => n.id) }));
    const ans = same(w.root, m.root);
    t.emit('return', 19, ans ? 'The tree equals its mirror: it is symmetric, return true.' : 'The tree differs from its mirror: return false.', pic(null, matched), [['answer', ans]]);
    return ans;
  },
};

/** Independent check: every level, with empty spots kept, reads the same both ways. */
function symmetricOracle(tree: ReadonlyArray<number | null>): boolean {
  let row: Array<TreeNode | null> = [rootOf(tree)];
  while (row.some((n) => n !== null)) {
    const vals = row.map((n) => (n === null ? 'x' : S(n.val)));
    if (vals.join(',') !== [...vals].reverse().join(',')) return false;
    row = row.flatMap((n) => (n === null ? [] : [n.left, n.right]));
  }
  return true;
}

export const treeSymmetric: AlgorithmDef<TreeIn, boolean> = {
  id: 'tree-symmetric',
  title: 'Check for a symmetric binary tree',
  source: credit(105, 'Check for symmetrical BTs', 322, 'check-for-symmetrical-bts'),
  family: 'tree',
  catalogueIds: ['t0105'],
  optimalName: 'Paired recursion, outer and inner pairs',
  approaches: [symmetricBrute],
  ...treeInput(0, 'The original allows up to 10,000 nodes with values from -100 to 100 and guarantees at least one; an empty tree is accepted here and counts as symmetric.'),
  generate: (rand: () => number) => ({ tree: symmetricTree(rand) }),
  listing: solveFn(
    'tree',
    BUILD,
    `  function pair(a, b) {
    if (a === null || b === null) return a === b;
    if (a.val !== b.val) return false;
    return pair(a.left, b.right) && pair(a.right, b.left);
  }
  return root === null || pair(root.left, root.right);`,
  ),
  syntaxLines: [BUILD_BRACE, 14, 16],
  notes: [
    fnNote('decides whether the tree is a mirror image of itself around its centre, without copying it'),
    ...buildNotes(2),
    N(10, 'Defines pair, which checks that two subtrees are mirror images of each other.', 'A tree is symmetric when its left and right subtrees mirror each other.', 'pair walks a and b together, a moving left while b moves right.', 'Comparing the two halves directly avoids building a mirrored copy.', 'Any problem that compares a tree with its own reflection.'),
    N(11, 'Handles an empty spot on either side.', 'Mirror images have empty spots in mirrored places, so both must be empty or neither.', 'a === b is true only for null against null.', 'One line covers all three cases.', 'The base case of a paired tree recursion.'),
    N(12, 'Compares the two values.', 'Mirrored positions must hold equal values.', 'Returns false at once.', 'Checking before recursing allows an early stop.', 'Rejecting a mismatch as early as possible.'),
    N(13, 'Pairs the outer children, then the inner children.', 'In a mirror, a’s left faces b’s right (outside) and a’s right faces b’s left (inside).', '&& skips the inner pair when the outer pair already failed.', 'Crossing the children is the only difference from the identical-trees check.', 'Recursing on crossed pairs.'),
    N(15, 'An empty tree is symmetric; otherwise its two halves must mirror each other.', 'The root sits on the centre line, so only its subtrees need comparing.', '|| returns true at once for an empty tree without calling pair.', 'Starting from the root’s two children halves the number of pairs checked compared with pair(root, root).', 'Kicking off a paired recursion.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each mirrored pair of nodes is compared once, about n/2 comparisons, and the walk stops at the first mismatch. Nothing is copied; the call stack is as deep as the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const matched: number[] = [];
    const pic = (a: number | null, b: number | null) => w.viz({ current: a, visited: matched, waiting: b === null ? [] : [b] });
    t.emit('define', 10, 'pair(a, b) is defined: it checks that the subtrees under a and b mirror each other. The picture marks a as current and its partner b in the waiting row.', pic(null, null));
    const pair = (a: number | null, b: number | null): boolean => {
      if (a === null || b === null) {
        const r = a === b;
        t.emit('base', 11, a === null && b === null ? 'pair(null, null): both spots are empty, a mirrored match.' : `pair(${w.label(a)}, ${w.label(b)}): one side is empty and the other is not, so the shape is lopsided.`, pic(a, b), [['returns', r]]);
        return r;
      }
      t.emit('enter', 11, `pair(${w.label(a)}, ${w.label(b)}): both are real nodes.`, pic(a, b));
      if (w.val(a) !== w.val(b)) {
        t.emit('differ', 12, `${S(w.val(a))} !== ${S(w.val(b))}: mirrored places hold different values, return false.`, pic(a, b), [['returns', false]]);
        return false;
      }
      matched.push(a, b);
      t.emit('equal', 12, `Both hold ${S(w.val(a))}: now their children must mirror each other.`, pic(a, b));
      t.emit('recurse', 13, `Outer pair first: pair(${w.label(w.left(a))}, ${w.label(w.right(b))}) — the left of a faces the right of b.`, pic(a, b));
      const outer = pair(w.left(a), w.right(b));
      if (!outer) {
        t.emit('stop', 13, `The outer pair under ${S(w.val(a))} and ${S(w.val(b))} failed, so && skips the inner pair: return false.`, pic(a, b), [['returns', false]]);
        return false;
      }
      t.emit('recurse', 13, `The outer pair matches. Inner pair: pair(${w.label(w.right(a))}, ${w.label(w.left(b))}).`, pic(a, b));
      const inner = pair(w.right(a), w.left(b));
      t.emit('combine', 13, `The inner pair under ${S(w.val(a))} and ${S(w.val(b))} ${inner ? 'matches too: return true' : 'failed: return false'}.`, pic(a, b), [['returns', inner]]);
      return inner;
    };
    if (w.root === null) {
      t.emit('return', 15, 'The tree is empty: an empty tree is symmetric, return true.', pic(null, null), [['answer', true]]);
      return true;
    }
    t.emit('call', 15, `The root ${S(w.val(w.root))} sits on the centre line. Compare its two halves: pair(${w.label(w.left(w.root))}, ${w.label(w.right(w.root))}).`, pic(w.root, null));
    const ans = pair(w.left(w.root), w.right(w.root));
    t.emit('return', 15, ans ? 'The two halves mirror each other: the tree is symmetric, return true.' : 'The halves do not mirror each other: return false.', pic(null, null), [['answer', ans]]);
    return ans;
  },
  oracle: ({ tree }) => symmetricOracle(tree),
  format: (o) => S(o),
  teaching: {
    statement: 'Given a binary tree, decide whether it is symmetric: a mirror image of itself across a vertical line through the root, in both shape and values. An empty tree counts as symmetric.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 5, 3, 3, -1, 8, 8, -1. Write null alone for an empty tree.',
    outputFormat: 'true if the tree is symmetric, otherwise false.',
    intuition: 'Fold the tree along the centre line. Each node on the left lands on a node on the right; they must hold the same value, and the outside child of one must land on the outside child of the other, the inside on the inside.',
    bruteForce: 'Build a mirrored copy of the tree and check that it is identical to the original. O(n) time but O(n) extra memory for the copy.',
    optimal: 'Paired recursion on the root’s two children: equal values, then pair(a.left, b.right) and pair(a.right, b.left). O(n) time, O(h) stack, no copy.',
    edgeCases: ['An empty tree, or a single node, is symmetric.', 'Mirror-shaped but with one different value is not symmetric.', 'Equal values but a missing child on one side only is not symmetric.'],
    mistakes: ['Comparing a.left with b.left, which checks equality of the halves instead of mirroring.', 'Checking only that each level’s values read the same both ways while ignoring empty spots.', 'Reading .val before checking for null.'],
    hints: ['Which node does the root’s left child have to match?', 'After two mirrored nodes match, which of their children face each other?', 'How is this different from checking that two trees are identical?'],
    interview: 'Present it as the identical-trees check with crossed children. Mention the iterative version: a queue of pairs, pushing (outer) and (inner) pairs each time.',
  },
  examples: [
    { name: 'Symmetric', raw: { tree: '5, 3, 3, -1, 8, 8, -1' }, why: 'Values mirror across the centre: the outer leaves are −1, the inner leaves 8.' },
    { name: 'Halves equal, not mirrored', raw: { tree: '5, 3, 3, -1, 8, -1, 8' }, why: 'Both halves are the same tree, which is not the same as mirror images: the outer pair −1 against 8 fails.' },
    { name: 'Lopsided shape', raw: { tree: '2, 4, 4, null, 6, null, 6' }, why: 'Values agree level by level, but both 6s hang on the right side, so the shapes do not mirror.' },
    { name: 'Inner pair differs', raw: { tree: '0, 9, 9, 1, 2, 3, 1' }, why: 'The outer pair 1 and 1 matches, then the inner pair 2 and 3 fails.' },
    { name: 'Single node', raw: { tree: '-4' }, why: 'Only the root, on the centre line: symmetric.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: symmetric by definition.' },
  ],
};

// ───────────────────────────── 323 Children sum property ─────────────────────────────

/**
 * Random trees that often have the property: a random shape, leaves -9..9, every inner node the
 * sum of its children (so the root stays within ±72 for 15 nodes); sometimes one value nudged.
 */
function childrenSumTree(rand: () => number): string {
  const r = rand();
  const text = randomTree(rand, 1, 15);
  if (r < 0.25) return text;
  const root = rootOf(levelOf(text));
  const fill = (n: TreeNode | null): number => {
    if (n === null) return 0;
    if (n.left === null && n.right === null) {
      n.val = randInt(rand, -9, 9);
      return n.val;
    }
    n.val = fill(n.left) + fill(n.right);
    return n.val;
  };
  fill(root);
  const lv = levelArray(root);
  if (r < 0.5) {
    const at = randInt(rand, 0, lv.length - 1);
    return treeText(lv.map((v, i) => (i === at && v !== null ? (v >= 99 ? v - 1 : v + 1) : v)));
  }
  return treeText(lv);
}

const childrenSumBrute: Approach<TreeIn, boolean> = {
  key: 'brute',
  name: 'Level by level with a queue',
  idea: 'Visit the nodes level by level with a queue and test each node that has a child. It is also O(n) time, so it is not slower; it is the first approach here only because it carries a queue that can hold a whole level (up to about n/2 nodes) where a three-line recursion needs only the height of the tree.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    if (node.left === null && node.right === null) continue;
    const sum = (node.left === null ? 0 : node.left.val) + (node.right === null ? 0 : node.right.val);
    if (node.val !== sum) return false;
    if (node.left !== null) queue.push(node.left);
    if (node.right !== null) queue.push(node.right);
  }
  return true;`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 20],
  notes: [
    fnNote('decides whether every node with a child equals the sum of its children, level by level'),
    ...buildNotes(2),
    N(10, 'Starts the queue with the root alone.', 'Every node must be tested once; a queue hands them out in level order.', 'The tree always has at least one node here, so the root is real.', 'A queue gives level order; any order would do, since each node is tested on its own.', 'Any breadth-first walk.'),
    N(11, 'Keeps going while some node is waiting.', 'Each pass tests exactly one node.', 'The loop ends when every node has been taken out.', 'A plain while loop; the queue decides the order.', 'The main loop of a breadth-first walk.'),
    N(12, 'Takes the oldest node from the front of the queue.', 'Front-first keeps the levels in order.', 'shift removes and returns the first element.', 'shift is O(n) on a JavaScript array; a head index avoids that on big trees. At this size it is fine.', 'Dequeuing in any breadth-first walk.'),
    N(13, 'Skips a leaf without testing it.', 'A leaf has no children, so the rule does not apply to it.', 'continue goes straight to the next node in the queue.', 'Treating a leaf as "children sum 0" would wrongly fail every leaf with a non-zero value.', 'Exempting the leaves from a parent–child rule.'),
    N(14, 'Adds up the children’s values, counting a missing child as 0.', 'The rule compares a node with the total of whatever children it has.', 'Each side reads the child’s value, or 0 when that side is empty.', 'Writing both sides the same way keeps one-child nodes from needing their own case.', 'Combining optional values.'),
    N(15, 'Fails if the node is not exactly the sum.', 'One broken node is enough to break the property for the whole tree.', 'Returns false at once, leaving the rest of the queue untested.', 'Stopping early is safe because the answer cannot change back.', 'Checking a local rule during a walk.'),
    N(16, 'Queues the left child, if there is one.', 'It still has to be tested.', 'Added at the back, after the rest of this level.', 'Null children are skipped so the queue holds only real nodes.', 'Expanding a node in a breadth-first walk.'),
    N(17, 'Queues the right child, if there is one.', 'It still has to be tested too.', 'Added at the back, after the left child.', 'Left then right keeps the walk in level order.', 'Expanding a node in a breadth-first walk.'),
    N(19, 'Every node passed: the property holds.', 'The queue is empty and no test failed.', 'A single node passes, because a leaf is exempt.', 'Returning true only after the loop, never inside it.', 'The end of an all-must-pass check.'),
  ],
  complexity: { time: 'O(n)', space: 'O(w)', reason: 'Every node enters and leaves the queue once and is tested in constant time. The queue holds at most about one level plus its children, bounded by the widest level w, which can be about n/2.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const queue: number[] = [];
    const passed: number[] = [];
    let current: number | null = null;
    const pic = () => w.viz({ current, visited: passed, waiting: queue, output: [passed.map((id) => w.val(id))] });
    const q = () => queue.map((id) => w.val(id));
    if (w.root !== null) queue.push(w.root);
    t.emit('queue', 10, `The queue starts as [${q().join(', ')}]. The waiting row shows it, front first; the output row lists nodes that passed.`, pic(), [['queue', q()]]);
    for (;;) {
      t.emit('loop', 11, queue.length > 0 ? `The queue holds [${q().join(', ')}]: test the front node.` : 'The queue is empty: every node has been tested.', pic(), [['queue', q()]]);
      if (queue.length === 0) break;
      current = queue.shift() ?? null;
      t.emit('dequeue', 12, `Take ${w.label(current)} from the front of the queue.`, pic(), [['node', w.val(current)]]);
      const l = w.left(current);
      const r = w.right(current);
      const leaf = l === null && r === null;
      t.emit('leaf', 13, leaf ? `${w.label(current)} is a leaf: the rule does not apply, skip it.` : `${w.label(current)} has a child, so the rule applies.`, pic());
      if (leaf) {
        if (current !== null) passed.push(current);
        continue;
      }
      const sum = (l === null ? 0 : w.val(l)) + (r === null ? 0 : w.val(r));
      t.emit('sum', 14, `Children of ${w.label(current)}: ${l === null ? '0 (no left)' : S(w.val(l))} + ${r === null ? '0 (no right)' : S(w.val(r))} = ${S(sum)}.`, pic(), [['sum', sum]]);
      const bad = w.val(current) !== sum;
      t.emit('test', 15, bad ? `${S(w.val(current))} !== ${S(sum)}: the property fails here, return false.` : `${S(w.val(current))} === ${S(sum)}: ${w.label(current)} passes.`, pic(), [['node', w.val(current)], ['sum', sum]]);
      if (bad) return false;
      if (current !== null) passed.push(current);
      if (l !== null) {
        queue.push(l);
        t.emit('enqueue', 16, `Queue the left child, ${w.label(l)}, to be tested later.`, pic(), [['queue', q()]]);
      }
      if (r !== null) {
        queue.push(r);
        t.emit('enqueue', 17, `Queue the right child, ${w.label(r)}, to be tested later.`, pic(), [['queue', q()]]);
      }
    }
    current = null;
    t.emit('return', 19, 'No node broke the rule: the tree has the children sum property, return true.', pic(), [['answer', true]]);
    return true;
  },
};

export const childrenSumProperty: AlgorithmDef<TreeIn, boolean> = {
  id: 'children-sum-property',
  title: 'Children sum property',
  source: credit(239, 'Children Sum Property in Binary Tree', 323, 'children-sum-property-in-binary-tree'),
  family: 'tree',
  catalogueIds: ['t0239'],
  optimalName: 'Recursive check',
  approaches: [childrenSumBrute],
  ...treeInput(1, 'The original allows up to 10,000 nodes with values up to 100,000 in size and always has at least one node.'),
  generate: (rand: () => number) => ({ tree: childrenSumTree(rand) }),
  listing: solveFn(
    'tree',
    BUILD,
    `  function holds(node) {
    if (node === null) return true;
    if (node.left === null && node.right === null) return true;
    const sum = (node.left === null ? 0 : node.left.val) + (node.right === null ? 0 : node.right.val);
    if (node.val !== sum) return false;
    return holds(node.left) && holds(node.right);
  }
  return holds(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 16, 18],
  notes: [
    fnNote('decides whether every node with a child equals the sum of its children'),
    ...buildNotes(2),
    N(10, 'Defines holds, which checks the rule everywhere in one subtree.', 'The property holds for a tree when it holds at the root and in both subtrees.', 'holds tests node, then calls itself on both children.', 'Recursion follows the definition and keeps only the current path in memory.', 'Validating a rule at every node of a tree.'),
    N(11, 'An empty subtree has nothing to break the rule.', 'This is the base case under a missing child.', 'Returns true and stops.', 'Treating null as passing keeps one-child nodes simple.', 'The base case of a recursive check.'),
    N(12, 'A leaf passes automatically.', 'A leaf has no children, so the rule does not apply to it.', 'Returns true without adding anything up.', 'Without this line every leaf would be compared with 0 and fail unless it held 0.', 'Exempting the leaves from a parent–child rule.'),
    N(13, 'Adds up the children’s values, counting a missing child as 0.', 'The rule compares a node with the total of whatever children it has.', 'Each side reads the child’s value, or 0 when that side is empty.', 'Writing both sides the same way handles one-child nodes with no extra branch.', 'Combining optional values.'),
    N(14, 'Fails if the node is not exactly the sum.', 'One broken node is enough to break the property for the whole tree.', 'Returns false at once, without looking further down.', 'Testing the node before its children is preorder: a failure near the top is found fastest.', 'Checking a local rule in a recursive walk.'),
    N(15, 'Checks the left subtree, then the right subtree.', 'This node passed, but every node below must pass too.', '&& skips the right subtree once the left one failed.', 'Short-circuiting stops the walk at the first failure.', 'Combining the answers of two recursive checks.'),
    N(17, 'Checks the whole tree from the root.', 'The property holds exactly when it holds in the root’s subtree.', 'A single node is a leaf and passes at line 12.', 'No special case is needed.', 'Kicking off a recursive check.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is tested once in constant time, and the walk stops at the first failure. The call stack holds one frame per level of the current path, up to the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const passed: number[] = [];
    const pic = (cur: number | null) => w.viz({ current: cur, visited: passed, waiting: innermostFirst(frames), output: [passed.map((id) => w.val(id))] });
    t.emit('define', 10, 'holds(node) is defined: it checks the rule at node and everywhere below. The waiting row is the call stack, innermost first; the output row lists nodes that passed.', pic(null));
    const holds = (id: number | null): boolean => {
      const top = frames[frames.length - 1] ?? null;
      if (id === null) {
        t.emit('base', 11, 'holds(null): an empty subtree cannot break the rule, return true.', pic(top), [['returns', true]]);
        return true;
      }
      t.emit('enter', 11, `holds(${w.label(id)}): a real node.`, pic(id));
      const l = w.left(id);
      const r = w.right(id);
      if (l === null && r === null) {
        passed.push(id);
        t.emit('leaf', 12, `${w.label(id)} is a leaf: the rule does not apply, return true.`, pic(id), [['returns', true]]);
        return true;
      }
      t.emit('leaf', 12, `${w.label(id)} has a child, so the rule applies.`, pic(id));
      frames.push(id);
      const sum = (l === null ? 0 : w.val(l)) + (r === null ? 0 : w.val(r));
      t.emit('sum', 13, `Children of ${w.label(id)}: ${l === null ? '0 (no left)' : S(w.val(l))} + ${r === null ? '0 (no right)' : S(w.val(r))} = ${S(sum)}.`, pic(id), [['sum', sum]]);
      if (w.val(id) !== sum) {
        t.emit('test', 14, `${S(w.val(id))} !== ${S(sum)}: the property fails here, return false.`, pic(id), [['returns', false]]);
        frames.pop();
        return false;
      }
      passed.push(id);
      t.emit('test', 14, `${S(w.val(id))} === ${S(sum)}: ${w.label(id)} passes. Now check below it.`, pic(id));
      t.emit('recurse', 15, `Check the left subtree of ${w.label(id)}: holds(${w.label(l)}).`, pic(id));
      const okL = holds(l);
      if (!okL) {
        t.emit('stop', 15, `Something under the left of ${w.label(id)} failed, so && skips the right: return false.`, pic(id), [['returns', false]]);
        frames.pop();
        return false;
      }
      t.emit('recurse', 15, `The left subtree of ${w.label(id)} passes. Check the right: holds(${w.label(r)}).`, pic(id));
      const okR = holds(r);
      t.emit('combine', 15, okR ? `Everything under ${w.label(id)} passes: return true.` : `Something under the right of ${w.label(id)} failed: return false.`, pic(id), [['returns', okR]]);
      frames.pop();
      return okR;
    };
    t.emit('call', 17, `Check the whole tree: holds(${w.label(w.root)}).`, pic(w.root));
    const ans = holds(w.root);
    t.emit('return', 17, ans ? 'Every node with a child equals its children’s sum: return true.' : 'Some node broke the rule: return false.', pic(null), [['answer', ans]]);
    return ans;
  },
  oracle: ({ tree }) => {
    // Independent check on the level array: slot i's children are found by counting slots.
    const kids = new Map<number, number[]>();
    let k = 1;
    tree.forEach((v, i) => {
      if (v === null) return;
      const mine: number[] = [];
      for (let s = 0; s < 2; s++, k++) {
        const c = tree[k];
        if (k < tree.length && c !== null && c !== undefined) mine.push(c);
      }
      kids.set(i, mine);
    });
    return [...kids].every(([i, c]) => c.length === 0 || tree[i] === c.reduce((a, b) => a + b, 0));
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a non-empty binary tree, decide whether it has the children sum property: every node that has at least one child holds exactly the sum of its children’s values, a missing child counting as 0. Leaves are exempt.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 12, 5, 7, 2, 3, null, 7. At least one node.',
    outputFormat: 'true if every non-leaf node equals the sum of its children, otherwise false.',
    intuition: 'The rule only ever looks at a node and its own children, so test it node by node. Any order works; stop at the first node that breaks it.',
    bruteForce: 'Visit the nodes level by level with a queue and test each one that has a child. O(n) time like the recursion, but the queue can hold a whole level, O(w) memory.',
    optimal: 'Recursion: a leaf or an empty spot passes; otherwise compare the node with left + right (0 for a missing side) and recurse into both children. O(n) time, O(h) stack.',
    edgeCases: ['A single node is a leaf, so the property holds.', 'A node with one child must equal that child’s value exactly.', 'Negative values are allowed: 2 with children 5 and −3 passes.'],
    mistakes: ['Testing leaves against 0, so every non-zero leaf fails.', 'Checking only the root, or only the nodes of one level.', 'Comparing a node with the sum of its whole subtree instead of its direct children.'],
    hints: ['Which nodes does the rule actually apply to?', 'What should a missing child count as?', 'Once one node fails, does anything else matter?'],
    interview: 'Ask whether the task is to check or to fix the tree; the fixing version (only increasing values) is a separate, harder problem. For the check, the recursion is the expected answer.',
  },
  examples: [
    { name: 'Property holds', raw: { tree: '12, 5, 7, 2, 3, null, 7' }, why: '12 = 5 + 7, 5 = 2 + 3, and 7 with only a right child 7 equals it; the leaves are exempt.' },
    { name: 'Breaks deep down', raw: { tree: '10, 4, 6, 1, 3, 6, 1' }, why: 'The root and node 4 pass, but 6 has children 6 and 1, which add up to 7.' },
    { name: 'Negative values', raw: { tree: '2, 5, -3, 5, null, -1, -2' }, why: '2 = 5 + (−3) and −3 = −1 + (−2); node 5 with one child 5 passes too.' },
    { name: 'Root fails', raw: { tree: '9, 4, 4' }, why: '4 + 4 = 8, not 9: the check stops at the root.' },
    { name: 'Single node', raw: { tree: '-15' }, why: 'One node is a leaf, so the property holds whatever its value.' },
  ],
};
