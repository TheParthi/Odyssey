// @odyssey/engine-lld — a class model and the checks computable from it.
//
// There is no execution here and no score. "Is this a good design" has no measurable answer, so
// a studio that graded designs would be inventing authority. What IS computable is structural
// fact: how many concerns a class declares, how many concrete types it holds, whether an
// implementor leaves methods unsupported, whether the graph has a cycle.
//
// Every finding is `derived` from the learner's own model, states the fact it came from, and is
// phrased as something to consider rather than a verdict.

export {
  PRINCIPLE_NAMES,
  findCycles,
  review,
  toCode,
  type DesignModel,
  type DesignType,
  type Field,
  type Finding,
  type Method,
  type Principle,
  type Review,
  type TypeKind,
  type Visibility,
} from './design.js';

// The LLD problem bank (builder C, 2026-12-07).
export * as lldBank from './bank/index.js';

// LLD-1: the learner's own code as a class diagram and a reviewable model. Language-neutral: a
// language reader (learner-js extractClasses for JavaScript) supplies the classes.
export {
  cohesionGroups,
  fromCode,
  type ClassDiagram,
  type CodeClass,
  type CodeField,
  type CodeMethod,
  type DiagramEdge,
  type DiagramMember,
  type DiagramNode,
  type EdgeKind,
  type FromCode,
  type FromCodeOptions,
  type RunEdge,
} from './fromCode.js';

// LLD learner judge (L-1/L-2), structural review (L-4) and pattern shapes (L-5). All
// language-neutral; the JavaScript reader is the separate entry `@odyssey/engine-lld/js`.
export { judgeScenarios, sameValue, type RunResult, type Runner, type ScenarioReport, type ScenarioResult, type ScenarioStatus } from './judge.js';
export type { LldContract } from './contract.js';
export { LLD_CONTRACTS } from './bank/js/contracts.js';
export { DEFAULT_THRESHOLDS, structuralReview, type StructuralFinding, type StructuralReport, type Thresholds } from './smells.js';
export {
  PATTERN_LOOKS_FOR,
  checkNamedPatterns,
  checkPattern,
  patternFor,
  type Evidence,
  type NamedPatternResult,
  type PatternContext,
  type PatternId,
  type PatternResult,
} from './patterns.js';
export type { CreatorMap, RunCall } from './fromCode.js';
export { LLD_HARNESS, toRunResult, type HarnessFile, type LanguageHarness, type ProgramOutcome, type Printed } from './harness/index.js';
// The reference as a whole program, with a main that reads typed commands.
export { exampleLines, javaProgram, pythonProgram, typeLine, type ProgramInput } from './program/index.js';
export { lldStarter, parseFields, type CompiledLanguage } from './harness/starters.js';

// L-6: runnable requirement changes (JavaScript). For the UI builder:
// - `LLD_CHANGES[id]` is an `LldChange` for problem `id` (all 47): `index` into the problem's
//   `requirementChanges` and its `change` text (equal), `ops` after the change (replaces the
//   contract's ops list for display), `refusal` text, and v2 `cases` / `invalid` scenarios.
// - Run them with `judgeScenarios(changedProblem(problem, change), runner)`; also run the
//   original `judgeScenarios(problem, runner)` — a change must not break what worked.
// - Compare the learner's code before and after with
//   `designDelta(readJs(before).classes, readJs(after).classes)` (readJs from '@odyssey/engine-lld/js'):
//   per class added / changed (with differences) / unchanged / removed. Derived, not a grade.
// - Reference v2 programs live in bank/js/v2/lNN-<slug>.js (with a .bad.js planted bug); they
//   are test fixtures, not shown to learners by default.
export { changedProblem, designDelta, type ClassDelta, type DesignDelta, type LldChange } from './change.js';
export { LLD_CHANGES } from './bank/js/v2/changes.js';
