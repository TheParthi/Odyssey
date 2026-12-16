import type { BankProblem } from '../types.js';
import { p046 } from './p046-btree-split.js';
import { p047 } from './p047-cosine-nearest.js';
import { p048 } from './p048-timestamp-encoding.js';
import { p049 } from './p049-inverted-index.js';
import { p058 } from './p058-run-length.js';
import { p059 } from './p059-index-prefix.js';
import { p060 } from './p060-connection-pool.js';
import { p061 } from './p061-cross-shard-topk.js';
import { p062 } from './p062-dictionary-encoder.js';
import { p063 } from './p063-hash-shard-load.js';
import { p064 } from './p064-keyset-cursor.js';
import p046src from './p046-btree-split.ts?raw';
import p047src from './p047-cosine-nearest.ts?raw';
import p048src from './p048-timestamp-encoding.ts?raw';
import p049src from './p049-inverted-index.ts?raw';
import p058src from './p058-run-length.ts?raw';
import p059src from './p059-index-prefix.ts?raw';
import p060src from './p060-connection-pool.ts?raw';
import p061src from './p061-cross-shard-topk.ts?raw';
import p062src from './p062-dictionary-encoder.ts?raw';
import p063src from './p063-hash-shard-load.ts?raw';
import p064src from './p064-keyset-cursor.ts?raw';

/**
 * Batch 4 (2026-12-07): the free Databases rows (46–49, 60–64) and Database Scaling
 * Techniques (58, 59).
 */
export const BATCH_04: ReadonlyArray<BankProblem<never, never>> = [
  p046,
  p047,
  p048,
  p049,
  p058,
  p059,
  p060,
  p061,
  p062,
  p063,
  p064,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_04: Readonly<Record<string, string>> = {
  'sd-046': p046src,
  'sd-047': p047src,
  'sd-048': p048src,
  'sd-049': p049src,
  'sd-058': p058src,
  'sd-059': p059src,
  'sd-060': p060src,
  'sd-061': p061src,
  'sd-062': p062src,
  'sd-063': p063src,
  'sd-064': p064src,
};
