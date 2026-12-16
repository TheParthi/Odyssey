import { digitCharacterToInteger } from './algorithms/rest-a/strings/digit-character-to-integer.js';
import { integerToDigitCharacter } from './algorithms/rest-a/strings/integer-to-digit-character.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 83 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_83 = [
  digitCharacterToInteger,
  integerToDigitCharacter,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
