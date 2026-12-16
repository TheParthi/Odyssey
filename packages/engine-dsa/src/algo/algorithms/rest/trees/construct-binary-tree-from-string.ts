import type { Parsed, Viz } from '../../../types.js';
import { err, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_NODES = 9;
const MAX_LENGTH = 60;

const header = solveNote(
  'builds the binary tree described by a bracketed string and returns its root (null for an empty string)',
  's, the bracketed description',
  'A plain function is enough; a small Node class inside it makes the nodes the listing creates.',
  'Reading any nested text format, such as S-expressions or bracketed parse trees, back into a tree in memory.',
);

class Bad extends Error {}

/** Reads the string with a cursor (recursive descent). Throws Bad with a readable message. */
function readTree(s: string): TreeNode | null {
  if (s === '') return null;
  let pos = 0;
  let count = 0;
  const node = (): TreeNode => {
    const start = pos;
    if (s[pos] === '-') pos++;
    const digitsFrom = pos;
    while (pos < s.length && /[0-9]/.test(s[pos] ?? '')) pos++;
    if (pos === digitsFrom) {
      const found = s[start];
      throw new Bad(`Expected a number at position ${S(start)}${found === undefined ? ', but the text ended' : `, found "${found}"`}.`);
    }
    const text = s.slice(start, pos);
    const val = Number(text);
    if (val < -99 || val > 99) throw new Bad(`${text} is outside -99 to 99.`);
    count++;
    if (count > MAX_NODES) throw new Bad(`More than ${S(MAX_NODES)} nodes; the limit here is ${S(MAX_NODES)}.`);
    const out: TreeNode = { val, left: null, right: null };
    const child = (): TreeNode => {
      pos++;
      if (s[pos] === ')') throw new Bad(`Empty brackets "()" at position ${S(pos - 1)}: a missing child is written by leaving its brackets out.`);
      const c = node();
      if (s[pos] !== ')') throw new Bad(`Expected ")" at position ${S(pos)}${s[pos] === undefined ? ', but the text ended' : `, found "${s[pos] ?? ''}"`}.`);
      pos++;
      return c;
    };
    if (s[pos] === '(') out.left = child();
    if (s[pos] === '(') out.right = child();
    return out;
  };
  const root = node();
  if (pos !== s.length) throw new Bad(`Unexpected "${s[pos] ?? ''}" at position ${S(pos)}: a node has at most two bracketed children.`);
  return root;
}

function writeTree(n: TreeNode): string {
  return `${S(n.val)}${n.left === null ? '' : `(${writeTree(n.left)})`}${n.right === null ? '' : `(${writeTree(n.right)})`}`;
}

function picture(v: Vars, input: In): Viz {
  const text = typeof v['text'] === 'string' ? v['text'] : input.s;
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const j = typeof v['j'] === 'number' ? v['j'] : null;
  const table: number[] = [];
  for (const k of ['node.val', 'stack.length', 'depth']) {
    const x = v[k];
    if (typeof x === 'number') table.push(x);
  }
  return { kind: 'text', text, i, j, table, tableLabel: 'node value made, then stack size or bracket depth' };
}

export const constructBinaryTreeFromString = problem<In, TreeNode | null>({
  id: 'construct-binary-tree-from-string',
  title: 'Construct Binary Tree from String',
  source: restCredit(453, 'Construct Binary Tree from String', [
    tufPage('construct-binary-tree-from-string', 'Construct Binary Tree from String'),
    doocs(536, 'Construct Binary Tree from String'),
    leetcode('construct-binary-tree-from-string', 536, 'Construct Binary Tree from String'),
  ]),
  family: 'tree',
  catalogueIds: ['t0453'],
  fields: [
    {
      name: 's',
      label: 'Tree string',
      hint: `A number, then its left subtree in brackets, then its right subtree in brackets: 7(3(1)(5))(9). Up to ${S(MAX_NODES)} values from -99 to 99. Leave it empty for an empty tree.`,
    },
  ],
  limits: `0–${S(MAX_LENGTH)} characters, at most ${S(MAX_NODES)} values from -99 to 99; spaces are ignored. A node with one child always has it on the left, and empty brackets "()" are not used. (The original allows strings up to 3 × 10⁴ characters.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').replace(/\s+/g, '');
    if (s.length > MAX_LENGTH) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LENGTH)}.`);
    const bad = /[^0-9()-]/.exec(s);
    if (bad !== null) return err('s', `"${bad[0]}" is not allowed; use digits, a minus sign, and round brackets only.`);
    try {
      readTree(s);
    } catch (e) {
      if (e instanceof Bad) return err('s', e.message);
      throw e;
    }
    return { ok: true, input: { s } };
  },
  oracle: ({ s }) => readTree(s),
  format: (o) => writeLevelTree(o),
  pic: picture,
  brute: {
    name: 'Split at the matching bracket and recurse',
    idea: 'Read the number at the front of the text. Then scan forward, counting open and close brackets, to find where the first bracketed group ends: that group is the left subtree and anything after it is the right subtree. Build both pieces recursively from their own copies of the text, which re-scans the same characters once per level.',
    watch: ['this.val', 'this.left', 'this.right', 'text', 'i', 'depth', 'j', 'node.val', 'node.left.val', 'node.right.val'],
    listing: `function solve({ s }) {
  class Node {
    constructor(val) {
      this.val = val;
      this.left = null;
      this.right = null;
    }
  }
  function build(text) {
    if (text.length === 0) {
      return null;
    }
    let i = 0;
    while (i < text.length && text[i] !== '(') {
      i++;
    }
    const node = new Node(Number(text.slice(0, i)));
    if (i === text.length) {
      return node;
    }
    let depth = 1;
    let j = i + 1;
    while (depth > 0) {
      if (text[j] === '(') {
        depth++;
      } else if (text[j] === ')') {
        depth--;
      }
      j++;
    }
    node.left = build(text.slice(i + 1, j - 1));
    if (j < text.length) {
      node.right = build(text.slice(j + 1, text.length - 1));
    }
    return node;
  }
  return build(s);
}`,
    notes: [
      header,
      N(2, 'Declares a Node class for the tree being built.', 'The listing has to create real nodes with a value and two child links.', 'The class body holds only a constructor; the fields are set inside it.', 'Plain object literals { val, left, right } would work just as well.', 'Any problem that builds a tree from a description.'),
      N(3, 'Declares the constructor, which runs for every new Node.', 'Each node starts with its value and no children yet.', 'new Node(x) calls it with val = x.', 'Passing the children to the constructor would need them built first.', 'Initialising an object\'s fields in one place.'),
      N(4, 'Stores the node\'s value.', 'The value is what the bracketed text named for this node.', 'this refers to the new node being made.', 'Storing the value as text would make later comparisons awkward.', 'Setting a field in a constructor.'),
      N(5, 'Starts the node with no left child.', 'The left child is attached later, if the text has one.', 'null means no child, as in the input format of every tree here.', 'Leaving it undefined would make null checks unreliable.', 'Giving a field a clear empty value.'),
      N(6, 'Starts the node with no right child.', 'The right child is attached later, if the text has one.', 'null again means no child.', 'Same choice as for the left child.', 'Giving a field a clear empty value.'),
      N(9, 'Declares build(text), which turns one complete bracketed description into a tree.', 'A subtree is written exactly like a whole tree, so the same function handles both.', 'Each call works on its own piece of the string.', 'Passing start and end indices instead of copies would avoid copying text.', 'Recursive parsing of a nested format.'),
      N(10, 'Checks for an empty description.', 'An empty string describes an empty tree.', 'A test of the text\'s length.', 'Handling it only in solve would also work because empty brackets are not allowed.', 'The base case of a recursive parser.'),
      N(11, 'Returns no tree for empty text.', 'There is nothing to build.', 'Returns null, the usual empty tree.', 'Throwing an error would wrongly reject a valid empty input.', 'Returning the empty result of a parser.'),
      N(13, 'Starts scanning for the end of the number at position 0.', 'The node\'s value is everything before the first open bracket.', 'i is a cursor into text.', 'A regular expression could grab the number in one step.', 'Reading a token from the front of a string.'),
      N(14, 'Moves on while the current character is still part of the number.', 'The number ends at the first "(" or at the end of the text.', 'Bounds first, then the character test.', 'indexOf("(") finds the same position in one call.', 'Scanning to a delimiter.'),
      N(15, 'Steps past one character of the number.', 'Digits and a leading minus sign all belong to the value.', 'i grows by one each pass.', 'Parsing digit by digit into a number is another way.', 'Advancing a cursor.'),
      N(17, 'Creates the node with the number read so far.', 'This node is the root of the subtree that text describes.', 'Number turns the characters before i into a value, minus sign included.', 'parseInt would also accept the text.', 'Turning a token into a tree node.'),
      N(18, 'Checks whether the text was only a number.', 'With no brackets after it, the node is a leaf.', 'i reached the end without meeting "(".', 'Checking text[i] === undefined says the same.', 'Detecting a leaf in a nested format.'),
      N(19, 'Returns the leaf node.', 'There are no children to build.', 'Returns the node with both links still null.', 'Carrying on would read past the end of the text.', 'An early return for the simplest case.'),
      N(21, 'Starts the bracket depth at 1 for the "(" at position i.', 'The left subtree ends where this bracket is closed again.', 'depth counts open brackets not yet closed.', 'A stack of positions would also find the match.', 'Matching brackets by counting.'),
      N(22, 'Starts the scan just after that "(".', 'j walks forward until the bracket closes.', 'j begins at i + 1.', 'Starting at i and counting that bracket inside the loop also works.', 'Setting up a second cursor.'),
      N(23, 'Keeps scanning while some bracket is still open.', 'When depth returns to 0, j has just passed the matching ")".', 'The test reads depth only.', 'A for loop with a break is equivalent.', 'The loop of a bracket matcher.'),
      N(24, 'Checks whether this character opens a bracket.', 'A nested subtree opens another level that must also close.', 'Compares text[j] with "(".', 'Looking characters up in a map of deltas is another style.', 'Counting nesting depth.'),
      N(25, 'Goes one level deeper.', 'One more bracket must close before the left group ends.', 'depth grows by one.', 'A stack push would record the same fact.', 'Tracking nesting depth.'),
      N(26, 'Checks whether this character closes a bracket.', 'Closing brackets bring the depth back towards 0.', 'This branch runs only when the character is not "(".', 'Digits and minus signs fall through both tests unchanged.', 'Counting nesting depth.'),
      N(27, 'Comes back up one level.', 'When depth reaches 0 the left group is complete.', 'depth shrinks by one.', 'A stack pop would record the same fact.', 'Tracking nesting depth.'),
      N(29, 'Moves to the next character.', 'Every character inside the group has to be scanned.', 'j grows by one; after the loop it points just past the matching ")".', 'Moving j at the top of the loop would shift every index by one.', 'Advancing a cursor.'),
      N(31, 'Builds the left subtree from the text inside the first brackets.', 'That text is itself a complete description.', 'slice takes the characters between i + 1 and the matching ")" at j - 1.', 'Passing indices instead of a copy avoids copying the text.', 'Recursing on a sub-part of the input.'),
      N(32, 'Checks whether anything follows the left group.', 'If it does, it is the right subtree in its own brackets.', 'j is past the left group; anything left is the second group.', 'Scanning again for a second bracket match would be needed if more children were allowed.', 'Detecting an optional second part.'),
      N(33, 'Builds the right subtree from the text inside the second brackets.', 'The second group runs from just after its "(" to the final ")".', 'slice from j + 1 to the last character, which is that ")".', 'Matching the second bracket explicitly would be safer if more could follow.', 'Recursing on a sub-part of the input.'),
      N(35, 'Returns the finished node with its children attached.', 'The caller attaches it as a child or returns it as the root.', 'node now holds the whole subtree.', 'Returning a level-order list instead would need a second conversion.', 'Returning the result of a recursive build.'),
      N(37, 'Builds the whole tree from the full string.', 'The full string is one complete description, possibly empty.', 'build(s) returns the root, or null for an empty string.', 'Checking for an empty string here would duplicate the check in build.', 'Starting a recursive parser.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Every level of the tree re-scans and copies its whole piece of text, so a deep tree, such as a line of nodes, scans about n²/2 characters and keeps copies of that total size alive.' },
  },
  optimal: {
    name: 'One pass with a stack of open nodes',
    idea: 'Read the string once from left to right. Each number becomes a node: it is the root if the stack is empty, otherwise the left child of the node on top of the stack, or its right child if the left is taken. Push the new node. A ")" means the node on top is finished, so pop it. An "(" needs no action.',
    watch: ['this.val', 'this.left', 'this.right', 'i', 'j', 'node.val', 'parent.val', 'stack.length', 'root.val'],
    say: {
      28: (v) => `Attaches the new node (value ${S(v['node.val'])}) as the left child of ${S(v['parent.val'])}, whose left slot was free.`,
      30: (v) => `Attaches the new node (value ${S(v['node.val'])}) as the right child of ${S(v['parent.val'])}, because its left slot is taken.`,
    },
    listing: `function solve({ s }) {
  class Node {
    constructor(val) {
      this.val = val;
      this.left = null;
      this.right = null;
    }
  }
  const stack = [];
  let root = null;
  let i = 0;
  while (i < s.length) {
    if (s[i] === '(') {
      i++;
    } else if (s[i] === ')') {
      stack.pop();
      i++;
    } else {
      let j = i + 1;
      while (j < s.length && s[j] >= '0' && s[j] <= '9') {
        j++;
      }
      const node = new Node(Number(s.slice(i, j)));
      const parent = stack.length > 0 ? stack[stack.length - 1] : null;
      if (parent === null) {
        root = node;
      } else if (parent.left === null) {
        parent.left = node;
      } else {
        parent.right = node;
      }
      stack.push(node);
      i = j;
    }
  }
  return root;
}`,
    notes: [
      header,
      N(2, 'Declares a Node class for the tree being built.', 'Every number in the string becomes one of these nodes.', 'The class body holds only a constructor that sets the fields.', 'Plain object literals would work just as well.', 'Any problem that builds a tree from a description.'),
      N(3, 'Declares the constructor, which runs for every new Node.', 'Each node starts with its value and no children.', 'new Node(x) calls it with val = x.', 'Passing children in would need them to exist first, which they do not yet.', 'Initialising an object\'s fields in one place.'),
      N(4, 'Stores the node\'s value.', 'The value is the number just read from the string.', 'this refers to the new node.', 'Keeping the text instead of a number would complicate later use.', 'Setting a field in a constructor.'),
      N(5, 'Starts the node with no left child.', 'A later number may become its left child.', 'null means no child.', 'undefined would make the "left is free" test below less clear.', 'Giving a field a clear empty value.'),
      N(6, 'Starts the node with no right child.', 'A later number may become its right child.', 'null means no child.', 'Same choice as for the left child.', 'Giving a field a clear empty value.'),
      N(9, 'Creates an empty stack of nodes whose brackets are still open.', 'The node on top is the parent of the next number read.', 'An array used with push and pop.', 'Recursion would keep the same information on the call stack.', 'Parsing nested structures without recursion.'),
      N(10, 'Starts with no root yet.', 'The first number read becomes the root; an empty string leaves it null.', 'null until a node is made.', 'Making a dummy parent node is another common trick.', 'A result that may stay empty.'),
      N(11, 'Starts reading at the first character.', 'The whole string is read once from left to right.', 'i is the reading position.', 'Splitting into tokens first would add a second pass.', 'A single-pass scanner.'),
      N(12, 'Keeps reading until the end of the string.', 'Every character is handled exactly once.', 'The test reads i and the length only.', 'A for loop cannot jump over a whole number as neatly.', 'The main loop of a scanner.'),
      N(13, 'Checks for an opening bracket.', 'An opening bracket only announces that a child follows.', 'Compares s[i] with "(".', 'Pushing a marker here instead of on each node is another valid design.', 'Dispatching on the current character.'),
      N(14, 'Skips the opening bracket.', 'The child will be attached when its number is read.', 'i grows by one, onto the first character of the child.', 'Doing work here would duplicate what the number branch does.', 'Advancing a cursor past a delimiter.'),
      N(15, 'Checks for a closing bracket.', 'A closing bracket ends the subtree whose root is on top of the stack.', 'This branch runs only when the character is not "(".', 'Counting depth instead of using a stack would lose track of the parent.', 'Dispatching on the current character.'),
      N(16, 'Pops the finished node off the stack.', 'Its subtree is complete, so the next number belongs to the node below it.', 'pop removes the top node.', 'Popping on "(" instead would pop the wrong node.', 'Closing a nesting level.'),
      N(17, 'Skips the closing bracket.', 'Nothing else needs this character.', 'i grows by one, past the bracket just handled.', 'Merging the two i++ lines would need a third branch elsewhere.', 'Advancing a cursor past a delimiter.'),
      N(19, 'Starts reading a number one character after its first one.', 'The first character may be a minus sign or a digit; the rest are digits.', 'j will stop just after the last digit.', 'A regular expression with a sticky flag could read the number at once.', 'Reading a token from the input.'),
      N(20, 'Moves on while the next character is a digit.', 'The number ends at a bracket or at the end of the string.', 'Characters compare as text, and "0" to "9" are in order.', 'Converting each digit and building the value as you go also works.', 'Scanning to a delimiter.'),
      N(21, 'Steps past one more digit.', 'Multi-digit numbers must be read whole.', 'j grows by one and the digit test runs again.', 'Reading digits into a running value would avoid slice later.', 'Advancing a cursor.'),
      N(23, 'Creates a node with the number just read.', 'Every number in the string is one node of the tree.', 'Number turns the characters from i to j into a value, minus sign included.', 'parseInt would also accept the slice.', 'Turning a token into a tree node.'),
      N(24, 'Looks at the node on top of the stack, the new node\'s parent.', 'The nearest node whose brackets are still open owns the new node.', 'null when the stack is empty.', 'stack.at(-1) reads the top more briefly.', 'Peeking at the top of a stack.'),
      N(25, 'Checks whether there is no parent.', 'Only the very first number has no open bracket around it.', 'A comparison with null.', 'Checking root === null would give the same answer here.', 'Handling the first item specially.'),
      N(26, 'Makes the new node the root of the tree.', 'It is the outermost number of the string.', 'A plain assignment.', 'A dummy parent would make this the dummy\'s left child instead.', 'Recording the start of a structure.'),
      N(27, 'Checks whether the parent\'s left slot is still free.', 'The left child is always written first, so it is filled first.', 'A comparison of parent.left with null.', 'Counting children per node would answer the same question.', 'Filling child slots in order.'),
      N(28, 'Attaches the new node as the parent\'s left child.', 'It is the first bracketed child of that parent.', 'A plain assignment of the link.', 'Attaching on ")" instead would need the child kept somewhere else.', 'Linking a child to its parent.'),
      N(30, 'Attaches the new node as the parent\'s right child.', 'The left slot is taken, so this is the second bracketed child.', 'A plain assignment of the link.', 'A third child would be an input error, which parse already rejects.', 'Linking a child to its parent.'),
      N(32, 'Pushes the new node as the most recent open node.', 'Its own children, if any, come next in the string.', 'push puts it on top of the stack.', 'Pushing only when a "(" follows would save a little space and add a check.', 'Opening a nesting level.'),
      N(33, 'Jumps the reading position past the number.', 'The digits are already used.', 'i takes the value of j.', 'i++ in a loop would re-read digits as separate numbers.', 'Advancing a cursor past a token.'),
      N(36, 'Returns the root of the built tree.', 'The whole string has been read and every node is linked.', 'null if the string was empty.', 'Returning stack[0] also finds the root, since no ")" ever closes it, but gives undefined for an empty string.', 'Returning the result of a single-pass parser.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character of the string is read once and each node is pushed and popped at most once. The stack holds up to the tree\'s height, at most n nodes.' },
  },
  teaching: {
    statement: 'A binary tree is written as text: a node is its value (possibly negative), followed by its left subtree in round brackets, then its right subtree in round brackets. A missing child is simply left out, and a node with only one child has it on the left. Rebuild the tree from such a string and return its root; an empty string means an empty tree.',
    inputFormat: 's: the bracketed text, made of digits, minus signs and round brackets. It may be empty.',
    outputFormat: 'The rebuilt tree, shown level by level with null for a missing child (null alone for an empty tree).',
    intuition: 'A bracket that is still open means its node is still collecting children. So keep the open nodes on a stack: a new number belongs to the node on top, filling its left slot first, and a closing bracket says the top node is complete.',
    bruteForce: 'Read the leading number, find the bracket that closes the first group by counting depth, and rebuild each group recursively from a copy of its text. O(n²) time and memory on a deep tree because each level copies and scans its text again.',
    optimal: 'Scan once with a stack of open nodes: numbers become nodes attached to the top of the stack (left first), "(" is skipped and ")" pops. O(n) time, O(h) stack.',
    edgeCases: [
      'An empty string: the tree is empty and the answer is null.',
      'A single number such as -12: one node, no brackets.',
      'A tree that only goes left, such as 1(2(3(4))): the stack and the recursion both grow to the full height.',
      'Negative and multi-digit values: the minus sign and every digit belong to one number.',
    ],
    mistakes: [
      'Reading one digit at a time, so 12 becomes two nodes 1 and 2.',
      'Forgetting the minus sign, which turns -8 into a node 8 after a stray character.',
      'Popping on "(" instead of ")", which attaches children to the wrong parent.',
      'Attaching a second child to the left again instead of switching to the right.',
    ],
    hints: ['When you read a number, which node that is still "open" must be its parent?', 'What does a closing bracket tell you about the node on top of a stack of open nodes?'],
    interview: 'Ask how a node with only a right child is written (here it cannot be: the single child goes left) and whether values can be negative or multi-digit. Give the recursive bracket-matching version, note its repeated scanning, then the one-pass stack.',
  },
  examples: [
    { name: 'Full tree with a negative leaf', raw: { s: '7(3(1)(5))(9(-8))' }, why: 'Six nodes on three levels; -8 is a single left child, so the stack has to pop back up to 9 and fill its left slot.' },
    { name: 'Empty string', raw: { s: '' }, why: 'The empty-input edge case: no nodes, so the answer is the empty tree.' },
    { name: 'Single negative number', raw: { s: '-12' }, why: 'One node whose value has a minus sign and two digits.' },
    { name: 'Tree that only goes left', raw: { s: '1(2(3(4)))' }, why: 'The skewed case: every node has one child on the left and the depth equals the number of nodes.' },
    { name: 'Two-digit values on both sides', raw: { s: '50(20)(80(70)(95))' }, why: 'The root and 80 each have two children, so the right-child branch runs twice.' },
  ],
  generate(rand) {
    const n = rand() < 0.1 ? 0 : randInt(rand, 1, MAX_NODES);
    if (n === 0) return { s: '' };
    const val = (): number => (rand() < 0.7 ? randInt(rand, 0, 20) : randInt(rand, -99, 99));
    const root: TreeNode = { val: val(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const open = line ? all.slice(-1) : all.filter((x) => x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      const node: TreeNode = { val: val(), left: null, right: null };
      if (parent.left === null) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { s: writeTree(root) };
  },
});
