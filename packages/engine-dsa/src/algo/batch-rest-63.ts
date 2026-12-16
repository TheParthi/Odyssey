import { applySubstitutions } from './algorithms/rest/graphs/apply-substitutions.js';
import { connectingCitiesWithMinimumCost } from './algorithms/rest/graphs/connecting-cities-with-minimum-cost.js';
import { minimumCostToReachCityWithDiscounts } from './algorithms/rest/graphs/minimum-cost-to-reach-city-with-discounts.js';
import { minimumPathCostInAHiddenGrid } from './algorithms/rest/graphs/minimum-path-cost-in-a-hidden-grid.js';
import { unitConversion } from './algorithms/rest/graphs/unit-conversion.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 63 (builder C): graph problems from the owner's list that are not on the Odyssey
 * Sheet — discounts on tolls, the hidden-grid robot, placeholder substitution, unit conversion
 * and the cheapest city network. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_63 = [
  minimumCostToReachCityWithDiscounts,
  minimumPathCostInAHiddenGrid,
  applySubstitutions,
  unitConversion,
  connectingCitiesWithMinimumCost,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
