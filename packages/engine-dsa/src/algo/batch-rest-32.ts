import { changeCaseOfEachCharacterInAString } from './algorithms/rest/strings/change-case-of-each-character-in-a-string.js';
import { changeEveryLetterWithTheNextLexicographic } from './algorithms/rest/strings/change-every-letter-with-the-next-lexicographic.js';
import { checkIfStringIsDecomposableIntoValueEqualSubstrings } from './algorithms/rest/strings/check-if-string-is-decomposable-into-value-equal-substrings.js';
import { concatenateOneStringToAnother } from './algorithms/rest/strings/concatenate-one-string-to-another.js';
import { countTheNumberOfWordsInAGivenString } from './algorithms/rest/strings/count-the-number-of-words-in-a-given-string.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 32 (builder C): basic string problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_32 = [
  checkIfStringIsDecomposableIntoValueEqualSubstrings,
  changeCaseOfEachCharacterInAString,
  changeEveryLetterWithTheNextLexicographic,
  concatenateOneStringToAnother,
  countTheNumberOfWordsInAGivenString,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
