import { firstFitAllocator } from './algorithms/rest-a/fundamentals/first-fit-allocator.js';
import { largestOfEachType } from './algorithms/rest-a/fundamentals/largest-of-each-type.js';
import { objectLifecycleRefcount } from './algorithms/rest-a/fundamentals/object-lifecycle-refcount.js';
import { parseScoreFile } from './algorithms/rest-a/fundamentals/parse-score-file.js';
import { pricingRulesTable } from './algorithms/rest-a/fundamentals/pricing-rules-table.js';
import { safeOperationLog } from './algorithms/rest-a/fundamentals/safe-operation-log.js';
import { shapeAreasByDispatch } from './algorithms/rest-a/fundamentals/shape-areas-by-dispatch.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 108 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_108 = [
  pricingRulesTable,
  safeOperationLog,
  parseScoreFile,
  largestOfEachType,
  firstFitAllocator,
  objectLifecycleRefcount,
  shapeAreasByDispatch,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
