import { addTwoFractions } from './algorithms/rest/maths/add-two-fractions.js';
import { armstrongNumberPowerSum } from './algorithms/rest/maths/armstrong-number-power-sum.js';
import { confusingNumber } from './algorithms/rest/maths/confusing-number.js';
import { numberOfDaysInAMonth } from './algorithms/rest/maths/number-of-days-in-a-month.js';
import { sumOfDigitsInTheMinimumNumber } from './algorithms/rest/maths/sum-of-digits-in-the-minimum-number.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 110 (builder C): maths problems from the owner's list that are not on the Odyssey
 * Sheet. Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its
 * trace is its own listing running.
 */
export const BATCH_REST_110 = [addTwoFractions, armstrongNumberPowerSum, confusingNumber, numberOfDaysInAMonth, sumOfDigitsInTheMinimumNumber] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
