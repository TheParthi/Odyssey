import { kEmptySlots } from './algorithms/rest/stack-queue/k-empty-slots.js';
import { maxStack } from './algorithms/rest/stack-queue/max-stack.js';
import { maximumNumberOfBooksYouCanTake } from './algorithms/rest/stack-queue/maximum-number-of-books-you-can-take.js';
import { numberOfValidSubarrays } from './algorithms/rest/stack-queue/number-of-valid-subarrays.js';
import { timeTakenToCrossTheDoor } from './algorithms/rest/stack-queue/time-taken-to-cross-the-door.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 46 (builder C): stack and queue problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_46 = [maxStack, timeTakenToCrossTheDoor, kEmptySlots, maximumNumberOfBooksYouCanTake, numberOfValidSubarrays] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
