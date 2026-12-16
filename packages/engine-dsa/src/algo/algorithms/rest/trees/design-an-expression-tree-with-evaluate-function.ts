import type { LineNote, Parsed } from '../../../types.js';
import { err } from '../../../inputs.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  /** The postfix tokens: whole numbers and the operators + - * /. */
  readonly postfix: ReadonlyArray<string>;
}

const MAX_TOKENS = 11;
const OPS = '+-*/';
const LIMIT = 1e9;

/** Applies one operator; division truncates toward zero. */
function apply(op: string, x: number, y: number): number {
  if (op === '+') return x + y;
  if (op === '-') return x - y;
  if (op === '*') return x * y;
  return Math.trunc(x / y);
}

/** Checks the tokens form one valid postfix expression with no division by zero and no huge values. */
function check(tokens: ReadonlyArray<string>): string | null {
  const st: number[] = [];
  for (const t of tokens) {
    if (OPS.includes(t)) {
      const y = st.pop();
      const x = st.pop();
      if (x === undefined || y === undefined) return `The operator ${t} does not have two values before it; this is not valid postfix.`;
      if (t === '/' && y === 0) return 'The expression divides by zero.';
      const r = apply(t, x, y);
      if (Math.abs(r) > LIMIT) return 'A value along the way goes beyond ±1,000,000,000.';
      st.push(r);
    } else {
      st.push(Number(t));
    }
  }
  if (st.length !== 1) return `The tokens leave ${S(st.length)} values instead of one; every number but one needs an operator.`;
  return null;
}

/** The sub-expressions waiting after the first `upto` tokens, as text, bottom first. */
function waiting(tokens: ReadonlyArray<string>, upto: number): string[] {
  const st: string[] = [];
  for (const t of tokens.slice(0, Math.max(0, upto))) {
    if (OPS.includes(t)) {
      const y = st.pop() ?? '?';
      const x = st.pop() ?? '?';
      st.push(`(${x} ${t} ${y})`);
    } else {
      st.push(t);
    }
  }
  return st;
}

/** The list the brute force works on after `merged` merges, each item as text. */
function itemsAfter(tokens: ReadonlyArray<string>, merged: number): string[] {
  const items = tokens.map((t) => ({ text: t, pending: OPS.includes(t) }));
  for (let m = 0; m < merged; m++) {
    const i = items.findIndex((x) => x.pending);
    const a = items[i - 2];
    const b = items[i - 1];
    const o = items[i];
    if (i < 2 || a === undefined || b === undefined || o === undefined) break;
    items.splice(i - 2, 3, { text: `(${a.text} ${o.text} ${b.text})`, pending: false });
  }
  return items.map((x) => x.text);
}

/** A random valid postfix expression, as text. */
function randomPostfix(rand: () => number): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    const leaves = randInt(rand, 1, (MAX_TOKENS + 1) / 2);
    const hi = rand() < 0.7 ? 20 : 1000;
    const grow = (n: number): string[] => {
      if (n === 1) return [S(randInt(rand, 0, hi))];
      const cut = randInt(rand, 1, n - 1);
      return [...grow(cut), ...grow(n - cut), OPS[randInt(rand, 0, 3)] ?? '+'];
    };
    const tokens = grow(leaves);
    if (check(tokens) === null) return tokens.join(', ');
  }
  return S(randInt(rand, 0, 99));
}

const header = solveNote(
  'builds an expression tree from the postfix tokens and returns the value its root evaluates to',
  'postfix (the tokens of the expression in postfix order)',
  'solve stands in for the caller: it builds the tree from Node objects and then asks the root to evaluate itself.',
  'Calculators, compilers and spreadsheet formulas, which turn text into a tree and then evaluate the tree.',
);

/** Notes for the Node class that starts at `at` (shared by both approaches; the class is the same). */
function classNotes(at: number): LineNote[] {
  return [
    N(at, 'Declares the Node class: one node of the expression tree.', 'The problem asks for a tree of objects that can evaluate themselves.', 'A class with a constructor and one method, evaluate.', 'Plain objects plus a separate evaluate function would work, but the class matches the design asked for.', 'Design problems where each object knows how to compute its own value.'),
    N(at + 1, 'Starts the constructor with the token and the two children.', 'Every node is made in one step with its children already known.', 'Numbers get null children; operators get their two operands.', 'Setting children afterwards, as the brute force does, also works.', 'Creating a tree node.'),
    N(at + 2, 'Stores the token: a number as text, or an operator.', 'evaluate reads it to decide what to do.', 'Assigns the field on the new object.', 'Converting numbers right away would need two fields for two kinds of node.', 'Setting an object\'s state in its constructor.'),
    N(at + 3, 'Stores the left child (the first operand).', 'An operator needs its left operand to compute.', 'null for a number node.', 'An array of children would allow operators with more operands.', 'Linking a tree node to its children.'),
    N(at + 4, 'Stores the right child (the second operand).', 'Order matters for - and /, so left and right are kept apart.', 'null for a number node.', 'Swapping the two would give 3 - 7 instead of 7 - 3.', 'Linking a tree node to its children.'),
    N(at + 6, 'Starts evaluate: the value of the subtree under this node.', 'The root\'s value is the value of the whole expression.', 'Called on the root; it calls itself on the children.', 'A loop with an explicit stack avoids recursion.', 'Post-order evaluation: children first, then the node.'),
    N(at + 7, 'Checks whether this node is a number (it has no children).', 'A number is its own value; nothing below it needs computing.', 'Number nodes are the only ones built with null children.', 'Testing whether val is an operator works equally well.', 'The base case of a tree recursion.'),
    N(at + 8, 'Returns the number this leaf holds.', 'The token is text, so it is turned into a number first.', 'Number("42") is 42.', 'parseInt does the same for whole numbers.', 'Converting a token to its value.'),
    N(at + 10, 'Evaluates the left operand.', 'An operator can only be applied once both operands are known.', 'A recursive call on the left child.', 'Evaluating right first is fine for the value, but left first matches reading order.', 'Computing the children before the parent.'),
    N(at + 11, 'Evaluates the right operand.', 'The second value the operator needs.', 'A recursive call on the right child.', 'Caching values would only help if the tree were evaluated again after changes.', 'Computing the children before the parent.'),
    N(at + 12, 'Checks whether the operator is +.', 'Each operator combines the two values in its own way.', 'Compares the stored token with "+".', 'A lookup table of functions per operator lets new operators be added without new ifs.', 'Choosing an action by the kind of node.'),
    N(at + 13, 'Returns the sum of the two operands.', 'That is what a + node means.', 'Adds the two values computed just above.', 'A table of operator functions would replace this chain of ifs.', 'Applying an operator.'),
    N(at + 15, 'Checks whether the operator is -.', 'Subtraction is the next possible operator.', 'Compares the token with "-".', 'Order of the checks does not matter; exactly one matches.', 'Choosing an action by the kind of node.'),
    N(at + 16, 'Returns left minus right.', 'Subtraction takes the right operand away from the left one.', 'x - y, in that order.', 'y - x would reverse the meaning.', 'Applying an operator.'),
    N(at + 18, 'Checks whether the operator is *.', 'Multiplication is the third possible operator.', 'Compares the token with "*".', 'A switch would do the same, but listings here keep to if statements.', 'Choosing an action by the kind of node.'),
    N(at + 19, 'Returns the product of the two operands.', 'That is what a * node means.', 'Multiplies the two values computed just above.', 'Values stay within ±10⁹ here, so plain numbers stay exact.', 'Applying an operator.'),
    N(at + 21, 'Returns left divided by right, cut toward zero.', 'Only / is left, and the answer is a whole number: 7 / 2 is 3 and -7 / 2 is -3.', 'Math.trunc drops the fraction toward zero.', 'Math.floor would give -4 for -7 / 2, which is a different rule.', 'Whole-number division as most languages do it.'),
  ];
}

const NODE_CLASS = `class Node {
  constructor(val, left, right) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
  evaluate() {
    if (this.left === null) {
      return Number(this.val);
    }
    const x = this.left.evaluate();
    const y = this.right.evaluate();
    if (this.val === '+') {
      return x + y;
    }
    if (this.val === '-') {
      return x - y;
    }
    if (this.val === '*') {
      return x * y;
    }
    return Math.trunc(x / y);
  }
}`;

function evalPic(v: Vars): string[] {
  const parts: string[] = [];
  if (typeof v['this.val'] === 'string') parts.push(`node ${v['this.val']}`);
  if (typeof v['x'] === 'number') parts.push(`x = ${S(v['x'])}`);
  if (typeof v['y'] === 'number') parts.push(`y = ${S(v['y'])}`);
  return parts;
}

export const designAnExpressionTreeWithEvaluateFunction = problem<In, number>({
  id: 'design-an-expression-tree-with-evaluate-function',
  title: 'Design An Expression Tree With Evaluate Function',
  source: restCredit(733, 'Design An Expression Tree With Evaluate Function', [
    tufPage('design-an-expression-tree-with-evaluate-function', 'Design An Expression Tree With Evaluate Function'),
    doocs(1628, 'Design an Expression Tree With Evaluate Function'),
    leetcode('design-an-expression-tree-with-evaluate-function', 1628, 'Design an Expression Tree With Evaluate Function'),
  ]),
  family: 'tree',
  catalogueIds: ['t0733'],
  fields: [
    { name: 'postfix', label: 'Postfix tokens', hint: `Numbers and operators in postfix order, separated by commas: 5, 3, -, 4, * means (5 - 3) * 4. 1 to ${S(MAX_TOKENS)} tokens; numbers from 0 to 100000; operators + - * /.` },
  ],
  limits: `1–${S(MAX_TOKENS)} tokens forming one valid postfix expression; numbers 0–100000; no division by zero; every value along the way within ±10⁹; / cuts toward zero. (The original allows up to 99 tokens; eleven keep the tree readable.)`,
  parse(raw): Parsed<In> {
    const text = (raw['postfix'] ?? '').replace(/[[\]"']/g, ' ').trim();
    if (text === '') return err('postfix', 'Enter the postfix tokens, e.g. "5, 3, -, 4, *".');
    const tokens = text.split(/[\s,]+/).filter((p) => p.length > 0);
    if (tokens.length > MAX_TOKENS) return err('postfix', `${S(tokens.length)} tokens is over the limit of ${S(MAX_TOKENS)}.`);
    for (const t of tokens) {
      if (!(t.length === 1 && OPS.includes(t)) && !/^\d+$/.test(t)) return err('postfix', `"${t}" is neither a whole number nor one of + - * /.`);
      if (/^\d+$/.test(t) && Number(t) > 100000) return err('postfix', `${t} is over the limit of 100000.`);
    }
    const bad = check(tokens);
    if (bad !== null) return err('postfix', bad);
    return { ok: true, input: { postfix: tokens.map((t) => (/^\d+$/.test(t) ? S(Number(t)) : t)) } };
  },
  oracle({ postfix }) {
    const st: number[] = [];
    for (const t of postfix) {
      if (t === '+' || t === '-' || t === '*' || t === '/') {
        const b = st.pop() ?? 0;
        const a = st.pop() ?? 0;
        st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : Math.trunc(a / b));
      } else {
        st.push(parseInt(t, 10));
      }
    }
    return st[0] ?? 0;
  },
  format: (o) => S(o === 0 ? 0 : o),
  pic(v, input) {
    const items = typeof v['items.length'] === 'number' ? itemsAfter(input.postfix, (input.postfix.length - v['items.length']) / 2) : [];
    return { kind: 'stack', tokens: [...input.postfix], at: null, stack: items, output: [...input.postfix.map(() => ''), ...evalPic(v)].slice(0, input.postfix.length) };
  },
  brute: {
    name: 'Merge the first operator with the two items before it, again and again',
    idea: 'Turn every token into a node. Then, over and over, scan the list from the left for the first operator that has no children yet: the two items just before it are its finished operands, so hang them under it and take them out of the list. When one item is left, it is the root. Each scan starts again at the left, so building costs O(n²).',
    watch: ['items.length', 'i', 'this.val', 'x', 'y'],
    listing: `function solve({ postfix }) {
  const items = postfix.map((tok) => new Node(tok, null, null));
  let i = 0;
  while (items.length > 1) {
    i = 2;
    while (items[i].left !== null || !'+-*/'.includes(items[i].val)) {
      i++;
    }
    items[i].left = items[i - 2];
    items[i].right = items[i - 1];
    items.splice(i - 2, 2);
  }
  return items[0].evaluate();
}
${NODE_CLASS}`,
    notes: [
      header,
      N(2, 'Makes one childless node for every token.', 'Every token, number or operator, becomes exactly one node of the tree.', 'map with new Node(tok, null, null) keeps the token order.', 'Making operator nodes only when their operands are ready is what the stack approach does.', 'Turning a token list into objects.'),
      N(3, 'Declares i, the position scanned in the list.', 'Declared outside the loops so the panel can show it.', 'Set to 2 at the start of every scan.', 'A for loop counter would do the same.', 'Loop counters the picture reads.'),
      N(4, 'Keeps merging until a single item, the root, is left.', 'Each merge removes two items, so a valid expression ends with exactly one.', 'Checks the list length before each pass.', 'Counting the operators and merging that many times is the same loop.', 'Reducing a list step by step.'),
      N(5, 'Starts the scan at position 2.', 'The first operator always has at least two items before it.', 'Positions 0 and 1 are always operands.', 'Starting at 0 also works but checks two items that can never match.', 'Restarting a search from the left.'),
      N(6, 'Skips items that are finished: numbers or operators already given children.', 'The first childless operator is the next one to merge, and its two operands are right before it.', 'An operator still waiting has left === null and its token in "+-*/".', 'Remembering where the last scan stopped would avoid rescanning, which leads to the stack idea.', 'Searching for the first item that matches a rule.'),
      N(7, 'Moves the scan one position right.', 'This item is not a waiting operator.', 'i grows by one, to the next item in the list.', 'Nothing faster without remembering earlier scans.', 'Advancing a linear search.'),
      N(9, 'Hangs the item two places back as the operator\'s left operand.', 'In postfix, the first operand comes first.', 'items[i - 2] is a finished subtree.', 'Swapping left and right would change - and / results.', 'Building a tree node from its operands.'),
      N(10, 'Hangs the item just before as the right operand.', 'It is the second operand, closest to the operator.', 'items[i - 1] is a finished subtree.', 'Reading them in the other order breaks subtraction and division.', 'Building a tree node from its operands.'),
      N(11, 'Removes the two operands from the list.', 'They now live inside the operator node, which stays in the list as one finished item.', 'splice(i - 2, 2) deletes two entries and shifts the rest left.', 'Building a new list each pass costs as much.', 'Collapsing three items into one.'),
      N(13, 'Asks the root to evaluate the whole tree.', 'The last item left is the operator applied last, the root.', 'evaluate works down the tree and returns one number.', 'Evaluating during merging would skip building the tree, which the problem asks for.', 'Evaluating a finished expression tree.'),
      ...classNotes(15),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the about n/2 merges rescans the list from the left and splices it, O(n) each. The nodes and the recursion of evaluate take O(n).' },
  },
  optimal: {
    name: 'Build with a stack in one pass, then evaluate recursively',
    idea: 'Read the tokens left to right with a stack of finished subtrees. A number becomes a leaf and is pushed. An operator pops its right operand, then its left operand, and pushes a new node holding both. After the last token the stack holds only the root, which evaluates itself by evaluating its children first.',
    watch: ['k', 'tok', 'stack.length', 'this.val', 'x', 'y'],
    pic(v, input, line) {
      const k = typeof v['k'] === 'number' ? v['k'] : input.postfix.length;
      const upto = line >= 10 && line <= 12 ? k + 1 : line >= 15 ? input.postfix.length : k;
      const at = line < 15 && k < input.postfix.length ? k : null;
      return { kind: 'stack', tokens: [...input.postfix], at, stack: waiting(input.postfix, upto), output: [...input.postfix.map(() => ''), ...evalPic(v)].slice(0, input.postfix.length) };
    },
    listing: `function solve({ postfix }) {
  const stack = [];
  let tok = '';
  let k = 0;
  for (k = 0; k < postfix.length; k++) {
    tok = postfix[k];
    if ('+-*/'.includes(tok)) {
      const right = stack.pop();
      const left = stack.pop();
      stack.push(new Node(tok, left, right));
    } else {
      stack.push(new Node(tok, null, null));
    }
  }
  return stack[0].evaluate();
}
${NODE_CLASS}`,
    notes: [
      header,
      N(2, 'Creates an empty stack of finished subtrees.', 'In postfix, an operator\'s operands are always the two most recent finished pieces.', 'An array used with push and pop.', 'Rescanning a list for the next operator is the slower brute force.', 'Parsing postfix with a stack.'),
      N(3, 'Declares tok, the token being read.', 'Declared outside the loop so the panel can show it.', 'Set from postfix[k] at the start of every pass.', 'for (const tok of postfix) is shorter but hides the position.', 'Loop variables the picture reads.'),
      N(4, 'Declares k, the position of the token being read.', 'The picture marks this token in the row of tokens.', 'The for loop sets it to 0 first.', 'for (let k …) is the usual form.', 'Loop counters the picture reads.'),
      N(5, 'Reads the tokens one by one, left to right.', 'Postfix is designed to be read in a single left-to-right pass.', 'k runs from 0 to the last index.', 'Reading right to left builds the tree from the root down, with recursion.', 'A single scan over input tokens.'),
      N(6, 'Takes the token at position k.', 'The next lines decide what to do with it.', 'A plain read from the array.', 'Using postfix[k] everywhere would make the lines longer.', 'Naming the item of the current pass.'),
      N(7, 'Checks whether the token is an operator.', 'Operators combine earlier pieces; numbers start new ones.', 'Looks the token up in the string "+-*/".', 'A Set of operators works the same.', 'Telling operators from operands.'),
      N(8, 'Pops the right operand.', 'The most recent finished piece is the second operand.', 'pop takes the top of the stack.', 'Popping the left first would swap the operands of - and /.', 'Taking operands off a stack in reverse order.'),
      N(9, 'Pops the left operand.', 'The piece under it was finished earlier, so it comes first in the expression.', 'pop takes the new top.', 'A valid expression always has two pieces here.', 'Taking operands off a stack in reverse order.'),
      N(10, 'Pushes a new operator node holding both operands.', 'The operator and its operands are now one finished piece.', 'new Node(tok, left, right) builds it in one step.', 'Evaluating straight away would skip the tree the problem asks for.', 'Combining pieces into a larger one on a stack.'),
      N(12, 'Pushes a leaf node for the number.', 'A number is a finished piece on its own.', 'new Node(tok, null, null): no children.', 'Converting to a number here would need a second field for operators.', 'Pushing an operand.'),
      N(15, 'Asks the root to evaluate the whole tree.', 'After the last token the only piece left is the whole expression.', 'stack[0] is the root; evaluate returns one number.', 'stack.pop() gives the same node.', 'Evaluating a finished expression tree.'),
      ...classNotes(17),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each token is pushed once and popped at most once, and evaluate visits each node once. The stack, the nodes and the recursion use O(n).' },
  },
  teaching: {
    statement: 'You get an arithmetic expression as a list of tokens in postfix order: numbers, and the operators +, -, * and /, where each operator comes right after its two operands. Build a binary expression tree out of node objects (numbers are leaves, operators have a left and a right operand) and give the nodes an evaluate method; return the value of the root. Division cuts the result toward zero, and no expression divides by zero.',
    inputFormat: 'postfix: the tokens, separated by commas, for example "5, 3, -, 4, *" for (5 - 3) * 4.',
    outputFormat: 'One whole number: the value the expression tree evaluates to.',
    intuition: 'In postfix, an operator always applies to the two most recent finished pieces. A stack keeps exactly those pieces on top, so each operator pops two and pushes one. The tree then evaluates itself bottom-up: a node needs its children\'s values first.',
    bruteForce: 'Find the first operator with no children, hang the two items before it underneath, remove them, and repeat: O(n²) to build because each search starts again from the left.',
    optimal: 'One left-to-right pass with a stack of subtrees, then one recursive evaluate: O(n) time and O(n) memory.',
    edgeCases: [
      'A single number: the tree is one leaf and its value is the answer.',
      'Division of a negative value: -5 / 2 is -2, cut toward zero, not -3.',
      'Subtraction and division depend on order: the first popped value is the right operand.',
    ],
    mistakes: [
      'Popping the operands in the wrong order, so 9 - 4 becomes 4 - 9.',
      'Using Math.floor for division, which rounds negative results the wrong way.',
      'Using eval or Function on the text instead of building and walking a tree.',
    ],
    hints: [
      'When you read an operator in postfix, where are its two operands?',
      'Which order do you need: the value of a node first, or the values of its children first?',
    ],
    interview: 'The design part matters: keep the parsing (stack) apart from the node behaviour (evaluate). For the follow-up about adding operators without changing evaluate, give each operator its own node class or a table from operator to function.',
  },
  examples: [
    { name: 'Three operators', raw: { postfix: '6, 2, 9, +, *, 4, -' }, why: '6 * (2 + 9) - 4 = 62: the + must be built before the * that uses it.' },
    { name: 'Negative division', raw: { postfix: '4, 9, -, 2, /' }, why: '(4 - 9) / 2 = -5 / 2, which cuts toward zero to -2.' },
    { name: 'Single number', raw: { postfix: '42' }, why: 'The smallest input: one leaf, no operator.' },
    { name: 'Right-leaning expression', raw: { postfix: '30, 2, 3, 4, *, +, /' }, why: '30 / (2 + 3 * 4) = 30 / 14 = 2: three numbers wait on the stack before the first operator.' },
  ],
  generate(rand) {
    return { postfix: randomPostfix(rand) };
  },
});
