/**
 * The System Design harness for Java, C++ and Python: the files a learner's `solve` is compiled or
 * run with, and the adapter from a program's output to the judge's `SdRunResult`.
 *
 * Protocol, the same for every language:
 * - The input goes to the program as JSON, as the first argument when given, else on standard
 *   input. JSON has no Infinity, so `stringifyInput` writes it as `1e999` (every language's
 *   parser reads that back as Infinity).
 * - A hidden main parses it, calls the learner's `solve`, and prints `@@odyssey:out <JSON>` then
 *   `@@odyssey:end`. A refusal prints `@@odyssey:refused <JSON string>`. Any other line is the
 *   learner's own printing: shown, never judged.
 * - Java: a refusal is any RuntimeException the learner throws. Python: any exception, or
 *   `refuse()`. C++ (no exceptions in this toolchain): `odyssey::refuse("…")`, which reports and exits.
 *
 * `toSdRunResult` claims an output only when the end marker was printed: a program that crashed,
 * ran out of time or stopped early is an error, never an output.
 */

import cppHeader from './cpp/odyssey.hpp?raw';
import cppMain from './cpp/main.cpp?raw';
import javaJson from './java/Json.java?raw';
import javaMain from './java/SdMain.java?raw';
import pyOdyssey from './python/odyssey.py?raw';
import pyMain from './python/sd_main.py?raw';
import type { SdRunResult } from '../learner.js';

export interface SdHarnessFile {
  readonly name: string;
  readonly content: string;
}

export interface SdLanguageHarness {
  /** Files the learner sees (read-only) and builds with. */
  readonly provided: ReadonlyArray<SdHarnessFile>;
  /** Files built in but not shown: the main that reads the input and prints the output. */
  readonly hidden: ReadonlyArray<SdHarnessFile>;
  /** The file the learner's `solve` lives in. */
  readonly entryFile: string;
  /** What runs: the Java main class, or the Python file. */
  readonly main: string;
  /** How to refuse an invalid input, in one line for the editor. */
  readonly refuseHow: string;
  /** What the learner's entry file opens with: it builds with the harness and answers nothing. */
  readonly starter: string;
}

export type SdHarnessLanguage = 'java' | 'cpp' | 'python';

export const SD_HARNESS: Readonly<Record<SdHarnessLanguage, SdLanguageHarness>> = {
  java: {
    provided: [{ name: 'Json.java', content: javaJson }],
    hidden: [{ name: 'SdMain.java', content: javaMain }],
    entryFile: 'Solution.java',
    main: 'SdMain',
    refuseHow: 'throw an exception with the message (for example throw new IllegalArgumentException("db: availability must be between 0 and 1")).',
    starter: [
      'import java.util.ArrayList;',
      'import java.util.LinkedHashMap;',
      'import java.util.List;',
      'import java.util.Map;',
      '',
      'public final class Solution {',
      '  public static Object solve(Object input) {',
      '    // Read the input with Json.map, Json.list, Json.str, Json.num, Json.lng and Json.bool.',
      '    return null;',
      '  }',
      '}',
      '',
    ].join('\n'),
  },
  cpp: {
    provided: [{ name: 'odyssey.hpp', content: cppHeader }],
    hidden: [{ name: 'main.cpp', content: cppMain }],
    entryFile: 'solution.cpp',
    main: 'main.cpp',
    refuseHow: 'call odyssey::refuse("…") with the message: it ends the run as refused (this C++ has no exceptions).',
    starter: [
      '#include "odyssey.hpp"',
      '',
      '// Read the input with odyssey::at, odyssey::items, odyssey::str and odyssey::num.',
      'odyssey::Value solve(const odyssey::Value& input) {',
      '  return odyssey::null_value();',
      '}',
      '',
    ].join('\n'),
  },
  python: {
    provided: [{ name: 'odyssey.py', content: pyOdyssey }],
    hidden: [{ name: 'sd_main.py', content: pyMain }],
    entryFile: 'solution.py',
    main: 'sd_main.py',
    refuseHow: 'raise an exception with the message (for example raise ValueError("db: availability must be between 0 and 1")), or call refuse("…") from odyssey.',
    starter: ['# input is plain Python data: dicts, lists, strings and numbers.', 'def solve(input):', '    return None', ''].join('\n'),
  },
};

/** The input as JSON text, with Infinity written as 1e999 (and -Infinity as -1e999). */
export function stringifyInput(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') {
    if (v === Infinity) return '1e999';
    if (v === -Infinity) return '-1e999';
    return JSON.stringify(v);
  }
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : stringifyInput(x))).join(',')}]`;
  if (typeof v === 'object') {
    const parts = Object.entries(v as Record<string, unknown>)
      .filter(([, x]) => x !== undefined && typeof x !== 'function')
      .map(([k, x]) => `${JSON.stringify(k)}:${stringifyInput(x)}`);
    return `{${parts.join(',')}}`;
  }
  return 'null';
}

/** What a runner reports for one run: a structural subset of the IDE's RunOutcome. */
export interface SdProgramOutcome {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number | null;
  readonly timedOut: boolean;
  readonly fault: string | null;
}

export interface SdPrinted {
  /** The learner's own printing: every stdout line that is not a harness line. */
  readonly printed: ReadonlyArray<string>;
}

const OUT = '@@odyssey:out ';
const REFUSED = '@@odyssey:refused ';
const END = '@@odyssey:end';

/** Turns one run of a program into the judge's SdRunResult, plus what the learner printed. */
export function toSdRunResult(o: SdProgramOutcome): SdRunResult & SdPrinted {
  const printed: string[] = [];
  const outputs: unknown[] = [];
  let refused: string | null = null;
  let ended = false;
  let broken = false;
  for (const line of o.stdout.split(/\r?\n/)) {
    if (line.startsWith(OUT)) {
      try {
        outputs.push(JSON.parse(line.slice(OUT.length)));
      } catch {
        broken = true;
      }
    } else if (line.startsWith(REFUSED)) {
      try {
        refused = String(JSON.parse(line.slice(REFUSED.length)));
      } catch {
        refused = line.slice(REFUSED.length);
      }
    } else if (line === END) ended = true;
    else if (line !== '') printed.push(line);
  }
  if (o.timedOut) return { ok: false, error: 'The program ran out of time.', budget: true, printed };
  if (refused !== null) return { ok: false, error: refused, printed };
  if (broken || outputs.length > 1) return { ok: false, error: 'The harness output was damaged (a printed line broke the output line).', printed };
  if (!ended || outputs.length === 0) {
    const why = o.fault ?? (o.stderr.trim() !== '' ? o.stderr.trim().split(/\r?\n/).slice(-3).join(' ') : `the program exited with code ${String(o.exitCode)}`);
    return { ok: false, error: `The program stopped before returning an output: ${why}`, printed };
  }
  return { ok: true, output: outputs[0], printed };
}
