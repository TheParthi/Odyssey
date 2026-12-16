import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

interface Op {
  readonly a: number;
  readonly op: string;
  readonly b: number;
}

interface In {
  readonly ops: Op[];
}

const TITLE = 'Safe Operation Log (Odyssey original)';
const MAX_OPS = 8;
const BIG = 1_000_000;
const RANGE = 1_000_000_000;
/** Symbols the parser accepts as an operator; only the first five are supported by the calculator. */
const SYMBOLS = '+-*/%^&|';

const source: SourceCredit = {
  credit: '"Safe Operation Log" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Exception Handling)" row (t1058), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (Exception Handling)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-exception-handling', relation: 'related' }],
  opened: false,
};

/** The line the calculator should log for one operation (the oracle's own rules). */
function resultOf({ a, op, b }: Op): string {
  let value: number;
  switch (op) {
    case '+':
      value = a + b;
      break;
    case '-':
      value = a - b;
      break;
    case '*':
      value = a * b;
      break;
    case '/':
      if (b === 0) return 'error: division by zero';
      value = Math.trunc(a / b);
      break;
    case '%':
      if (b === 0) return 'error: division by zero';
      value = a % b;
      break;
    default:
      return `error: unknown operator ${op}`;
  }
  return Math.abs(value) > RANGE ? 'error: result out of range' : S(value);
}

const header = solveNote(
  'returns one log line per operation: its result, or an error message when the operation cannot be done',
  'ops, the operations, each with a left number a, an operator symbol op and a right number b',
  'A failed operation must not stop the run: the remaining operations still get their lines.',
  'Batch jobs, importers and request handlers, where one bad record must not crash the whole run.',
);

/** One row per operation, its text and the log line written for it so far. */
function picture(v: Vars, input: In): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]).map(S) : [];
  const rows = input.ops.map((o, j) => [`${S(o.a)} ${o.op} ${S(o.b)}`, out[j] ?? '']);
  const k = out.length;
  return gridViz(rows, {
    rowLabels: input.ops.map((_, j) => `op ${S(j)}`),
    colLabels: ['operation', 'log line'],
    tones: rows.map((r, j) => [j === k ? 'on' : 'plain', r[1] === '' ? 'muted' : r[1]?.startsWith('error') === true ? 'off' : 'done']),
    current: k < rows.length ? [k, 0] : null,
    depsLabel: 'each operation gets exactly one log line, success or error',
  });
}

export const safeOperationLog = problem<In, string>({
  id: 'safe-operation-log',
  title: TITLE,
  source,
  family: 'math',
  catalogueIds: ['t1058'],
  fields: [{ name: 'ops', label: 'Operations', hint: `1 to ${S(MAX_OPS)} lines, each "a op b" with spaces, e.g. "7 / 0". op is one of ${SYMBOLS.split('').join(' ')}.`, multiline: true }],
  limits: `1–${S(MAX_OPS)} operations; a and b whole numbers from -${S(BIG)} to ${S(BIG)}; op one symbol from ${SYMBOLS.split('').join(' ')} (only + - * / % are supported, the others produce an error line on purpose). A result beyond ±1,000,000,000 is an error. These are Odyssey's own limits (the TakeUForward row has no statement).`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one operation, such as "12 / 4".');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    for (const [j, line] of lines.entries()) {
      const parts = line.split(/\s+/);
      const [x, op, y] = [parts[0] ?? '', parts[1] ?? '', parts[2] ?? ''];
      if (parts.length !== 3 || !/^-?\d+$/.test(x) || !/^-?\d+$/.test(y) || op.length !== 1 || !SYMBOLS.includes(op)) {
        return err('ops', `Line ${S(j + 1)} ("${line}") should be "a op b" separated by spaces, with whole numbers a and b and op one of ${SYMBOLS.split('').join(' ')}.`);
      }
      const a = Number(x);
      const b = Number(y);
      if (Math.abs(a) > BIG || Math.abs(b) > BIG) return err('ops', `Line ${S(j + 1)}: a and b must be from -${S(BIG)} to ${S(BIG)}.`);
      ops.push({ a: a === 0 ? 0 : a, op, b: b === 0 ? 0 : b });
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    return ops.map(resultOf).join('\n');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Check every failure case by hand before computing',
    idea: '"Look before you leap": before each operation, test every way it could go wrong (unknown operator, division by zero, result out of range) with an if, write the error line and skip to the next operation. It works, but the checks sit in the loop that walks the log, mixed with the normal path, and every new failure case adds another if-and-continue block there. Code that called the calculation from somewhere else would have to repeat all of them.',
    watch: ['k', 'value', 'out'],
    listing: `function solve({ ops }) {
  const out = [];
  for (let k = 0; k < ops.length; k++) {
    const { a, op, b } = ops[k];
    if (!'+-*/%'.includes(op)) {
      out.push('error: unknown operator ' + op);
      continue;
    }
    if ((op === '/' || op === '%') && b === 0) {
      out.push('error: division by zero');
      continue;
    }
    const value = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? Math.trunc(a / b) : a % b;
    if (Math.abs(value) > 1000000000) {
      out.push('error: result out of range');
      continue;
    }
    out.push(String(value));
  }
  return out.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts the empty log.', 'Every operation adds exactly one line to it, success or error.', 'An empty array of text lines.', 'Printing each line straight away is what a console program would do.', 'Collecting output to check it.'),
      N(3, 'Visits the operations in order by index k.', 'Each operation is handled on its own, one after another.', 'k runs from 0 to the last index.', 'A for...of loop would do; the index is kept for the picture.', 'A forward pass over a list of jobs.'),
      N(4, 'Unpacks the current operation into a, op and b.', 'The checks and the arithmetic need the three parts by name.', 'Destructuring reads the three fields of ops[k].', 'Using ops[k].a everywhere works but is noisier.', 'Reading the fields of a record.'),
      N(5, 'Checks whether the operator is one the calculator does not support.', 'An unknown symbol has no arithmetic to run.', 'includes looks for op among the five supported symbols.', 'A Set of supported symbols is the same test.', 'Validating input before using it.'),
      N(6, 'Logs the unknown-operator error.', 'The run must continue, so the problem becomes a log line instead of a crash.', 'The message names the offending symbol.', 'Throwing here would stop the whole loop unless something catches it.', 'Turning a failure into data.'),
      N(7, 'Skips to the next operation.', 'Nothing more can be done for this one.', 'continue jumps to the next pass of the loop.', 'An else around the rest of the body says the same with deeper nesting.', 'Early exit from one loop pass.'),
      N(9, 'Checks for division or remainder by zero.', 'Dividing by zero has no whole-number answer.', 'Only / and % are affected; + - * accept any b.', 'Checking b === 0 for every operator would wrongly reject 5 + 0.', 'Guarding a partial operation.'),
      N(10, 'Logs the division-by-zero error.', 'Again the problem is recorded and the run goes on.', 'A fixed message, the same one the optimal version throws.', 'In JavaScript 5 / 0 gives Infinity rather than an error, so the check must be explicit.', 'Turning a failure into data.'),
      N(11, 'Skips to the next operation.', 'This operation is finished: its line is written.', 'continue jumps to the next pass.', 'Every new failure case needs its own if, log and continue like this.', 'Early exit from one loop pass.'),
      N(13, 'Computes the result with the chosen operator.', 'Now that the operator is known and safe, the arithmetic can run.', 'Division truncates towards zero (Math.trunc) and % keeps the sign of a, as in C and Java.', 'A switch statement would spread the same choice over several lines.', 'Selecting an operation by symbol.'),
      N(14, 'Checks whether the result is outside ±1,000,000,000.', 'The log only accepts results inside that range.', 'Math.abs folds the two sides into one comparison.', 'Checking before multiplying would need a different test per operator.', 'Range validation of a result.'),
      N(15, 'Logs the out-of-range error.', 'A result too large to accept is recorded as a failure.', 'The message is fixed text.', 'Clamping to the limit would hide the problem.', 'Turning a failure into data.'),
      N(16, 'Skips to the next operation.', 'The error line has been written for this one.', 'continue jumps to the next pass.', 'A flag variable checked at the bottom of the loop is the older style.', 'Early exit from one loop pass.'),
      N(18, 'Logs the successful result as text.', 'Only an operation that passed every check reaches this line.', 'String turns the number into its decimal text.', 'A template string gives the same text.', 'The normal path, after all guards.'),
      N(20, 'Returns the log, one line per operation.', 'Every operation has exactly one line, in input order.', 'join with a line break puts each entry on its own row.', 'Returning the array would hide the line order in the checker.', 'Turning collected output into text.'),
    ],
    complexity: { time: 'O(m)', space: 'O(m)', reason: 'm operations, each checked a fixed number of times and computed once; the log holds m lines.' },
  },
  optimal: {
    name: 'Throw where it fails, catch in one place',
    idea: 'Put the rules where they belong: a function apply(a, op, b) computes the result and throws an Error with a message the moment something is wrong. The loop wraps each call in try / catch: on success it logs the value, on failure it logs the error\'s message and moves on. The normal path reads straight through, a new failure case is one more throw inside apply, and every other caller of apply gets the same protection.',
    watch: ['k', 'value', 'out'],
    listing: `function solve({ ops }) {
  function apply(a, op, b) {
    if (!'+-*/%'.includes(op)) {
      throw new Error('unknown operator ' + op);
    }
    if ((op === '/' || op === '%') && b === 0) {
      throw new Error('division by zero');
    }
    const value = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? Math.trunc(a / b) : a % b;
    if (Math.abs(value) > 1000000000) {
      throw new Error('result out of range');
    }
    return value;
  }
  const out = [];
  for (let k = 0; k < ops.length; k++) {
    const { a, op, b } = ops[k];
    try { out.push(String(apply(a, op, b))); } catch (problem) { out.push('error: ' + problem.message); };
  }
  return out.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Enters apply(a, op, b), which returns the result or throws an error.', 'The function that knows the rules is the one that should detect breaking them.', 'Its normal exit is return; its failure exit is throw.', 'Returning a special value such as null on failure forces every caller to check for it.', 'A function that signals failure with an exception.'),
      N(3, 'Checks whether the operator is unsupported.', 'An unknown symbol has no arithmetic to run.', 'includes looks for op among the five supported symbols.', 'A Set of supported symbols is the same test.', 'Validating arguments at the top of a function.'),
      N(4, 'Throws an error naming the unknown operator.', 'apply cannot produce a result, so it stops and reports why.', 'throw leaves apply at once; the message travels with the Error object.', 'In Java this would be an IllegalArgumentException; in Python a ValueError.', 'Raising an exception for bad input.'),
      N(6, 'Checks for division or remainder by zero.', 'Dividing by zero has no whole-number answer.', 'Only / and % are affected.', 'In JavaScript 5 / 0 is Infinity, not an error, so the check must be explicit.', 'Guarding a partial operation.'),
      N(7, 'Throws a division-by-zero error.', 'The operation is impossible; the caller decides what to do about it.', 'Execution jumps straight to the nearest catch.', 'Java\'s integer division throws ArithmeticException for this by itself.', 'Raising an exception for an impossible operation.'),
      N(9, 'Computes the result with the chosen operator.', 'The operator is known and the divisor is safe, so the arithmetic can run.', 'Division truncates towards zero and % keeps the sign of a.', 'A switch statement would spread the same choice over several lines.', 'Selecting an operation by symbol.'),
      N(10, 'Checks whether the result is outside ±1,000,000,000.', 'The log only accepts results inside that range.', 'Math.abs folds both sides into one comparison.', 'Clamping silently would hide the problem from the caller.', 'Range validation of a result.'),
      N(11, 'Throws an out-of-range error.', 'A result too large to accept is a failure like the others.', 'Adding a new failure case costs exactly one if and one throw here.', 'A custom error class would let callers tell the cases apart by type.', 'Raising an exception for an invalid result.'),
      N(13, 'Returns the valid result.', 'Every check passed, so the value can be used.', 'The normal exit of apply.', 'Nothing about errors appears on this path.', 'The happy path of a throwing function.'),
      N(15, 'Starts the empty log.', 'Every operation adds exactly one line to it, success or error.', 'An empty array of text lines.', 'Printing each line straight away is what a console program would do.', 'Collecting output to check it.'),
      N(16, 'Visits the operations in order by index k.', 'Each operation is tried on its own, so one failure cannot stop the others.', 'k runs from 0 to the last index.', 'A for...of loop would do; the index is kept for the picture.', 'A forward pass over a list of jobs.'),
      N(17, 'Unpacks the current operation into a, op and b.', 'They are passed to apply as separate arguments.', 'Destructuring reads the three fields of ops[k].', 'Passing ops[k] whole would also work.', 'Reading the fields of a record.'),
      N(18, 'Tries the operation: logs its value, or catches the error and logs its message.', 'try / catch keeps one bad operation from crashing the run.', 'If apply throws, push(String(...)) never runs and the catch block logs "error: " plus the message. The whole statement is on one line so each operation is one step; the ";" after the closing brace is an empty statement JavaScript allows.', 'Catching outside the loop would stop at the first failure; catching inside keeps going.', 'Handling exceptions per item in a batch.'),
      N(20, 'Returns the log, one line per operation.', 'Every operation has exactly one line, in input order.', 'join with a line break puts each entry on its own row.', 'Returning the array would hide the line order in the checker.', 'Turning collected output into text.'),
    ],
    complexity: { time: 'O(m)', space: 'O(m)', reason: 'm operations, each with a fixed number of checks inside apply and one try; the log holds m lines.' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Exception Handling)" row, which has no public statement; it is not TakeUForward\'s problem. A calculator runs a list of operations "a op b". The supported operators are + - * / and %, where / truncates towards zero and % keeps the sign of a. For each operation write one log line: the result, or an error line when the operation cannot be done. The errors are "error: unknown operator X" for any other symbol X, "error: division by zero" for / or % with b = 0, and "error: result out of range" when the result is beyond ±1,000,000,000. A failing operation must not stop the ones after it.',
    inputFormat: 'ops: 1 to 8 lines, each "a op b" separated by spaces; a and b whole numbers from -1,000,000 to 1,000,000; op one of + - * / % ^ & |.',
    outputFormat: 'One log line per operation, in order: a whole number or one of the three error lines.',
    intuition: 'Split "doing the work" from "deciding what to do when the work fails". The calculation throws as soon as it cannot continue; the loop catches, writes the error down and goes on to the next operation.',
    bruteForce: 'Before each operation, test every failure case with an if, log the error and continue: correct, but the error checks crowd the loop and must be repeated by every caller.',
    optimal: 'apply(a, op, b) throws an Error with a message on any failure; the loop does try { log(apply(...)) } catch (e) { log("error: " + e.message) }. O(m) time.',
    edgeCases: ['Division by zero with %: "7 % 0" is an error too, not only "/".', 'b = 0 with + - *: perfectly fine, "5 + 0" is 5.', 'A product such as 100000 * 100000 = 10^10: out of range.', 'Negative division truncates towards zero: "-7 / 2" is -3, and "-7 % 2" is -1.', 'An unsupported symbol such as ^ produces an error line, not a crash.'],
    mistakes: ['Putting the try / catch around the whole loop, so the first error ends the run.', 'Relying on JavaScript to throw for 5 / 0: it returns Infinity instead.', 'Using Math.floor for division, which rounds -7 / 2 to -4 instead of -3.', 'Catching the error and doing nothing, so the operation silently has no log line.'],
    hints: ['Which function knows when an operation is impossible? Which part of the program knows what to do about it?', 'Where must the try go so that one failure does not stop the rest?', 'Does JavaScript really throw when you divide by zero?'],
    interview: 'Explain throw / try / catch, why the catch sits inside the loop here, checked versus unchecked exceptions in Java, and when returning an error value (or a Result type) is preferable to throwing. Mention that exceptions should carry useful messages and that swallowing them silently is a bug.',
  },
  examples: [
    { name: 'Every kind of line', raw: { ops: '12 / 4\n7 / 0\n3 ^ 2\n100000 * 100000\n-7 % 2' }, why: 'A result, all three errors, and a remainder that keeps the sign of a: 3, division by zero, unknown operator ^, out of range, -1.' },
    { name: 'All succeed', raw: { ops: '5 + 0\n-7 / 2\n1000000 - -1000000' }, why: 'b = 0 is fine for +; division truncates towards zero; nothing is thrown.' },
    { name: 'One failure in the middle', raw: { ops: '9 * 9\n1 % 0\n2 - 3' }, why: 'The middle operation fails, and the one after it still runs: 81, error, -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.7 ? 4 : MAX_OPS);
    const lines = Array.from({ length: n }, (): string => {
      const r = rand();
      const op = r < 0.1 ? (SYMBOLS[randInt(rand, 5, SYMBOLS.length - 1)] ?? '^') : (SYMBOLS[randInt(rand, 0, 4)] ?? '+');
      const hi = rand() < 0.3 ? BIG : 20;
      const a = randInt(rand, -hi, hi);
      const b = rand() < 0.2 ? 0 : randInt(rand, -hi, hi);
      return `${S(a)} ${op} ${S(b)}`;
    });
    return { ops: lines.join('\n') };
  },
});
