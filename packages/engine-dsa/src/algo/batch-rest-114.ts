import { curry } from './algorithms/rest/fundamentals/curry.js';
import { dateRangeGenerator } from './algorithms/rest/fundamentals/date-range-generator.js';
import { beautifulPairs } from './algorithms/rest/maths/beautiful-pairs.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 114 (builder C): a maths problem and two JavaScript-function problems (modelled as
 * data in, plain data out) from the owner's list that are not on the Odyssey Sheet. Each is built
 * with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace is its own
 * listing running.
 */
export const BATCH_REST_114 = [beautifulPairs, curry, dateRangeGenerator] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
