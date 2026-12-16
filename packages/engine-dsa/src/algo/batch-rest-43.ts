import { designHitCounter } from './algorithms/rest/stack-queue/design-hit-counter.js';
import { designSnakeGame } from './algorithms/rest/stack-queue/design-snake-game.js';
import { findTheCelebrity } from './algorithms/rest/stack-queue/find-the-celebrity.js';
import { movingAverageFromDataStream } from './algorithms/rest/stack-queue/moving-average-from-data-stream.js';
import { ternaryExpressionParser } from './algorithms/rest/stack-queue/ternary-expression-parser.js';
import type { AlgorithmDef } from './types.js';

/**
 * Rest batch 43 (builder C): stack and queue design problems from the owner's list that are not
 * on the Odyssey Sheet. Each is built with the instrumented-listing engine in
 * algorithms/rest/engine.ts, so its trace is its own listing running.
 */
export const BATCH_REST_43 = [
  designHitCounter,
  ternaryExpressionParser,
  movingAverageFromDataStream,
  findTheCelebrity,
  designSnakeGame,
] as unknown as ReadonlyArray<AlgorithmDef<never, never>>;
