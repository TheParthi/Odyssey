import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 20;

const header = solveNote(
  'returns the value of the expression s, with * and / before + and -, brackets first, and division cut toward zero',
  's, the expression text without spaces',
  'A plain function plus one helper keeps each idea in its own place; no state lives between calls.',
  'Calculators, formula fields in spreadsheets, and any parser for arithmetic with precedence.',
);

/** Recursive descent over the characters: expr = term (± term)*, term = factor (×/÷ factor)*, factor = number | (expr). */
function evaluate(text: string): number {
  let pos = 0;
  const peek = (): string => text[pos] ?? '';
  const factor = (): number => {
    if (peek() === '(') {
      pos++;
      const v = expr();
      if (peek() !== ')') throw new Error(`a ")" is missing at position ${S(pos + 1)}`);
      pos++;
      return v;
    }
    const start = pos;
    while (/[0-9]/.test(peek())) pos++;
    if (start === pos) throw new Error(`a number or "(" was expected at position ${S(pos + 1)}`);
    return Number(text.slice(start, pos));
  };
  const term = (): number => {
    let v = factor();
    while (peek() === '*' || peek() === '/') {
      const op = peek();
      pos++;
      const w = factor();
      if (op === '*') v *= w;
      else {
        if (w === 0) throw new Error('it divides by zero');
        v = Math.trunc(v / w);
      }
    }
    return v;
  };
  function expr(): number {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = peek();
      pos++;
      const w = term();
      v = op === '+' ? v + w : v - w;
    }
    return v;
  }
  const v = expr();
  if (pos !== text.length) throw new Error(`"${peek()}" at position ${S(pos + 1)} does not fit`);
  return v === 0 ? 0 : v;
}

function parseExpr(raw: string | undefined): Parsed<In> {
  const s = (raw ?? '').replace(/\s+/g, '');
  if (s.length === 0) return err('s', 'Enter an expression such as 6+4*(5-3).');
  if (s.length > MAX_LEN) return err('s', `The expression has ${S(s.length)} characters (spaces not counted); the limit is ${S(MAX_LEN)}.`);
  if (!/^[0-9+\-*/()]+$/.test(s)) return err('s', 'Use only digits, + - * / and brackets ( ).');
  if (/[0-9]{3,}/.test(s)) return err('s', 'Each number must be from 0 to 99 (at most two digits).');
  try {
    evaluate(s);
  } catch (e) {
    const why = e instanceof Error ? e.message : S(e);
    const extra = why.startsWith('a number') ? ' Negative signs on their own (like -3 or 2*-1) are not allowed.' : '';
    return err('s', `This is not a valid expression here: ${why}.${extra}`);
  }
  return { ok: true, input: { s } };
}

function strs(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => S(x)) : [];
}

function stackViz(tokens: ReadonlyArray<string>, at: number | null, stack: ReadonlyArray<string>, answer: string | null): Viz {
  const output = tokens.map(() => '');
  if (answer !== null && output.length > 0) output[output.length - 1] = answer;
  return { kind: 'stack', tokens: [...tokens], at: at !== null && at >= 0 && at < tokens.length ? at : null, stack: [...stack], output };
}

export const basicCalculatorIii = problem<In, number>({
  id: 'basic-calculator-iii',
  title: 'Basic Calculator III',
  source: restCredit(270, 'Basic Calculator III', [
    tufPage('basic-calculator-iii', 'Basic Calculator III'),
    doocs(772, 'Basic Calculator III'),
    leetcode('basic-calculator-iii', 772, 'Basic Calculator III'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0270'],
  fields: [
    { name: 's', label: 'Expression', hint: `Digits, + - * / and brackets, up to ${S(MAX_LEN)} characters; numbers 0 to 99; no negative signs on their own; never divide by zero.` },
  ],
  limits: `Up to ${S(MAX_LEN)} characters (spaces are dropped); whole numbers 0–99; the expression must be valid and never divide by zero. (The original allows 10⁴ characters.)`,
  parse: (raw) => parseExpr(raw['s']),
  oracle: ({ s }) => evaluate(s),
  format: (o) => S(o === 0 ? 0 : o),
  pic(v, input) {
    const nums = strs(v['nums']);
    const ops = strs(v['ops']);
    const at = typeof v['i'] === 'number' ? v['i'] : null;
    const stack = ops.length > 0 ? [...nums, '|', ...ops] : nums;
    return stackViz([...input.s], at, stack, null);
  },
  brute: {
    name: 'Collapse the innermost brackets, again and again',
    idea: 'Split the text into numbers and symbols. While a bracket remains, find the first ")" and the "(" that opens it: the part between has no brackets, so evaluate it flat (first * and /, then + and -) and put the single number in its place. Each collapse rebuilds the token list, so deep or many brackets cost O(n²).',
    watch: ['t', 'open', 'close', 'inner', 'part', 'terms', 'j', 'sum'],
    pic(v) {
      const t = strs(v['t']);
      const terms = strs(v['terms']);
      const open = typeof v['open'] === 'number' ? v['open'] : null;
      return stackViz(t, open, terms, typeof v['sum'] === 'number' ? S(v['sum']) : null);
    },
    listing: `function solve({ s }) {
  const tokens = s.match(/\\d+|[-+*\\/()]/g);
  let t = tokens.map((x) => (/\\d/.test(x) ? Number(x) : x));
  while (t.includes('(')) {
    const close = t.indexOf(')');
    const open = t.lastIndexOf('(', close);
    const inner = flat(t.slice(open + 1, close));
    t = [...t.slice(0, open), inner, ...t.slice(close + 1)];
  }
  return flat(t);
}
function flat(part) {
  const terms = [part[0]];
  for (let j = 1; j < part.length; j += 2) {
    const op = part[j];
    const x = part[j + 1];
    if (op === '*') {
      terms[terms.length - 1] = terms[terms.length - 1] * x;
    } else if (op === '/') {
      terms[terms.length - 1] = Math.trunc(terms[terms.length - 1] / x);
    } else if (op === '+') {
      terms.push(x);
    } else {
      terms.push(-x);
    }
  }
  let sum = 0;
  for (const term of terms) {
    sum += term;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Splits the text into tokens: whole numbers and single symbols.', 'Working on tokens means multi-digit numbers are read once.', 'The pattern matches a run of digits or one of + - * / ( ).', 'Walking the characters by hand does the same with more lines.', 'Tokenising before evaluating.'),
      N(3, 'Turns number tokens into real numbers, giving t.', 'Later steps add and multiply them, and put computed numbers back into t.', 'A token containing a digit becomes Number(x); symbols stay text.', 'Converting at use time would repeat the conversion on every collapse.', 'Typed tokens for an evaluator.'),
      N(4, 'Keeps going while any "(" is left in t.', 'Brackets must be evaluated before what surrounds them.', 'includes scans t for an opening bracket.', 'Counting brackets once and looping that many times works too.', 'Repeated simplification until a form is reached.'),
      N(5, 'Finds the first ")" in t, at close.', 'The first closing bracket always closes an innermost pair.', 'indexOf returns its position.', 'Searching for the deepest "(" first also finds an innermost pair.', 'Locating an innermost bracket pair.'),
      N(6, 'Finds the "(" that matches it, at open.', 'It is the last "(" before close.', 'lastIndexOf searches backwards from close.', 'Tracking depth with a counter also finds the partner.', 'Matching a bracket pair.'),
      N(7, 'Evaluates the bracket-free part between them, giving inner.', 'Nothing inside has brackets, so the flat rules apply.', 'slice takes the tokens strictly between open and close; flat computes them.', 'Recursing into the brackets is the parser-style alternative.', 'Reducing a sub-expression to one value.'),
      N(8, 'Replaces "( … )" with the single number inner.', 'The rest of the expression now sees a plain number there.', 'Builds a new array: before open, inner, after close.', 'splice would edit in place with the same O(n) cost.', 'Rewriting an expression step by step.'),
      N(10, 'Evaluates what is left, which has no brackets, and returns it.', 'After every collapse only numbers and + - * / remain.', 'flat applies the precedence rules to the whole list.', 'Calling flat inside the loop one more time would do the same.', 'The final reduction of a rewrite loop.'),
      N(12, 'Defines flat(part), which evaluates a list with no brackets.', 'Both the bracket collapses and the final step need it.', 'part alternates number, symbol, number, …', 'Inlining it twice would repeat a dozen lines.', 'A helper for a bracket-free sub-language.'),
      N(13, 'Starts terms with the first number.', 'terms holds the pieces that will be added at the end.', 'A list with one entry, part[0].', 'Starting at 0 and treating the first number like "+x" also works.', 'Keeping additive terms separately.'),
      N(14, 'Walks j over the symbols at odd positions.', 'Each symbol is followed by the number it applies to.', 'j starts at 1 and steps by 2.', 'Walking every token with a "last symbol" variable also works.', 'Reading an alternating token list.'),
      N(15, 'Reads the symbol, op.', 'It decides what happens to the next number.', 'part[j] is the text "+", "-", "*" or "/".', 'Nothing simpler names the symbol.', 'Reading an operator token.'),
      N(16, 'Reads the number after it, x.', 'It is the right-hand operand.', 'part[j + 1] is a number (possibly negative after a collapse).', 'Reading it in every branch would repeat the lookup.', 'Reading an operand token.'),
      N(17, 'Checks for a multiplication.', '* binds tighter than + and -, so it acts on the last term right now.', 'Compares op with "*".', 'A table of functions would replace the chain of ifs.', 'Dispatching on an operator.'),
      N(18, 'Multiplies the last term by x.', 'The last term is exactly the left operand of *.', 'Writes the product back into the last slot of terms.', 'Pushing x and multiplying later would lose the precedence.', 'Applying a high-precedence operator immediately.'),
      N(19, 'Checks for a division.', '/ binds as tightly as *.', 'Compares op with "/".', 'Same dispatch as the * branch.', 'Dispatching on an operator.'),
      N(20, 'Divides the last term by x, cutting toward zero.', 'The problem keeps only the integer part of a division.', 'Math.trunc drops the fraction for positive and negative results alike.', 'Math.floor would turn -3.5 into -4, which is wrong here.', 'Integer division that rounds toward zero.'),
      N(21, 'Checks for an addition.', '+ starts a new additive term.', 'Compares op with "+".', 'The else branch could handle both + and - with a sign.', 'Dispatching on an operator.'),
      N(22, 'Starts a new term x.', 'It will be added at the end, after any * or / that follow it.', 'push appends x to terms.', 'Adding to a running sum now would apply + before a later *.', 'Deferring a low-precedence operator.'),
      N(24, 'Starts a new term -x for a subtraction.', 'Subtracting x is adding -x, and a later * or / then acts on -x correctly.', 'push appends the negated number.', 'Keeping a separate list of signs works but needs more care.', 'Turning subtraction into addition of a negative.'),
      N(27, 'Starts sum at 0.', 'The terms are added up last.', 'A plain number that collects the total.', 'terms.reduce would do it in one expression.', 'Summing a list of terms.'),
      N(28, 'Takes each term in turn.', 'Every term contributes to the result.', 'for…of walks terms in order.', 'Order does not matter for addition.', 'Summing a list of terms.'),
      N(29, 'Adds the term to sum.', 'All * and / have been applied, so plain addition is right.', 'sum += term adds it in place.', 'Nothing simpler adds a value.', 'Accumulating a total.'),
      N(31, 'Returns the value of the bracket-free part.', 'The caller puts it in place of the brackets, or returns it.', 'sum holds the result.', 'Returning terms would leave the addition to the caller.', 'Returning a computed value.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each collapse scans and rebuilds a token list of up to n entries, and there can be up to n/2 bracket pairs; the token lists use O(n) memory.' },
  },
  optimal: {
    name: 'One scan with a number stack and an operator stack',
    idea: 'Read the text once. Numbers go on a number stack, symbols on an operator stack. Before pushing an operator, first apply every waiting operator of equal or higher precedence (but never past a "("). A ")" applies operators back to its "(". At the end apply what is left. Every token is pushed and popped once: O(n).',
    watch: ['i', 'ch', 'value', 'nums', 'ops', 'a', 'b', 'op'],
    listing: `function solve({ s }) {
  const nums = [];
  const ops = [];
  const rank = { '+': 1, '-': 1, '*': 2, '/': 2 };
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch >= '0' && ch <= '9') {
      let value = 0;
      while (i < s.length && s[i] >= '0' && s[i] <= '9') {
        value = value * 10 + Number(s[i]);
        i++;
      }
      nums.push(value);
      continue;
    }
    if (ch === '(') {
      ops.push(ch);
    } else if (ch === ')') {
      while (ops[ops.length - 1] !== '(') {
        reduce(nums, ops);
      }
      ops.pop();
    } else {
      while (ops.length > 0 && ops[ops.length - 1] !== '(' && rank[ops[ops.length - 1]] >= rank[ch]) {
        reduce(nums, ops);
      }
      ops.push(ch);
    }
    i++;
  }
  while (ops.length > 0) {
    reduce(nums, ops);
  }
  return nums[0];
}
function reduce(nums, ops) {
  const b = nums.pop();
  const a = nums.pop();
  const op = ops.pop();
  if (op === '+') {
    nums.push(a + b);
  } else if (op === '-') {
    nums.push(a - b);
  } else if (op === '*') {
    nums.push(a * b);
  } else {
    nums.push(Math.trunc(a / b));
  }
}`,
    notes: [
      header,
      N(2, 'Starts nums, the stack of numbers waiting to be combined.', 'Operands must wait until their operator is allowed to run.', 'An array used as a stack: push and pop at the end.', 'Building a full syntax tree first would also work but needs more code.', 'The operand stack of the two-stack evaluator.'),
      N(3, 'Starts ops, the stack of operators and open brackets.', 'An operator waits here until nothing of higher precedence can follow it.', 'An array used as a stack.', 'Converting to postfix first separates the two jobs but takes two passes.', 'The operator stack of the two-stack evaluator.'),
      N(4, 'Defines rank, the precedence of each operator.', '* and / must run before + and -.', 'A small object mapping each symbol to 1 or 2.', 'A chain of ifs would compare symbols directly but reads worse.', 'Precedence tables in expression parsers.'),
      N(5, 'Starts the reading position i at 0.', 'The text is read once from left to right.', 'A manual index lets the number loop move i by several characters.', 'A for loop would also advance i after a number, skipping a character.', 'Hand-written scanners.'),
      N(6, 'Keeps reading while characters remain.', 'Every character is a digit, an operator or a bracket and must be handled.', 'Compares i with the text length.', 'A for…of over characters cannot read a whole number at once.', 'The main loop of a scanner.'),
      N(7, 'Reads the current character, ch.', 'Its kind decides what happens next.', 's[i] is a one-character string.', 'charCodeAt would give a number to compare instead.', 'Peeking at the input.'),
      N(8, 'Checks whether ch is a digit.', 'A digit starts a number, which may have more digits.', 'String comparison works because the digits are consecutive characters.', 'A regex test reads well but is slower per character.', 'Classifying a character.'),
      N(9, 'Starts value at 0 for the number being read.', 'Digits are folded in one at a time.', 'A plain number that grows digit by digit.', 'Slicing the digits and calling Number once also works.', 'Building a number from digits.'),
      N(10, 'Keeps reading while the next character is a digit.', 'A number like 42 is one operand, not two.', 'Stops at the end of the text or the first non-digit.', 'Dropping the i < s.length test would compare undefined.', 'Reading a multi-digit number.'),
      N(11, 'Folds the digit into value.', 'Each new digit shifts the earlier ones one place left.', 'value * 10 + digit.', 'Concatenating strings and converting at the end is the slower twin.', 'Decimal number assembly.'),
      N(12, 'Moves to the next character.', 'The digit has been used.', 'i grows by one, to the next character.', 'Forgetting this loops forever.', 'Advancing a scanner.'),
      N(14, 'Pushes the finished number onto nums.', 'It waits for the operator that will use it.', 'push puts value on top.', 'Applying operators now would ignore a later higher-precedence one.', 'Pushing an operand.'),
      N(15, 'Goes straight back to the main loop.', 'i already points past the number, so the i++ at the bottom must be skipped.', 'continue jumps to the loop test.', 'Moving i back by one before falling through also works but is fiddly.', 'Skipping shared loop tail code.'),
      N(17, 'Checks for an opening bracket.', 'A "(" starts a fresh sub-expression.', 'Compares ch with "(".', 'Recursing into the bracket is the parser-style alternative.', 'Handling a group start.'),
      N(18, 'Pushes "(" onto ops.', 'It acts as a wall: operators inside the brackets must not reach past it.', 'push puts the bracket on top.', 'Keeping bracket depth in a counter would not stop reductions at the right place.', 'Using a marker on an operator stack.'),
      N(19, 'Takes the closing-bracket branch.', 'The sub-expression inside must now be finished.', 'The else-if runs only when ch is ")".', 'Handling ")" with the operators would need special cases there.', 'Handling a group end.'),
      N(20, 'Keeps applying operators until the matching "(" is on top.', 'Everything since the "(" belongs inside the brackets.', 'Compares the top of ops with "(".', 'The input is valid, so the "(" is always found.', 'Unwinding an operator stack to a marker.'),
      N(21, 'Applies the top operator to the top two numbers.', 'It belongs to the bracketed part and can run now.', 'reduce pops two numbers and one operator and pushes the result.', 'Inlining the arithmetic here would repeat it three times.', 'Reducing on an operator stack.'),
      N(23, 'Removes the "(" itself.', 'The bracketed part is now one number on nums.', 'pop discards the marker.', 'Leaving it would block every later reduction.', 'Closing a group.'),
      N(25, 'Keeps applying waiting operators of equal or higher precedence, stopping at a "(".', 'They come first: higher precedence, or equal precedence from the left.', 'Compares rank of the top operator with rank of ch.', 'Using > instead of >= would evaluate 8-3-2 as 8-(3-2).', 'Operator precedence with left associativity.'),
      N(26, 'Applies that operator.', 'Its operands are ready and nothing may bind tighter.', 'reduce pops two numbers and one operator and pushes the result.', 'Waiting until the end would break precedence.', 'Reducing on an operator stack.'),
      N(28, 'Pushes the new operator ch.', 'Its right operand has not been read yet.', 'push puts ch on top of ops.', 'Applying it now is impossible: the right number is still ahead.', 'Pushing an operator.'),
      N(30, 'Moves past the operator or bracket.', 'A symbol is always one character.', 'i grows by one, past the symbol.', 'Numbers skip this line through continue.', 'Advancing a scanner.'),
      N(32, 'Keeps going while operators are still waiting.', 'The text has ended, so every waiting operator can run.', 'Compares the length of ops with 0.', 'Wrapping the input in brackets would make this loop unnecessary.', 'Flushing an operator stack.'),
      N(33, 'Applies the top operator.', 'Stacked operators run from the top, which respects precedence.', 'reduce pops two numbers and one operator.', 'Nothing cheaper finishes the work.', 'Reducing on an operator stack.'),
      N(35, 'Returns the one number left.', 'Every operator has been applied.', 'nums[0] is the only entry.', 'nums.pop() would return the same value.', 'Reading the result of a stack evaluator.'),
      N(37, 'Defines reduce(nums, ops), which applies one operator.', 'Three places need exactly this step.', 'It changes both stacks in place.', 'Returning a value and pushing it outside would split one idea in two.', 'A helper for the reduce step of a shift-reduce evaluator.'),
      N(38, 'Pops the right operand, b.', 'The number on top was pushed last, so it is the right-hand side.', 'pop removes and returns the top number.', 'Popping a first would swap the order for - and /.', 'Taking operands off a stack in the right order.'),
      N(39, 'Pops the left operand, a.', 'It is the number just below the top.', 'pop removes and returns it.', 'Reading nums[length - 2] would need an extra pop afterwards.', 'Taking operands off a stack.'),
      N(40, 'Pops the operator, op.', 'It is the operator that sits between a and b.', 'pop removes and returns the top of ops.', 'Peeking and popping later would repeat a lookup.', 'Taking an operator off its stack.'),
      N(41, 'Checks for an addition.', 'Each operator has its own arithmetic.', 'Compares op with "+".', 'A table of small functions would replace the chain of ifs.', 'Dispatching on an operator.'),
      N(42, 'Pushes the sum a + b.', 'The pair becomes one number for later operators.', 'push puts the sum on nums.', 'Nothing simpler adds two numbers.', 'Applying a binary operator.'),
      N(43, 'Checks for a subtraction.', 'Subtraction has its own arithmetic.', 'Compares op with "-".', 'Same dispatch as the + branch.', 'Dispatching on an operator.'),
      N(44, 'Pushes the difference a - b.', 'Order matters: the left operand minus the right one.', 'push puts the difference on nums.', 'b - a would flip the sign.', 'Applying a binary operator.'),
      N(45, 'Checks for a multiplication.', 'Multiplication has its own arithmetic.', 'Compares op with "*".', 'Same dispatch as above.', 'Dispatching on an operator.'),
      N(46, 'Pushes the product a * b.', 'The pair becomes one number for later operators.', 'push puts the product on nums.', 'Nothing simpler multiplies.', 'Applying a binary operator.'),
      N(48, 'Pushes a / b with the fraction cut toward zero.', 'The problem keeps only the integer part.', 'Math.trunc drops the fraction for both signs.', 'Math.floor would round -3.5 to -4, which is wrong here.', 'Integer division that rounds toward zero.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is read once, and each number and operator is pushed and popped at most once; the two stacks hold at most n entries.' },
  },
  teaching: {
    statement: 'Evaluate an arithmetic expression given as text. It contains non-negative whole numbers, the operators + - * / and round brackets. * and / are done before + and -, operators of the same level go left to right, brackets come first, and every division keeps only the integer part, rounding toward zero. The expression is always valid. Do not use a built-in expression evaluator.',
    inputFormat: 's: the expression, using digits, + - * / and ( ). Spaces are ignored.',
    outputFormat: 'One whole number: the value of the expression (it may be negative).',
    intuition: 'An operator cannot run until we know nothing tighter follows its right operand. So park operators on a stack and run one only when a weaker (or equal, from the left) operator, a ")", or the end of the text arrives. A "(" on the stack is a wall the unwinding stops at.',
    bruteForce: 'Repeatedly evaluate the innermost brackets with a flat two-level rule (first * and /, then + and -) and splice the value back in: O(n²).',
    optimal: 'A single left-to-right scan with a number stack and an operator stack (the shunting-yard idea): O(n) time and memory. A recursive-descent parser with one function per precedence level is an equally good O(n) answer.',
    edgeCases: ['A single number with no operators.', 'Brackets inside brackets, such as 2*(3+(4-1)).', 'Division with a negative left side: (1-8)/2 is -3, not -4.', 'Chains of the same level must go left to right: 8-3-2 is 3, and 12/3*2 is 8.'],
    mistakes: ['Using > instead of >= when comparing precedence, which makes 8-3-2 come out as 7.', 'Popping the operands in the wrong order, so a - b becomes b - a.', 'Using Math.floor for division, which rounds negative results the wrong way.', 'Reading multi-digit numbers one digit at a time as separate numbers.'],
    hints: ['When you see an operator, which earlier operators are now safe to apply?', 'What should a "(" on the operator stack mean to the unwinding loop?'],
    interview: 'Clarify the division rule and whether unary minus can appear (here it cannot). The two-stack scan and recursive descent are both expected answers; say how you would add unary minus (a sign flag when an operator follows "(" or the start).',
  },
  examples: [
    { name: 'Precedence and left-to-right', raw: { s: '2+3*4-5' }, why: '3*4 runs before the additions; the - then waits for the + to its left to finish.' },
    { name: 'Negative division inside brackets', raw: { s: '(1-8)/2+3*2' }, why: 'The bracket gives -7, and -7/2 rounds toward zero to -3; then 3*2 is added.' },
    { name: 'Nested brackets', raw: { s: '8/(3-1)*(1+(2*2))' }, why: 'The inner bracket is finished before the outer one, and / then * run left to right: 4*5 = 20.' },
    { name: 'Just a number', raw: { s: '42' }, why: 'The smallest expression: no operator ever runs.' },
  ],
  generate(rand) {
    const build = (depth: number): { text: string; compound: boolean } => {
      if (depth === 0 || rand() < 0.35) return { text: S(randInt(rand, 0, 20)), compound: false };
      const op = ['+', '-', '*', '/'][randInt(rand, 0, 3)] ?? '+';
      const left = build(depth - 1);
      const lt = left.compound && rand() < 0.5 ? `(${left.text})` : left.text;
      if (op === '/') return { text: `${lt}/${S(randInt(rand, 1, 9))}`, compound: true };
      const right = build(depth - 1);
      const rt = right.compound && rand() < 0.6 ? `(${right.text})` : right.text;
      return { text: `${lt}${op}${rt}`, compound: true };
    };
    for (let tries = 0; tries < 20; tries++) {
      const e = build(randInt(rand, 0, 3)).text;
      if (e.length <= MAX_LEN) return { s: e };
    }
    return { s: S(randInt(rand, 0, 99)) };
  },
});
