/**
 * The recorder on its own, for programs that are not DSA problems (a System Design `solve` that
 * reads JSON, say): the learner's file rewritten to record its steps, and the runtime those calls
 * land in. The caller writes its own main, switches the recorder on just before it calls the
 * learner, and prints the record after; `readTrace` reads it back.
 *
 * Java: set `Ody.mode = 1`, print `Ody.out()`, catch `Ody.Stop`. C++: set `ody::mode_ = 1`, call
 * `ody::out()`. Python: `sys.settrace(_tracer)`, `_trace_out()`, catch `_Stop`.
 */
import { CPP_ODY, javaOdy } from './ody-runtime.js';
import { PY_RECORDER } from './python.js';
import { rewrite } from './rewriter.js';
import type { Lang } from './harness.js';

export interface Recorder {
  /** The learner's file, recording. Its line numbers have not moved. */
  readonly code: string;
  /** Java: the text of Ody.java. C++ and Python: text to put above the caller's main. */
  readonly runtime: string;
}

/** `splitFrames` (Java): the second form to try when the compiler breaks on the first (see `rewrite`). */
export function recorder(lang: Lang, source: string, splitFrames = false): Recorder {
  if (lang === 'python') return { code: source, runtime: PY_RECORDER };
  return { code: rewrite(source, lang, 'trace', splitFrames).code, runtime: lang === 'java' ? javaOdy([]) : CPP_ODY };
}
