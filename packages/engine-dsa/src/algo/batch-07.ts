import { insertionSort } from './algorithms/insertion-sort.js';
import {
  bubbleSort,
  mergeSort,
  quickSort,
  recursiveBubbleSort,
  recursiveInsertionSort,
  selectionSort,
} from './algorithms/sorting/sorts.js';
import type { AlgorithmDef } from './types.js';

/** Batch 7: the A2Z sheet's sorting step (positions 84–90), in sheet order. Insertion sort is the upgraded legacy problem. */
export const BATCH_07 = [
  selectionSort,
  bubbleSort,
  mergeSort,
  quickSort,
  recursiveBubbleSort,
  recursiveInsertionSort,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;

/** Kept for the lint pre-check; insertion sort is already registered with the legacy set. */
export const BATCH_07_UPGRADED = [insertionSort] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
