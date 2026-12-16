import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly result: boolean;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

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

/** Why a node breaks the expression-tree rules, or null when every node is well formed. */
function badNode(shape: ReadonlyArray<Shape>): string | null {
  for (const s of shape) {
    const kids = (s.left === null ? 0 : 1) + (s.right === null ? 0 : 1);
    if (s.value < 0 || s.value > 5) return `The value ${S(s.value)} is not allowed: use 0 or 1 for leaves, 2 (OR), 3 (AND), 4 (XOR) or 5 (NOT) for operators.`;
    if (s.value <= 1 && kids !== 0) return `A leaf value (${S(s.value)}) must have no children; operators use 2 to 5.`;
    if (s.value >= 2 && s.value <= 4 && kids !== 2) return `An OR, AND or XOR node (value ${S(s.value)}) needs exactly two children.`;
    if (s.value === 5 && kids !== 1) return 'A NOT node (value 5) needs exactly one child.';
  }
  return null;
}

/** The truth value of a subtree when the leaves listed in `flipped` are inverted. */
function evalShape(shape: ReadonlyArray<Shape>, id: number | null, flipped: ReadonlySet<number>): boolean {
  if (id === null) return false;
  const s = shape[id];
  if (s === undefined) return false;
  if (s.value <= 1) return (s.value === 1) !== flipped.has(id);
  if (s.value === 5) return !evalShape(shape, s.left ?? s.right, flipped);
  const a = evalShape(shape, s.left, flipped);
  const b = evalShape(shape, s.right, flipped);
  if (s.value === 2) return a || b;
  if (s.value === 3) return a && b;
  return a !== b;
}

/** A random well-formed expression tree with at most `budget` nodes. */
function randomExpr(rand: () => number, budget: number): { node: TreeNode; size: number } {
  if (budget >= 3 && rand() < 0.7) {
    const left = randomExpr(rand, randInt(rand, 1, budget - 2));
    const right = randomExpr(rand, budget - 1 - left.size);
    return { node: { val: randInt(rand, 2, 4), left: left.node, right: right.node }, size: 1 + left.size + right.size };
  }
  if (budget >= 2 && rand() < 0.35) {
    const child = randomExpr(rand, budget - 1);
    const onLeft = rand() < 0.5;
    return { node: { val: 5, left: onLeft ? child.node : null, right: onLeft ? null : child.node }, size: 1 + child.size };
  }
  return { node: { val: randInt(rand, 0, 1), left: null, right: null }, size: 1 };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const best = v['best'];
  const both = v['both'];
  const out = typeof best === 'number' && Number.isFinite(best) ? [[best]] : Array.isArray(both) ? [both.filter((x): x is number => typeof x === 'number')] : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: out,
  };
}

const header = solveNote(
  'returns the fewest leaf flips that make the whole expression tree give the wanted result',
  'root (the top node of the expression tree) and result (the wanted true/false value)',
  'A plain function with helpers declared inside, so the helpers can read result and shared state.',
  'Repairing a logic circuit with the fewest input changes so its output matches a target.',
);

export const minimumFlipsInBinaryTreeToGetResult = problem<In, number>({
  id: 'minimum-flips-in-binary-tree-to-get-result',
  title: 'Minimum Flips In Binary Tree to Get Result',
  source: restCredit(638, 'Minimum Flips In Binary Tree to Get Result', [
    tufPage('minimum-flips-in-binary-tree-to-get-result', 'Minimum Flips In Binary Tree to Get Result'),
    doocs(2313, 'Minimum Flips in Binary Tree to Get Result'),
    leetcode('minimum-flips-in-binary-tree-to-get-result', 2313, 'Minimum Flips in Binary Tree to Get Result'),
  ]),
  family: 'tree',
  catalogueIds: ['t0638'],
  fields: [
    {
      name: 'tree',
      label: 'Expression tree, level by level',
      hint: `Values row by row, null for a missing child. Leaves are 0 (false) or 1 (true); 2 = OR, 3 = AND, 4 = XOR (two children each), 5 = NOT (one child). Example: 3, 1, 5, null, null, 0. Up to ${S(MAX_NODES)} nodes.`,
    },
    { name: 'result', label: 'Wanted result', hint: 'true or false (1 or 0 also accepted).' },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values 0 to 5. (The original allows up to 100,000 nodes; nine keep every flip pattern of the brute force on screen.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const r = (raw['result'] ?? '').trim().toLowerCase();
    if (!['true', 'false', '1', '0'].includes(r)) return err('result', 'Enter the wanted result as true or false.');
    const built = build(t.input);
    const bad = badNode(built.shape);
    if (bad !== null) return err('tree', bad);
    return { ok: true, input: { root: built.root, result: r === 'true' || r === '1', shape: built.shape } };
  },
  oracle({ shape, result }) {
    const leafIds = shape.filter((s) => s.value <= 1).map((s) => s.id);
    let best = Infinity;
    for (let m = 0; m < 2 ** leafIds.length; m++) {
      const flipped = new Set(leafIds.filter((_, b) => Math.floor(m / 2 ** b) % 2 === 1));
      if (evalShape(shape, 0, flipped) === result) best = Math.min(best, flipped.size);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every set of leaves to flip',
    idea: 'Number the leaves, then let a bitmask choose which of them are flipped. For every mask, evaluate the whole tree with those leaves inverted; when it gives the wanted result, the number of set bits is a candidate answer. Keep the smallest. With L leaves this is 2^L evaluations of n nodes.',
    watch: ['node.id', 'node.val', 'mask', 'rest', 'flips', 'value', 'best'],
    listing: `function solve({ root, result }) {
  const leaves = [];
  function collect(node) {
    if (node === null) {
      return;
    }
    if (node.val <= 1) {
      node.slot = leaves.length;
      leaves.push(node);
    }
    collect(node.left);
    collect(node.right);
  }
  let mask = 0;
  function evaluate(node) {
    if (node.val <= 1) {
      return (node.val ^ ((mask >> node.slot) & 1)) === 1;
    }
    if (node.val === 5) {
      return !evaluate(node.left === null ? node.right : node.left);
    }
    const a = evaluate(node.left);
    const b = evaluate(node.right);
    if (node.val === 2) {
      return a || b;
    }
    if (node.val === 3) {
      return a && b;
    }
    return a !== b;
  }
  collect(root);
  let best = Infinity;
  let flips = 0;
  let value = false;
  let rest = 0;
  for (mask = 0; mask < 1 << leaves.length; mask++) {
    flips = 0;
    for (rest = mask; rest > 0; rest = rest & (rest - 1)) {
      flips++;
    }
    value = evaluate(root);
    if (value === result && flips < best) {
      best = flips;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates the list that will hold every leaf node.', 'Each leaf gets a bit position in the mask, so the leaves need fixed numbers.', 'An empty array; collect fills it in preorder.', 'Storing only leaf values would lose the link from bit to node.', 'Numbering the choices before enumerating subsets.'),
      N(3, 'Declares collect, which walks the tree and records every leaf.', 'Only leaves can be flipped, so only they get bits in the mask.', 'A preorder recursion over both children.', 'An explicit stack would do the same walk without recursion.', 'Gathering the items a bitmask will choose from.'),
      N(4, 'Checks for a missing child.', 'Leaves have no children, so the walk reaches null below them.', 'A strict comparison with null ends this branch.', 'Testing both children before each call would add more checks.', 'The base case of a tree recursion.'),
      N(5, 'Stops this branch of the walk.', 'There is nothing below a missing child to record.', 'A bare return hands control back to the caller.', 'Returning a value is not needed: collect works by side effect.', 'Ending a recursion at an empty subtree.'),
      N(7, 'Checks whether this node is a leaf (value 0 or 1).', 'Operators (2 to 5) are fixed; only the 0/1 leaves may be flipped.', 'Every value of 1 or less is a leaf by the input rules.', 'Testing for no children would give the same answer here.', 'Separating operands from operators.'),
      N(8, 'Gives the leaf its bit number.', 'evaluate must know which mask bit belongs to this leaf.', 'The slot is the leaf count so far: 0, 1, 2 and so on.', 'A Map from node to index works too, with more code.', 'Tagging items with their subset bit.'),
      N(9, 'Adds the leaf to the list.', 'The list length is the number of bits the masks will need.', 'push appends at the end, after its slot was taken.', 'Counting without storing would be enough here, but the list is clearer.', 'Building the item list for a subset search.'),
      N(11, 'Walks into the left subtree.', 'Leaves may sit anywhere below.', 'A recursive call on node.left; null ends at once.', 'Order does not matter as long as every leaf gets a distinct bit.', 'Visiting every node of a tree.'),
      N(12, 'Walks into the right subtree.', 'The right side holds leaves too.', 'A recursive call on node.right.', 'The same call as for the left side.', 'Visiting every node of a tree.'),
      N(14, 'Declares mask, the set of leaves currently flipped.', 'evaluate reads it, so it lives outside both functions.', 'Bit i set means leaf number i is inverted.', 'Passing the mask as a parameter would thread it through every call.', 'A bitmask standing for a subset.'),
      N(15, 'Declares evaluate, which computes a subtree\'s truth value under the current mask.', 'Each mask must be tested by running the whole expression.', 'A postorder recursion that applies each node\'s operator.', 'Flipping the leaves for real and undoing them later also works, with more steps.', 'Evaluating an expression tree.'),
      N(16, 'Checks whether this node is a leaf.', 'A leaf\'s value comes from the input and the mask, not from children.', 'Values 0 and 1 are leaves.', 'Checking the operator cases first would work too.', 'The base case of expression evaluation.'),
      N(17, 'Returns the leaf\'s value, inverted when its bit is set.', 'This is how the mask applies the flips without changing the tree.', 'XOR with the bit flips 0 and 1; === 1 turns it into true or false.', 'An if/else on the bit says the same thing in more lines.', 'Applying a bitmask choice to one item.'),
      N(19, 'Checks for a NOT node (value 5).', 'NOT has one child, so it cannot share the two-child code below.', 'A strict comparison with 5.', 'Giving NOT a fake second child would complicate the input.', 'Handling a unary operator.'),
      N(20, 'Returns the opposite of its only child\'s value.', 'That is what NOT means.', 'The child is whichever side is not null; ! inverts it.', 'Storing the child side in the node would avoid the test.', 'Unary operator evaluation.'),
      N(22, 'Evaluates the left operand.', 'OR, AND and XOR all need both operand values.', 'A recursive call returning true or false.', 'Short-circuiting would skip work but needs per-operator order.', 'Postorder: operands before the operator.'),
      N(23, 'Evaluates the right operand.', 'The second input of the binary operator.', 'A recursive call returning true or false.', 'Computed even when the left already decides, to keep the code uniform.', 'Postorder: operands before the operator.'),
      N(24, 'Checks for an OR node (value 2).', 'Each operator combines a and b differently.', 'A strict comparison with 2.', 'A lookup table of functions would replace the chain of ifs.', 'Dispatching on an operator code.'),
      N(25, 'Returns a OR b for an OR node.', 'OR is true when at least one operand is true.', 'The || operator on two booleans.', 'a | b would give 0/1 numbers instead of booleans.', 'Applying a binary operator.'),
      N(27, 'Checks for an AND node (value 3).', 'AND needs its own rule.', 'A strict comparison with 3.', 'Any order of the operator checks gives the same result.', 'Dispatching on an operator code.'),
      N(28, 'Returns a AND b for an AND node.', 'AND is true only when both operands are true.', 'The && operator on two booleans.', 'a & b would give 0/1 numbers instead of booleans.', 'Applying a binary operator.'),
      N(30, 'Returns a XOR b, the only operator left (value 4).', 'XOR is true when exactly one operand is true.', 'Two booleans differ exactly when their XOR is true.', 'a ^ b on numbers would need a conversion back to a boolean.', 'The last case of a dispatch needs no test.'),
      N(32, 'Numbers all the leaves.', 'The masks below need to know how many leaves there are.', 'One walk fills leaves and gives each leaf its slot.', 'Counting leaves inside the mask loop would repeat the walk.', 'Preparing a subset enumeration.'),
      N(33, 'Starts the best answer at Infinity.', 'Any real flip count will be smaller.', 'Infinity loses every < comparison.', 'Starting at the number of leaves plus one also works: no answer can be larger than the leaf count.', 'A running minimum.'),
      N(34, 'Declares flips, the number of leaves this mask inverts.', 'It is the cost of the current choice.', 'Reset to zero for each mask.', 'Counting bits with a built-in is not available in plain JavaScript.', 'The cost of one candidate.'),
      N(35, 'Declares value, the tree\'s result under this mask.', 'Stored so the if below has no side effects.', 'Filled by evaluate on every pass.', 'Calling evaluate inside the if would run it twice in the trace.', 'Saving a computed result before branching.'),
      N(36, 'Declares rest, the bits still to count.', 'Declared before the loop so the panel can show it.', 'It will lose its lowest set bit on each pass.', 'Shifting through all bit positions also counts them, with more passes.', 'A scratch copy for bit counting.'),
      N(37, 'Tries every subset of leaves, from none to all.', 'The answer is the cheapest subset that gives the wanted result.', 'mask runs from 0 to 2^L - 1; each value is one subset.', 'Recursion choosing flip/keep per leaf gives the same subsets.', 'Enumerating subsets with a bitmask.'),
      N(38, 'Resets the flip count for this mask.', 'Each subset is costed from scratch.', 'Plain assignment.', 'Computing the count inside evaluate would mix two jobs.', 'Resetting per-candidate state.'),
      N(39, 'Removes one set bit per pass until none are left.', 'The number of passes equals the number of flipped leaves.', 'rest & (rest - 1) clears the lowest set bit.', 'Testing every bit position with a shift works too.', 'Counting set bits (Kernighan\'s trick).'),
      N(40, 'Counts one flipped leaf.', 'Each pass of the loop above removed exactly one set bit.', 'flips grows by one.', 'Adding the bit values directly would count the same thing.', 'Counting passes.'),
      N(42, 'Evaluates the whole tree under this mask.', 'Only a mask that gives the wanted result is a valid answer.', 'evaluate reads the shared mask at every leaf.', 'Evaluating only the changed parts is what the dynamic programming version avoids needing.', 'Testing one candidate.'),
      N(43, 'Checks for the wanted result at a lower cost than before.', 'Only valid and cheaper choices improve the answer.', 'Both conditions must hold.', 'Sorting masks by bit count first would allow stopping early.', 'Keeping a running minimum.'),
      N(44, 'Records the new best flip count.', 'This subset is the cheapest valid one so far.', 'Plain assignment.', 'Recording the mask too would also tell which leaves to flip.', 'Updating a running minimum.'),
      N(47, 'Returns the fewest flips found.', 'Every subset of leaves has been tried.', 'best is a whole number, since some subset always works.', 'Returning the mask would answer which leaves, not how many.', 'Returning the result of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^L · n)', space: 'O(n)', reason: 'There are 2^L subsets of the L leaves, and each one evaluates all n nodes. The leaf list and the recursion use O(n) memory.' },
  },
  optimal: {
    name: 'Bottom-up cost pairs (tree DP)',
    idea: 'For every subtree compute two numbers: the fewest flips that make it false and the fewest that make it true. A leaf costs 0 for its own value and 1 for the other. An operator combines its children\'s pairs by trying the few operand combinations that give each result, e.g. OR is false only when both sides are false. The root\'s pair holds the answer for either wanted result.',
    watch: ['node.id', 'node.val', 'only', 'l', 'r', 'both'],
    listing: `function solve({ root, result }) {
  function cost(node) {
    if (node.val <= 1) {
      return node.val === 1 ? [1, 0] : [0, 1];
    }
    if (node.val === 5) {
      const only = cost(node.left === null ? node.right : node.left);
      return [only[1], only[0]];
    }
    const l = cost(node.left);
    const r = cost(node.right);
    if (node.val === 2) {
      return [l[0] + r[0], Math.min(l[1] + r[1], l[0] + r[1], l[1] + r[0])];
    }
    if (node.val === 3) {
      return [Math.min(l[0] + r[0], l[0] + r[1], l[1] + r[0]), l[1] + r[1]];
    }
    return [Math.min(l[0] + r[0], l[1] + r[1]), Math.min(l[0] + r[1], l[1] + r[0])];
  }
  const both = cost(root);
  return result ? both[1] : both[0];
}`,
    notes: [
      header,
      N(2, 'Declares cost, which returns [flips to make the subtree false, flips to make it true].', 'A parent only needs these two numbers from each child to decide its own costs.', 'A postorder recursion: children first, then the node combines their pairs.', 'Returning only the cost for one target would force a second walk for the other.', 'Tree dynamic programming with a small state per node.'),
      N(3, 'Checks whether this node is a leaf.', 'Leaves are where flips actually happen.', 'Values 0 and 1 are leaves.', 'Checking for no children gives the same answer.', 'The base case of the DP.'),
      N(4, 'Returns the leaf\'s pair: 0 for keeping its value, 1 for flipping it.', 'A true leaf is false only after one flip; a false leaf is true only after one flip.', 'A ternary picks [1, 0] for a 1-leaf and [0, 1] for a 0-leaf.', 'Computing [val, 1 - val] gives the same pair with arithmetic.', 'Seeding a DP at the leaves.'),
      N(6, 'Checks for a NOT node.', 'NOT has one child and swaps what false and true cost.', 'A strict comparison with 5.', 'Treating NOT as XOR with a fixed true leaf would need a fake node.', 'Handling a unary operator in the DP.'),
      N(7, 'Gets the pair of NOT\'s only child.', 'Its costs decide NOT\'s costs.', 'The child is whichever side is not null.', 'Storing the side when building the tree would avoid this test.', 'Recursing into a single child.'),
      N(8, 'Returns the child\'s pair swapped.', 'Making NOT false means making its child true, and the other way round.', 'Index 1 goes first, index 0 second.', 'No flip is ever placed on the NOT itself: only leaves can be flipped.', 'Inverting a result in a DP.'),
      N(10, 'Gets the left child\'s pair.', 'Binary operators combine both children\'s costs.', 'A recursive call returning [false cost, true cost].', 'Memoising is unnecessary: each node is visited once.', 'Postorder: children first.'),
      N(11, 'Gets the right child\'s pair.', 'The second operand\'s costs.', 'A recursive call returning [false cost, true cost].', 'Calling it after the left keeps the walk a simple postorder.', 'Postorder: children first.'),
      N(12, 'Checks for an OR node.', 'Each operator has its own way of reaching false and true.', 'A strict comparison with 2.', 'A table of truth tables would make the code generic but longer.', 'Dispatching on the operator.'),
      N(13, 'Returns OR\'s pair: false needs both sides false; true needs any combination with a true side.', 'Those are the only operand pairs that give each result.', 'Sums of child costs, with the minimum over the three ways to be true.', 'Taking just min(l[1], r[1]) would forget to pay for the other side, which must still end up false or true.', 'Combining child costs by truth table.'),
      N(15, 'Checks for an AND node.', 'AND reaches false and true in different ways from OR.', 'A strict comparison with 3.', 'The order of operator checks does not matter.', 'Dispatching on the operator.'),
      N(16, 'Returns AND\'s pair: false needs at least one false side; true needs both sides true.', 'Those are the operand pairs that give each result.', 'The minimum over three ways to be false, and one sum for true.', 'AND is the mirror image of OR with false and true swapped.', 'Combining child costs by truth table.'),
      N(18, 'Returns XOR\'s pair: false when the sides match, true when they differ.', 'XOR is the only operator left (value 4).', 'Two ways for each result, take the cheaper.', 'An extra if for 4 would be dead code after the earlier checks.', 'The last case of a dispatch needs no test.'),
      N(20, 'Computes the pair for the whole tree.', 'The root\'s pair answers both possible wanted results.', 'One call walks every node once.', 'Passing result down would need the same two numbers anyway.', 'Running a tree DP from the root.'),
      N(21, 'Returns the cost of the wanted result.', 'Index 1 is the cost of true, index 0 the cost of false.', 'A ternary picks the right half of the pair.', 'Returning the whole pair would answer both questions at once.', 'Reading the answer from the root state.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node is visited once and combines two small pairs in constant time. The recursion can be as deep as the tree, up to n for a chain.' },
  },
  teaching: {
    statement: 'A binary tree encodes a logic expression. Each leaf holds 0 (false) or 1 (true). Each inner node is an operator: 2 = OR, 3 = AND, 4 = XOR (each with two children) and 5 = NOT (with exactly one child, on either side). A flip turns one leaf from 0 to 1 or from 1 to 0. Given the tree and a wanted result (true or false), return the smallest number of flips that makes the whole tree evaluate to that result.',
    inputFormat: 'tree: the node values level by level with null for a missing child, using 0, 1 for leaves and 2 to 5 for operators, e.g. 3, 1, 5, null, null, 0. result: true or false.',
    outputFormat: 'One whole number: the fewest leaf flips needed (0 when the tree already gives the wanted result).',
    intuition: 'Asking "how cheaply can this subtree become true, and how cheaply false?" has an answer built from the same two questions on the children. OR is false only if both children are false; it is true if at least one is. So two numbers per node, computed bottom-up, are enough.',
    bruteForce: 'Choose every subset of leaves to flip with a bitmask, evaluate the tree each time, and keep the smallest subset size that gives the wanted result: O(2^L · n).',
    optimal: 'Postorder DP returning [cost to make false, cost to make true] for each subtree, combining children by the operator\'s truth table; answer is the root\'s entry for the wanted result. O(n) time.',
    edgeCases: [
      'A single leaf: 0 flips if it already matches, otherwise 1.',
      'A leaf value of 0 is a valid leaf meaning false, not an empty node.',
      'A chain of NOT nodes (a skewed tree) just swaps the pair at every level.',
      'The tree may already give the wanted result: the answer is 0.',
    ],
    mistakes: [
      'Treating NOT as if it had two children, or always reading its left child when the operand sits on the right.',
      'For OR-true, adding only the cheaper true cost of one side and forgetting that the other side must also be paid for, at its cheaper value.',
      'Trying to flip operator nodes; only leaves can be flipped.',
      'Computing only the cost for the wanted result and having no way to combine children that must take the other value.',
    ],
    hints: [
      'For each subtree, what two numbers would let its parent decide its own cost without looking further down?',
      'Write the truth table of each operator: which (left, right) value pairs give false, and which give true?',
      'NOT does not need its own flips: it just swaps the two numbers of its child.',
    ],
    interview: 'Clarify that only leaves can be flipped and that NOT has a single child on either side. Mention the 2^L brute force, then the two-state tree DP in O(n). Walk the OR row of the truth table aloud to show the combination rule is right.',
  },
  examples: [
    { name: 'AND with a NOT', raw: { tree: '3, 1, 5, null, null, 0', result: 'false' }, why: 'AND(1, NOT 0) is true; flipping either the 1 or the 0 makes it false: 1 flip.' },
    { name: 'XOR over an OR', raw: { tree: '4, 2, 1, 0, 0', result: 'false' }, why: 'XOR(OR(0, 0), 1) is true; one flip (the 1, or one of the 0s) makes it false: 1.' },
    { name: 'Single false leaf', raw: { tree: '0', result: 'false' }, why: 'A lone 0 already gives false: 0 flips.' },
    { name: 'Chain of NOTs', raw: { tree: '5, null, 5, null, 1', result: 'false' }, why: 'A skewed tree: NOT(NOT 1) is true, so the leaf must flip: 1.' },
    { name: 'Mixed operators', raw: { tree: '2, 3, 4, 1, 0, 5, 1, null, null, null, null, 0', result: 'true' }, why: 'OR(AND(1, 0), XOR(NOT 0, 1)) is false; flipping the 0 under the AND makes the OR true: 1.' },
    { name: 'One side already true', raw: { tree: '3, 2, 2, 0, 0, 1, 0', result: 'true' }, why: 'AND(OR(0, 0), OR(1, 0)) is false; the left OR needs one flip and the right is already true: 1. Wanting it false instead would cost 1 too.' },
  ],
  generate(rand) {
    const e = randomExpr(rand, randInt(rand, 1, MAX_NODES));
    return { tree: writeLevelTree(e.node), result: rand() < 0.5 ? 'true' : 'false' };
  },
});

