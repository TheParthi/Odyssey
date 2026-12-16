import type { Parsed, Viz } from '../../../types.js';
import { err } from '../../../inputs.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node of an expression tree: '+' with two children, or a single-letter variable with none. */
interface ENode {
  val: string;
  left: ENode | null;
  right: ENode | null;
}

interface In {
  readonly root1: ENode;
  readonly root2: ENode;
  /** Every letter used in either tree, sorted, for the picture. */
  readonly letters: ReadonlyArray<string>;
}

const MAX_NODES = 9;

/** One tree field: '+' and letters level by level, null for a missing child. */
function parseExpr(raw: string | undefined, field: string): Parsed<{ root: ENode; count: number }> {
  const text = (raw ?? '').replace(/[[\]"']/g, ' ').trim();
  if (text === '') return err(field, 'Enter the tree level by level, e.g. "+, a, +, null, null, b, c".');
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0).map((p) => (p === '#' || p.toLowerCase() === 'none' ? 'null' : p));
  for (const p of parts) {
    if (p !== 'null' && p !== '+' && !/^[a-z]$/.test(p)) return err(field, `"${p}" is not '+', a single lowercase letter, or null.`);
  }
  const count = parts.filter((p) => p !== 'null').length;
  if (count > MAX_NODES) return err(field, `${S(count)} nodes is over the limit of ${S(MAX_NODES)}.`);
  const first = parts[0];
  if (first === undefined || first === 'null') return err(field, 'The tree needs a root: start with + or a letter.');
  const slots = parts.map((p): ENode | null => (p === 'null' ? null : { val: p, left: null, right: null }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const reached = new Set<ENode>();
  const stack: ENode[] = [];
  const top = slots[0];
  if (top !== null && top !== undefined) stack.push(top);
  while (stack.length > 0) {
    const n = stack.pop();
    if (n === undefined) break;
    reached.add(n);
    if (n.val === '+' && (n.left === null || n.right === null)) return err(field, 'Every + needs both a left and a right child.');
    if (n.val !== '+' && (n.left !== null || n.right !== null)) return err(field, `The letter ${n.val} has a child; letters must be leaves.`);
    if (n.left !== null) stack.push(n.left);
    if (n.right !== null) stack.push(n.right);
  }
  if (reached.size !== count) return err(field, 'Some values have no parent; check the nulls in the level order.');
  if (top === null || top === undefined) return err(field, 'The tree needs a root.');
  return { ok: true, input: { root: top, count } };
}

/** Letters of a tree, left to right (for the picture and the generator). */
function lettersOf(root: ENode): string[] {
  if (root.val !== '+') return [root.val];
  return [...(root.left === null ? [] : lettersOf(root.left)), ...(root.right === null ? [] : lettersOf(root.right))];
}

/** A random full binary tree with these leaves (in this order), written level by level. */
function randomExpr(rand: () => number, leaves: ReadonlyArray<string>): string {
  const grow = (from: number, to: number): ENode => {
    if (to - from === 1) return { val: leaves[from] ?? 'a', left: null, right: null };
    const cut = randInt(rand, from + 1, to - 1);
    return { val: '+', left: grow(from, cut), right: grow(cut, to) };
  };
  const out: string[] = [];
  const queue: Array<ENode | null> = [grow(0, leaves.length)];
  while (queue.length > 0) {
    const n = queue.shift() ?? null;
    if (n === null) {
      out.push('null');
      continue;
    }
    out.push(n.val);
    if (n.val === '+') queue.push(n.left, n.right);
    else queue.push(null, null);
  }
  while (out[out.length - 1] === 'null') out.pop();
  return out.join(', ');
}

/** The letter counts as a table: brute shows the two letter lists, optimal the signed counts. */
function picture(v: Vars, input: In): Viz {
  const count = v['count'];
  const node = v['node.val'];
  const hot = typeof node === 'string' && node !== '+' ? node : typeof v['k'] === 'number' ? String.fromCharCode(97 + v['k']) : null;
  if (Array.isArray(count)) {
    const table = input.letters.map((l) => ({ key: l, value: S(count[l.charCodeAt(0) - 97] ?? 0) }));
    const at = hot === null ? undefined : (count[hot.charCodeAt(0) - 97] as unknown);
    return { kind: 'hash', values: [], marks: {}, highlight: [], table, hot, found: typeof at === 'number' ? at === 0 : null };
  }
  const list = (x: unknown): string => (Array.isArray(x) ? x.map(S).join(' ') : '');
  return {
    kind: 'hash',
    values: [],
    marks: {},
    highlight: [],
    table: [
      { key: 'tree 1 letters', value: list(v['a']) },
      { key: 'tree 2 letters', value: list(v['b']) },
    ],
    hot: null,
    found: null,
  };
}

const header = solveNote(
  'returns true when the two + expression trees give the same value for every choice of the variables, false otherwise',
  'root1 and root2 (the two expression trees)',
  'A plain function is enough: both trees are only read, never changed.',
  'Checking that two formulas are the same after rearranging, as compilers and spreadsheet tools do before simplifying.',
);

export const checkIfTwoExpressionTreesAreEquivalent = problem<In, boolean>({
  id: 'check-if-two-expression-trees-are-equivalent',
  title: 'Check If Two Expression Trees are Equivalent',
  source: restCredit(709, 'Check If Two Expression Trees are Equivalent', [
    tufPage('check-if-two-expression-trees-are-equivalent', 'Check If Two Expression Trees are Equivalent'),
    doocs(1612, 'Check If Two Expression Trees are Equivalent'),
    leetcode('check-if-two-expression-trees-are-equivalent', 1612, 'Check If Two Expression Trees are Equivalent'),
  ]),
  family: 'tree',
  catalogueIds: ['t0709'],
  fields: [
    { name: 'tree1', label: 'First expression tree', hint: `Level by level: + or a lowercase letter, null for a missing child, e.g. "+, x, +, null, null, y, x". Every + has two children, letters have none. 1 to ${S(MAX_NODES)} nodes.` },
    { name: 'tree2', label: 'Second expression tree', hint: 'Same format, with the same number of nodes as the first tree.' },
  ],
  limits: `Each tree has 1–${S(MAX_NODES)} nodes (an odd number) and both have the same size; nodes are + or a lowercase letter. (The original allows up to 4999 nodes; nine keep each walk visible.)`,
  parse(raw): Parsed<In> {
    const a = parseExpr(raw['tree1'], 'tree1');
    if (!a.ok) return a;
    const b = parseExpr(raw['tree2'], 'tree2');
    if (!b.ok) return b;
    if (a.input.count !== b.input.count) return err('tree2', `The trees must have the same number of nodes: the first has ${S(a.input.count)}, this one ${S(b.input.count)}.`);
    const letters = [...new Set([...lettersOf(a.input.root), ...lettersOf(b.input.root)])].sort();
    return { ok: true, input: { root1: a.input.root, root2: b.input.root, letters } };
  },
  oracle({ root1, root2 }) {
    const value = (n: ENode | null): bigint => {
      if (n === null) return 0n;
      if (n.val === '+') return value(n.left) + value(n.right);
      return 10n ** BigInt(n.val.charCodeAt(0) - 97);
    };
    return value(root1) === value(root2);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'List the letters of each tree, sort, compare',
    idea: 'A sum of variables only depends on which variables appear and how often, not on the order or the grouping. So write down every letter of each tree, sort both lists and compare them. The sort makes it O(n log n).',
    watch: ['a', 'b', 'node.val'],
    listing: `function solve({ root1, root2 }) {
  const a = [];
  const b = [];
  function collect(node, out) {
    if (node.val === '+') {
      collect(node.left, out);
      collect(node.right, out);
    } else {
      out.push(node.val);
    }
  }
  collect(root1, a);
  collect(root2, b);
  a.sort();
  b.sort();
  return a.join('') === b.join('');
}`,
    notes: [
      header,
      N(2, 'Creates the list for the first tree\'s letters.', 'The letters, with repeats, are all that decide a sum\'s value.', 'An empty array that collect fills.', 'Counting straight away instead of listing is what the optimal approach does.', 'Gathering items before comparing two collections.'),
      N(3, 'Creates the list for the second tree\'s letters.', 'Both trees must be read the same way to compare them fairly.', 'A second empty array.', 'Reusing one array would mix the two trees.', 'Gathering items before comparing two collections.'),
      N(4, 'Declares collect(node, out): add every letter under node to out.', 'A tree is walked naturally with a function that calls itself on the children.', 'out is the list to fill, so one function serves both trees.', 'An explicit stack avoids recursion with the same result.', 'Depth-first walk that gathers leaves.'),
      N(5, 'Checks whether this node is a + operator.', 'A + has two children to explore; a letter is a leaf to record.', 'Compares the node\'s text with "+".', 'Checking for null children works too, since only + nodes have children.', 'Telling inner nodes from leaves.'),
      N(6, 'Collects the letters of the left operand.', 'Every letter under the + counts towards the sum.', 'A recursive call on the left child with the same list.', 'Visiting right first gives the same letters in another order, fixed later by the sort.', 'Recursing into a child.'),
      N(7, 'Collects the letters of the right operand.', 'The right side is the other half of the sum.', 'A recursive call on the right child.', 'Skipping it would miss half of the variables.', 'Recursing into a child.'),
      N(9, 'Adds this letter to the list.', 'A leaf is one variable of the sum.', 'push appends the letter.', 'Adding its position too would be needed only to rebuild the tree.', 'Recording a leaf.'),
      N(12, 'Collects every letter of the first tree.', 'These are the variables the first expression adds up.', 'Starts collect at root1 with list a.', 'Walking both trees in one call would need two output lists anyway.', 'Running a walk from the root.'),
      N(13, 'Collects every letter of the second tree.', 'The same information is needed for the other expression.', 'Starts collect at root2 with list b.', 'Stopping early is not possible before both lists are known.', 'Running a walk from the root.'),
      N(14, 'Sorts the first list alphabetically.', 'Order does not matter in a sum, so sorting puts equal multisets in the same order.', 'The default sort orders single letters correctly.', 'Counting each letter avoids the sort entirely.', 'Comparing two multisets by sorting them.'),
      N(15, 'Sorts the second list alphabetically.', 'Both lists need the same order before comparing.', 'The default string sort.', 'Sorting only one list would not make them comparable.', 'Comparing two multisets by sorting them.'),
      N(16, 'Returns whether the sorted lists are identical.', 'Same letters with the same repeats means the same sum for any values.', 'join turns each list into one string, which compares in one step.', 'A loop comparing entry by entry does the same.', 'Final comparison of two sorted collections.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each walk visits every node once; sorting the up to (n + 1)/2 letters costs O(n log n). The lists and the recursion stack take O(n).' },
  },
  optimal: {
    name: 'One signed letter count for both trees',
    idea: 'Keep one counter per letter. Walk the first tree adding 1 for each letter, then the second tree subtracting 1. The expressions are equal for every choice of values exactly when every counter ends at 0. No sorting, one pass over each tree.',
    watch: ['node.val', 'sign', 'count', 'k'],
    listing: `function solve({ root1, root2 }) {
  const count = new Array(26).fill(0);
  function walk(node, sign) {
    if (node.val === '+') {
      walk(node.left, sign);
      walk(node.right, sign);
    } else {
      count[node.val.charCodeAt(0) - 97] += sign;
    }
  }
  walk(root1, 1);
  walk(root2, -1);
  for (let k = 0; k < 26; k++) {
    if (count[k] !== 0) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Creates 26 counters, one per letter, all at zero.', 'Only how many times each letter appears decides a sum of variables.', 'Index 0 is a, index 25 is z.', 'A Map would also work and holds only the letters used.', 'Counting with a fixed-size array when the alphabet is small.'),
      N(3, 'Declares walk(node, sign): add sign to the counter of every letter under node.', 'One function serves both trees: +1 for the first, -1 for the second.', 'Recursion follows the two children of every +.', 'Two separate count arrays compared at the end would also work.', 'Signed counting to compare two multisets in one array.'),
      N(4, 'Checks whether this node is a + operator.', 'A + passes the walk on to its operands; a letter is counted.', 'Compares the node\'s text with "+".', 'Testing for children instead works because only + nodes have them.', 'Telling inner nodes from leaves.'),
      N(5, 'Walks the left operand with the same sign.', 'Every letter under this + belongs to the same tree.', 'A recursive call on the left child.', 'The order of the two calls does not matter for counting.', 'Recursing into a child.'),
      N(6, 'Walks the right operand with the same sign.', 'The right side holds the rest of the letters of this sum.', 'A recursive call on the right child.', 'Leaving it out would miss half of the variables.', 'Recursing into a child.'),
      N(8, 'Adds sign to this letter\'s counter.', 'The first tree raises the counter and the second lowers it, so equal use cancels out.', 'charCodeAt(0) - 97 turns a to 0, b to 1 and so on.', 'count[letter] in an object would avoid the arithmetic.', 'Signed counting of a multiset difference.'),
      N(11, 'Counts the letters of the first tree upward.', 'Each letter of the first expression adds one to its counter.', 'Starts walk at root1 with sign 1.', 'Counting the second tree first gives the same final counts.', 'First half of a signed count.'),
      N(12, 'Counts the letters of the second tree downward.', 'Each letter of the second expression takes one away, cancelling a matching letter.', 'Starts walk at root2 with sign -1.', 'A second array and a comparison loop would use twice the counters.', 'Second half of a signed count.'),
      N(13, 'Checks the 26 counters one by one.', 'Any counter that is not zero shows a letter used a different number of times.', 'k runs from 0 to 25.', 'count.every((c) => c === 0) is a shorter way to write it.', 'Verifying that all counts cancelled.'),
      N(14, 'Checks whether this letter\'s counter is not zero.', 'Then the two trees use this letter a different number of times.', 'Compares count[k] with 0.', 'Comparing absolute values is not needed; any nonzero value fails.', 'Finding a mismatch in a count array.'),
      N(15, 'Returns false: the expressions differ.', 'Giving that letter a large value and the others 0 makes the two sums different.', 'Stops at the first mismatch.', 'Collecting all mismatches would only help in an error message.', 'Early exit on the first counterexample.'),
      N(18, 'Returns true: every letter cancelled out.', 'Same letters, same number of times means the same sum for any values.', 'Reached only when no counter was nonzero.', 'Nothing else needs checking: + is the only operator.', 'Answering yes after a full check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node of both trees is visited once and the final check reads 26 counters. The recursion stack is as deep as the tree, up to n in a chain.' },
  },
  teaching: {
    statement: 'An expression tree here has two kinds of node: a + node with exactly two children, and a leaf holding a single lowercase letter that stands for a variable. The tree means the sum of its leaves. Given two such trees with the same number of nodes, return true if they give the same result for every possible choice of values of the variables, and false otherwise.',
    inputFormat: 'tree1, tree2: each written level by level, using + or a letter for a node and null for a missing child.',
    outputFormat: 'true if the two expressions always give the same value, otherwise false.',
    intuition: 'Addition can be reordered and regrouped freely, so the shape of the tree does not matter. Two sums of variables are always equal exactly when they use each variable the same number of times. Counting letters is the whole problem.',
    bruteForce: 'List every letter of each tree, sort both lists and compare: O(n log n) time, O(n) memory.',
    optimal: 'One array of 26 counters: +1 for each letter of the first tree, -1 for each letter of the second; all zero means equivalent. O(n) time, O(n) for the recursion.',
    edgeCases: [
      'Single-node trees: x against x is true, x against y is false.',
      'A skewed tree (a chain of + down one side) against a balanced one: shape never matters.',
      'The same letter used twice in one tree and once in the other: the counts differ, so false.',
    ],
    mistakes: [
      'Comparing the shapes of the trees node by node, which rejects equal sums written in another order.',
      'Using a set of letters instead of counts, which treats x + x as equal to x + y + x.',
      'Forgetting the second tree must subtract, so every counter ends positive.',
    ],
    hints: [
      'Does a + b + a depend on how you group or order the terms? What does it depend on?',
      'Can one array of counters compare two lists without sorting either?',
    ],
    interview: 'Point out that + is commutative and associative, so only letter counts matter. Mention the follow-up where - is allowed too: then pass a sign down the tree and flip it for the right child of each - node, still counting in one array.',
  },
  examples: [
    { name: 'Same letters, different shapes', raw: { tree1: '+, p, +, null, null, q, p', tree2: '+, +, q, p, p' }, why: 'p + (q + p) and (p + p) + q use p twice and q once, so they are equal.' },
    { name: 'Different letters', raw: { tree1: '+, m, n', tree2: '+, m, m' }, why: 'n is used in the first tree but not the second, so some choice of values tells them apart.' },
    { name: 'Single nodes', raw: { tree1: 'z', tree2: 'z' }, why: 'The smallest trees: one variable on each side, the same one.' },
    { name: 'Skewed against balanced', raw: { tree1: '+, +, k, +, j, null, null, j, k', tree2: '+, +, +, k, j, j, k' }, why: 'A three-level chain and a balanced tree both add j twice and k twice.' },
  ],
  generate(rand) {
    const leaves = randInt(rand, 1, (MAX_NODES + 1) / 2);
    const alphabet = rand() < 0.5 ? 'ab' : 'pqrs';
    const one = Array.from({ length: leaves }, () => alphabet[randInt(rand, 0, alphabet.length - 1)] ?? 'a');
    let two = one.slice();
    if (rand() < 0.5) {
      for (let k = two.length - 1; k > 0; k--) {
        const r = randInt(rand, 0, k);
        const t = two[k] ?? 'a';
        two[k] = two[r] ?? 'a';
        two[r] = t;
      }
    } else {
      two = Array.from({ length: leaves }, () => alphabet[randInt(rand, 0, alphabet.length - 1)] ?? 'a');
    }
    return { tree1: randomExpr(rand, one), tree2: randomExpr(rand, two) };
  },
});
