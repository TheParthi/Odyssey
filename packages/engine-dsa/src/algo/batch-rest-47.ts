import { binaryTreeToDoublyLinkedList } from './algorithms/rest/trees/binary-tree-to-doubly-linked-list.js';
import { populatingNextRightPointersInEachNode } from './algorithms/rest/trees/populating-next-right-pointers-in-each-node.js';
import { convertJsonStringToObject } from './algorithms/rest/stack-queue/convert-json-string-to-object.js';
import { findSortedSubmatricesWithMaximumElementAtMostK } from './algorithms/rest/stack-queue/find-sorted-submatrices-with-maximum-element-at-most-k.js';
import { minimumNumberOfCoinsForFruitsIi } from './algorithms/rest/stack-queue/minimum-number-of-coins-for-fruits-ii.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 47 (builder C): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_47 = [
  minimumNumberOfCoinsForFruitsIi,
  convertJsonStringToObject,
  findSortedSubmatricesWithMaximumElementAtMostK,
  populatingNextRightPointersInEachNode,
  binaryTreeToDoublyLinkedList,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
