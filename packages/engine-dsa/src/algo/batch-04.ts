import { armstrongNumber, countDigits, countOddDigits, largestDigit, palindromeNumber, reverseNumber } from './algorithms/maths/digits.js';
import { checkPrime, countPrimes, divisors, factorial, gcd, lcm, perfectNumber } from './algorithms/maths/divisors.js';
import type { AlgorithmDef } from './types.js';

/** Batch 4: the A2Z sheet's Basic Maths (positions 44–56), in sheet order, each with brute (and better) approaches. */
export const BATCH_04 = [
  countDigits,
  countOddDigits,
  reverseNumber,
  palindromeNumber,
  largestDigit,
  factorial,
  armstrongNumber,
  perfectNumber,
  checkPrime,
  countPrimes,
  gcd,
  lcm,
  divisors,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
