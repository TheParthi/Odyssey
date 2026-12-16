import { meetingScheduler } from './algorithms/rest/greedy/meeting-scheduler.js';
import { mergeOverlappingSubintervals } from './algorithms/rest/greedy/merge-overlapping-subintervals.js';
import { missingRanges } from './algorithms/rest/greedy/missing-ranges.js';
import { putBoxesIntoTheWarehouseI } from './algorithms/rest/greedy/put-boxes-into-the-warehouse-i.js';
import { wiggleSort } from './algorithms/rest/greedy/wiggle-sort.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 81 (builder C): greedy problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_81 = [mergeOverlappingSubintervals, meetingScheduler, wiggleSort, missingRanges, putBoxesIntoTheWarehouseI] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
