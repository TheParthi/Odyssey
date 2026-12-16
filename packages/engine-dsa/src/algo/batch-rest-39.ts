import { minimumRelativeLossAfterBuyingChocolates } from './algorithms/rest/binary-search/minimum-relative-loss-after-buying-chocolates.js';
import { minimumTimeToEatAllGrains } from './algorithms/rest/binary-search/minimum-time-to-eat-all-grains.js';
import { smallestRectangleEnclosingBlackPixels } from './algorithms/rest/binary-search/smallest-rectangle-enclosing-black-pixels.js';
import { deleteNodeInALinkedListO1 } from './algorithms/rest/linked-list/delete-node-in-a-linked-list-o1.js';
import { insertIntoASortedCircularLinkedList } from './algorithms/rest/linked-list/insert-into-a-sorted-circular-linked-list.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 39 (builder C): problems from the owner's list that are not on the Odyssey Sheet,
 * most-asked topics first. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_39 = [
  smallestRectangleEnclosingBlackPixels,
  minimumTimeToEatAllGrains,
  minimumRelativeLossAfterBuyingChocolates,
  deleteNodeInALinkedListO1,
  insertIntoASortedCircularLinkedList,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
