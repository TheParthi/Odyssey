import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly expression: string;
}

const header = solveNote(
  'returns the whole-number value of a nested expression built from add, sub, mul and div calls',
  'expression',
  'A plain function is enough; the expression text is the only input.',
  'Evaluating small formula languages, configuration rules or calculator input written as nested calls.',
);

const MAX = 48;
const OPS = ['add', 'sub', 'mul', 'div'] as const;

type Node = { readonly ok: true; readonly v: number; readonly p: number } | { readonly ok: false; readonly e: string };

/** Recursive descent: reads one expression starting at p and computes it (independent of the listings). */
function readExpr(s: string, p: number): Node {
  const op = OPS.find((o) => s.startsWith(`${o}(`, p));
  if (op !== undefined) {
    const a = readExpr(s, p + 4);
    if (!a.ok) return a;
    if (s[a.p] !== ',') return { ok: false, e: `Expected a comma at position ${S(a.p)}.` };
    const b = readExpr(s, a.p + 1);
    if (!b.ok) return b;
    if (s[b.p] !== ')') return { ok: false, e: `Expected ")" at position ${S(b.p)}.` };
    let v: number;
    if (op === 'add') v = a.v + b.v;
    else if (op === 'sub') v = a.v - b.v;
    else if (op === 'mul') v = a.v * b.v;
    else {
      if (b.v === 0) return { ok: false, e: 'A div call divides by zero; every division must be exact.' };
      if (a.v % b.v !== 0) return { ok: false, e: `div(${S(a.v)},${S(b.v)}) is not exact; every division must leave no remainder.` };
      v = a.v / b.v;
    }
    if (!Number.isSafeInteger(v)) return { ok: false, e: 'An intermediate value is too large for this playground.' };
    return { ok: true, v: v === 0 ? 0 : v, p: b.p + 1 };
  }
  const lit = /^-?\d{1,3}/.exec(s.slice(p));
  if (lit === null) return { ok: false, e: `Expected a number (up to 3 digits, optional minus) or add/sub/mul/div( at position ${S(p)}.` };
  return { ok: true, v: Number(lit[0]) === 0 ? 0 : Number(lit[0]), p: p + lit[0].length };
}

function evaluate(s: string): Node {
  const r = readExpr(s, 0);
  if (!r.ok) return r;
  if (r.p !== s.length) return { ok: false, e: `Unexpected text after position ${S(r.p - 1)}.` };
  return r;
}

function randExpr(rand: () => number, depth: number): string {
  if (depth === 0 || rand() < 0.35) {
    const v = randInt(rand, -20, 120);
    return S(v);
  }
  const op = OPS[randInt(rand, 0, 3)] ?? 'add';
  return `${op}(${randExpr(rand, depth - 1)},${randExpr(rand, depth - 1)})`;
}

export const evaluateValidExpressions = problem<In, number>({
  id: 'evaluate-valid-expressions',
  title: 'Evaluate Valid Expressions',
  source: restCredit(1092, 'Evaluate Valid Expressions', [tufPage('evaluate-valid-expressions', 'Evaluate Valid Expressions')]),
  family: 'stack-queue',
  catalogueIds: ['t1092'],
  fields: [{ name: 'expression', label: 'Expression', hint: `A number like -7, or add(a,b) / sub(a,b) / mul(a,b) / div(a,b) with nested expressions; no spaces; at most ${S(MAX)} characters; numbers up to 3 digits; divisions must be exact.` }],
  limits: `1–${S(MAX)} characters, numbers of up to 3 digits, every div exact and not by zero. (The original allows up to 100,000 characters with 64-bit results.)`,
  parse(raw): Parsed<In> {
    const s = (raw['expression'] ?? '').trim();
    if (s.length === 0) return err('expression', 'Enter an expression, for example add(2,mul(3,4)).');
    if (s.length > MAX) return err('expression', `${S(s.length)} characters is over the limit of ${S(MAX)}.`);
    if (!/^[0-9a-z(),-]+$/.test(s)) return err('expression', 'Only digits, minus signs, commas, parentheses and the words add, sub, mul, div are allowed (no spaces).');
    const r = evaluate(s);
    if (!r.ok) return err('expression', r.e);
    return { ok: true, input: { expression: s } };
  },
  oracle({ expression }) {
    const r = evaluate(expression);
    return r.ok ? r.v : Number.NaN;
  },
  format: (o) => S(o === 0 ? 0 : o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const hot = i === null ? [] : j !== null && j > i ? Array.from({ length: j - i }, (_, x) => i + x) : [i];
    const ops = Array.isArray(v['ops']) ? (v['ops'] as string[]).join(' ') : '';
    const vals = Array.isArray(v['vals']) ? (v['vals'] as number[]).map(S).join(' ') : '';
    return textViz([
      { label: 'expression', text: input.expression, hot, done: i === null ? [] : Array.from({ length: i }, (_, x) => x) },
      { label: 'ops stack', text: ops },
      { label: 'value stack', text: vals },
    ]);
  },
  brute: {
    name: 'Rewrite the innermost call again and again',
    idea: 'The last "(" in the text always belongs to a call whose two arguments are plain numbers. Compute that call, splice its value back into the text in place of the call, and repeat until no call is left. Each rewrite copies the text, so the work is about (number of calls) × (length).',
    watch: ['e', 'open', 'close', 'op', 'a', 'b', 'v'],
    pic(v, input) {
      const e = typeof v['e'] === 'string' ? v['e'] : input.expression;
      const open = typeof v['open'] === 'number' ? v['open'] : null;
      const close = typeof v['close'] === 'number' ? v['close'] : null;
      const hot = open === null ? [] : close !== null && close > open ? Array.from({ length: close - open + 4 }, (_, x) => open - 3 + x) : [open];
      return textViz([{ label: 'text now', text: e, hot }]);
    },
    listing: `function solve({ expression }) {
  let e = expression;
  while (e.includes('(')) {
    const open = e.lastIndexOf('(');
    const close = e.indexOf(')', open);
    const op = e.slice(open - 3, open);
    const parts = e.slice(open + 1, close).split(',');
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    let v = 0;
    if (op === 'add') {
      v = a + b;
    } else if (op === 'sub') {
      v = a - b;
    } else if (op === 'mul') {
      v = a * b;
    } else {
      v = Math.trunc(a / b);
    }
    e = e.slice(0, open - 3) + String(v) + e.slice(close + 1);
  }
  return Number(e);
}`,
    notes: [
      header,
      N(2, 'Copies the expression into e, the text being rewritten.', 'Each round replaces one call by its value, so the text changes.', 'Strings are immutable; e is reassigned with each new version.', 'Working on an array of tokens avoids copying but needs a tokenizer first.', 'Evaluation by repeated rewriting.'),
      N(3, 'Repeats while the text still contains a call.', 'Every call has a "(", and a plain number has none.', 'includes looks for any "(" in e.', 'Counting the calls first and looping that many times works too.', 'Reducing until a normal form is reached.'),
      N(4, 'Finds the last "(", open.', 'No "(" comes after it, so its call contains no other call: both arguments are numbers.', 'lastIndexOf scans from the right.', 'The first "(" belongs to the outermost call, whose arguments are not ready yet.', 'Finding an innermost bracket pair.'),
      N(5, 'Finds the ")" that closes that call, close.', 'Its arguments lie between open and close.', 'indexOf searches from open; no nested call can sit in between.', 'Counting bracket depth would be needed for an outer call, not this one.', 'Matching an innermost bracket pair.'),
      N(6, 'Reads the operation name, op.', 'Every name is three letters directly before its "(".', 'slice takes the three characters before open.', 'Scanning back over letters would allow longer names.', 'Reading a fixed-width keyword.'),
      N(7, 'Splits the arguments at the comma, parts.', 'Both arguments are plain numbers here, so the only comma separates them.', 'split(",") on the text between the brackets.', 'Reading digit by digit gives the same two numbers with more code.', 'Separating a flat argument list.'),
      N(8, 'Converts the first argument to a number, a.', 'Text has to become a number before arithmetic.', 'Number handles a leading minus sign.', 'parseInt also works; Number rejects trailing junk.', 'Turning tokens into values.'),
      N(9, 'Converts the second argument to a number, b.', 'Same as a: the right-hand operand.', 'Number on the second part.', 'Same choice as for a.', 'Turning tokens into values.'),
      N(10, 'Starts the result v at 0.', 'One of the four branches below will set it.', 'let, because a branch assigns it.', 'A lookup table of functions would replace the branches.', 'Preparing a result filled in by cases.'),
      N(11, 'Checks for addition.', 'Each operation computes differently.', 'Compares op with "add".', 'A switch would do the same; this listing style uses if/else.', 'Dispatching on an operator name.'),
      N(12, 'Adds the two numbers.', 'add(a,b) means a + b.', 'v = a + b, a plain sum.', 'Nothing simpler.', 'Applying a binary operator.'),
      N(13, 'Checks for subtraction.', 'The operation was not add, so try sub.', 'The left operand minus the right.', 'Same dispatch as above.', 'Dispatching on an operator name.'),
      N(14, 'Subtracts b from a.', 'sub(a,b) means a - b, in that order.', 'v = a - b, left minus right.', 'b - a would be a classic order mistake.', 'Applying a binary operator.'),
      N(15, 'Checks for multiplication.', 'Not add or sub; try mul.', 'Compares op with "mul".', 'Same dispatch as above.', 'Dispatching on an operator name.'),
      N(16, 'Multiplies the two numbers.', 'mul(a,b) means a × b.', 'v = a * b, a plain product.', 'Nothing simpler.', 'Applying a binary operator.'),
      N(18, 'Divides a by b, keeping the whole-number part.', 'Only div is left, and every division in the input is exact.', 'Math.trunc removes any fraction toward zero, matching 64-bit integer division.', 'Math.floor would differ for negative non-exact results, which cannot occur here.', 'Integer division.'),
      N(20, 'Splices the value into the text in place of the whole call.', 'The call op(a,b) is now just a number, ready for its parent call.', 'Text before the name + the value + text after ")".', 'Rebuilding the whole string is the O(L) cost of this approach.', 'One rewrite step.'),
      N(22, 'Returns the number left in the text.', 'No call remains, so e is a single number.', 'Number converts the final text.', 'Keeping the last v would fail for an input that is just a number.', 'Reading the final normal form.'),
    ],
    complexity: { time: 'O(L²)', space: 'O(L)', reason: 'There are up to about L/8 calls, and each rewrite searches and copies the whole text of length L.' },
  },
  optimal: {
    name: 'One pass with an operation stack and a value stack',
    idea: 'Read the text once. A name pushes its operation; a number pushes its value; a ")" means the innermost open call is complete, so pop its two values and its operation, compute, and push the result. Commas just separate. The value left at the end is the answer.',
    watch: ['i', 'c', 'j', 'a', 'b', 'op', 'ops', 'vals'],
    listing: `function solve({ expression }) {
  const ops = [];
  const vals = [];
  let i = 0;
  while (i < expression.length) {
    const c = expression[i];
    if (c >= 'a' && c <= 'z') {
      ops.push(expression.slice(i, i + 3));
      i += 4;
    } else if (c === ',') {
      i++;
    } else if (c === ')') {
      const b = vals.pop();
      const a = vals.pop();
      const op = ops.pop();
      vals.push(op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : Math.trunc(a / b));
      i++;
    } else {
      let j = i + 1;
      while (j < expression.length && expression[j] >= '0' && expression[j] <= '9') {
        j++;
      }
      vals.push(Number(expression.slice(i, j)));
      i = j;
    }
  }
  return vals[0];
}`,
    notes: [
      header,
      N(2, 'Creates ops, the stack of calls still open.', 'Calls close in the reverse order they open, which is exactly a stack.', 'A plain array used with push and pop.', 'Recursion keeps the same stack implicitly in its call frames.', 'Evaluating nested structures without recursion.'),
      N(3, 'Creates vals, the stack of computed values.', 'Arguments wait here until their call closes.', 'A plain array; the top two values belong to the innermost call when it closes.', 'Storing values inside the ops entries also works but is messier.', 'The operand stack of an evaluator.'),
      N(4, 'Starts the reading position i at 0.', 'The text is read once, left to right.', 'i moves by one character, a whole name, or a whole number.', 'A for loop cannot jump by different amounts as cleanly.', 'A hand-written tokenizer.'),
      N(5, 'Keeps reading while characters remain.', 'Every character belongs to exactly one token.', 'Stops when i reaches the end.', 'Splitting into tokens first is a separate pass.', 'The main loop of a single-pass scanner.'),
      N(6, 'Reads the current character, c.', 'Its kind decides which token starts here.', 'expression[i], one character.', 'Comparing character codes works the same.', 'Peeking at the next token.'),
      N(7, 'Checks whether a call name starts here.', 'Only names contain letters.', 'A letter between a and z.', 'A regex test would be slower and no clearer.', 'Classifying a token by its first character.'),
      N(8, 'Pushes the three-letter operation name.', 'The call stays open until its ")" arrives.', 'slice(i, i + 3) is add, sub, mul or div.', 'Pushing a function instead of a name saves the later comparison.', 'Opening a call on the stack.'),
      N(9, 'Skips the name and its "(".', 'The "(" carries no extra information; the push already marked the call.', 'i grows by 4 (three letters and the bracket).', 'Handling "(" as its own token costs another branch.', 'Consuming a fixed-length token.'),
      N(10, 'Checks for a comma.', 'A comma only separates the two arguments.', 'Compares c with ",".', 'Commas could be ignored in the else branch only with a number check first.', 'Skipping separators.'),
      N(11, 'Moves past the comma.', 'Nothing needs doing; the first argument is already on vals.', 'i grows by one character.', 'Nothing simpler.', 'Consuming a separator.'),
      N(12, 'Checks for a ")" that closes the innermost call.', 'Both its arguments are now on top of vals.', 'Compares c with ")".', 'Counting depth is unnecessary: the stack already knows.', 'Reducing when a group closes.'),
      N(13, 'Pops the right-hand argument, b.', 'It was pushed last, so it is on top.', 'vals.pop() removes and returns the top value.', 'Popping a first would swap the operands.', 'Reading operands from a stack.'),
      N(14, 'Pops the left-hand argument, a.', 'It was pushed before b.', 'The next value down.', 'Order matters for sub and div.', 'Reading operands from a stack.'),
      N(15, 'Pops the operation of the innermost call, op.', 'The most recent open call is the one this ")" closes.', 'ops.pop() returns its name.', 'Peeking and popping separately takes two lines.', 'Closing the most recent open call.'),
      N(16, 'Computes the call and pushes its value.', 'The finished call now acts as a single value for its parent.', 'A chain of conditional expressions picks the operation; div uses Math.trunc.', 'An object of functions keyed by name is a tidy alternative.', 'Reducing a closed call to a value.'),
      N(17, 'Moves past the ")".', 'The call is fully handled.', 'i grows by one character.', 'Nothing simpler.', 'Consuming a closing bracket.'),
      N(19, 'Starts j just after the first character of a number.', 'A number starts with a digit or a minus sign and continues with digits.', 'j will stop at the first non-digit.', 'A regex from position i reads the number in one call.', 'Reading a multi-character number.'),
      N(20, 'Extends j over the following digits.', 'Numbers can have several digits.', 'Stops at the end of the text or at a non-digit.', 'parseInt on the rest of the text stops at a non-digit too but hides how far it read.', 'Scanning a run of digits.'),
      N(21, 'Moves j one digit further.', 'expression[j] is still part of the number.', 'j grows by one character.', 'Nothing simpler.', 'Scanning a run of digits.'),
      N(23, 'Pushes the number\'s value.', 'It is an argument (or the whole expression).', 'Number on slice(i, j) handles a leading minus.', 'Building the value digit by digit also works.', 'Pushing an operand.'),
      N(24, 'Moves i to the end of the number.', 'The whole number has been read.', 'i = j, the first character after the number.', 'i++ would re-read digits as new numbers.', 'Consuming a variable-length token.'),
      N(27, 'Returns the single value left on the stack.', 'Every call has been reduced, leaving the value of the whole expression.', 'vals[0] is the only value.', 'vals.pop() gives the same value.', 'Reading the result of a stack evaluator.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Each character is read once and each call is pushed and popped once; the stacks hold at most the nesting depth plus pending values.' },
  },
  teaching: {
    statement: 'An expression is either a whole number (possibly negative) or a call op(x,y), where op is add, sub, mul or div and x and y are expressions themselves, so calls can be nested. add, sub and mul mean +, - and ×; div means division, and every division in the input is exact. The text has no spaces and is always well formed. Return the value of the expression.',
    inputFormat: 'expression: a string of digits, "-", ",", "(", ")" and the names add, sub, mul, div.',
    outputFormat: 'One whole number: the value of the expression.',
    intuition: 'A call can only be computed once both of its arguments are known, and calls finish in the reverse order they start. That is a stack: push names and numbers as they appear, and at each ")" collapse the top call into a number.',
    bruteForce: 'Repeatedly find the innermost call (the one at the last "("), compute it, and rewrite the text with its value: O(L²) because each rewrite copies the text.',
    optimal: 'Single scan with an operation stack and a value stack; at ")" pop two values and one operation and push the result. O(L) time and space. A recursive-descent parser is the same idea with the call stack doing the work.',
    edgeCases: ['The expression is just a number such as -42 → return it.', 'Negative numbers inside calls: the "-" belongs to the number, not to sub.', 'Deep nesting on one side, such as add(add(add(1,2),3),4).', 'sub and div are not symmetric: the first argument comes first.'],
    mistakes: ['Popping the two operands in the wrong order, which breaks sub and div.', 'Treating the minus sign of a negative number as an operator.', 'Reading only one digit of a multi-digit number.'],
    hints: ['When you reach a ")", which call just ended, and where are its two arguments?', 'What data structure gives back the most recent unfinished item first?'],
    interview: 'Confirm the grammar (names, negative numbers, exact division, 64-bit range). Offer recursive descent or the two-stack scan; mention that recursion depth can matter for 100,000-character inputs, which is one reason to prefer the explicit stack.',
  },
  examples: [
    { name: 'All four operations', raw: { expression: 'add(div(100,25),mul(div(9,3),-2))' }, why: 'Uses add, mul and both div calls, with a negative and multi-digit numbers: 4 + 3 × (-2) = -2.' },
    { name: 'Subtraction of two calls', raw: { expression: 'sub(mul(6,7),add(10,-3))' }, why: '42 - 7 = 35; checks the operand order of sub.' },
    { name: 'Just a number', raw: { expression: '-42' }, why: 'No call at all: the answer is the number itself.' },
    { name: 'Negative division', raw: { expression: 'div(mul(-12,5),sub(7,10))' }, why: '-60 divided by -3 is 20; both operands of div are calls.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 60; tries++) {
      const s = randExpr(rand, randInt(rand, 0, 3));
      if (s.length <= MAX && evaluate(s).ok) return { expression: s };
    }
    return { expression: 'mul(add(3,4),sub(10,12))' };
  },
});
