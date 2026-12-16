import { calculateFrequencyOfCharactersInAString } from './algorithms/rest/hashing/calculate-frequency-of-characters-in-a-string.js';
import { designVideoSharingPlatform } from './algorithms/rest/hashing/design-video-sharing-platform.js';
import { maximizeTheBeautyOfTheGarden } from './algorithms/rest/hashing/maximize-the-beauty-of-the-garden.js';
import { maximumPointsOnALine } from './algorithms/rest/hashing/maximum-points-on-a-line.js';
import { splitArrayWithEqualSum } from './algorithms/rest/hashing/split-array-with-equal-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 25 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_25 = [
  calculateFrequencyOfCharactersInAString,
  maximumPointsOnALine,
  splitArrayWithEqualSum,
  maximizeTheBeautyOfTheGarden,
  designVideoSharingPlatform,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
