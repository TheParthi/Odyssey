import { multiInput2 } from './algorithms/rest-a/fundamentals/multi-input-2.js';
import { singleInputI } from './algorithms/rest-a/fundamentals/single-input-i.js';
import { investigation } from './algorithms/rest-a/graphs/investigation.js';
import { inputValidation } from './algorithms/rest-a/strings/input-validation.js';
import { multipleInputs } from './algorithms/rest-a/strings/multiple-inputs.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 31 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_31 = [
  singleInputI,
  multipleInputs,
  multiInput2,
  investigation,
  inputValidation,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
