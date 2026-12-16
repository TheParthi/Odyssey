import { minimumTrainerBattles } from './algorithms/rest-a/graphs/minimum-trainer-battles.js';
import { stargateTravel } from './algorithms/rest-a/graphs/stargate-travel.js';
import { pureVirtuality } from './algorithms/rest-a/fundamentals/pure-virtuality.js';
import { safeOverride } from './algorithms/rest-a/fundamentals/safe-override.js';
import { hierarchyTree } from './algorithms/rest-a/nary/hierarchy-tree.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-51 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_51 = [
  safeOverride,
  pureVirtuality,
  minimumTrainerBattles,
  stargateTravel,
  hierarchyTree,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
