import { controllingHappiness } from './algorithms/rest-a/dp/controlling-happiness.js';
import { diceCombinations } from './algorithms/rest-a/dp/dice-combinations.js';
import { frogJump2 } from './algorithms/rest-a/dp/frog-jump-2.js';
import { frogJumpWithKDistance2 } from './algorithms/rest-a/dp/frog-jump-with-k-distance-2.js';
import { maximumEmployeesToBeInvitedToAMeeting } from './algorithms/rest-a/graphs/maximum-employees-to-be-invited-to-a-meeting.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 22 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_22 = [
  frogJump2,
  frogJumpWithKDistance2,
  maximumEmployeesToBeInvitedToAMeeting,
  controllingHappiness,
  diceCombinations,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
