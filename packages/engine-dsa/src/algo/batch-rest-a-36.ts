import { evenOddGame } from './algorithms/rest-a/greedy/even-odd-game.js';
import { maximumCoinsYouCanCollect } from './algorithms/rest-a/greedy/maximum-coins-you-can-collect.js';
import { vowelsSubstringGame } from './algorithms/rest-a/maths/vowels-substring-game.js';
import { modeOfEverySlidingWindow } from './algorithms/rest-a/ordered/mode-of-every-sliding-window.js';
import { yetAnotherBrokenKeyboard } from './algorithms/rest-a/strings/yet-another-broken-keyboard.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest-A batch 36 (builder A): problems from the owner's list that are not on the Odyssey Sheet.
 * Each is built with the instrumented-listing engine in algorithms/rest/engine.ts, so its trace
 * is its own listing running.
 */
export const BATCH_REST_A_36 = [
  modeOfEverySlidingWindow,
  vowelsSubstringGame,
  maximumCoinsYouCanCollect,
  yetAnotherBrokenKeyboard,
  evenOddGame,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
