import type { BankProblem } from '../types.js';
import { p140 } from './p140-label-cardinality.js';
import { p141 } from './p141-counter-rate-resets.js';
import { p142 } from './p142-service-dependency-map.js';
import { p143 } from './p143-redact-log-fields.js';
import { p144 } from './p144-tail-sampling.js';
import { p145 } from './p145-trace-critical-path.js';
import { p146 } from './p146-span-exclusive-time.js';
import { p150 } from './p150-credential-rotation.js';
import p140src from './p140-label-cardinality.ts?raw';
import p141src from './p141-counter-rate-resets.ts?raw';
import p142src from './p142-service-dependency-map.ts?raw';
import p143src from './p143-redact-log-fields.ts?raw';
import p144src from './p144-tail-sampling.ts?raw';
import p145src from './p145-trace-critical-path.ts?raw';
import p146src from './p146-span-exclusive-time.ts?raw';
import p150src from './p150-credential-rotation.ts?raw';

/**
 * Batch 13 (2026-12-07): last Premium-marked rows 140–146 and 150 (Observability, Security), built as Odyssey originals inspired by the topic. Completes 150/150.
 */
export const BATCH_13: ReadonlyArray<BankProblem<never, never>> = [
  p140,
  p141,
  p142,
  p143,
  p144,
  p145,
  p146,
  p150,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_13: Readonly<Record<string, string>> = {
  'sd-140': p140src,
  'sd-141': p141src,
  'sd-142': p142src,
  'sd-143': p143src,
  'sd-144': p144src,
  'sd-145': p145src,
  'sd-146': p146src,
  'sd-150': p150src,
};
