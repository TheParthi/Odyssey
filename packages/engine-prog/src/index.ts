// @odyssey/engine-prog — the Ody interpreter, for the Programming Studio.
//
// Ody is Odyssey's own teaching language. Its syntax is Python-shaped because that is the least
// punctuation a beginner must learn before expressing an idea, but it is NOT Python and the
// product never says it is: the interpreter is the one in this package, and the interface names
// the language and version wherever a result appears.
//
// What makes a result `real` here is the same thing as everywhere else in Odyssey — an execution
// happened and was instrumented. There is no `eval`, no `Function`, no DOM and no network, so a
// learner's program cannot reach anything but this package's own data structures. The step
// budget is enforced inside the interpreter rather than by a worker timeout, because a timeout
// cannot say where the program was when it ran out.

export { parse } from './parser.js';
export { tokenize, SyntaxFault, KEYWORDS, type Token } from './lexer.js';
export type { Expr, Stmt, Pos } from './ast.js';
export {
  BUILTINS,
  ENGINE_ID,
  LANGUAGE,
  run,
  type Frame,
  type RunOptions,
  type RunResult,
  type RuntimeFault,
  type Step,
} from './interpreter.js';
export {
  NONE,
  SNAP_DEPTH,
  Scope,
  equal,
  repr,
  snap,
  truthy,
  typeName,
  type Snap,
  type Value,
} from './values.js';
export {
  runTests,
  type CaseArg,
  type CaseResult,
  type TestCase,
  type TestOutcome,
} from './harness.js';
export type { ProgReply, ProgRequest } from './worker-protocol.js';
