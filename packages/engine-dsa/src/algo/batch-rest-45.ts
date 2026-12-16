import { basicCalculatorIii } from './algorithms/rest/stack-queue/basic-calculator-iii.js';
import { designPhoneDirectory } from './algorithms/rest/stack-queue/design-phone-directory.js';
import { jumpGameViii } from './algorithms/rest/stack-queue/jump-game-viii.js';
import { numberOfPeopleThatCanBeSeenInAGrid } from './algorithms/rest/stack-queue/number-of-people-that-can-be-seen-in-a-grid.js';
import { smallestSlidingSubarray } from './algorithms/rest/stack-queue/smallest-sliding-subarray.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 45 (builder C): stack and queue problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_45 = [
  designPhoneDirectory,
  jumpGameViii,
  numberOfPeopleThatCanBeSeenInAGrid,
  smallestSlidingSubarray,
  basicCalculatorIii,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
