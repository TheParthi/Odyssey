import { connect } from './algorithms/rest-a/graphs/connect.js';
import { learningLanguage } from './algorithms/rest-a/graphs/learning-language.js';
import { evenOddI } from './algorithms/rest-a/maths/even-odd-i.js';
import { colouredSubstring } from './algorithms/rest-a/strings/coloured-substring.js';
import { findRepeated10LetterDnaSequences } from './algorithms/rest-a/strings/find-repeated-10-letter-dna-sequences.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 39 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_39 = [
  colouredSubstring,
  connect,
  findRepeated10LetterDnaSequences,
  learningLanguage,
  evenOddI,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
