import { convertDoublyLinkedListToArrayIi } from './algorithms/rest/linked-list/convert-doubly-linked-list-to-array-ii.js';
import { linkedListFrequency } from './algorithms/rest/linked-list/linked-list-frequency.js';
import { removeBadElementsInLinkedList } from './algorithms/rest/linked-list/remove-bad-elements-in-linked-list.js';
import { sortLinkedListAlreadySortedUsingAbsoluteValues } from './algorithms/rest/linked-list/sort-linked-list-already-sorted-using-absolute-values.js';
import { specialLinkedList } from './algorithms/rest/linked-list/special-linked-list.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 41 (builder C): linked-list problems from the owner's list that are not on the
 * Odyssey Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts,
 * so its trace is its own listing running.
 */
export const BATCH_REST_41 = [
  specialLinkedList,
  removeBadElementsInLinkedList,
  sortLinkedListAlreadySortedUsingAbsoluteValues,
  convertDoublyLinkedListToArrayIi,
  linkedListFrequency,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
