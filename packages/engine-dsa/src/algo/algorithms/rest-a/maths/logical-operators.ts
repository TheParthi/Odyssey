import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
  readonly op: string;
}

const header = solveNote(
  'returns 1 when "a op b" is true and 0 when it is false, treating 0 as false and any other number as true',
  'a, b and op',
  'A plain function is enough: the answer depends on three small values and nothing is stored.',
  'Reading conditions written in C-style code, where numbers stand in for true and false.',
);

const truth = (n: number): string => (n !== 0 ? 'true' : 'false');

/** The two operands, the operator and the result as a small table. */
function opPic(input: In, rows: ReadonlyArray<readonly [string, string]>, hot: number | null): Viz {
  const cells: string[][] = [
    ['a', S(input.a), truth(input.a)],
    ['b', S(input.b), truth(input.b)],
    ['op', input.op, input.op === '&&' ? 'both must be true' : 'one true is enough'],
    ...rows.map(([k, v]) => [k, v, '']),
  ];
  return gridViz(cells, {
    rowLabels: cells.map((_, k) => S(k)),
    colLabels: ['name', 'value', 'meaning'],
    tones: cells.map((_, k) => [0, 1, 2].map(() => (k === hot ? ('on' as const) : k >= 3 ? ('done' as const) : ('plain' as const)))),
    current: hot === null ? null : [hot, 1],
    depsLabel: 'operands, operator and the values worked out so far',
  });
}

export const logicalOperators = problem<In, number>({
  id: 'logical-operators',
  title: 'Logical Operators',
  source: restCredit(1306, 'Logical Operators', [
    page('TakeUForward practice page: "Logical Operator"', 'https://takeuforward.org/practice/dsa/logical-operator'),
    page('GeeksforGeeks practice: "Logical Operators"', 'https://www.geeksforgeeks.org/problems/logical-operators-1605596247--132814/1'),
  ]),
  family: 'math',
  catalogueIds: ['t1306'],
  fields: [
    { name: 'a', label: 'a', hint: 'A whole number from -100 to 100. 0 means false; anything else means true.' },
    { name: 'b', label: 'b', hint: 'A whole number from -100 to 100. 0 means false; anything else means true.' },
    { name: 'op', label: 'Operator', hint: 'Either && (and) or || (or).' },
  ],
  limits: 'a and b from -100 to 100; op is && or ||. These are the original limits.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -100, 100);
    if (!b.ok) return b;
    const op = (raw['op'] ?? '').trim();
    if (op !== '&&' && op !== '||') return err('op', op === '' ? 'Enter an operator: && or ||.' : `"${op}" is not an operator here; use && or ||.`);
    return { ok: true, input: { a: a.input, b: b.input, op } };
  },
  oracle({ a, b, op }) {
    const table: Record<string, number[]> = { '&&': [0, 0, 0, 1], '||': [0, 1, 1, 1] };
    const row = table[op] ?? [];
    return row[(a === 0 ? 0 : 2) + (b === 0 ? 0 : 1)] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input, line) {
    const rows: Array<readonly [string, string]> = [];
    if (typeof v['left'] === 'boolean') rows.push(['left', S(v['left'])]);
    return opPic(input, rows, line === 2 ? 0 : line === 4 || line === 6 ? 2 : null);
  },
  brute: {
    name: 'Turn each operand into 0/1, then follow the truth table',
    idea: 'First turn a and b into plain truth bits x and y (1 for any non-zero number), then read the answer the way a truth table is read: for && the result is 1 only when both bits are 1; for || it is 1 when at least one bit is 1.',
    watch: ['x', 'y', 'result'],
    pic(v, input, line) {
      const rows: Array<readonly [string, string]> = [];
      if (typeof v['x'] === 'number') rows.push(['x', S(v['x'])]);
      if (typeof v['y'] === 'number') rows.push(['y', S(v['y'])]);
      if (typeof v['result'] === 'number') rows.push(['result', S(v['result'])]);
      const hot = line <= 4 ? 0 : line <= 8 ? 1 : line === 10 || line === 11 ? 2 : line === 20 ? 3 + rows.length - 1 : null;
      return opPic(input, rows, hot);
    },
    listing: `function solve({ a, b, op }) {
  let x = 0;
  if (a !== 0) {
    x = 1;
  }
  let y = 0;
  if (b !== 0) {
    y = 1;
  }
  let result = 0;
  if (op === '&&') {
    if (x === 1 && y === 1) {
      result = 1;
    }
  } else {
    if (x === 1 || y === 1) {
      result = 1;
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the truth bit x for a at 0 (false).', 'The rule says 0 is false, so false is the safe default until a is checked.', 'A plain declaration with the number 0.', 'Writing x = a !== 0 ? 1 : 0 does it in one line but hides the rule.', 'Normalising a value to a 0/1 flag before using it.'),
      N(3, 'Checks whether a is any number other than 0.', 'Every non-zero number, negative ones too, counts as true.', 'A strict comparison with 0, so -5 counts as true.', 'Testing a > 0 would wrongly call negative numbers false.', 'Deciding the truth of a number in C-style code.'),
      N(4, 'Sets x to 1 because a is true.', 'From here on only the bit matters, not the size of a.', 'A plain assignment of 1.', 'Keeping a itself and testing it again later repeats work.', 'Recording a flag once its condition is known.'),
      N(6, 'Starts the truth bit y for b at 0 (false).', 'The same default as for a: false until b is checked.', 'A plain declaration with the number 0.', 'A shared helper for both operands would avoid repeating the pattern.', 'Normalising the second operand the same way.'),
      N(7, 'Checks whether b is any number other than 0.', 'b is true exactly when it is non-zero.', 'A strict comparison with 0.', 'Testing b > 0 would get negative numbers wrong.', 'Deciding the truth of a number in C-style code.'),
      N(8, 'Sets y to 1 because b is true.', 'The truth table only needs the bit for b.', 'A plain assignment of 1.', 'Storing a boolean true would work equally well.', 'Recording a flag once its condition is known.'),
      N(10, 'Starts the result at 0 (false).', 'Both rules below only ever switch the answer to 1, so 0 is the default.', 'A plain declaration with the number 0.', 'Returning from inside each branch would avoid the variable.', 'A default answer that branches may overwrite.'),
      N(11, 'Checks which operator was asked for.', 'AND and OR have different truth tables.', 'A string comparison with "&&"; anything else must be "||".', 'A lookup table keyed by the operator avoids the branch.', 'Dispatching on an operator symbol.'),
      N(12, 'For AND, checks that both bits are 1.', 'AND is true only when both sides are true.', 'Two comparisons joined with &&.', 'Multiplying the bits (x * y) gives the same 0/1 answer.', 'The AND row of a truth table.'),
      N(13, 'Records 1 because both operands are true.', 'This is the only AND case that is true.', 'Overwrites the default 0.', 'Returning 1 right here works too.', 'Switching a default answer when the rule holds.'),
      N(16, 'For OR, checks that at least one bit is 1.', 'OR is true when either side is true.', 'Two comparisons joined with ||.', 'Using Math.max(x, y) gives the same 0/1 answer.', 'The OR row of a truth table.'),
      N(17, 'Records 1 because at least one operand is true.', 'Every OR case except "both false" is true.', 'Overwrites the default 0.', 'Returning 1 right here works too.', 'Switching a default answer when the rule holds.'),
      N(20, 'Returns 1 for true or 0 for false.', 'The output format asks for the digit, not the word true.', 'result holds 0 unless a rule switched it.', 'Returning a boolean would print "true" instead of 1.', 'Converting a logical answer to the expected output.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A fixed handful of comparisons and three small variables, whatever the operands are.' },
  },
  optimal: {
    name: 'Short-circuit evaluation',
    idea: 'Work out whether a is true, then let the language short-circuit: for && a false left side already decides the answer, and for || a true left side does. b is only looked at when it can still change the result.',
    watch: ['left'],
    listing: `function solve({ a, b, op }) {
  const left = a !== 0;
  if (op === '&&') {
    return left && b !== 0 ? 1 : 0;
  }
  return left || b !== 0 ? 1 : 0;
}`,
    notes: [
      header,
      N(2, 'Works out whether a is true, as left.', 'Both operators start from the left operand, so it is computed once.', 'a !== 0 gives a real boolean, so -7 becomes true and 0 becomes false.', 'Using a itself in the test also works in JavaScript, but the result would be a number, not true/false.', 'Converting a C-style number into a boolean.'),
      N(3, 'Checks whether the operator is AND.', 'The two operators need different combining rules.', 'A string comparison with "&&".', 'A table of functions keyed by operator removes the branch.', 'Dispatching on an operator symbol.'),
      N(4, 'Returns 1 if both sides are true, else 0.', 'With &&, a false left already decides the answer, so b is checked only when left is true.', 'left && b !== 0 short-circuits; the ternary turns the boolean into 1 or 0.', 'Writing out both checks in full gives the same answer, as in the brute force.', 'Short-circuit AND, as in a C or Java condition.'),
      N(6, 'Returns 1 if either side is true, else 0.', 'With ||, a true left already decides the answer, so b is checked only when left is false.', 'left || b !== 0 short-circuits; the ternary turns the boolean into 1 or 0.', 'Number(left || b !== 0) gives the same 0/1 result.', 'Short-circuit OR, as in a C or Java condition.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most two comparisons and one stored boolean, and b is skipped whenever a decides.' },
  },
  teaching: {
    statement: 'You get two whole numbers a and b and an operator op, which is either && (logical AND) or || (logical OR). As in C, a number counts as false when it is 0 and as true otherwise. Work out the value of "a op b" and answer 1 if it is true or 0 if it is false.',
    inputFormat: 'a and b: whole numbers from -100 to 100. op: the text && or ||.',
    outputFormat: 'One digit: 1 for true, 0 for false.',
    intuition: 'Only whether each number is zero matters, so each operand is really one bit. AND needs both bits set; OR needs at least one.',
    bruteForce: 'Turn a and b into bits with two if statements, then check the AND or OR rule on the bits and set the result. O(1).',
    optimal: 'Compute a !== 0 once and let && or || short-circuit, so b is only looked at when it matters; turn the boolean into 1 or 0. O(1).',
    edgeCases: ['Negative numbers are true: -3 && 5 gives 1.', 'Both zero with || gives 0.', 'A zero left side with && gives 0 without looking at b.', 'A non-zero left side with || gives 1 without looking at b.'],
    mistakes: ['Treating only positive numbers as true (testing > 0 instead of !== 0).', 'Printing true/false instead of 1/0.', 'Returning the operand itself (in JavaScript, 3 && 5 is 5, not 1).'],
    hints: ['Does the size of a number matter here, or only whether it is zero?', 'For &&, if the left side is false, do you need to look at the right side?'],
    interview: 'A warm-up on truthiness: state the 0-is-false rule, mention short-circuiting (and that the right side may not be evaluated at all), and watch for languages where && returns an operand rather than a boolean.',
  },
  examples: [
    { name: 'AND with a zero', raw: { a: '1', b: '0', op: '&&' }, why: 'b is false, so AND is false: 0.' },
    { name: 'OR with one true side', raw: { a: '0', b: '8', op: '||' }, why: 'a is false but b is true, so OR is true: 1.' },
    { name: 'Negatives are true', raw: { a: '-3', b: '-100', op: '&&' }, why: 'Both numbers are non-zero, so AND is true even though they are negative: 1.' },
    { name: 'Both false with OR', raw: { a: '0', b: '0', op: '||' }, why: 'Neither side is true: 0.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.35 ? 0 : randInt(rand, -100, 100));
    return { a: S(pick()), b: S(pick()), op: rand() < 0.5 ? '&&' : '||' };
  },
});
