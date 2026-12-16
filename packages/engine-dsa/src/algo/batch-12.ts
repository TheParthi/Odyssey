import { llDeleteHead, llDeleteKth, llDeleteTail, llDeleteValue, llInsertHead, llTraversal } from './algorithms/linked-list/ll-basics-1.js';
import { dllDeleteKth, dllDeleteTail, dllFromArray, llInsertBeforeValue, llInsertKth, llInsertTail, llLength, llSearch } from './algorithms/linked-list/ll-basics-2.js';
import { dllDeleteHead, dllInsertBeforeHead, dllInsertBeforeKth, dllInsertBeforeNode, dllInsertBeforeTail, dllRemoveNode, dllReverse } from './algorithms/linked-list/dll-basics.js';
import { dllDeleteKey, dllPairsSum, dllRemoveDuplicates, llCloneRandom } from './algorithms/linked-list/ll-hard-2.js';
import { llFlatten, llLoopLength, llMergeSorted, llReverseKGroup, llRotate, llSort } from './algorithms/linked-list/ll-hard-1.js';
import { llDeleteMiddle, llDetectLoop, llIntersection, llLoopStart, llMiddle, llPalindrome } from './algorithms/linked-list/ll-medium-2.js';
import { llAddOne, llAddTwoNumbers, llOddEven, llRemoveNthFromEnd, llSort012 } from './algorithms/linked-list/ll-medium-1.js';
import type { AlgorithmDef } from './types.js';

/** Batch 12: Odyssey Sheet positions 191–238 (linked lists, singly and doubly), in sheet order. */
export const BATCH_12 = [
  llTraversal,
  llDeleteHead,
  llDeleteTail,
  llDeleteKth,
  llDeleteValue,
  llInsertHead,
  llInsertTail,
  llInsertKth,
  llInsertBeforeValue,
  llLength,
  llSearch,
  dllFromArray,
  dllDeleteTail,
  dllDeleteKth,
  dllRemoveNode,
  dllInsertBeforeHead,
  dllInsertBeforeTail,
  dllInsertBeforeKth,
  dllInsertBeforeNode,
  dllDeleteHead,
  dllReverse,
  llAddTwoNumbers,
  llOddEven,
  llSort012,
  llRemoveNthFromEnd,
  llAddOne,
  llMiddle,
  llDeleteMiddle,
  llPalindrome,
  llIntersection,
  llDetectLoop,
  llLoopStart,
  llLoopLength,
  llReverseKGroup,
  llRotate,
  llMergeSorted,
  llFlatten,
  llSort,
  llCloneRandom,
  dllDeleteKey,
  dllRemoveDuplicates,
  dllPairsSum,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
