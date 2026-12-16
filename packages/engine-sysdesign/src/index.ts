// @odyssey/engine-sysdesign — a stated queueing model for the System Design Studio.
//
// EVERYTHING this package produces is `modelled`, never `real`. phase0.5/02 names M07 the
// highest fabrication risk in the product because the real thing is unobservable from a browser
// tab, so the defence is a model small enough to state in full: `assumptions()` returns the
// list in words, and the studio shows it beside every figure.
//
// It predicts nothing about any real system. It is a thinking tool whose numbers are
// consequences of assumptions the learner can change and check on paper.

export {
  analyse,
  assumptions,
  estimate,
  humanBytes,
  type Analysis,
  type Component,
  type ComponentKind,
  type ComponentLoad,
  type Design,
  type Estimate,
  type Link,
} from './model.js';

// The implementation-problem bank (System Design brief §5): reference solutions that run,
// recorded traces, cases and teaching content. Outputs are `derived` (computed by the code
// shown), prose is `curated`. Namespaced so its small helper types do not collide with the model's.
export * as sdBank from './bank/index.js';

// The 18 high-level interview prompts (System Design brief §5, items 1–18), with a starter design
// that runs through the same stated model and checked experiments. Odyssey's own designs.
export * as sdInterview from './interview/index.js';

// The learner's own design, evaluated (latency, availability, cost, queue backlog, single points
// of failure) and checked against a problem's targets, plus the failure lab. Same stated model,
// same `modelled` label; see evaluate.ts for the added assumptions.
export {
  DEFAULT_AVAILABILITY,
  DEFAULT_COST,
  evaluate,
  evaluationAssumptions,
  type Backlog,
  type ComponentEval,
  type EvaluateOptions,
  type Evaluation,
} from './evaluate.js';
export { check, type CheckOptions, type CheckResult, type Targets, type Verdict, type VerdictStatus } from './check.js';
export { describeFailure, inject, type Failure, type FailureNote } from './failures.js';

// Per-prompt targets for the 18 interview prompts (S-1): each figure says whether the prompt
// states it or Odyssey assumes it. Checked by interview/targets.conformance.test.ts.
export { INTERVIEW_TARGETS, KNOWN_GAPS, type PromptTargets } from './interview/targets.js';

// S-3: is a learner's design one the model can evaluate? Run before evaluate()/check().
export { validateDesign, type Validation, type ValidationCode, type ValidationProblem } from './validate.js';

// S-5: the §5 rubric on a learner's answer; computed where possible, self-assessed otherwise.
export { ARITHMETIC_TOLERANCE, modelAnswer, rubricReport, SCALE_FACTOR, type RubricCheck, type RubricReport, type RubricSection, type RubricStatus, type SdAnswer } from './rubric.js';

// The Java, C++ and Python harness for the implementation problems: the files a learner's solve
// builds with, the input writer (Infinity as 1e999) and the adapter from a run to an SdRunResult.
export { SD_HARNESS, stringifyInput, toSdRunResult, type SdHarnessFile, type SdHarnessLanguage, type SdLanguageHarness, type SdPrinted, type SdProgramOutcome } from './bank/harness/index.js';

// S-7: timed interview mode for the 18 prompts — phase plan, a pure timer state machine (time is
// injected) and a summary built only from real check() (S-4) and rubricReport() (S-5) results.
export {
  DEFAULT_MINUTES,
  newTimedSession,
  parseTimed,
  PHASE_ORDER,
  phasePlan,
  serializeTimed,
  timedStep,
  timedSummary,
  timedView,
  type NotChecked,
  type PhaseClock,
  type PhaseId,
  type PhasePlan,
  type PhaseSummary,
  type PlannedPhase,
  type TimedEvent,
  type TimedFinish,
  type TimedResult,
  type TimedState,
  type TimedStatus,
  type TimedSummary,
  type TimedSummaryInputs,
} from './timed.js';
