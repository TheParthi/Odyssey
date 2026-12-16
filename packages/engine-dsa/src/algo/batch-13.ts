import { checkIthBit, checkOddBit, countSetBits, minBitFlips, powerOfTwo, setRightmostUnsetBit, swapTwoNumbers } from './algorithms/bits/bits-basics.js';
import { divideTwoIntegers, powerSetBits, singleNumberII, singleNumberIII, xorRange } from './algorithms/bits/bits-2.js';
import type { AlgorithmDef } from './types.js';

/** Batch 13: Odyssey Sheet positions 240–252 (bit manipulation), in sheet order. (Batch 12 is the linked-list step, 191–238.) */
export const BATCH_13 = [
  checkIthBit,
  checkOddBit,
  powerOfTwo,
  countSetBits,
  setRightmostUnsetBit,
  swapTwoNumbers,
  minBitFlips,
  singleNumberII,
  singleNumberIII,
  divideTwoIntegers,
  powerSetBits,
  xorRange,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
