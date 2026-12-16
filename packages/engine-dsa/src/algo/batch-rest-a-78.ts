import { countOccurrencesOfATargetI } from './algorithms/rest-a/arrays/count-occurrences-of-a-target-i.js';
import { doubleEveryElement } from './algorithms/rest-a/arrays/double-every-element.js';
import { mainDiagonalSum } from './algorithms/rest-a/arrays/main-diagonal-sum.js';
import { secondaryDiagonalSum } from './algorithms/rest-a/arrays/secondary-diagonal-sum.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch A-78 (builder A): rows t1408–t1412 from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running. t1411 Count Up II is not added: it is the same problem as
 * algorithms/rest-a/recursion/print-1-to-n-using-recursion.ts (print-1-to-n-using-recursion, t0993).
 */
export const BATCH_REST_A_78 = [
  countOccurrencesOfATargetI,
  doubleEveryElement,
  mainDiagonalSum,
  secondaryDiagonalSum,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
