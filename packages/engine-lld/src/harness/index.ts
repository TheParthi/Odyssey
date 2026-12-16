/**
 * The LLD scenario harness for compiled languages (Java, C++), and the adapter from a program's
 * output to a judge result.
 *
 * Protocol, the same for every language:
 * - The scenario script goes to the program as JSON on standard input.
 * - A hidden main parses it, calls the learner's `simulate`, and prints one line per output,
 *   `@@odyssey:out <JSON string>`, then `@@odyssey:end`. A refusal prints
 *   `@@odyssey:refused <JSON string>`. The learner's own printing is any other line, shown to
 *   them but never judged.
 * - In Java a refusal is any exception the learner throws (or `Odyssey.refuse`). In C++, which has
 *   no exceptions in this toolchain, it is `odyssey::refuse(...)`, which reports and exits.
 *
 * `toRunResult` turns what the runner saw into the judge's `RunResult`. It claims a pass only when
 * the end marker was printed: a program that crashed, ran out of time or stopped early is an error,
 * never a short output.
 */

import type { RunResult } from '../judge.js';
import cppHeader from './cpp/odyssey.hpp?raw';
import cppMain from './cpp/main.cpp?raw';
import javaJson from './java/Json.java?raw';
import javaMain from './java/Main.java?raw';
import javaOdyssey from './java/Odyssey.java?raw';
import javaOp from './java/Op.java?raw';
import pyMain from './python/lld_main.py?raw';
import pyOdyssey from './python/odyssey.py?raw';

export interface HarnessFile {
  readonly name: string;
  readonly content: string;
}

export interface LanguageHarness {
  /** Files the learner sees (read-only) and compiles with: the Op type, the JSON reader, refuse(). */
  readonly provided: ReadonlyArray<HarnessFile>;
  /** Files compiled in but not shown: the main that drives the scenario. */
  readonly hidden: ReadonlyArray<HarnessFile>;
  /** The file the learner's entry point lives in. */
  readonly entryFile: string;
  /** How to refuse a script, in one line for the editor. */
  readonly refuseHow: string;
}

export type HarnessLanguage = 'java' | 'cpp' | 'python';

export const LLD_HARNESS: Readonly<Record<HarnessLanguage, LanguageHarness>> = {
  java: {
    provided: [
      { name: 'Op.java', content: javaOp },
      { name: 'Json.java', content: javaJson },
      { name: 'Odyssey.java', content: javaOdyssey },
    ],
    hidden: [{ name: 'Main.java', content: javaMain }],
    entryFile: 'Simulation.java',
    refuseHow: 'throw an exception with the message (for example throw new IllegalArgumentException("Coin 3 not accepted")), or throw Odyssey.refuse("…").',
  },
  cpp: {
    provided: [{ name: 'odyssey.hpp', content: cppHeader }],
    hidden: [{ name: 'main.cpp', content: cppMain }],
    entryFile: 'simulation.cpp',
    refuseHow: 'call odyssey::refuse("…") with the message: it ends the scenario as refused (this C++ has no exceptions).',
  },
  python: {
    provided: [{ name: 'odyssey.py', content: pyOdyssey }],
    hidden: [{ name: 'lld_main.py', content: pyMain }],
    entryFile: 'simulation.py',
    refuseHow: 'raise an exception with the message (for example raise ValueError("Coin 3 not accepted")), or call refuse("…") from odyssey.',
  },
};

/** What a runner reports for one run: a structural subset of the IDE's RunOutcome. */
export interface ProgramOutcome {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number | null;
  readonly timedOut: boolean;
  readonly fault: string | null;
}

export interface Printed {
  /** The learner's own printing: every stdout line that is not a harness line. */
  readonly printed: ReadonlyArray<string>;
}

const OUT = '@@odyssey:out ';
const REFUSED = '@@odyssey:refused ';
const END = '@@odyssey:end';

/** Turns one run of a compiled program into the judge's RunResult, plus what the learner printed. */
export function toRunResult(o: ProgramOutcome): RunResult & Printed {
  const lines = o.stdout.split(/\r?\n/);
  const printed: string[] = [];
  const output: string[] = [];
  let refused: string | null = null;
  let ended = false;
  let broken = false;
  for (const line of lines) {
    if (line.startsWith(OUT)) {
      try {
        output.push(String(JSON.parse(line.slice(OUT.length))));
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
  if (o.timedOut) return { ok: false, error: 'The program ran out of time before finishing the scenario.', budget: true, printed };
  if (refused !== null) return { ok: false, error: refused, printed };
  if (broken) return { ok: false, error: 'The harness output was damaged (a printed line broke an output line).', printed };
  if (!ended) {
    const why = o.fault ?? (o.stderr.trim() !== '' ? o.stderr.trim().split(/\r?\n/).slice(-3).join(' ') : `the program exited with code ${String(o.exitCode)}`);
    return { ok: false, error: `The program stopped before finishing the scenario: ${why}`, printed };
  }
  return { ok: true, output, printed };
}
