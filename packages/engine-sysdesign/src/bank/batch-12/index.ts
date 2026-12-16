import type { BankProblem } from '../types.js';
import { p110 } from './p110-geohash-neighbours.js';
import { p111 } from './p111-minhash-lsh.js';
import { p115 } from './p115-lease-registry.js';
import { p116 } from './p116-sidecar-checkpoint.js';
import { p117 } from './p117-sticky-strangler.js';
import { p121 } from './p121-reducer-skew.js';
import { p122 } from './p122-session-windows.js';
import { p123 } from './p123-compact-small-files.js';
import { p124 } from './p124-stream-dedup-ttl.js';
import { p125 } from './p125-tumbling-windows.js';
import { p126 } from './p126-lakehouse-commits.js';
import { p131 } from './p131-ordered-flag-rules.js';
import { p132 } from './p132-rolling-deployment-audit.js';
import p110src from './p110-geohash-neighbours.ts?raw';
import p111src from './p111-minhash-lsh.ts?raw';
import p115src from './p115-lease-registry.ts?raw';
import p116src from './p116-sidecar-checkpoint.ts?raw';
import p117src from './p117-sticky-strangler.ts?raw';
import p121src from './p121-reducer-skew.ts?raw';
import p122src from './p122-session-windows.ts?raw';
import p123src from './p123-compact-small-files.ts?raw';
import p124src from './p124-stream-dedup-ttl.ts?raw';
import p125src from './p125-tumbling-windows.ts?raw';
import p126src from './p126-lakehouse-commits.ts?raw';
import p131src from './p131-ordered-flag-rules.ts?raw';
import p132src from './p132-rolling-deployment-audit.ts?raw';

/**
 * Batch 12 (2026-12-07): Premium-marked rows 110, 111, 115–117, 121–126, 131, 132, built as Odyssey originals inspired by the topic.
 */
export const BATCH_12: ReadonlyArray<BankProblem<never, never>> = [
  p110,
  p111,
  p115,
  p116,
  p117,
  p121,
  p122,
  p123,
  p124,
  p125,
  p126,
  p131,
  p132,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_12: Readonly<Record<string, string>> = {
  'sd-110': p110src,
  'sd-111': p111src,
  'sd-115': p115src,
  'sd-116': p116src,
  'sd-117': p117src,
  'sd-121': p121src,
  'sd-122': p122src,
  'sd-123': p123src,
  'sd-124': p124src,
  'sd-125': p125src,
  'sd-126': p126src,
  'sd-131': p131src,
  'sd-132': p132src,
};
