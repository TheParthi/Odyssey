import { run, type RunResult } from './interpreter.js';

/**
 * Marking a programming exercise, by running it.
 *
 * `AC-MVP-06` forbids grading by comparing a learner's text to an answer key, and in a
 * programming studio that rule does the most work it does anywhere: there are unboundedly many
 * correct programs for any task, and a text comparison fails all but one of them.
 *
 * So an exercise is a set of **cases**, each of which runs the learner's program with given
 * input and checks what it actually produced. Three kinds of check, and no others:
 *
 *  - `output` — the printed lines, compared exactly.
 *  - `variable` — a named global's value after the program finishes.
 *  - `call` — a function the learner defined, invoked with arguments, result compared.
 *
 * Nothing here looks at the source text. A learner who solves the task differently passes, and a
 * learner who hard-codes the expected answer passes the case they hard-coded and fails the rest,
 * which is why every exercise carries more than one case.
 */

/** A value an exercise can pass to the learner's function. Lists included, because most
 *  interesting functions take one. */
export type CaseArg = string | number | boolean | ReadonlyArray<string | number | boolean>;

export interface TestCase {
  readonly name: string;
  /** Lines the program's `input()` will read. */
  readonly stdin?: ReadonlyArray<string>;
  /**
   * Ody appended after the learner's program, for exercises whose subject is a class rather
   * than a function. It is the harness exercising their code, which is what a test runner does
   * — and it is shown to the learner, so nothing happens to their program off-screen.
   */
  readonly driver?: string;
  readonly check:
    | { readonly kind: 'output'; readonly expect: ReadonlyArray<string> }
    | { readonly kind: 'variable'; readonly name: string; readonly expect: string }
    | {
        readonly kind: 'call';
        readonly fn: string;
        readonly args: ReadonlyArray<CaseArg>;
        readonly expect: string;
      };
}

export interface CaseResult {
  readonly name: string;
  readonly passed: boolean;
  /** What the learner's program actually did. Shown whether it passed or not. */
  readonly actual: string;
  readonly expected: string;
  /** Set when the program did not finish. A fault is not a wrong answer and is not shown as one. */
  readonly fault: string | null;
}

export interface TestOutcome {
  readonly cases: ReadonlyArray<CaseResult>;
  readonly passed: number;
  readonly total: number;
  readonly allPassed: boolean;
  /** The first run, kept so the studio can show output and steps without running twice. */
  readonly firstRun: RunResult;
}

const literal = (v: CaseArg): string =>
  Array.isArray(v)
    ? `[${(v as ReadonlyArray<string | number | boolean>).map((x) => literal(x)).join(', ')}]`
    : typeof v === 'string'
      ? JSON.stringify(v)
      : String(v);

export function runTests(source: string, cases: ReadonlyArray<TestCase>): TestOutcome {
  const results: CaseResult[] = [];
  let firstRun: RunResult | null = null;

  for (const c of cases) {
    // A `call` case appends one statement that prints the result. The learner's own program is
    // not modified on disk and not shown modified — this is the harness calling their function,
    // which is exactly what a test runner does.
    const base = c.driver === undefined ? source : `${source}\n${c.driver}`;
    const program =
      c.check.kind === 'call'
        ? `${base}\nprint(${c.check.fn}(${c.check.args.map(literal).join(', ')}))`
        : base;

    const result = run(program, c.stdin === undefined ? {} : { stdin: c.stdin });
    firstRun ??= run(source, c.stdin === undefined ? {} : { stdin: c.stdin });

    if (result.syntaxFault !== null) {
      results.push({
        name: c.name,
        passed: false,
        actual: '',
        expected: describe(c),
        fault: `${result.syntaxFault.message} ${result.syntaxFault.remedy}`,
      });
      continue;
    }
    if (result.exhausted) {
      results.push({
        name: c.name,
        passed: false,
        actual: '',
        expected: describe(c),
        fault: `The program ran ${result.budget.toLocaleString()} steps without finishing. It is probably looping forever.`,
      });
      continue;
    }
    if (result.fault !== null) {
      results.push({
        name: c.name,
        passed: false,
        actual: result.output.join('\n'),
        expected: describe(c),
        fault: `Line ${String(result.fault.line)}: ${result.fault.message} ${result.fault.remedy}`,
      });
      continue;
    }

    if (c.check.kind === 'output') {
      const actual = result.output;
      const expect = c.check.expect;
      results.push({
        name: c.name,
        passed:
          actual.length === expect.length && actual.every((line, i) => line === expect[i]),
        actual: actual.join('\n'),
        expected: expect.join('\n'),
        fault: null,
      });
      continue;
    }

    if (c.check.kind === 'variable') {
      const wanted = c.check.name;
      const found = result.globals.find(([k]) => k === wanted);
      const actual = found === undefined ? '(not set)' : found[1].text;
      results.push({
        name: c.name,
        passed: found !== undefined && actual === c.check.expect,
        actual,
        expected: c.check.expect,
        fault:
          found === undefined ? `The program never set a variable called ${wanted}.` : null,
      });
      continue;
    }

    const printed = result.output[result.output.length - 1] ?? '(nothing)';
    results.push({
      name: c.name,
      passed: printed === c.check.expect,
      actual: printed,
      expected: c.check.expect,
      fault: null,
    });
  }

  const passed = results.filter((r) => r.passed).length;
  return {
    cases: results,
    passed,
    total: results.length,
    allPassed: results.length > 0 && passed === results.length,
    firstRun: firstRun ?? run(source),
  };
}

function describe(c: TestCase): string {
  if (c.check.kind === 'output') return c.check.expect.join('\n');
  if (c.check.kind === 'variable') return `${c.check.name} = ${c.check.expect}`;
  return `${c.check.fn}(${c.check.args.map(literal).join(', ')}) = ${c.check.expect}`;
}
