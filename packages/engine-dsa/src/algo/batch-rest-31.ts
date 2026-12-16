import { capitalizeFirstAndLastCharacterOfEachWord } from './algorithms/rest/strings/capitalize-first-and-last-character-of-each-word.js';
import { flipGame } from './algorithms/rest/strings/flip-game.js';
import { hexspeak } from './algorithms/rest/strings/hexspeak.js';
import { performStringShifts } from './algorithms/rest/strings/perform-string-shifts.js';
import { removeVowelsFromAString } from './algorithms/rest/strings/remove-vowels-from-a-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 31 (builder C): string problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_31 = [hexspeak, performStringShifts, removeVowelsFromAString, flipGame, capitalizeFirstAndLastCharacterOfEachWord] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
