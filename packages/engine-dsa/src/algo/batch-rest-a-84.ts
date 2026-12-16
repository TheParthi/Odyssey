import { toggleCharacterCase } from './algorithms/rest-a/strings/toggle-character-case.js';
import { checkForAVowel } from './algorithms/rest-a/strings/check-for-a-vowel.js';
import { identifyCharacterType } from './algorithms/rest-a/strings/identify-character-type.js';
import { removeLastKElements } from './algorithms/rest-a/arrays/remove-last-k-elements.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 84 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_84 = [
  toggleCharacterCase,
  checkForAVowel,
  identifyCharacterType,
  removeLastKElements,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
