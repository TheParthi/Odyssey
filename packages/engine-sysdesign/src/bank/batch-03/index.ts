import type { BankProblem } from '../types.js';
import { p026 } from './p026-graphql-cost.js';
import { p027 } from './p027-grpc-deadline.js';
import { p028 } from './p028-protobuf-varint.js';
import { p035 } from './p035-retry-outcomes.js';
import { p036 } from './p036-idempotent-consumer.js';
import { p037 } from './p037-ordered-cdc.js';
import { p038 } from './p038-long-poll-cursor.js';
import { p039 } from './p039-delayed-priority-queue.js';
import { p040 } from './p040-visibility-timeout.js';
import { p044 } from './p044-versioned-invalidation.js';
import p026src from './p026-graphql-cost.ts?raw';
import p027src from './p027-grpc-deadline.ts?raw';
import p028src from './p028-protobuf-varint.ts?raw';
import p035src from './p035-retry-outcomes.ts?raw';
import p036src from './p036-idempotent-consumer.ts?raw';
import p037src from './p037-ordered-cdc.ts?raw';
import p038src from './p038-long-poll-cursor.ts?raw';
import p039src from './p039-delayed-priority-queue.ts?raw';
import p040src from './p040-visibility-timeout.ts?raw';
import p044src from './p044-versioned-invalidation.ts?raw';

/**
 * Batch 3 (2026-12-07): the remaining free rows filed under Caching (26, 27, 28, 44) and the free
 * Communication Patterns rows (35–40). Premium-marked 41–43 stay catalogued.
 */
export const BATCH_03: ReadonlyArray<BankProblem<never, never>> = [
  p026,
  p027,
  p028,
  p035,
  p036,
  p037,
  p038,
  p039,
  p040,
  p044,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_03: Readonly<Record<string, string>> = {
  'sd-026': p026src,
  'sd-027': p027src,
  'sd-028': p028src,
  'sd-035': p035src,
  'sd-036': p036src,
  'sd-037': p037src,
  'sd-038': p038src,
  'sd-039': p039src,
  'sd-040': p040src,
  'sd-044': p044src,
};
