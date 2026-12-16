import { maximumNumberOfAcceptedInvitations } from './algorithms/rest/graphs/maximum-number-of-accepted-invitations.js';
import { minimumCostToBuyApples } from './algorithms/rest/graphs/minimum-cost-to-buy-apples.js';
import { sequenceReconstruction } from './algorithms/rest/graphs/sequence-reconstruction.js';
import { shortestPathInAHiddenGrid } from './algorithms/rest/graphs/shortest-path-in-a-hidden-grid.js';
import { theEarliestMomentWhenEveryoneBecomeFriends } from './algorithms/rest/graphs/the-earliest-moment-when-everyone-become-friends.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 62 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_62 = [
  theEarliestMomentWhenEveryoneBecomeFriends,
  shortestPathInAHiddenGrid,
  maximumNumberOfAcceptedInvitations,
  minimumCostToBuyApples,
  sequenceReconstruction,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
