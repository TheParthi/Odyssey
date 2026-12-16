import { checkIfANumberIsAnAbundantNumber } from './algorithms/rest/maths/check-if-a-number-is-an-abundant-number.js';
import { checkWhetherAGivenNumberIsEvenOrOdd } from './algorithms/rest/maths/check-whether-a-given-number-is-even-or-odd.js';
import { convertBinaryToDecimal } from './algorithms/rest/maths/convert-binary-to-decimal.js';
import { convertBinaryToOctal } from './algorithms/rest/maths/convert-binary-to-octal.js';
import { convertOctalToBinary } from './algorithms/rest/maths/convert-octal-to-binary.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 107 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_107 = [
  checkIfANumberIsAnAbundantNumber,
  convertBinaryToDecimal,
  convertBinaryToOctal,
  convertOctalToBinary,
  checkWhetherAGivenNumberIsEvenOrOdd,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
