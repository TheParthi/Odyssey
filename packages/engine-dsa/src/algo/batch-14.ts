import { assignCookies, fractionalKnapsack, jobSequencing, jumpGame, lemonadeChange, shortestJobFirst } from './algorithms/greedy/greedy-1.js';
import { candy, jumpGameII } from './algorithms/greedy/greedy-3.js';
import { insertInterval, mergeIntervals, minPlatforms, nonOverlappingIntervals, validParenthesisStar } from './algorithms/greedy/greedy-2.js';
import type { AlgorithmDef } from './types.js';

/** Batch 14: Odyssey Sheet positions 253–266 (greedy), in sheet order. */
export const BATCH_14 = [
  assignCookies,
  lemonadeChange,
  fractionalKnapsack,
  jumpGame,
  shortestJobFirst,
  jobSequencing,
  nonOverlappingIntervals,
  insertInterval,
  mergeIntervals,
  minPlatforms,
  validParenthesisStar,
  candy,
  jumpGameII,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
