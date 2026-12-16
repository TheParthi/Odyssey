import { maximumProduct } from './algorithms/rest-a/greedy/maximum-product.js';
import { candyStore } from './algorithms/rest-a/maths/candy-store.js';
import { commonDivisors } from './algorithms/rest-a/maths/common-divisors.js';
import { countEmployeesUnderEachManager } from './algorithms/rest-a/nary/count-employees-under-each-manager.js';
import { wonderValue } from './algorithms/rest-a/strings/wonder-value.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 24 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_24 = [
  wonderValue,
  maximumProduct,
  candyStore,
  countEmployeesUnderEachManager,
  commonDivisors,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
