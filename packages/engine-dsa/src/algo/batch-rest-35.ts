import { findTheIndexOfTheLargeInteger } from './algorithms/rest/binary-search/find-the-index-of-the-large-integer.js';
import { maximumCoinsHeroesCanCollect } from './algorithms/rest/binary-search/maximum-coins-heroes-can-collect.js';
import { maximumNumberOfUpgradableServers } from './algorithms/rest/binary-search/maximum-number-of-upgradable-servers.js';
import { medianOfARowWiseSortedMatrix } from './algorithms/rest/binary-search/median-of-a-row-wise-sorted-matrix.js';
import { pourWaterBetweenBucketsToMakeWaterLevelsEqual } from './algorithms/rest/binary-search/pour-water-between-buckets-to-make-water-levels-equal.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 35 (builder C): binary-search problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_35 = [findTheIndexOfTheLargeInteger, maximumCoinsHeroesCanCollect, maximumNumberOfUpgradableServers, medianOfARowWiseSortedMatrix, pourWaterBetweenBucketsToMakeWaterLevelsEqual] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
