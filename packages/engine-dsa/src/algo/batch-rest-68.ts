import { fourKeysKeyboard } from './algorithms/rest/dp/4-keys-keyboard.js';
import { flipGameII } from './algorithms/rest/dp/flip-game-ii.js';
import { maximumProfitFromTradingStocks } from './algorithms/rest/dp/maximum-profit-from-trading-stocks.js';
import { paintFence } from './algorithms/rest/dp/paint-fence.js';
import { paintHouse } from './algorithms/rest/dp/paint-house.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 68 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_68 = [paintHouse, maximumProfitFromTradingStocks, paintFence, fourKeysKeyboard, flipGameII] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
