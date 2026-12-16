import { averageOfAllElementsInAnArray } from './algorithms/rest/arrays/average-of-all-elements-in-an-array.js';
import { faultySensor } from './algorithms/rest/arrays/faulty-sensor.js';
import { findTheSmallestElementInAnArray } from './algorithms/rest/arrays/find-the-smallest-element-in-an-array.js';
import { libraryLateFeeCalculator } from './algorithms/rest/arrays/library-late-fee-calculator.js';
import { minimumTotalOperations } from './algorithms/rest/arrays/minimum-total-operations.js';
import { searchAnElementInAnArray } from './algorithms/rest/arrays/search-an-element-in-an-array.js';
import { sumOfFirstLastElementInArray } from './algorithms/rest/arrays/sum-of-first-last-element-in-array.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 13 (builder C): basic array problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_13 = [
  faultySensor,
  averageOfAllElementsInAnArray,
  findTheSmallestElementInAnArray,
  minimumTotalOperations,
  searchAnElementInAnArray,
  sumOfFirstLastElementInArray,
  libraryLateFeeCalculator,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
