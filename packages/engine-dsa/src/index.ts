// @odyssey/engine-dsa — the reference engine for the Data Structures Studio.
//
// ADR-0015 is the governing decision: `real` here means *an execution happened and was
// instrumented*, not *an outside authority vouched for it*, because for a data structure the
// implementation is the thing being taught. Counters are incremented at the site that does the
// work; state snapshots are taken after each primitive step; invariants are checked after every
// step rather than assumed; and an operation the engine cannot perform honestly is REFUSED
// rather than faked.
//
// This package has no browser dependency. `runProgram` executes in Node, which is how the
// curriculum's printed figures are re-measured on every test run.

export { DsaEngine, ProgramFaultError, runProgram, type DsaRun } from './engine.js';
export type { WorkerFault, WorkerReply, WorkerRequest } from './worker-protocol.js';
export { parseProgram, VOCABULARY, type DsaProgram, type Op, type ParseResult } from './program.js';
export { checkInvariants, height, inOrder } from './invariants.js';
export { canonical, verifyOperations, type OpsVerdict } from './verify.js';
export { Recorder } from './recorder.js';
export { DynArray } from './structures/array.js';
export { LinkedList } from './structures/list.js';
export { Bst } from './structures/tree.js';
export {
  COUNTER_NAMES,
  ENGINE_ID,
  ENGINE_LABEL,
  ZERO_COUNTERS,
  type ArrayCell,
  type Counters,
  type DsaOutcome,
  type Frame,
  type InvariantResult,
  type ListNode,
  type Snapshot,
  type StructureId,
  type TreeNode,
} from './types.js';
export {
  drawInterview,
  interviewStep,
  newInterview,
  postMortem,
  remainingMs,
  type Difficulty,
  type DrawRequest,
  type DrawResult,
  type Finding,
  type FinishReason,
  type InterviewEvent,
  type InterviewOptions,
  type InterviewState,
  type JudgeSummary,
  type Phase,
  type PoolProblem,
  type PostMortem,
  type ProblemClock,
  type ProblemReport,
  type ProblemState,
} from './practice/interview.js';
export { DAY_MS, nextDue, revisionQueue, scheduleOf, type Attempt, type QueueItem, type Schedule } from './practice/revision.js';
