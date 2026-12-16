import { bitwiseOrOfAdjacentElements } from './algorithms/rest/bits/bitwise-or-of-adjacent-elements.js';
import { convertANumberToHexadecimal } from './algorithms/rest/bits/convert-a-number-to-hexadecimal.js';
import { countSetCost } from './algorithms/rest/bits/count-set-cost.js';
import { removeAllOnesWithRowAndColumnFlipsII } from './algorithms/rest/bits/remove-all-ones-with-row-and-column-flips-ii.js';
import { twinNumbers } from './algorithms/rest/bits/twin-numbers.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 96 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_96 = [countSetCost, removeAllOnesWithRowAndColumnFlipsII, twinNumbers, convertANumberToHexadecimal, bitwiseOrOfAdjacentElements] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
