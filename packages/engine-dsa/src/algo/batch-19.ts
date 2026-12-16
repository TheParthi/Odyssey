import { connectedComponents, floodFill, graphTraversal, numberOfEnclaves, numberOfProvinces } from './algorithms/graph/graph-1.js';
import { bipartite, cycleUndirected, distinctIslands, islands8, nearestOne, rottenOranges, surroundedRegions } from './algorithms/graph/graph-2.js';
import { alienDictionary, courseSchedule, courseScheduleII, cycleDirected, eventualSafeStates, topoSort } from './algorithms/graph/graph-3.js';
import { printShortestPath, shortestPathDag, shortestPathUnit, wordLadder, wordLadderII } from './algorithms/graph/graph-4.js';
import { bellmanFord, binaryMazeDistance, cheapestFlightKStops, minEffortPath, minMultiplications, waysToArrive } from './algorithms/graph/graph-5.js';
import { cityFewestNeighbours, floydWarshall, mstWeight, networkConnectedOps, networkDelay, swimRisingWater } from './algorithms/graph/graph-6.js';
import { accountsMerge, articulationPoints, bridgesInGraph, islandsII, kosarajuScc, makingLargeIsland, mostStonesRemoved } from './algorithms/graph/graph-7.js';
import type { AlgorithmDef } from './types.js';

/** Batch 19: Odyssey Sheet positions 379–423 (graphs), in sheet order. Position 382 is islands-8dir (TUF counts diagonal neighbours); the 4-direction 'islands' stays registered as a LeetCode-200 extra. */
export const BATCH_19 = [
  graphTraversal,
  connectedComponents,
  numberOfProvinces,
  islands8,
  floodFill,
  numberOfEnclaves,
  rottenOranges,
  nearestOne,
  surroundedRegions,
  distinctIslands,
  cycleUndirected,
  bipartite,
  topoSort,
  cycleDirected,
  eventualSafeStates,
  courseSchedule,
  courseScheduleII,
  alienDictionary,
  shortestPathDag,
  shortestPathUnit,
  wordLadder,
  wordLadderII,
  printShortestPath,
  binaryMazeDistance,
  minEffortPath,
  cheapestFlightKStops,
  minMultiplications,
  waysToArrive,
  bellmanFord,
  floydWarshall,
  cityFewestNeighbours,
  networkDelay,
  swimRisingWater,
  // 413 is the MST lesson; 414 is dsu (registry).
  mstWeight,
  networkConnectedOps,
  accountsMerge,
  islandsII,
  makingLargeIsland,
  mostStonesRemoved,
  kosarajuScc,
  bridgesInGraph,
  articulationPoints,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
