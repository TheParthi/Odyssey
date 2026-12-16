import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly tokens: string[];
}

const header = solveNote(
  'returns the whole-number value of an expression written in postfix order (operands first, then the operator)',
  'tokens',
  'A plain function is enough; the list of tokens is the whole input.',
  'Calculators, bytecode interpreters and any machine that evaluates expressions with a stack.',
);

const MAX = 15;
const OPS = ['+', '-', '*', '/'];
const LIMIT = 2147483647;

type Val = { readonly ok: true; readonly v: number; readonly p: number } | { readonly ok: false; readonly e: string };

/** Independent check: reads the expression from its last token backwards, recursively (no stack array). */
function fromEnd(t: ReadonlyArray<string>, p: number): Val {
  if (p < 0) return { ok: false, e: 'An operator is missing one of its two numbers.' };
  const tok = t[p] ?? '';
  if (!OPS.includes(tok)) return { ok: true, v: Number(tok), p: p - 1 };
  const right = fromEnd(t, p - 1);
  if (!right.ok) return right;
  const left = fromEnd(t, right.p);
  if (!left.ok) return left;
  let v: number;
  if (tok === '+') v = left.v + right.v;
  else if (tok === '-') v = left.v - right.v;
  else if (tok === '*') v = left.v * right.v;
  else {
    if (right.v === 0) return { ok: false, e: `A "/" divides ${S(left.v)} by zero.` };
    v = Math.trunc(left.v / right.v);
  }
  if (Math.abs(v) > LIMIT) return { ok: false, e: 'An intermediate value does not fit in a 32-bit integer.' };
  return { ok: true, v: v === 0 ? 0 : v, p: left.p };
}

function evaluate(t: ReadonlyArray<string>): Val {
  const r = fromEnd(t, t.length - 1);
  if (!r.ok) return r;
  if (r.p !== -1) return { ok: false, e: `Tokens 0..${S(r.p)} are left over: there are more numbers than the operators can combine.` };
  return r;
}

/** One row of token cells; `hot` cells are being used now. */
function tokenViz(rows: ReadonlyArray<{ label: string; cells: ReadonlyArray<string>; hot: ReadonlyArray<number>; done: ReadonlyArray<number> }>): Viz {
  const width = Math.max(1, ...rows.map((r) => r.cells.length));
  return {
    kind: 'grid',
    rowLabels: rows.map((r) => r.label),
    colLabels: Array.from({ length: width }, (_, j) => S(j)),
    cells: rows.map((r) => Array.from({ length: width }, (_, j) => r.cells[j] ?? '')),
    tones: rows.map((r) => Array.from({ length: width }, (_, j) => (j >= r.cells.length ? ('plain' as const) : r.hot.includes(j) ? ('on' as const) : r.done.includes(j) ? ('done' as const) : ('plain' as const)))),
    current: null,
    deps: [],
    depsLabel: 'tokens, by position',
  };
}

function randExpr(rand: () => number, ops: number): string[] {
  if (ops === 0) return [S(rand() < 0.8 ? randInt(rand, -9, 20) : randInt(rand, -200, 200))];
  const leftOps = randInt(rand, 0, ops - 1);
  const op = OPS[randInt(rand, 0, 3)] ?? '+';
  return [...randExpr(rand, leftOps), ...randExpr(rand, ops - 1 - leftOps), op];
}

export const evaluateReversePolishNotation = problem<In, number>({
  id: 'evaluate-reverse-polish-notation',
  title: 'Evaluate Reverse Polish Notation',
  source: xCredit('x013', 'Evaluate Reverse Polish Notation', [
    page('TakeUForward article: "Evaluate Reverse Polish Notation"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/evaluate-reverse-polish-notation'),
    doocs(150, 'Evaluate Reverse Polish Notation'),
    leetcode('evaluate-reverse-polish-notation', 150, 'Evaluate Reverse Polish Notation'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['x013'],
  fields: [{ name: 'tokens', label: 'Tokens', hint: `Numbers from -200 to 200 and the operators + - * /, separated by spaces or commas, in postfix order. 1 to ${S(MAX)} tokens.` }],
  limits: `1–${S(MAX)} tokens forming one valid postfix expression; numbers from -200 to 200; no division by zero; every intermediate value fits in 32 bits. (The original allows up to 10,000 tokens.)`,
  parse(raw): Parsed<In> {
    const text = (raw['tokens'] ?? '').trim();
    if (text.length === 0) return err('tokens', 'Enter the tokens, for example: 7 2 - 3 *');
    const t = text.split(/[\s,]+/);
    if (t.length > MAX) return err('tokens', `${S(t.length)} tokens is over the limit of ${S(MAX)}.`);
    for (const tok of t) {
      if (OPS.includes(tok)) continue;
      if (!/^-?\d{1,3}$/.test(tok)) return err('tokens', `"${tok}" is neither a number nor one of + - * /.`);
      const v = Number(tok);
      if (v < -200 || v > 200) return err('tokens', `${tok} is outside -200..200.`);
    }
    const r = evaluate(t);
    if (!r.ok) return err('tokens', r.e);
    return { ok: true, input: { tokens: t.map((x) => (OPS.includes(x) ? x : S(Number(x)))) } };
  },
  oracle({ tokens }) {
    const r = evaluate(tokens);
    return r.ok ? r.v : Number.NaN;
  },
  format: (o) => S(o === 0 ? 0 : o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const stack = Array.isArray(v['stack']) ? (v['stack'] as number[]).map(S) : [];
    return tokenViz([
      { label: 'tokens', cells: input.tokens, hot: i === null ? [] : [i], done: i === null ? [] : Array.from({ length: i }, (_, k) => k) },
      { label: 'stack', cells: stack, hot: stack.length > 0 ? [stack.length - 1] : [], done: [] },
    ]);
  },
  brute: {
    name: 'Collapse the first operator again and again',
    idea: 'The first operator in the list always has two plain numbers right before it. Compute it, replace the three tokens by the result, and start the scan again from the left. Each round removes one operator but rescans the list, so the work is about n²/2.',
    watch: ['t', 'k', 'a', 'b', 'v'],
    pic(v, input) {
      const t = Array.isArray(v['t']) ? (v['t'] as string[]) : input.tokens;
      const k = typeof v['k'] === 'number' ? v['k'] : null;
      return tokenViz([{ label: 'tokens now', cells: t, hot: k === null ? [] : [k - 2, k - 1, k].filter((x) => x >= 0), done: [] }]);
    },
    listing: `function solve({ tokens }) {
  const t = tokens.slice();
  let k = 0;
  let a = 0;
  let b = 0;
  let v = 0;
  while (t.length > 1) {
    k = 0;
    while (t[k] !== '+' && t[k] !== '-' && t[k] !== '*' && t[k] !== '/') {
      k++;
    }
    a = Number(t[k - 2]);
    b = Number(t[k - 1]);
    if (t[k] === '+') {
      v = a + b;
    } else if (t[k] === '-') {
      v = a - b;
    } else if (t[k] === '*') {
      v = a * b;
    } else {
      v = Math.trunc(a / b);
    }
    t.splice(k - 2, 3, String(v));
  }
  return Number(t[0]);
}`,
    notes: [
      header,
      N(2, 'Copies the tokens into t, the list being collapsed.', 'Each round shortens the list, and the caller\'s tokens must stay intact.', 'slice makes a shallow copy of the array.', 'Collapsing the input itself would change the caller\'s data.', 'Evaluation by repeated rewriting of a working copy.'),
      N(3, 'Declares k, the position of the operator to collapse.', 'Declaring it once keeps it visible in every step of the trace.', 'It is reset to 0 at the start of every round.', 'Declaring it inside the loop body would work just as well.', 'Keeping scan indices in one place.'),
      N(4, 'Declares a, the left number of the current operator.', 'The operator\'s first operand is read into it each round.', 'Starts at 0 and is overwritten before every use.', 'Reading t[k - 2] inline would repeat the conversion in every branch.', 'Naming the operands before combining them.'),
      N(5, 'Declares b, the right number of the current operator.', 'The operator\'s second operand is read into it each round.', 'Starts at 0 and is overwritten before every use.', 'Reading t[k - 1] inline would repeat the conversion in every branch.', 'Naming the operands before combining them.'),
      N(6, 'Declares v, the result of the current operator.', 'The result replaces the three tokens it came from.', 'Starts at 0 and is set in exactly one branch per round.', 'Returning from each branch would need the splice repeated four times.', 'Holding a computed value before writing it back.'),
      N(7, 'Repeats while more than one token is left.', 'A single token left is the value of the whole expression.', 'Each round replaces three tokens by one, so the list shrinks by two.', 'Counting the operators first and looping that many times also works.', 'Reducing until only the answer remains.'),
      N(8, 'Starts the scan for an operator at the left end.', 'The list changed in the last round, so the scan starts over.', 'Sets k back to 0.', 'Restarting at k - 2 would be faster; restarting at 0 is the simple version.', 'Rescanning after every rewrite.'),
      N(9, 'Moves right while the token at k is a number.', 'The first operator found has two plain numbers directly before it.', 'Compares t[k] with each of the four operator symbols.', 'Checking only the first character would mistake a negative number such as -5 for the minus operator.', 'Scanning for the first token of a kind.'),
      N(10, 'Steps k to the next token.', 'The token at k was a number, so the operator is further right.', 'k grows by one, to the next token.', 'Remembering where the last scan stopped would avoid rescanning.', 'Advancing a scan index.'),
      N(12, 'Reads the left operand, a, two places before the operator.', 'In postfix order the operator follows its two operands.', 'Number converts the text token, including a leading minus.', 'parseInt would also work; Number rejects trailing junk.', 'Turning tokens into values.'),
      N(13, 'Reads the right operand, b, just before the operator.', 'The order matters for minus and divide.', 'Number converts the text token.', 'Swapping a and b would compute b - a and b / a, which is wrong.', 'Turning tokens into values.'),
      N(14, 'Checks whether the operator is a plus.', 'Each symbol needs its own arithmetic.', 'Compares the token with "+".', 'A lookup table of functions avoids the chain of ifs.', 'Dispatching on an operator symbol.'),
      N(15, 'Adds the two operands.', 'The operator is "+", so the value is a + b.', 'Plain addition of two numbers.', 'Nothing simpler expresses a sum.', 'Applying a binary operator.'),
      N(16, 'Takes this branch when the operator is a minus.', 'Subtraction is not symmetric, so a comes first.', 'Compares the token with "-".', 'A lookup table of functions avoids the chain of ifs.', 'Dispatching on an operator symbol.'),
      N(17, 'Subtracts b from a.', 'The left operand minus the right operand.', 'Plain subtraction.', 'b - a would reverse the meaning.', 'Applying a binary operator.'),
      N(18, 'Takes this branch when the operator is a times sign.', 'Multiplication needs its own arithmetic.', 'Compares the token with "*".', 'A lookup table of functions avoids the chain of ifs.', 'Dispatching on an operator symbol.'),
      N(19, 'Multiplies the two operands.', 'The operator is "*", so the value is a × b.', 'Plain multiplication.', 'Nothing simpler expresses a product.', 'Applying a binary operator.'),
      N(21, 'Divides a by b, dropping any fraction toward zero.', 'The only symbol left is "/", and the rules ask for whole-number division toward zero.', 'Math.trunc cuts off the fraction, so -7 / 2 gives -3.', 'Math.floor would give -4 for negatives, which is the wrong rounding.', 'Integer division with truncation.'),
      N(23, 'Replaces the two operands and the operator by the result.', 'The three tokens now stand for one value.', 'splice removes three items at k - 2 and inserts the result as text.', 'Building a fresh array each round would copy just as much.', 'Rewriting a list in place.'),
      N(25, 'Returns the one remaining token as a number.', 'Every operator has been collapsed, so it is the value of the whole expression.', 'Number converts the last text token.', 'Keeping numbers in the list instead of text would skip this conversion.', 'Reading the final value after a reduction.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'There are up to n/2 rounds and each rescans and splices a list of up to n tokens; the working copy takes O(n) memory.' },
  },
  optimal: {
    name: 'One pass with a stack of numbers',
    idea: 'Read the tokens left to right. Push each number on a stack. An operator pops the two most recent numbers (right operand first), combines them, and pushes the result. After the last token, the stack holds exactly the answer.',
    watch: ['i', 'tok', 'stack', 'a', 'b'],
    listing: `function solve({ tokens }) {
  const stack = [];
  let a = 0;
  let b = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === '+' || tok === '-' || tok === '*' || tok === '/') {
      b = stack.pop();
      a = stack.pop();
      if (tok === '+') {
        stack.push(a + b);
      } else if (tok === '-') {
        stack.push(a - b);
      } else if (tok === '*') {
        stack.push(a * b);
      } else {
        stack.push(Math.trunc(a / b));
      }
    } else {
      stack.push(Number(tok));
    }
  }
  return stack[0];
}`,
    notes: [
      header,
      N(2, 'Creates an empty stack of numbers.', 'Numbers wait on the stack until an operator needs them.', 'A plain array used only with push and pop.', 'A fixed-size array with a top index would avoid resizing.', 'Any postfix evaluation.'),
      N(3, 'Declares a, the left operand of the current operator.', 'Declaring it once keeps it visible in every step of the trace.', 'Overwritten each time an operator pops its operands.', 'Declaring it inside the operator branch would also work.', 'Naming the operands before combining them.'),
      N(4, 'Declares b, the right operand of the current operator.', 'Declaring it once keeps it visible in every step of the trace.', 'Overwritten each time an operator pops its operands.', 'Declaring it inside the operator branch would also work.', 'Naming the operands before combining them.'),
      N(5, 'Walks through the tokens left to right, i.', 'Postfix order is exactly the order a stack machine needs.', 'i runs over every index once.', 'for (const tok of tokens) reads the same tokens without the index.', 'A single left-to-right pass.'),
      N(6, 'Reads the token at position i, tok.', 'The token decides whether to push or to combine.', 'Array lookup by index.', 'Using tokens[i] everywhere would make the conditions longer.', 'Reading the next input symbol.'),
      N(7, 'Checks whether the token is an operator.', 'Operators combine numbers; everything else is a number to store.', 'Compares tok with each of the four symbols.', 'Testing tok.length === 1 fails on single-digit numbers like "7".', 'Classifying a token.'),
      N(8, 'Pops the right operand, b.', 'The most recent number is the operator\'s second operand.', 'pop removes and returns the top of the stack.', 'Popping into a first would swap the operands of minus and divide.', 'Taking operands off a stack in reverse order.'),
      N(9, 'Pops the left operand, a.', 'The number below it is the operator\'s first operand.', 'pop removes and returns the new top of the stack.', 'Peeking without popping would leave stale numbers behind.', 'Taking operands off a stack in reverse order.'),
      N(10, 'Checks whether the operator is a plus.', 'Each symbol needs its own arithmetic.', 'Compares tok with "+".', 'A map from symbol to function would replace the chain.', 'Dispatching on an operator symbol.'),
      N(11, 'Pushes the sum a + b.', 'The sum replaces the two numbers it was made from.', 'push adds the result on top of the stack.', 'Nothing simpler expresses a sum.', 'Applying an operator and storing the result.'),
      N(12, 'Takes this branch when the operator is a minus.', 'Subtraction is not symmetric, so a comes first.', 'Compares tok with "-".', 'A map from symbol to function would replace the chain.', 'Dispatching on an operator symbol.'),
      N(13, 'Pushes the difference a - b.', 'The left operand minus the right operand.', 'push adds the result on top of the stack.', 'b - a would reverse the meaning.', 'Applying an operator and storing the result.'),
      N(14, 'Takes this branch when the operator is a times sign.', 'Multiplication needs its own arithmetic.', 'Compares tok with "*".', 'A map from symbol to function would replace the chain.', 'Dispatching on an operator symbol.'),
      N(15, 'Pushes the product a × b.', 'The product replaces the two numbers it was made from.', 'push adds the result on top of the stack.', 'Nothing simpler expresses a product.', 'Applying an operator and storing the result.'),
      N(17, 'Pushes a / b with the fraction dropped toward zero.', 'The only symbol left is "/", and the rules ask for truncating division.', 'Math.trunc cuts off the fraction, so -7 / 2 gives -3.', 'Math.floor would give -4 for negatives, which is the wrong rounding.', 'Integer division with truncation.'),
      N(20, 'Pushes the number the token stands for.', 'It waits on the stack until an operator uses it.', 'Number converts the text, including a leading minus.', 'parseInt would also work; Number rejects trailing junk.', 'Storing operands in postfix evaluation.'),
      N(23, 'Returns the one number left on the stack.', 'A valid expression leaves exactly its own value there.', 'stack[0] is the bottom, and only, item.', 'stack.pop() would return the same value.', 'Reading the result of a stack machine.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each token is read once and causes at most two pops and one push; the stack can hold about n/2 numbers at once.' },
  },
  teaching: {
    statement: 'An arithmetic expression is written in postfix order (Reverse Polish Notation): each operator comes right after its two operands, so no brackets are needed. The tokens are whole numbers and the operators +, -, * and /. Division keeps only the whole part, rounding toward zero. The expression is always valid and never divides by zero. Return its value.',
    inputFormat: 'tokens: a list of tokens, each a whole number or one of + - * /, forming one valid postfix expression.',
    outputFormat: 'One whole number: the value of the expression.',
    intuition: 'In postfix order, whenever an operator appears, its two operands are the two most recent values not yet used. "Most recent, not yet used" is exactly what a stack gives you.',
    bruteForce: 'Find the first operator, combine the two numbers before it, replace the three tokens by the result, and repeat: O(n^2) time because every round rescans and shifts the list.',
    optimal: 'One pass with a stack: push numbers, and for an operator pop two, combine, push the result. O(n) time, O(n) memory.',
    edgeCases: ['A single number is already the answer.', 'Division of a negative number rounds toward zero: -7 / 2 is -3, not -4.', 'Negative numbers like "-5" are numbers, not operators.', 'A division whose result is below 1 in size gives 0.'],
    mistakes: ['Popping the operands in the wrong order, which breaks minus and divide.', 'Using Math.floor for division, which rounds negatives the wrong way.', 'Treating "-5" as the minus operator because it starts with "-".'],
    hints: ['When you meet an operator, which two values does it apply to?', 'What data structure hands back the most recently stored value first?'],
    interview: 'Ask how division should round and whether the input is guaranteed valid. The stack solution is expected; mention that the same idea runs real stack-based virtual machines.',
  },
  examples: [
    { name: 'Minus, then times', raw: { tokens: '7 2 - 3 *' }, why: '(7 - 2) × 3 = 15; minus is applied in the right order.' },
    { name: 'Nested plus inside times', raw: { tokens: '8 3 4 + *' }, why: 'The plus is collapsed before the times: 8 × (3 + 4) = 56.' },
    { name: 'Negative division', raw: { tokens: '-7 2 /' }, why: '-7 / 2 = -3.5, and rounding toward zero gives -3.' },
    { name: 'One number', raw: { tokens: '42' }, why: 'The smallest input: a single token is already the value.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 20; tries++) {
      const t = randExpr(rand, randInt(rand, 0, rand() < 0.3 ? 1 : 7));
      if (evaluate(t).ok) return { tokens: t.join(' ') };
    }
    return { tokens: '7' };
  },
});
