import { countRecursiveMergeCalls } from './algorithms/rest-a/recursion/count-recursive-merge-calls.js';
import { searchComparisonCounter } from './algorithms/rest-a/binary-search/search-comparison-counter.js';
import { selectionSortOperationCounter } from './algorithms/rest-a/sorting/selection-sort-operation-counter.js';
import { simulateRecursiveTreeTraversal } from './algorithms/rest-a/trees/simulate-recursive-tree-traversal.js';
import { identifyTheDataStructure } from './algorithms/rest-a/stack-queue/identify-the-data-structure.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 90 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_90 = [
  countRecursiveMergeCalls,
  searchComparisonCounter,
  selectionSortOperationCounter,
  simulateRecursiveTreeTraversal,
  identifyTheDataStructure,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
