import { addTwoPolynomialsRepresentedAsLinkedLists } from './algorithms/rest/linked-list/add-two-polynomials-represented-as-linked-lists.js';
import { convertDoublyLinkedListToArrayI } from './algorithms/rest/linked-list/convert-doubly-linked-list-to-array-i.js';
import { plusOneLinkedList } from './algorithms/rest/linked-list/plus-one-linked-list.js';
import { printImmutableLinkedListInReverse } from './algorithms/rest/linked-list/print-immutable-linked-list-in-reverse.js';
import { removeDuplicatesFromAnUnsortedLinkedList } from './algorithms/rest/linked-list/remove-duplicates-from-an-unsorted-linked-list.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 40 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_40 = [
  plusOneLinkedList,
  removeDuplicatesFromAnUnsortedLinkedList,
  addTwoPolynomialsRepresentedAsLinkedLists,
  printImmutableLinkedListInReverse,
  convertDoublyLinkedListToArrayI,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
