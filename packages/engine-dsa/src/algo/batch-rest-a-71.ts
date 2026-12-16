import { countingSequencesToK } from './algorithms/rest-a/dp/counting-sequences-to-k.js';
import { calendar2 } from './algorithms/rest-a/ordered/calendar-2.js';
import { calendar3 } from './algorithms/rest-a/ordered/calendar-3.js';
import { examinationHall } from './algorithms/rest-a/ordered/examination-hall.js';
import { undergroundSystemDesign } from './algorithms/rest-a/hashing/underground-system-design.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 71 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_71 = [
  countingSequencesToK,
  calendar2,
  calendar3,
  examinationHall,
  undergroundSystemDesign,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
