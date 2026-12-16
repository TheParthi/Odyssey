import type { BankProblem } from '../types.js';
import { p112 } from './p112-partial-bff.js';
import { p113 } from './p113-bulkhead-admission.js';
import { p114 } from './p114-circuit-breaker.js';
import { p118 } from './p118-etl-pipeline.js';
import { p119 } from './p119-mapreduce-top-word.js';
import { p120 } from './p120-cdc-materialized-view.js';
import { p127 } from './p127-canary-evaluate.js';
import { p128 } from './p128-sticky-flag-buckets.js';
import { p129 } from './p129-blue-green-audit.js';
import { p130 } from './p130-canary-health-windows.js';
import p112src from './p112-partial-bff.ts?raw';
import p113src from './p113-bulkhead-admission.ts?raw';
import p114src from './p114-circuit-breaker.ts?raw';
import p118src from './p118-etl-pipeline.ts?raw';
import p119src from './p119-mapreduce-top-word.ts?raw';
import p120src from './p120-cdc-materialized-view.ts?raw';
import p127src from './p127-canary-evaluate.ts?raw';
import p128src from './p128-sticky-flag-buckets.ts?raw';
import p129src from './p129-blue-green-audit.ts?raw';
import p130src from './p130-canary-health-windows.ts?raw';

/**
 * Batch 7 (2026-12-07): the free Microservices (112–114), Big Data Processing (118–120) and Deployment Patterns (127–130) rows.
 */
export const BATCH_07: ReadonlyArray<BankProblem<never, never>> = [
  p112,
  p113,
  p114,
  p118,
  p119,
  p120,
  p127,
  p128,
  p129,
  p130,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_07: Readonly<Record<string, string>> = {
  'sd-112': p112src,
  'sd-113': p113src,
  'sd-114': p114src,
  'sd-118': p118src,
  'sd-119': p119src,
  'sd-120': p120src,
  'sd-127': p127src,
  'sd-128': p128src,
  'sd-129': p129src,
  'sd-130': p130src,
};
