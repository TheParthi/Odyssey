import { countPairsRearrangeablePalindrome } from './algorithms/rest-a/bits/count-pairs-that-can-be-rearranged-into-a-palindrome.js';
import { designBossHierarchyTracker } from './algorithms/rest-a/graphs/design-boss-hierarchy-tracker.js';
import { designTeamExperienceSystem } from './algorithms/rest-a/graphs/design-team-experience-system.js';
import { sequentialNimWinner } from './algorithms/rest-a/maths/sequential-nim-winner.js';
import { minimumPizzaDeliveryCost } from './algorithms/rest-a/range/minimum-pizza-delivery-cost.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 53 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_53 = [
  countPairsRearrangeablePalindrome,
  minimumPizzaDeliveryCost,
  sequentialNimWinner,
  designTeamExperienceSystem,
  designBossHierarchyTracker,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
