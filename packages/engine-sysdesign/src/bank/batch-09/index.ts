import type { BankProblem } from '../types.js';
import { p015 } from './p015-reverse-proxy-routes.js';
import { p016 } from './p016-tcp-reassembly.js';
import { p020 } from './p020-power-of-two-choices.js';
import { p021 } from './p021-smooth-weighted-rr.js';
import { p031 } from './p031-stable-cursor-pagination.js';
import { p032 } from './p032-protobuf-evolution.js';
import { p033 } from './p033-hierarchical-quotas.js';
import { p034 } from './p034-refresh-token-reuse.js';
import { p041 } from './p041-contiguous-offsets.js';
import { p042 } from './p042-topic-wildcards.js';
import { p043 } from './p043-webhook-retries.js';
import { p050 } from './p050-phrase-query.js';
import p015src from './p015-reverse-proxy-routes.ts?raw';
import p016src from './p016-tcp-reassembly.ts?raw';
import p020src from './p020-power-of-two-choices.ts?raw';
import p021src from './p021-smooth-weighted-rr.ts?raw';
import p031src from './p031-stable-cursor-pagination.ts?raw';
import p032src from './p032-protobuf-evolution.ts?raw';
import p033src from './p033-hierarchical-quotas.ts?raw';
import p034src from './p034-refresh-token-reuse.ts?raw';
import p041src from './p041-contiguous-offsets.ts?raw';
import p042src from './p042-topic-wildcards.ts?raw';
import p043src from './p043-webhook-retries.ts?raw';
import p050src from './p050-phrase-query.ts?raw';

/**
 * Batch 9 (2026-12-07): first 12 Premium-marked rows, built as Odyssey originals inspired by the topic (15, 16, 20, 21, 31–34, 41–43, 50).
 */
export const BATCH_09: ReadonlyArray<BankProblem<never, never>> = [
  p015,
  p016,
  p020,
  p021,
  p031,
  p032,
  p033,
  p034,
  p041,
  p042,
  p043,
  p050,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_09: Readonly<Record<string, string>> = {
  'sd-015': p015src,
  'sd-016': p016src,
  'sd-020': p020src,
  'sd-021': p021src,
  'sd-031': p031src,
  'sd-032': p032src,
  'sd-033': p033src,
  'sd-034': p034src,
  'sd-041': p041src,
  'sd-042': p042src,
  'sd-043': p043src,
  'sd-050': p050src,
};
