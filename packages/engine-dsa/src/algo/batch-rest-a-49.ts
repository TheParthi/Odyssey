import { blockSequence } from './algorithms/rest-a/dp/block-sequence.js';
import { defaultConstructor } from './algorithms/rest-a/fundamentals/default-constructor.js';
import { destructor } from './algorithms/rest-a/fundamentals/destructor.js';
import { initializationList } from './algorithms/rest-a/fundamentals/initialization-list.js';
import { parameterizedConstructor } from './algorithms/rest-a/fundamentals/parameterized-constructor.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 49 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_49 = [
  blockSequence,
  defaultConstructor,
  parameterizedConstructor,
  initializationList,
  destructor,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
