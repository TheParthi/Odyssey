import { convertDecimalToBinaryNumber } from './algorithms/rest/maths/convert-decimal-to-binary-number.js';
import { convertDecimalToOctalNumber } from './algorithms/rest/maths/convert-decimal-to-octal-number.js';
import { differentSeries } from './algorithms/rest/maths/different-series.js';
import { factorsOfAGivenNumber } from './algorithms/rest/maths/factors-of-a-given-number.js';
import { gameOfNim } from './algorithms/rest/maths/game-of-nim.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 108 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_108 = [
  convertDecimalToBinaryNumber,
  gameOfNim,
  differentSeries,
  convertDecimalToOctalNumber,
  factorsOfAGivenNumber,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
