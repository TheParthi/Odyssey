import { candyCrush } from './algorithms/rest/arrays/candy-crush.js';
import { designTicTacToe } from './algorithms/rest/arrays/design-tic-tac-toe.js';
import { distinctNumbersInEachSubarray } from './algorithms/rest/arrays/distinct-numbers-in-each-subarray.js';
import { dotProductOfTwoSparseVectors } from './algorithms/rest/arrays/dot-product-of-two-sparse-vectors.js';
import { sparseMatrixMultiplication } from './algorithms/rest/arrays/sparse-matrix-multiplication.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 2 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running. Two are design problems: the listing declares the class and solve
 * replays the operations against it.
 */
export const BATCH_REST_02 = [
  distinctNumbersInEachSubarray,
  designTicTacToe,
  candyCrush,
  dotProductOfTwoSparseVectors,
  sparseMatrixMultiplication,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
