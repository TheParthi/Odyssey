import type { BankProblem } from '../types.js';
import { p013 } from './p013-shared-cache-policy.js';
import { p014 } from './p014-longest-prefix.js';
import { p017 } from './p017-drain-backends.js';
import { p018 } from './p018-smoothed-latency.js';
import { p019 } from './p019-least-requests.js';
import { p022 } from './p022-idempotent-requests.js';
import { p023 } from './p023-jwt-time-claims.js';
import { p024 } from './p024-gateway-routes.js';
import { p025 } from './p025-dataloader-batching.js';
import { p029 } from './p029-sliding-log-limiter.js';
import { p030 } from './p030-token-bucket.js';
import { p045 } from './p045-coalesce-misses.js';
import p013src from './p013-shared-cache-policy.ts?raw';
import p014src from './p014-longest-prefix.ts?raw';
import p017src from './p017-drain-backends.ts?raw';
import p018src from './p018-smoothed-latency.ts?raw';
import p019src from './p019-least-requests.ts?raw';
import p022src from './p022-idempotent-requests.ts?raw';
import p023src from './p023-jwt-time-claims.ts?raw';
import p024src from './p024-gateway-routes.ts?raw';
import p025src from './p025-dataloader-batching.ts?raw';
import p029src from './p029-sliding-log-limiter.ts?raw';
import p030src from './p030-token-bucket.ts?raw';
import p045src from './p045-coalesce-misses.ts?raw';

/**
 * Batch 2 (2026-12-07): the free rows among the checklist's networking-level, load-balancing and
 * API problems — 13, 14, 17, 18, 19, 22, 23, 24, 25, 29, 30 and 45. Premium-marked rows in the
 * same sections (15, 16, 20, 21, 31–34) are left catalogued under the owner's locked-problem rule.
 */
export const BATCH_02: ReadonlyArray<BankProblem<never, never>> = [
  p013,
  p014,
  p017,
  p018,
  p019,
  p022,
  p023,
  p024,
  p025,
  p029,
  p030,
  p045,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_02: Readonly<Record<string, string>> = {
  'sd-013': p013src,
  'sd-014': p014src,
  'sd-017': p017src,
  'sd-018': p018src,
  'sd-019': p019src,
  'sd-022': p022src,
  'sd-023': p023src,
  'sd-024': p024src,
  'sd-025': p025src,
  'sd-029': p029src,
  'sd-030': p030src,
  'sd-045': p045src,
};
