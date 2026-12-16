import { maximumCostOfTripWithKHighways } from './algorithms/rest-a/dp/maximum-cost-of-trip-with-k-highways.js';
import { ifElseif } from './algorithms/rest-a/fundamentals/if-elseif.js';
import { removeAllDuplicatesFromAString } from './algorithms/rest-a/hashing/remove-all-duplicates-from-a-string.js';
import { splitACircularLinkedList } from './algorithms/rest-a/linked-list/split-a-circular-linked-list.js';
import { convertOctalToDecimal } from './algorithms/rest-a/maths/convert-octal-to-decimal.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 07 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_07 = [
  ifElseif,
  splitACircularLinkedList,
  removeAllDuplicatesFromAString,
  convertOctalToDecimal,
  maximumCostOfTripWithKHighways,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
