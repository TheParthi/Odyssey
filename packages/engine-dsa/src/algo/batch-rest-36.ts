import { shortestDistanceToTargetColor } from './algorithms/rest/binary-search/shortest-distance-to-target-color.js';
import { searchInASortedArrayOfUnknownSize } from './algorithms/rest/binary-search/search-in-a-sorted-array-of-unknown-size.js';
import { kthSmallestSubarraySum } from './algorithms/rest/binary-search/kth-smallest-subarray-sum.js';
import { maximumNumberOfIntegersToChooseFromARangeIi } from './algorithms/rest/binary-search/maximum-number-of-integers-to-choose-from-a-range-ii.js';
import { maximumFontToFitASentenceInAScreen } from './algorithms/rest/binary-search/maximum-font-to-fit-a-sentence-in-a-screen.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 36 (builder C): binary-search problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_36 = [shortestDistanceToTargetColor, searchInASortedArrayOfUnknownSize, kthSmallestSubarraySum, maximumNumberOfIntegersToChooseFromARangeIi, maximumFontToFitASentenceInAScreen] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
