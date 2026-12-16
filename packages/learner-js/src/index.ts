// @odyssey/learner-js — run, count, trace and read the learner's own JavaScript.
//
// Shared by the DSA, System Design and LLD studios. The parser is acorn (MIT); everything else
// is Odyssey's. Results are `real` when they come from running the learner's code, and every
// count states its rule (COUNTING_RULE) so it is never mistaken for time.

export { parseLearner, ECMA_VERSION, type ParseResult } from './ast.js';
export { instrumentCount, COUNT_HOOK, COUNTING_RULE, type Instrumented } from './count.js';
export { instrumentTrace, STEP_HOOK, ENTER_HOOK, LEAVE_HOOK, MAX_VARS_PER_STEP } from './trace.js';
export { HEAP_LIMIT, type HeapNode, type HeapSnapshot } from './heap.js';
export { createRuntime, compileWith, show, showText, BudgetExceeded, SHOW_LIMITS, type Runtime, type LearnerStep, type LearnerFrame, FRAMES_SHOWN, type Shown } from './runtime.js';
export { extractClasses, topLevelFunctions, type ExtractedClass, type ExtractedField, type ExtractedMethod, type Extracted } from './extract.js';
export { observeGraph, OBSERVE_LIMIT, type ObservedEdge } from './observe.js';
export { fitGrowth, describeGrowth, type GrowthFit } from './growth.js';
export { runCounted, runTraced, type CountedRun, type TracedRun } from './run.js';
