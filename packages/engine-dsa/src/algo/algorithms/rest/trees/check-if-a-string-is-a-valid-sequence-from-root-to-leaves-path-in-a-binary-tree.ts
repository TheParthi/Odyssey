import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its level-order position, used only by the picture. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
  id: number;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node | null;
  readonly shape: ReadonlyArray<Shape>;
  readonly arr: ReadonlyArray<number>;
}

const MAX_NODES = 9;
const MAX_LEN = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): { root: Node | null; shape: Shape[] } {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null, id: 0 }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { root: slots[0] ?? null, shape };
}

/** Every root-to-leaf path of a shape, left before right. */
function leafPaths(shape: ReadonlyArray<Shape>): number[][] {
  const out: number[][] = [];
  const go = (id: number | null, path: number[]): void => {
    const s = id === null ? undefined : shape[id];
    if (s === undefined) return;
    const next = [...path, s.value];
    if (s.left === null && s.right === null) out.push(next);
    go(s.left, next);
    go(s.right, next);
  };
  go(shape.length > 0 ? 0 : null, []);
  return out;
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const paths = v['paths'];
  const found = Array.isArray(paths) ? paths.filter((p): p is number[] => Array.isArray(p)).map((p) => p.filter((x): x is number => typeof x === 'number')) : [[...input.arr]];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: found,
  };
}

const header = solveNote(
  'tells whether arr spells out the values of some path from the root down to a leaf',
  'root (the tree\'s top node) and arr (the digits to look for, in order)',
  'A plain function with a recursive helper; the tree is never changed.',
  'Checking whether a sequence of choices is a complete route in a decision tree, such as a menu path ending at a final item.',
);

const bruteApproach = {
  name: 'List every root-to-leaf path, then compare',
  idea: 'Walk the whole tree once and write down every complete path from the root to a leaf. Then compare arr with each written path, value by value. Simple, but it visits every node even when arr fails at the root, and it stores all paths, which costs about n × h memory.',
  watch: ['node.id', 'node.val', 'path', 'paths', 'p'],
  listing: `function solve({ root, arr }) {
  const paths = [];
  function collect(node, path) {
    if (node === null) {
      return;
    }
    path.push(node.val);
    if (node.left === null && node.right === null) {
      paths.push([...path]);
    }
    collect(node.left, path);
    collect(node.right, path);
    path.pop();
  }
  collect(root, []);
  for (const p of paths) {
    if (p.length === arr.length && p.every((x, i) => x === arr[i])) {
      return true;
    }
  }
  return false;
}`,
  notes: [
    header,
    N(2, 'Creates the list of complete root-to-leaf paths.', 'Every path is compared with arr once the walk is over.', 'An empty array; collect adds one copy per leaf.', 'Comparing during the walk would avoid storing the paths; that is the optimal idea.', 'Enumerate first, test afterwards.'),
    N(3, 'Declares collect, which records every path below a node.', 'Each leaf reached closes one complete path.', 'A depth-first recursion sharing one path array.', 'Passing a fresh copy into every call would work but copy at every node.', 'Backtracking over a tree.'),
    N(4, 'Checks for a missing child.', 'There is nothing to record below an empty spot.', 'A strict comparison with null.', 'Testing children before each call would add two checks per node.', 'The base case of a tree recursion.'),
    N(5, 'Returns without recording anything.', 'A missing child is not a leaf and adds no path.', 'A bare return ends this call.', 'Returning a value is not needed: collect works by side effects.', 'Ending a recursive branch early.'),
    N(7, 'Adds this node\'s value to the current path.', 'The path must list every value from the root down to here.', 'push onto the shared array; undone on line 13.', 'Concatenating a new array would avoid the undo but copy each time.', 'The "choose" step of backtracking.'),
    N(8, 'Checks whether this node is a leaf.', 'Only root-to-leaf paths count as complete.', 'A leaf has neither a left nor a right child.', 'Recording every prefix would also list paths that stop halfway.', 'Detecting the end of a root-to-leaf path.'),
    N(9, 'Saves a copy of the finished path.', 'The shared array keeps changing after this, so a copy is needed.', 'Spreading into a new array freezes its current contents.', 'Pushing path itself would leave every entry pointing at one changing array.', 'Saving a snapshot during backtracking.'),
    N(11, 'Records the paths through the left child.', 'Every leaf below must be reached.', 'The same path array is passed on, now ending in this node.', 'The order of the two calls only changes the order of the list.', 'Depth-first recursion.'),
    N(12, 'Records the paths through the right child.', 'Leaves on the right side count too.', 'The same path array, again ending in this node.', 'Skipping it when the left side had leaves would miss paths.', 'Depth-first recursion.'),
    N(13, 'Removes this node\'s value from the path.', 'The caller continues with the path as it was before this node.', 'pop undoes the push on line 7.', 'Copying the path per call would make the undo unnecessary but cost more.', 'The "unchoose" step of backtracking.'),
    N(15, 'Collects every path, starting from the root.', 'The comparison below needs the complete list.', 'Starts with an empty path array.', 'Calling it lazily per comparison would repeat the walk.', 'Starting a recursion for its side effects.'),
    N(16, 'Takes each recorded path in turn.', 'arr is valid if it equals any of them.', 'for … of reads the list front to back.', 'A set of joined strings would allow one lookup instead.', 'Testing candidates one by one.'),
    N(17, 'Checks whether this path has the same length and the same values as arr.', 'Both must match: a shorter or longer path is a different sequence.', 'Length first, then every value position by position.', 'Joining both into strings would compare in one step but hide the rule.', 'Comparing two sequences element by element.'),
    N(18, 'Answers true: arr is exactly one of the paths.', 'One matching path is enough.', 'Returns at the first match.', 'Counting all matches is not asked for.', 'Early exit on success.'),
    N(21, 'Answers false: no path matched.', 'Every complete path differed from arr in length or in some value.', 'Reached only after all paths were compared.', 'Returning the closest path would answer a different question.', 'The "nothing found" result.'),
  ],
  complexity: { time: 'O(n · h)', space: 'O(n · h)', reason: 'Every node is visited once, but each of up to n leaves stores a copy of its path (up to h + 1 values) and each copy is compared with arr.' },
};

export const checkIfAStringIsAValidSequenceFromRootToLeavesPathInABinaryTree = problem<In, boolean>({
  id: 'check-if-a-string-is-a-valid-sequence-from-root-to-leaves-path-in-a-binary-tree',
  title: 'Check If a String Is a Valid Sequence from Root to Leaves Path in a Binary Tree',
  source: restCredit(912, 'Check If a String Is a Valid Sequence from Root to Leaves Path in a Binary Tree', [
    tufPage('check-if-a-string-is-a-valid-sequence-from-root-to-leaves-path-in-a-binary-tree', 'Check If a String Is a Valid Sequence from Root to Leaves Path in a Binary Tree'),
    doocs(1430, 'Check If a String Is a Valid Sequence from Root to Leaves Path in a Binary Tree'),
    leetcode('check-if-a-string-is-a-valid-sequence-from-root-to-leaves-path-in-a-binary-tree', 1430, 'Check If a String Is a Valid Sequence from Root to Leaves Path in a Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0912'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Digits row by row, null (or #) for a missing child: 4, 0, 7, 2, 9, null, 1. 1 to ${S(MAX_NODES)} nodes, each a digit 0 to 9.`,
    },
    { name: 'arr', label: 'Sequence', hint: `Digits separated by commas: 4, 7, 1. 1 to ${S(MAX_LEN)} digits, each 0 to 9.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes and 1–${S(MAX_LEN)} digits in arr, all 0–9. (The original allows up to 5,000 digits in arr; nine keep every step visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const off = t.input.find((v) => v !== null && (v < 0 || v > 9));
    if (off !== undefined && off !== null) return err('tree', `${S(off)} is not a digit; every node value must be 0 to 9.`);
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_LEN, lo: 0, hi: 9 });
    if (!a.ok) return a;
    const b = build(t.input);
    return { ok: true, input: { root: b.root, shape: b.shape, arr: a.input } };
  },
  oracle({ shape, arr }) {
    const want = arr.join(',');
    const queue: Array<{ id: number; path: string }> = shape.length > 0 ? [{ id: 0, path: S(shape[0]?.value ?? 0) }] : [];
    while (queue.length > 0) {
      const top = queue.shift();
      if (top === undefined) break;
      const s = shape[top.id];
      if (s === undefined) continue;
      if (s.left === null && s.right === null && top.path === want) return true;
      for (const c of [s.left, s.right]) {
        if (c !== null) queue.push({ id: c, path: `${top.path},${S(shape[c]?.value ?? 0)}` });
      }
    }
    return false;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Walk down only where arr matches',
    idea: 'Walk from the root with an index i into arr. A node can continue the sequence only if its value equals arr[i]. When i reaches the last position, the node must also be a leaf. Otherwise try the left child, then the right child, with i + 1. Branches that disagree with arr are abandoned at once, and no paths are stored.',
    watch: ['node.id', 'node.val', 'i'],
    listing: `function solve({ root, arr }) {
  function walk(node, i) {
    if (node === null) {
      return false;
    }
    if (node.val !== arr[i]) {
      return false;
    }
    if (i === arr.length - 1) {
      return node.left === null && node.right === null;
    }
    return walk(node.left, i + 1) || walk(node.right, i + 1);
  }
  return walk(root, 0);
}`,
    notes: [
      header,
      N(2, 'Declares walk, which asks whether arr from position i onward is a path from node down to a leaf.', 'The question for a node reduces to the same question for one of its children.', 'A depth-first recursion carrying the position in arr.', 'Listing all paths first is the brute force.', 'Matching a sequence along tree paths.'),
      N(3, 'Checks for a missing node.', 'The sequence still has digits left, but the path has ended.', 'A strict comparison with null.', 'Checking children before the call would need the same test twice.', 'The base case of a tree recursion.'),
      N(4, 'Answers false: no node is here to match the next digit.', 'arr is longer than this path.', 'A bare false goes back to the caller.', 'Returning true would accept sequences that run past a leaf.', 'Failing a branch that ran out.'),
      N(6, 'Checks whether this node\'s value differs from the digit at position i.', 'A path through this node cannot spell arr if the digit is wrong.', 'One comparison with arr[i].', 'Comparing after visiting the children would waste the walk below.', 'Pruning a search as early as possible.'),
      N(7, 'Answers false: this branch disagrees with arr.', 'Nothing below can repair a wrong digit here.', 'Returns without visiting the children.', 'Continuing would only visit nodes that cannot help.', 'Pruning a branch.'),
      N(9, 'Checks whether this node matched the last digit of arr.', 'The sequence ends here, so the path must end here too.', 'i is the last index of arr.', 'Checking i === arr.length at the next level would need extra leaf logic.', 'Detecting the end of a pattern.'),
      N(10, 'Answers true only if this node is a leaf.', 'A sequence ending at a node with children is not a root-to-leaf path.', 'Both children must be null.', 'Returning true here without the leaf test is the classic mistake.', 'Requiring a complete path, not a prefix.'),
      N(12, 'Tries the left child, then the right child, with the next position.', 'The sequence can continue down either side.', '|| stops as soon as the left side succeeds.', 'Trying both and combining afterwards would do extra work.', 'Short-circuit search over two branches.'),
      N(14, 'Starts matching at the root with the first digit.', 'Every valid path starts at the root.', 'walk(root, 0) returns the final answer.', 'Starting at any other node would allow paths that skip the root.', 'Starting a recursive search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited at most once with constant work, and only along branches that still match. The recursion is as deep as the tree height h (and never deeper than arr).' },
  },
  teaching: {
    statement: 'Each node of a binary tree holds a digit from 0 to 9. You are also given a list of digits arr. Decide whether arr is exactly the sequence of values on some path that starts at the root and ends at a leaf (a node with no children). A path that stops before reaching a leaf does not count.',
    inputFormat: 'tree: digits level by level with null for a missing child, e.g. 4, 0, 7, 2, 9, null, 1 (at least one node). arr: digits separated by commas, e.g. 4, 7, 1.',
    outputFormat: 'true when arr matches some root-to-leaf path exactly, false otherwise.',
    intuition: 'The first digit must be the root. After that, each next digit must be one of the current node\'s children, so the search follows arr down the tree and can drop a branch the moment a digit disagrees. The last digit must land on a leaf.',
    bruteForce: 'List every root-to-leaf path, then compare arr with each one: O(n · h) time and memory.',
    optimal: 'A depth-first walk with an index into arr, pruning on the first wrong digit and requiring a leaf at the last digit: O(n) time, O(h) space.',
    edgeCases: [
      'A single node with a one-digit arr → true only if the digit matches.',
      'arr stops at an inner node (a prefix of a path) → false.',
      'arr is longer than every path → false.',
      'Equal digits on both sides: one side may fail while the other succeeds, so both must be tried.',
    ],
    mistakes: [
      'Returning true when the last digit matches an inner node, accepting a path that does not reach a leaf.',
      'Stopping after the left branch fails instead of also trying the right branch.',
      'Reading arr[i] past its end when the path is longer than arr.',
      'Treating a node with one child as a leaf.',
    ],
    hints: [
      'Which node must match arr[0]?',
      'If a node matches arr[i], where can arr[i + 1] be?',
      'What extra condition must hold when you match the last digit?',
    ],
    interview: 'Clarify that the path must start at the root and end at a leaf. Describe the DFS with an index, the pruning on a mismatch, and the leaf check at the last digit. State O(n) time and O(h) stack, and mention a BFS with (node, index) pairs as an alternative.',
  },
  examples: [
    { name: 'Match on the right', raw: { tree: '4, 0, 7, 2, 9, null, 1', arr: '4, 7, 1' }, why: 'The left branch fails at 0, the right branch spells 4 → 7 → 1 and ends at a leaf: true.' },
    { name: 'Stops at an inner node', raw: { tree: '4, 0, 7, 2, 9, null, 1', arr: '4, 0' }, why: 'The digits match, but 0 has children, so this is not a root-to-leaf path: false.' },
    { name: 'Sequence too long', raw: { tree: '4, 0, 7, 2, 9, null, 1', arr: '4, 0, 2, 5' }, why: '4 → 0 → 2 matches, but 2 is a leaf and one digit is left: false.' },
    { name: 'Single node', raw: { tree: '6', arr: '6' }, why: 'The root is also a leaf, and the one digit matches: true.' },
    { name: 'Wrong first digit', raw: { tree: '6', arr: '3' }, why: 'The root itself disagrees, so nothing else is tried: false.' },
  ],
  generate(rand) {
    const text = randomTree(rand, 1, MAX_NODES);
    const tree = text.split(', ').map((t) => (t === 'null' ? null : randInt(rand, 0, 3)));
    const paths = leafPaths(build(tree).shape);
    let arr: number[];
    const r = rand();
    const pick = paths[randInt(rand, 0, Math.max(0, paths.length - 1))] ?? [0];
    if (r < 0.45) arr = [...pick];
    else if (r < 0.6) arr = pick.slice(0, Math.max(1, pick.length - 1));
    else if (r < 0.75 && pick.length < MAX_LEN) arr = [...pick, randInt(rand, 0, 3)];
    else arr = Array.from({ length: randInt(rand, 1, 5) }, () => randInt(rand, 0, 3));
    return { tree: tree.map((v) => (v === null ? 'null' : S(v))).join(', '), arr: arr.join(', ') };
  },
});
