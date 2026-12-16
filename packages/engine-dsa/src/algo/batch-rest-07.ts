import { elementsInArrayAfterRemovingAndReplacingElements } from './algorithms/rest/arrays/elements-in-array-after-removing-and-replacing-elements.js';
import { furthestEmptyPlotFromBuildings } from './algorithms/rest/arrays/furthest-empty-plot-from-buildings.js';
import { longestSemiRepeatingSubarray } from './algorithms/rest/arrays/longest-semi-repeating-subarray.js';
import { numberOfCornerRectangles } from './algorithms/rest/arrays/number-of-corner-rectangles.js';
import { removeAllOnesWithRowAndColumnFlips } from './algorithms/rest/arrays/remove-all-ones-with-row-and-column-flips.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 7 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_07 = [
  numberOfCornerRectangles,
  removeAllOnesWithRowAndColumnFlips,
  longestSemiRepeatingSubarray,
  elementsInArrayAfterRemovingAndReplacingElements,
  furthestEmptyPlotFromBuildings,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
