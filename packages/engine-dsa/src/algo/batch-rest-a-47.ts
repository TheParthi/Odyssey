import { declareAndDereferenceAPointer } from './algorithms/rest-a/fundamentals/declare-and-dereference-a-pointer.js';
import { reverseAString } from './algorithms/rest-a/recursion/reverse-a-string.js';
import { checkIfADigit } from './algorithms/rest-a/strings/check-if-a-digit.js';
import { extractSubstring } from './algorithms/rest-a/strings/extract-substring.js';
import { stringConcatenationBuilder } from './algorithms/rest-a/strings/string-concatenation-builder.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 47 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_47 = [
  checkIfADigit,
  stringConcatenationBuilder,
  extractSubstring,
  reverseAString,
  declareAndDereferenceAPointer,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
