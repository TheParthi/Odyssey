import { compileCounted, type Counted } from './count.js';

/**
 * The runner seam (P4). Judging asks a runner for one thing: run the learner's code on one parsed
 * input and give back the answer (or why there is none). For JavaScript that is `jsRunner`, the
 * step-counted compiler the judge, shrink and growth already use (`count.ts`), synchronous and
 * budgeted by steps and clock. For C++ and Java it is an asynchronous `ProgramRunner`
 * (`foreign/judge-foreign.ts`): compile once, run once per input text, read the printed answer.
 * Either way the problem side (tests, oracle, `format`) is the same code.
 */
export type Runner = Counted;

/** The JavaScript runner: the learner's source, compiled with the step counter. Throws `CompileError`. */
export function jsRunner(source: string): Runner {
  return compileCounted(source);
}
