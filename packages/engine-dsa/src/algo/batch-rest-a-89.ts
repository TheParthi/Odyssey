import { editorWithUndoableListChanges } from './algorithms/rest-a/stack-queue/editor-with-undoable-list-changes.js';
import { employeeRegister } from './algorithms/rest-a/linked-list/employee-register.js';
import { binaryTreeStatistics } from './algorithms/rest-a/trees/binary-tree-statistics.js';
import { maximumInputWithinAnOperationBudget } from './algorithms/rest-a/binary-search/maximum-input-within-an-operation-budget.js';
import { countLoopExecutions } from './algorithms/rest-a/maths/count-loop-executions.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 89 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_89 = [
  editorWithUndoableListChanges,
  employeeRegister,
  binaryTreeStatistics,
  maximumInputWithinAnOperationBudget,
  countLoopExecutions,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
