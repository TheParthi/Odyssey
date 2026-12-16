import { swapUsingBitwiseXor } from './algorithms/rest-a/bits/swap-using-bitwise-xor.js';
import { optimalItemSelection } from './algorithms/rest-a/dp/optimal-item-selection.js';
import { tokenGame } from './algorithms/rest-a/dp/token-game.js';
import { kThBeautifulString } from './algorithms/rest-a/maths/k-th-beautiful-string.js';
import { randomTeams } from './algorithms/rest-a/maths/random-teams.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 35 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_35 = [
  swapUsingBitwiseXor,
  randomTeams,
  kThBeautifulString,
  tokenGame,
  optimalItemSelection,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
