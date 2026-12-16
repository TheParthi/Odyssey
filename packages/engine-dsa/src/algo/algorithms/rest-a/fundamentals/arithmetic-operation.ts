import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
  readonly op: string;
}

const OPS = ['+', '-', '*', '/', '%'] as const;

const header = solveNote(
  'returns a op b for one of the five operators + - * / %, with / and % working on whole numbers',
  'a, b and op',
  'A plain function is enough: one decision on the operator, then one calculation.',
  'Tiny calculators and interpreters that pick an action from a symbol.',
);

/** The sum written out, with the operator being tested lit up. */
function sumPic(input: In, tested: string | null, result: unknown): Viz {
  const shown = typeof result === 'number' ? S(result) : '?';
  return gridViz([[S(input.a), input.op, S(input.b), '=', shown]], {
    rowLabels: ['sum'],
    colLabels: ['a', 'op', 'b', '', 'result'],
    tones: [[0, 1, 2, 3, 4].map((c) => (c === 1 && tested !== null ? (tested === input.op ? ('done' as const) : ('on' as const)) : c === 4 && typeof result === 'number' ? ('done' as const) : ('plain' as const)))],
    depsLabel: tested === null ? 'the operands' : `testing op === '${tested}'`,
  });
}

export const arithmeticOperation = problem<In, number>({
  id: 'arithmetic-operation',
  title: 'Arithmetic Operation',
  source: restCredit(1297, 'Arithmetic Operation', [tufPage('arithmetic-operation', 'Arithmetic Operation')]),
  family: 'math',
  catalogueIds: ['t1297'],
  fields: [
    { name: 'a', label: 'a', hint: 'A whole number from -100 to 100.' },
    { name: 'b', label: 'b', hint: 'A whole number from -100 to 100 (not 0 when op is / or %).' },
    { name: 'op', label: 'Operator', hint: 'One of + - * / %' },
  ],
  limits: 'a and b from -100 to 100, op one of + - * / %, as in the original. b = 0 is refused for / and %, which the original leaves undefined.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -100, 100);
    if (!b.ok) return b;
    const op = (raw['op'] ?? '').trim();
    if (!(OPS as ReadonlyArray<string>).includes(op)) return err('op', op === '' ? 'Enter an operator: one of + - * / %.' : `"${op}" is not one of + - * / %.`);
    if ((op === '/' || op === '%') && b.input === 0) return err('b', `b cannot be 0 when op is ${op}: dividing by zero has no answer.`);
    return { ok: true, input: { a: a.input, b: b.input, op } };
  },
  oracle({ a, b, op }) {
    const q = Math.sign(a) * Math.sign(b) * Math.floor(Math.abs(a) / Math.abs(b || 1));
    const table: Record<string, number> = { '+': a - -b, '-': a + -b, '*': [...Array(Math.abs(b)).keys()].reduce((s): number => s + a, 0) * Math.sign(b), '/': q, '%': a - b * q };
    return (table[op] ?? 0) + 0;
  },
  format: (o) => S(o + 0),
  pic(_v, input, line) {
    const tested = line === 2 ? '+' : line === 4 ? '-' : line === 6 ? '*' : line === 8 ? '/' : line === 11 ? '%' : null;
    return sumPic(input, tested, null);
  },
  brute: {
    name: 'One separate check per operator',
    idea: 'Write an independent if for each of the five operators and let the matching one store its result. It is easy to read, but all five comparisons run every time, even after the answer is known.',
    watch: ['result'],
    pic(v, input, line) {
      const tested = line === 3 ? '+' : line === 6 ? '-' : line === 9 ? '*' : line === 12 ? '/' : line === 15 ? '%' : null;
      return sumPic(input, tested, line === 18 ? v['result'] : null);
    },
    listing: `function solve({ a, b, op }) {
  let result = 0;
  if (op === '+') {
    result = a + b;
  }
  if (op === '-') {
    result = a - b;
  }
  if (op === '*') {
    result = a * b;
  }
  if (op === '/') {
    result = Math.trunc(a / b);
  }
  if (op === '%') {
    result = a % b;
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts result at 0.', 'Exactly one of the five checks below will overwrite it.', 'let allows the assignment in the matching branch.', 'Returning straight from each branch avoids the variable.', 'Collecting an answer that later checks decide.'),
      N(3, 'Checks whether the operator is +.', 'Each operator needs its own calculation.', 'Compares the op text with the symbol using ===.', 'A lookup table of functions would replace these checks.', 'Dispatching on a symbol.'),
      N(4, 'Stores the sum a + b.', 'The operator asked for addition.', 'Plain addition; the limits keep it small.', 'No special care is needed for negative operands.', 'Carrying out the chosen operation.'),
      N(6, 'Checks whether the operator is -.', 'Subtraction has its own calculation.', 'Runs even if + already matched, because these are separate ifs.', 'An else if would skip it once a match is found.', 'Dispatching on a symbol.'),
      N(7, 'Stores the difference a - b.', 'The operator asked for subtraction.', 'Plain subtraction; order matters (a first).', 'b - a would be the wrong direction.', 'Carrying out the chosen operation.'),
      N(9, 'Checks whether the operator is *.', 'Multiplication has its own calculation.', 'One more independent comparison.', 'A switch statement is another common way to write this.', 'Dispatching on a symbol.'),
      N(10, 'Stores the product a × b.', 'The operator asked for multiplication.', 'Plain multiplication; at most 100 × 100 here.', 'Repeated addition gives the same result much more slowly.', 'Carrying out the chosen operation.'),
      N(12, 'Checks whether the operator is /.', 'Whole-number division needs its own rule.', 'Another independent comparison.', 'Checking / before % or after makes no difference here.', 'Dispatching on a symbol.'),
      N(13, 'Stores a / b rounded toward zero.', 'The answer is a whole number, like int division in C++ or Java: -7 / 2 gives -3.', 'Math.trunc drops the fractional part of the exact quotient.', 'Math.floor would give -4 for -7 / 2, which is a different rule.', 'Integer division in a language without an integer type.'),
      N(15, 'Checks whether the operator is %.', 'The remainder has its own calculation.', 'The last independent comparison.', 'A final else could catch it, since the input allows only five symbols.', 'Dispatching on a symbol.'),
      N(16, 'Stores the remainder of a divided by b.', 'JavaScript\'s % keeps the sign of a, like C++ and Java: -7 % 3 is -1.', 'The remainder pairs with the truncated quotient: a = b × q + remainder.', 'Python\'s % follows the sign of b instead, giving 2.', 'Remainders with negative operands.'),
      N(18, 'Returns the stored result.', 'All five checks have run and exactly one set it.', 'result holds the answer for the given operator.', 'Returning early from the matching branch is shorter.', 'Handing back a result after a series of checks.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Five fixed comparisons and one calculation, whatever the inputs are.' },
  },
  optimal: {
    name: 'An else-if chain that stops at the match',
    idea: 'Test the operators in an if / else if chain and return as soon as one matches; the last branch needs no test because only % is left. At most four comparisons run, and no variable is needed.',
    watch: [],
    listing: `function solve({ a, b, op }) {
  if (op === '+') {
    return a + b;
  } else if (op === '-') {
    return a - b;
  } else if (op === '*') {
    return a * b;
  } else if (op === '/') {
    return Math.trunc(a / b);
  } else {
    return a % b;
  }
}`,
    notes: [
      header,
      N(2, 'Checks whether the operator is +.', 'The first rung of the chain; a match ends the function.', 'Compares the op text with the symbol using ===.', 'Any order of the rungs works, since each tests one symbol.', 'The first rung of an else-if ladder.'),
      N(3, 'Returns the sum a + b.', 'Addition was asked for.', 'The return ends the function at once.', 'Storing it in a variable first adds nothing.', 'Leaving as soon as the answer is known.'),
      N(4, 'Taken when the operator is -.', 'Reaching this rung means it was not +.', 'Tested only when the earlier condition was false.', 'A separate if would be tested even after a match.', 'A middle rung of an else-if ladder.'),
      N(5, 'Returns the difference a - b.', 'Subtraction was asked for.', 'a comes first: the order of operands matters.', 'Swapping them would change the sign of the answer.', 'Leaving as soon as the answer is known.'),
      N(6, 'Taken when the operator is *.', 'Neither + nor - matched.', 'Tested only after the two rungs above failed.', 'A switch with cases reads much the same.', 'A middle rung of an else-if ladder.'),
      N(7, 'Returns the product a × b.', 'Multiplication was asked for.', 'One multiplication; the limits keep it within ±10,000.', 'No overflow care is needed at these sizes.', 'Leaving as soon as the answer is known.'),
      N(8, 'Taken when the operator is /.', 'Whole-number division is asked for.', 'Tested only after +, - and * failed.', 'Testing / last would make it the catch-all branch.', 'A middle rung of an else-if ladder.'),
      N(9, 'Returns a / b rounded toward zero.', 'Integer division in C++ and Java truncates: -7 / 2 is -3.', 'Math.trunc cuts off the fraction of the exact quotient.', 'Math.floor would round -3.5 down to -4 instead.', 'Integer division in JavaScript.'),
      N(11, 'Returns the remainder a % b.', 'Every other operator has been ruled out, so it must be %.', 'JavaScript\'s % keeps the sign of a, matching the truncating division above.', 'An explicit else if (op === \'%\') would repeat what is already known.', 'The default branch at the end of a ladder.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most four comparisons and one calculation; nothing is stored.' },
  },
  teaching: {
    statement: 'Given two whole numbers a and b and an operator symbol (one of + - * / %), return the whole number a op b. Division rounds toward zero, as in C++ or Java (-7 / 2 is -3), and % gives the remainder that goes with that division, keeping the sign of a (-7 % 3 is -1).',
    inputFormat: 'a and b: whole numbers from -100 to 100. op: one character, + - * / or %.',
    outputFormat: 'One whole number: the result of a op b.',
    intuition: 'The symbol only chooses which calculation to do. Compare it against each symbol in turn and do the matching calculation.',
    bruteForce: 'Five independent if statements, each checking one symbol and storing the result: always five comparisons.',
    optimal: 'An if / else if chain that returns at the first match, with % as the final else: at most four comparisons.',
    edgeCases: ['Negative operands: -7 / 2 is -3 (toward zero), not -4.', 'Remainder with a negative a: -7 % 3 is -1; with a negative b: 7 % -3 is 1.', 'b = 0 with / or % has no answer; this version refuses that input.', 'a = 0 gives 0 for *, / and %.'],
    mistakes: ['Using Math.floor for division, which rounds -3.5 to -4 instead of -3.', 'Returning a / b unrounded in JavaScript, which gives 3.5 instead of 3.', 'Swapping a and b for - / or %.'],
    hints: ['Which part of the input decides what calculation happens?', 'In JavaScript, how do you turn 3.5 or -3.5 into the whole number C++ would give?'],
    interview: 'Ask how division should round for negatives and what to do when b is 0; state your choices. A switch or a map from symbol to function is the scalable version when more operators are added.',
  },
  examples: [
    { name: 'Subtraction', raw: { a: '12', b: '5', op: '-' }, why: 'Two checks fail before - matches: 12 - 5 = 7.' },
    { name: 'Addition with a negative', raw: { a: '-8', b: '3', op: '+' }, why: 'The very first check matches: -8 + 3 = -5.' },
    { name: 'Multiplication', raw: { a: '6', b: '-4', op: '*' }, why: 'A negative operand gives a negative product: -24.' },
    { name: 'Division rounds toward zero', raw: { a: '-7', b: '2', op: '/' }, why: '-3.5 becomes -3, not -4.' },
    { name: 'Remainder keeps the sign of a', raw: { a: '-7', b: '3', op: '%' }, why: '-7 = 3 × (-2) + (-1), so the remainder is -1.' },
  ],
  generate(rand) {
    const op = OPS[randInt(rand, 0, OPS.length - 1)] ?? '+';
    const a = randInt(rand, -100, 100);
    let b = rand() < 0.3 ? randInt(rand, -5, 5) : randInt(rand, -100, 100);
    if ((op === '/' || op === '%') && b === 0) b = 1;
    return { a: S(a), b: S(b), op };
  },
});
