import { bestMeetingPoint } from './algorithms/rest/maths/best-meeting-point.js';
import { checkWhetherANumberIsPositiveOrNegative } from './algorithms/rest/maths/check-whether-a-number-is-positive-or-negative.js';
import { distributeCandiesAmongChildrenIii } from './algorithms/rest/maths/distribute-candies-among-children-iii.js';
import { erectTheFenceIi } from './algorithms/rest/maths/erect-the-fence-ii.js';
import { remove9 } from './algorithms/rest/maths/remove-9.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 113 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_113 = [
  checkWhetherANumberIsPositiveOrNegative,
  bestMeetingPoint,
  distributeCandiesAmongChildrenIii,
  erectTheFenceIi,
  remove9,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
