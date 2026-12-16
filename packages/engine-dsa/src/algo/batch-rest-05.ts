import { countPositionsOnStreetWithRequiredBrightness } from './algorithms/rest/arrays/count-positions-on-street-with-required-brightness.js';
import { numberOfSpacesCleaningRobotCleaned } from './algorithms/rest/arrays/number-of-spaces-cleaning-robot-cleaned.js';
import { numberOfUniqueFlavorsAfterSharingKCandies } from './algorithms/rest/arrays/number-of-unique-flavors-after-sharing-k-candies.js';
import { pourWater } from './algorithms/rest/arrays/pour-water.js';
import { productOfTwoRunLengthEncodedArrays } from './algorithms/rest/arrays/product-of-two-run-length-encoded-arrays.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 5 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_05 = [
  productOfTwoRunLengthEncodedArrays,
  numberOfSpacesCleaningRobotCleaned,
  numberOfUniqueFlavorsAfterSharingKCandies,
  pourWater,
  countPositionsOnStreetWithRequiredBrightness,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
