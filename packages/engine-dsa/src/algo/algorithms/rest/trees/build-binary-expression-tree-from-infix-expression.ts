import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node of the answer tree: a single digit at a leaf, an operator inside. */
interface ENode {
  val: string;
  left: ENode | null;
  right: ENode | null;
}

interface In {
  readonly s: string;
}

const MAX_LEN = 15;

/** Recursive-descent reading of the expression (the oracle, and the validity check). Throws on bad input. */
function descend(s: string): ENode {
  let pos = 0;
  const factor = (): ENode => {
    const c = s[pos];
    if (c === '(') {
      pos++;
      const inner = expr();
      if (s[pos] !== ')') throw new Error(`a closing bracket is missing at position ${S(pos + 1)}`);
      pos++;
      return inner;
    }
    if (c !== undefined && c >= '0' && c <= '9') {
      pos++;
      return { val: c, left: null, right: null };
    }
    throw new Error(c === undefined ? 'the expression ends where a number or ( was expected' : `"${c}" at position ${S(pos + 1)} is not where a number or ( can go`);
  };
  const term = (): ENode => {
    let node = factor();
    while (s[pos] === '*' || s[pos] === '/') {
      const op = s[pos] ?? '*';
      pos++;
      node = { val: op, left: node, right: factor() };
    }
    return node;
  };
  const expr = (): ENode => {
    let node = term();
    while (s[pos] === '+' || s[pos] === '-') {
      const op = s[pos] ?? '+';
      pos++;
      node = { val: op, left: node, right: term() };
    }
    return node;
  };
  const root = expr();
  if (pos !== s.length) throw new Error(`"${s[pos] ?? ''}" at position ${S(pos + 1)} is left over`);
  return root;
}

/** The tree level by level, null for a missing child, trailing nulls dropped. */
function levelText(root: ENode | null): string {
  const out: string[] = [];
  const queue: Array<ENode | null> = [root];
  while (queue.length > 0) {
    const n = queue.shift() ?? null;
    out.push(n === null ? 'null' : n.val);
    if (n !== null) queue.push(n.left, n.right);
  }
  while (out[out.length - 1] === 'null') out.pop();
  return `[${out.join(', ')}]`;
}

/** A random valid expression of at most MAX_LEN characters. */
function randomExpr(rand: () => number, depth: number): string {
  if (depth >= 3 || rand() < 0.35) return S(randInt(rand, 0, 9));
  const ops = ['+', '-', '*', '/'];
  const text = `${randomExpr(rand, depth + 1)}${ops[randInt(rand, 0, 3)] ?? '+'}${randomExpr(rand, depth + 1)}`;
  return rand() < 0.3 ? `(${text})` : text;
}

function strs(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

function picture(v: Vars, input: In): Viz {
  const tokens = input.s.split('');
  const i = v['i'];
  const k = v['k'];
  const lo = v['lo'];
  const hi = v['hi'];
  const cut = v['cut'];
  const at = typeof k === 'number' ? k : typeof i === 'number' ? i : null;
  const output = tokens.map((_, j) => {
    if (typeof cut === 'number' && cut === j) return 'cut';
    if (typeof lo === 'number' && typeof hi === 'number') return j >= lo && j <= hi ? 'in' : '';
    return typeof i === 'number' && j < i ? 'read' : '';
  });
  return { kind: 'stack', tokens, at: at !== null && at < tokens.length ? at : null, stack: strs(v['ops']), output };
}

const header = solveNote(
  'builds the expression tree of an infix expression and returns its root',
  's (the expression text: one-digit numbers, + - * / and brackets)',
  'A plain function; every node is a small object literal { val, left, right }.',
  'Parsing formulas typed by users, as calculators, spreadsheets and compilers do.',
);

export const buildBinaryExpressionTreeFromInfixExpression = problem<In, ENode>({
  id: 'build-binary-expression-tree-from-infix-expression',
  title: 'Build Binary Expression Tree From Infix Expression',
  source: restCredit(680, 'Build Binary Expression Tree From Infix Expression', [
    tufPage('build-binary-expression-tree-from-infix-expression', 'Build Binary Expression Tree From Infix Expression'),
    doocs(1597, 'Build Binary Expression Tree From Infix Expression'),
    leetcode('build-binary-expression-tree-from-infix-expression', 1597, 'Build Binary Expression Tree From Infix Expression'),
  ]),
  family: 'tree',
  catalogueIds: ['t0680'],
  fields: [
    {
      name: 's',
      label: 'Infix expression',
      hint: `One-digit numbers with + - * / and brackets, e.g. 7-(2+4)*3. Spaces are ignored. Up to ${S(MAX_LEN)} characters.`,
    },
  ],
  limits: `1–${S(MAX_LEN)} characters, one-digit operands. (The original allows up to 100 characters; fifteen keep every scan readable.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').replace(/\s+/g, '');
    if (s === '') return err('s', 'Enter an expression such as 7-(2+4)*3.');
    if (s.length > MAX_LEN) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
    if (!/^[0-9()+\-*/]+$/.test(s)) return err('s', 'Use only digits, brackets and the operators + - * /.');
    try {
      descend(s);
    } catch (e) {
      return err('s', `That is not a valid expression: ${e instanceof Error ? e.message : 'it could not be read'}. Every number must be a single digit.`);
    }
    return { ok: true, input: { s } };
  },
  oracle: ({ s }) => descend(s),
  format: (o) => levelText(o),
  pic: picture,
  brute: {
    name: 'Split at the weakest operator, recursively',
    idea: 'In any piece of the expression, the operator applied last is the rightmost + or - outside all brackets, or, if there is none, the rightmost * or / outside brackets. It becomes the root; the text on its left and right are built the same way. A piece with no operator outside brackets is wrapped in one pair of brackets, which is peeled off. Each level rescans its piece, so this is O(n^2) in the worst case.',
    watch: ['lo', 'hi', 'k', 'depth', 'cut'],
    listing: `function solve({ s }) {
  function build(lo, hi) {
    if (lo === hi) {
      return { val: s[lo], left: null, right: null };
    }
    let depth = 0;
    let cut = -1;
    let k = lo;
    for (k = lo; k <= hi; k++) {
      if (s[k] === '(') {
        depth++;
      } else if (s[k] === ')') {
        depth--;
      } else if (depth === 0 && (s[k] === '+' || s[k] === '-')) {
        cut = k;
      } else if (depth === 0 && (s[k] === '*' || s[k] === '/') && (cut === -1 || s[cut] === '*' || s[cut] === '/')) {
        cut = k;
      }
    }
    if (cut === -1) {
      return build(lo + 1, hi - 1);
    }
    return { val: s[cut], left: build(lo, cut - 1), right: build(cut + 1, hi) };
  }
  return build(0, s.length - 1);
}`,
    notes: [
      header,
      N(2, 'Declares build, which turns the text from position lo to hi into a tree.', 'Every operand of an operator is itself a smaller expression, built the same way.', 'Recursion on index ranges of s, so no substrings are copied.', 'Passing substrings would be easier to read but copies text at every level.', 'Divide-and-conquer parsing.'),
      N(3, 'Checks for a piece one character long.', 'A valid one-character piece is always a single digit.', 'lo === hi means the range holds exactly one character.', 'Testing for a digit instead would also work here.', 'The base case of the split.'),
      N(4, 'Returns a leaf holding that digit.', 'A number has no operands, so it has no children.', 'A new object with both children null.', 'Converting the digit to a number would change how the answer prints.', 'Creating leaf nodes.'),
      N(6, 'Starts the bracket depth at zero.', 'Only operators outside every bracket can be the root of this piece.', 'depth rises at ( and falls at ).', 'Precomputing matching brackets once would avoid rescanning them.', 'Tracking nesting during a scan.'),
      N(7, 'Starts with no split point found.', 'cut will end on the operator applied last in this piece.', '-1 means "none yet".', 'Keeping separate positions for + - and * / works too, with more variables.', 'Remembering the best candidate during a scan.'),
      N(8, 'Declares the scan position k.', 'Declared before the loop so the picture can point at it.', 'The loop sets it to lo first.', 'A let inside the for header would hide it from the panel between steps.', 'Loop variables shown across passes.'),
      N(9, 'Scans every character of the piece.', 'The split operator can be anywhere outside brackets.', 'k runs from lo to hi inclusive.', 'Scanning right to left and stopping at the first + or - would be faster on average.', 'A linear scan of a range.'),
      N(10, 'Checks for an opening bracket.', 'Characters inside brackets belong to a deeper sub-expression.', 'A strict comparison with "(".', 'A lookup table of character kinds would work too.', 'Classifying characters while scanning.'),
      N(11, 'Goes one bracket deeper.', 'Operators met now are not candidates for this piece.', 'depth grows by one.', 'Jumping straight to the matching bracket would skip the inside.', 'Counting nesting depth.'),
      N(12, 'Handles a closing bracket.', 'It ends one level of nesting.', 'Reached only when the character is ")".', 'Matching brackets by a stack is not needed: depth alone is enough.', 'Classifying characters while scanning.'),
      N(13, 'Comes one bracket level back up.', 'Operators after it may be outside brackets again.', 'depth shrinks by one.', 'A valid expression never takes depth below zero.', 'Counting nesting depth.'),
      N(14, 'Handles a + or - outside all brackets.', 'These bind weakest, so the rightmost one is applied last.', 'Every later + or - replaces the earlier one.', 'Taking the leftmost would group 8-2-1 as 8-(2-1), which is wrong.', 'Choosing the root by precedence and left-to-right order.'),
      N(15, 'Marks this + or - as the split point so far.', 'A later + or - outside brackets would replace it.', 'cut stores the position.', 'Storing the operator itself would lose its position.', 'Remembering the last match in a scan.'),
      N(16, 'Handles a * or / outside brackets when no + or - has been chosen.', 'Multiplication binds tighter, so it is the root only when no + or - is outside brackets.', 'It may replace an earlier * or /, but never a + or -.', 'A second scan just for * and / would say the same thing more slowly.', 'Second-level precedence in a split.'),
      N(17, 'Marks this * or / as the split point so far.', 'It is the rightmost strong operator outside brackets seen so far.', 'cut stores the position.', 'A + or - found later still wins over it.', 'Remembering the last match in a scan.'),
      N(20, 'Checks whether no operator was found outside brackets.', 'Then the whole piece must be wrapped in one pair of brackets.', 'cut is still -1.', 'Checking s[lo] === "(" first would not be enough: (1)+(2) starts with a bracket too.', 'Detecting a fully bracketed piece.'),
      N(21, 'Builds the inside of the brackets.', 'Brackets only group; they never become nodes.', 'The range shrinks by one at each end.', 'Keeping bracket nodes in the tree would break the answer format.', 'Peeling redundant wrappers.'),
      N(23, 'Makes the split operator the root of this piece, with both sides built recursively.', 'The left text is its first operand and the right text its second.', 'One object literal; the two calls build the children.', 'Building children before creating the node gives the same tree.', 'Divide-and-conquer tree building.'),
      N(25, 'Builds the tree for the whole expression.', 'The whole text is the first piece.', 'The range covers positions 0 to length - 1.', 'Trimming outer brackets first is unnecessary: build peels them.', 'Starting a recursion.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'Each call scans its whole range, and a chain like 1-2-3-4 makes ranges shrink by two characters per level, so the scans add up to about n^2/4. The recursion depth and the tree are O(n).' },
  },
  optimal: {
    name: 'Two stacks in one pass (operators and subtrees)',
    idea: 'Read the expression left to right. Digits become leaf nodes on a node stack. Operators wait on an operator stack; before pushing one, every waiting operator of equal or higher precedence is applied first, which makes equal operators group from the left. Applying an operator pops two subtrees and pushes the new combined node. A closing bracket applies everything back to its opening bracket.',
    watch: ['i', 'c', 'ops', 'nodes', 'op', 'left', 'right'],
    listing: `function solve({ s }) {
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const nodes = [];
  const ops = [];
  function apply() {
    const op = ops.pop();
    const right = nodes.pop();
    const left = nodes.pop();
    nodes.push({ val: op, left, right });
  }
  let i = 0;
  let c = '';
  for (i = 0; i < s.length; i++) {
    c = s[i];
    if (c >= '0' && c <= '9') {
      nodes.push({ val: c, left: null, right: null });
    } else if (c === '(') {
      ops.push(c);
    } else if (c === ')') {
      while (ops[ops.length - 1] !== '(') {
        apply();
      }
      ops.pop();
    } else {
      while (ops.length > 0 && ops[ops.length - 1] !== '(' && prec[ops[ops.length - 1]] >= prec[c]) {
        apply();
      }
      ops.push(c);
    }
  }
  while (ops.length > 0) {
    apply();
  }
  return nodes[0];
}`,
    notes: [
      header,
      N(2, 'Sets the binding strength of each operator.', '* and / must be applied before + and - unless brackets say otherwise.', 'An object maps each operator to 1 or 2.', 'A chain of ifs would scatter the same rule across the code.', 'Operator precedence tables.'),
      N(3, 'Creates the stack of finished subtrees.', 'Operands wait here until their operator is applied.', 'An empty array used with push and pop.', 'Building postfix text first and a tree later needs a second pass.', 'The operand stack of the two-stack method.'),
      N(4, 'Creates the stack of waiting operators and open brackets.', 'An operator cannot be applied until its right operand is complete.', 'An empty array used with push and pop.', 'A recursive parser keeps this state on the call stack instead.', 'The operator stack of the two-stack method.'),
      N(5, 'Declares apply, which combines the top operator with the top two subtrees.', 'The same three moves are needed in three places below.', 'A helper with no parameters, reading both stacks.', 'Repeating the lines three times would invite copy mistakes.', 'Reducing a stack by one operator.'),
      N(6, 'Takes the operator to apply.', 'It is the most recent one still waiting.', 'pop removes it from the operator stack.', 'Peeking first would need a second pop later.', 'Popping the operator stack.'),
      N(7, 'Takes the right operand.', 'It was pushed last, so it is on top.', 'pop removes it from the node stack.', 'Popping left first would swap the operands, which breaks - and /.', 'Order matters when popping operands.'),
      N(8, 'Takes the left operand.', 'It sits just below the right one.', 'pop removes it from the node stack.', 'Reading by index would leave stale entries on the stack.', 'Order matters when popping operands.'),
      N(9, 'Pushes the new operator node with its two children.', 'The combined subtree is now one operand for whatever comes next.', 'Shorthand { left, right } uses the variables of the same names.', 'Evaluating the numbers here would give a value, not a tree.', 'Replacing three stack items with one.'),
      N(11, 'Declares the reading position i.', 'Declared before the loop so the panel can show it.', 'The loop sets it to 0.', 'A let inside the for header would hide it between passes.', 'Loop variables shown across passes.'),
      N(12, 'Declares c, the character being read.', 'Each branch below tests it.', 'Filled at the start of every pass.', 'Reading s[i] in every test is longer to read.', 'Naming the current token.'),
      N(13, 'Reads the expression one character at a time.', 'Every operand is a single digit, so a character is a whole token.', 'i runs from 0 to the last position.', 'A tokenizer would be needed for numbers with several digits.', 'A left-to-right scan.'),
      N(14, 'Picks up the current character.', 'The branches below decide what to do with it.', 'Plain indexing into the string.', 'Iterating with for...of would hide the position.', 'Reading the next token.'),
      N(15, 'Checks for a digit.', 'Numbers become leaves straight away.', 'Compares the character with "0" and "9".', 'A regular expression test does the same.', 'Classifying tokens.'),
      N(16, 'Pushes a leaf for the digit.', 'It is a finished operand waiting for its operator.', 'A new object with both children null.', 'Pushing the bare character would need a conversion later.', 'Creating leaf nodes.'),
      N(17, 'Handles an opening bracket.', 'It marks where a grouped sub-expression starts.', 'Reached only for "(".', 'Recursing into a sub-parser is the other common choice.', 'Classifying tokens.'),
      N(18, 'Pushes the bracket onto the operator stack.', 'It fences off the operators before it until the matching ")" arrives.', 'push puts "(" on top of ops.', 'Keeping a separate bracket stack would need cross-checks.', 'Using a stack marker for nesting.'),
      N(19, 'Handles a closing bracket.', 'The grouped sub-expression is now complete.', 'Reached only for ")".', 'Waiting until the end would ignore what the brackets ask for.', 'Classifying tokens.'),
      N(20, 'Keeps applying operators until the matching "(" is on top.', 'Everything inside the brackets must be combined into one subtree.', 'The loop stops at the bracket, which is left for the next line.', 'Applying only one operator would leave a+b*c half built.', 'Reducing to a marker.'),
      N(21, 'Applies the top waiting operator inside the brackets.', 'Each call merges two subtrees into one.', 'apply pops an operator and two nodes, pushes one node.', 'The precedence check is not needed here: everything inside must go.', 'Reducing the stacks.'),
      N(23, 'Removes the matching "(".', 'The brackets have done their job and never become nodes.', 'pop discards it.', 'Leaving it would block later operators from seeing past it.', 'Discarding a marker.'),
      N(25, 'Applies waiting operators that bind at least as tightly as the new one.', 'They must happen first; equal strength also goes first so 8-2-1 groups from the left.', 'Stops at an empty stack, at a "(", or at a weaker operator.', 'Using > instead of >= would group equal operators from the right, which is wrong for - and /.', 'The precedence rule of the shunting-yard method.'),
      N(26, 'Applies one stronger or equal operator.', 'Its right operand is complete, because a weaker or equal operator has arrived.', 'apply merges two subtrees into one.', 'Applying it later would give the wrong grouping.', 'Reducing the stacks.'),
      N(28, 'Pushes the new operator to wait for its right operand.', 'Its right operand has not been read yet.', 'push puts the operator on top of ops.', 'It cannot be applied now: only its left operand exists.', 'Deferring an operator.'),
      N(31, 'Applies whatever operators are still waiting at the end.', 'No more operands are coming, so everything left must be combined.', 'Loops until ops is empty.', 'Wrapping the whole input in brackets first would make the ")" branch do this.', 'Draining the operator stack.'),
      N(32, 'Applies one remaining operator.', 'Each call shrinks the node stack by one.', 'apply pops one operator and two nodes, pushes one node.', 'Order is right: the top operator is the most recent and binds first.', 'Reducing the stacks.'),
      N(34, 'Returns the only subtree left: the whole expression.', 'A valid expression reduces to exactly one tree.', 'nodes[0] is the root.', 'nodes.pop() returns the same node.', 'Reading the result of a stack parse.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is read once, and each operator is pushed and popped once, so the work is linear. The two stacks and the tree hold O(n) items.' },
  },
  teaching: {
    statement: 'You are given a valid infix expression made of one-digit numbers, the operators + - * / and brackets. Build its binary expression tree: every leaf holds a digit, every inner node holds an operator whose left and right subtrees are its two operands. The tree must respect the usual rules — brackets first, then * and /, then + and -, and equal operators group from the left — and it must not contain the brackets themselves.',
    inputFormat: 's: the expression text, e.g. 7-(2+4)*3 (spaces are ignored).',
    outputFormat: 'The tree written level by level with null for a missing child, e.g. [-, 7, *, null, null, +, 3, 2, 4].',
    intuition: 'The operator applied last is the root. Finding it once per piece gives a simple recursive split, but scanning left to right with two stacks decides every operator\'s operands the moment they are known, the same way a calculator handles precedence.',
    bruteForce: 'Find the rightmost weakest operator outside brackets, make it the root, and recurse on the two sides, peeling wrapping brackets: O(n^2).',
    optimal: 'One left-to-right pass with an operand stack and an operator stack, applying waiting operators of equal or higher precedence before pushing a new one: O(n).',
    edgeCases: [
      'A single digit: the tree is one leaf.',
      'Extra brackets around everything, like ((6)), disappear.',
      'Repeated - or / must group from the left: 8/2/2 is (8/2)/2.',
      'A long chain like 1-2-3-4 builds a skewed tree whose depth equals the number of operators plus one.',
    ],
    mistakes: [
      'Popping the left operand before the right one, which swaps the sides of - and /.',
      'Using > instead of >= when comparing precedence, which groups 8-2-1 as 8-(2-1).',
      'Keeping brackets as nodes in the tree.',
      'Splitting at the leftmost + or - in the recursive method, which also breaks left grouping.',
    ],
    hints: [
      'Which operator in 1+2*3 is applied last? That one is the root.',
      'Try a stack for operators: when a new operator arrives, which waiting ones can you finish now?',
      'Treat "(" as a fence on the operator stack and ")" as "finish everything back to the fence".',
    ],
    interview: 'Confirm operands are single digits (no tokenizer needed) and that the input is valid. Mention the recursive split as a first idea, then the two-stack shunting-yard pass in O(n). Test 8-2-1 to show you get left grouping right.',
  },
  examples: [
    { name: 'Brackets and precedence', raw: { s: '7-(2+4)*3' }, why: 'The - outside brackets is the root; its right side is (2+4)*3, whose root is *.' },
    { name: 'Left grouping', raw: { s: '8/2/2' }, why: 'Equal operators group from the left: the root is the second /, with 8/2 as its left operand.' },
    { name: 'One digit', raw: { s: '5' }, why: 'The smallest case: a single leaf.' },
    { name: 'Redundant brackets', raw: { s: '((6))' }, why: 'Brackets that wrap everything are peeled away, leaving one leaf.' },
    { name: 'Mixed chain', raw: { s: '1+2*3-4' }, why: 'The - is applied last; its left operand is 1+2*3, where * binds before +.' },
  ],
  generate(rand) {
    for (;;) {
      const s = randomExpr(rand, 0);
      if (s.length <= MAX_LEN) return { s };
    }
  },
});
