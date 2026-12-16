import { createAPoint } from './algorithms/rest-a/fundamentals/create-a-point.js';
import { moveAPoint } from './algorithms/rest-a/fundamentals/move-a-point.js';
import { countCharacterTypes } from './algorithms/rest-a/strings/count-character-types.js';
import { removeAllSpaces } from './algorithms/rest-a/strings/remove-all-spaces.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 85 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_85 = [
  removeAllSpaces,
  createAPoint,
  countCharacterTypes,
  moveAPoint,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
