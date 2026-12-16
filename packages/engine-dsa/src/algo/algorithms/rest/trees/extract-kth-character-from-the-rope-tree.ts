import type { Parsed, Viz } from '../../../types.js';
import { randomTree } from '../../tree/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/**
 * A rope node as the listing sees it: a leaf holds a non-empty `val` and `len` 0; an inner node
 * holds an empty `val` and `len` = the length of the text below it. `id` is its level-order
 * position, used only by the picture.
 */
interface Rope {
  val: string;
  len: number;
  left: Rope | null;
  right: Rope | null;
  id: number;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Rope | null;
  readonly shape: ReadonlyArray<Shape>;
  readonly k: number;
}

const MAX_NODES = 9;
const MAX_WORD = 6;

type Token = string | number | null;

/** Links level-order slots the usual way: each non-null slot takes the next two slots as children. */
function link<T extends { left: T | null; right: T | null }>(slots: Array<T | null>): T | null {
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  return slots[0] ?? null;
}

const size = (n: Rope | null): number => (n === null ? 0 : n.len === 0 ? n.val.length : n.len);

function parseRope(raw: string | undefined): Parsed<{ root: Rope; shape: Shape[] }> {
  const text = (raw ?? '').replace(/[[\]'"]/g, ' ').trim();
  if (text === '') return err('tree', 'Enter the rope level by level, e.g. "8, 4, plum, ox, en": a word is a leaf, a number is an inner node\'s length.');
  const tokens: Token[] = [];
  for (const t of text.split(/[\s,]+/).filter((p) => p.length > 0)) {
    if (/^(null|#|none)$/i.test(t)) tokens.push(null);
    else if (/^\d+$/.test(t)) tokens.push(Number(t));
    else if (/^[a-z]+$/.test(t)) {
      if (t.length > MAX_WORD) return err('tree', `"${t}" is longer than ${S(MAX_WORD)} letters.`);
      tokens.push(t);
    } else return err('tree', `"${t}" is neither a lowercase word, a length, nor null.`);
  }
  while (tokens.length > 0 && tokens[tokens.length - 1] === null) tokens.pop();
  if (tokens.length === 0 || tokens[0] === null) return err('tree', 'The rope needs a root node: write a word or a length first.');
  const slots = tokens.map((t): Rope | null => (t === null ? null : typeof t === 'number' ? { val: '', len: t, left: null, right: null, id: 0 } : { val: t, len: 0, left: null, right: null, id: 0 }));
  const root = link(slots);
  const nodes = slots.filter((n): n is Rope => n !== null);
  if (nodes.length > MAX_NODES) return err('tree', `${S(nodes.length)} nodes is over the limit of ${S(MAX_NODES)}.`);
  const reached = new Set<Rope>();
  const mark = (n: Rope | null): void => {
    if (n === null) return;
    reached.add(n);
    mark(n.left);
    mark(n.right);
  };
  mark(root);
  if (reached.size !== nodes.length) return err('tree', 'Some values have no parent: a null slot cannot have children.');
  for (const n of nodes) {
    if (n.len === 0 && n.val === '') return err('tree', 'An inner node\'s length must be at least 1.');
    if (n.val !== '' && (n.left !== null || n.right !== null)) return err('tree', `The leaf "${n.val}" has children; only a length (inner node) may have children.`);
    if (n.val === '') {
      if (n.left === null && n.right === null) return err('tree', `The inner node ${S(n.len)} has no children; write a word for a leaf instead.`);
      const below = size(n.left) + size(n.right);
      if (below !== n.len) return err('tree', `An inner node says ${S(n.len)}, but the text below it has ${S(below)} letters.`);
    }
  }
  if (root === null) return err('tree', 'The rope needs a root node.');
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: size(n), left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { ok: true, input: { root, shape } };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const pos = v['pos'];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: typeof pos === 'number' ? [[pos]] : [],
  };
}

const header = solveNote(
  'returns the k-th character (counting from 1) of the text the rope stands for',
  'root (the rope\'s top node) and k (the position wanted)',
  'A plain function; the brute force rebuilds the text recursively, the optimal one walks down with a loop.',
  'Text editors that store long documents as ropes, where reading one character must not copy the whole text.',
);

const bruteApproach = {
  name: 'Rebuild the whole text, then index it',
  idea: 'The rope stands for the text of its leaves read left to right. Build that text with a recursion (a leaf gives its word, an inner node joins its left text and its right text), then read character k - 1 of it. Easy to trust, but it copies every letter even though only one is needed.',
  watch: ['node.id', 'node.val', 'node.len', 'whole'],
  listing: `function solve({ root, k }) {
  function text(node) {
    if (node === null) {
      return '';
    }
    if (node.len === 0) {
      return node.val;
    }
    return text(node.left) + text(node.right);
  }
  const whole = text(root);
  return whole[k - 1];
}`,
  notes: [
    header,
    N(2, 'Declares text, which returns the full text a node stands for.', 'The answer is one character of the root\'s text.', 'A recursion that mirrors the rope\'s definition.', 'An explicit stack of leaves would produce the same text.', 'Flattening a tree into a sequence.'),
    N(3, 'Checks for a missing child.', 'An inner node may have only one child.', 'A strict comparison with null.', 'Testing children before each call would need the check twice.', 'The base case of a tree recursion.'),
    N(4, 'Returns the empty text for a missing child.', 'Nothing there adds any letters.', 'The empty string joins without effect.', 'Returning null would break the joining on line 9.', 'The neutral value of string joining.'),
    N(6, 'Checks whether this node is a leaf.', 'Leaves carry the actual letters.', 'A leaf has len 0 and a non-empty val.', 'Testing for missing children works too, but len is how the rope marks leaves.', 'Telling the two kinds of rope node apart.'),
    N(7, 'Returns the leaf\'s word.', 'A leaf\'s text is just its own word.', 'node.val is returned unchanged.', 'Copying it letter by letter would add nothing.', 'The base case that produces data.'),
    N(9, 'Joins the left text and the right text.', 'An inner node stands for its left part followed by its right part.', 'Two recursive calls and one string join.', 'Joining right before left would reverse the order of the parts.', 'Combining child results in order.'),
    N(11, 'Builds the full text of the rope.', 'Indexing needs the whole text in hand.', 'One call from the root; every letter is copied.', 'Walking down by the lengths avoids this copy, which is the optimal idea.', 'Materializing a sequence before reading it.'),
    N(12, 'Returns the character at position k.', 'k counts from 1, but strings index from 0.', 'whole[k - 1] reads one character.', 'charAt(k - 1) is the same here.', 'Converting a 1-based position to an index.'),
  ],
  complexity: { time: 'O(L + n)', space: 'O(L + h)', reason: 'Every node is visited and every one of the L letters is copied into the joined text (repeated joins can cost more). The text and the recursion need memory too.' },
};

export const extractKthCharacterFromTheRopeTree = problem<In, string>({
  id: 'extract-kth-character-from-the-rope-tree',
  title: 'Extract Kth Character From The Rope Tree',
  source: restCredit(564, 'Extract Kth Character From The Rope Tree', [
    tufPage('extract-kth-character-from-the-rope-tree', 'Extract Kth Character From The Rope Tree'),
    doocs(2689, 'Extract Kth Character From The Rope Tree'),
    leetcode('extract-kth-character-from-the-rope-tree', 2689, 'Extract Kth Character From The Rope Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0564'],
  fields: [
    {
      name: 'tree',
      label: 'Rope, level by level',
      hint: `Slots row by row: a lowercase word is a leaf, a number is an inner node's length, null (or #) a missing child: 8, 4, plum, ox, en. 1 to ${S(MAX_NODES)} nodes, words up to ${S(MAX_WORD)} letters.`,
    },
    { name: 'k', label: 'k', hint: 'The position wanted, counting from 1, at most the length of the whole text.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes, leaf words 1–${S(MAX_WORD)} lowercase letters. (The original allows up to 1,000 nodes with words up to 50 letters; nine keep every turn visible.)`,
  parse(raw): Parsed<In> {
    const t = parseRope(raw['tree']);
    if (!t.ok) return t;
    const total = size(t.input.root);
    const k = intValue(raw['k'], 'k', 1, total);
    if (!k.ok) return k;
    return { ok: true, input: { root: t.input.root, shape: t.input.shape, k: k.input } };
  },
  oracle({ root, k }) {
    let letters = '';
    const stack: Rope[] = root === null ? [] : [root];
    while (stack.length > 0) {
      const n = stack.pop();
      if (n === undefined) break;
      if (n.len === 0) letters += n.val;
      if (n.right !== null) stack.push(n.right);
      if (n.left !== null) stack.push(n.left);
    }
    return letters.charAt(k - 1);
  },
  format: (o) => o,
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Walk down using the lengths',
    idea: 'Every node knows how many letters lie below it (a leaf by its word, an inner node by len). At an inner node, compare k with the size of the left part: if k fits, go left; otherwise skip the left part by subtracting its size and go right. When a leaf is reached, k is the position inside its word. Only one root-to-leaf path is visited and no text is copied.',
    watch: ['node.id', 'node.val', 'node.len', 'pos', 'leftSize'],
    listing: `function solve({ root, k }) {
  let node = root;
  let pos = k;
  let leftSize = 0;
  while (node.len !== 0) {
    leftSize = 0;
    if (node.left !== null) {
      leftSize = node.left.len === 0 ? node.left.val.length : node.left.len;
    }
    if (pos <= leftSize) {
      node = node.left;
    } else {
      pos -= leftSize;
      node = node.right;
    }
  }
  return node.val[pos - 1];
}`,
    notes: [
      header,
      N(2, 'Starts the walk at the root.', 'Every character lies somewhere below the root.', 'node moves down one level per pass of the loop.', 'A recursion would follow the same single path.', 'Descending a tree by a rule.'),
      N(3, 'Copies k into pos, the position inside the current node\'s text.', 'pos shrinks whenever a left part is skipped.', 'Starts equal to k, counting from 1.', 'Changing k itself would lose the original question in the panel.', 'Keeping a relative position while descending.'),
      N(4, 'Declares leftSize, the number of letters in the left part.', 'It decides between going left and going right.', 'Recomputed at every inner node.', 'A helper function for the size would hide the rule for leaves.', 'Order-statistic descent in a size-annotated tree.'),
      N(5, 'Keeps going down while the node is an inner node.', 'Letters live only in leaves.', 'Inner nodes have len above 0; a leaf has len 0.', 'Testing for missing children would also stop at leaves, but len is the rope\'s own marker.', 'Descending until a leaf.'),
      N(6, 'Resets leftSize for this node.', 'A missing left child means an empty left part.', 'Plain assignment of 0.', 'Reusing the previous node\'s value would be wrong.', 'Defaulting a value before an optional update.'),
      N(7, 'Checks for a left child.', 'Only a real left child has letters to count.', 'A null test on node.left.', 'Optional chaining would hide which case applies.', 'Guarding an optional child.'),
      N(8, 'Reads the size of the left part.', 'A leaf counts its word\'s letters; an inner node already stores its total.', 'One conditional expression on len.', 'Rebuilding the left text to measure it would undo the whole point.', 'Using stored subtree sizes.'),
      N(10, 'Checks whether the wanted position falls in the left part.', 'Positions 1..leftSize belong to the left side.', 'A comparison of pos with leftSize.', 'Comparing with < would send the last left letter to the right.', 'Choosing a branch by rank.'),
      N(11, 'Goes down into the left part.', 'The character is there, at the same position.', 'pos does not change.', 'Going right here would read the wrong letter.', 'Descending by rank.'),
      N(13, 'Skips the left part\'s letters.', 'Inside the right part, positions start again from 1.', 'pos drops by leftSize.', 'Forgetting this subtraction reads a letter too far to the right.', 'Converting a global rank to a local one.'),
      N(14, 'Goes down into the right part.', 'The wanted position lies after all the left letters.', 'node becomes its right child.', 'There is no other place for it: the sizes add up to len.', 'Descending by rank.'),
      N(17, 'Returns the character at pos inside the leaf\'s word.', 'The walk has narrowed the position down to one word.', 'pos counts from 1, so index pos - 1.', 'Returning the whole word would answer a different question.', 'Reading the final answer at a leaf.'),
    ],
    complexity: { time: 'O(h)', space: 'O(1)', reason: 'Only one path from the root to a leaf is followed, at most h steps for height h, with constant work per step and no copies.' },
  },
  teaching: {
    statement: 'A rope is a binary tree that stores a text in pieces. A leaf holds a non-empty lowercase word and a length of 0. An inner node holds no word, and its length is the number of letters in all the leaves below it. The text of the rope is its leaves\' words read from left to right. Given a rope and a position k (counting from 1), return the k-th character of that text.',
    inputFormat: 'tree: slots level by level, where a word is a leaf, a number is an inner node\'s length and null a missing child, e.g. 8, 4, plum, ox, en. k: a whole number from 1 to the length of the text.',
    outputFormat: 'A single lowercase letter: the character at position k of the rope\'s text.',
    intuition: 'The lengths stored in the nodes tell you, at every inner node, how many letters lie on the left. Compare k with that number and you know which side the letter is on without ever building the text.',
    bruteForce: 'Rebuild the whole text by joining the leaves in order, then read character k - 1: about the total number of letters in time and memory.',
    optimal: 'Walk from the root: go left if k fits in the left part, otherwise subtract the left size and go right; read the letter at the leaf. O(h) time, O(1) extra space.',
    edgeCases: [
      'The root is itself a leaf: the answer is a letter of that one word.',
      'An inner node with only a right child: its left part is empty (size 0), so the walk always goes right.',
      'k = 1 and k = the full length pick the first and last letters.',
      'A left child that is a leaf has len 0, so its size must come from the word, not from len.',
    ],
    mistakes: [
      'Using len for the size of a leaf, which is always 0, so every walk turns right.',
      'Going right without subtracting the left size from k.',
      'Using < instead of <= when deciding to go left, missing the left part\'s last letter.',
      'Indexing the leaf word with k instead of k - 1.',
    ],
    hints: [
      'At an inner node, how many letters come before the right part starts?',
      'If k is larger than that, what is k\'s position inside the right part?',
      'How do you get the size of a leaf when its len is 0?',
    ],
    interview: 'Restate the rope rules (leaf: word, len 0; inner: empty word, len = total letters below). Present the rebuild-and-index brute force, then the size-guided descent in O(h). Point out the leaf-size trap and mention that this is how ropes give fast indexing in text editors.',
  },
  examples: [
    { name: 'Turn right at the root', raw: { tree: '8, 4, plum, ox, en', k: '6' }, why: 'The text is oxenplum; 6 is past the left part\'s 4 letters, so position 2 of plum: l.' },
    { name: 'Left, then right', raw: { tree: '8, 4, plum, ox, en', k: '3' }, why: 'Position 3 lies in the left part oxen, then in its right leaf en: e.' },
    { name: 'Single leaf', raw: { tree: 'kiwi', k: '3' }, why: 'The root is a leaf, so the walk never moves: w.' },
    { name: 'Only a right child', raw: { tree: '3, null, sky', k: '1' }, why: 'The left part is empty, so the walk goes right with the same position: s.' },
    { name: 'Last letter', raw: { tree: '8, 4, plum, ox, en', k: '8' }, why: 'k equals the full length: the final letter m.' },
  ],
  generate(rand) {
    const text = randomTree(rand, 1, MAX_NODES);
    const slots = text.split(', ').map((t): Rope | null => (t === 'null' ? null : { val: '', len: 0, left: null, right: null, id: 0 }));
    const root = link(slots);
    const fill = (n: Rope | null): number => {
      if (n === null) return 0;
      if (n.left === null && n.right === null) {
        n.val = Array.from({ length: randInt(rand, 1, 4) }, () => String.fromCharCode(97 + randInt(rand, 0, 7))).join('');
        return n.val.length;
      }
      n.len = fill(n.left) + fill(n.right);
      return n.len;
    };
    const total = fill(root);
    const tree = slots.map((n) => (n === null ? 'null' : n.len === 0 ? n.val : S(n.len))).join(', ');
    return { tree, k: S(randInt(rand, 1, Math.max(1, total))) };
  },
});
