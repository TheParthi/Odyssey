import { printXNNumbersOfTimes } from './algorithms/rest-a/fundamentals/print-x-n-numbers-of-times.js';
import { switchCase } from './algorithms/rest-a/fundamentals/switch-case.js';
import { maximizeProfitFromTaskAssignment } from './algorithms/rest-a/greedy/maximize-profit-from-task-assignment.js';
import { greatestOfThreeNumbers } from './algorithms/rest-a/maths/greatest-of-three-numbers.js';
import { heightOfSpecialBinaryTree } from './algorithms/rest-a/trees/height-of-special-binary-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 09 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_09 = [
  heightOfSpecialBinaryTree,
  maximizeProfitFromTaskAssignment,
  printXNNumbersOfTimes,
  greatestOfThreeNumbers,
  switchCase,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
