import { earliestMirrorMatchIndex } from './algorithms/rest-a/strings/earliest-mirror-match-index.js';
import { maximizePointsAfterChoosingKTasks } from './algorithms/rest-a/greedy/maximize-points-after-choosing-k-tasks.js';
import { numberOfPrefixConnectedGroups } from './algorithms/rest-a/hashing/number-of-prefix-connected-groups.js';
import { countSubarraysWithKDistinctIntegers } from './algorithms/rest-a/ordered/count-subarrays-with-k-distinct-integers.js';
import { sumOfGcdOfFormedPairs } from './algorithms/rest-a/maths/sum-of-gcd-of-formed-pairs.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 63 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_63 = [
  sumOfGcdOfFormedPairs,
  countSubarraysWithKDistinctIntegers,
  numberOfPrefixConnectedGroups,
  maximizePointsAfterChoosingKTasks,
  earliestMirrorMatchIndex,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
