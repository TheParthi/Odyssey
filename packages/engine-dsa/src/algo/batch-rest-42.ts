import { countNodesInLinkedList } from './algorithms/rest/linked-list/count-nodes-in-linked-list.js';
import { deleteNNodesAfterMNodesOfALinkedList } from './algorithms/rest/linked-list/delete-n-nodes-after-m-nodes-of-a-linked-list.js';
import { winnerOfTheLinkedListGame } from './algorithms/rest/linked-list/winner-of-the-linked-list-game.js';
import { maximumOfMinimumsForEveryWindowSize } from './algorithms/rest/stack-queue/maximum-of-minimums-for-every-window-size.js';
import { sortAStack } from './algorithms/rest/stack-queue/sort-a-stack.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 42 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_42 = [
  deleteNNodesAfterMNodesOfALinkedList,
  winnerOfTheLinkedListGame,
  countNodesInLinkedList,
  sortAStack,
  maximumOfMinimumsForEveryWindowSize,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
