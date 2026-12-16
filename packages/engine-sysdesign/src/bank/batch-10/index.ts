import type { BankProblem } from '../types.js';
import { p051 } from './p051-wal-undo.js';
import { p052 } from './p052-versioned-ttl-kv.js';
import { p053 } from './p053-mvcc-visibility.js';
import { p054 } from './p054-compact-sstables.js';
import { p055 } from './p055-merge-two-sstables.js';
import { p056 } from './p056-serializability.js';
import { p057 } from './p057-point-in-time-recovery.js';
import { p065 } from './p065-incremental-view.js';
import { p066 } from './p066-resharding-moves.js';
import { p067 } from './p067-pool-waiters.js';
import { p068 } from './p068-composite-index-plan.js';
import { p069 } from './p069-join-order.js';
import { p070 } from './p070-range-shards.js';
import { p071 } from './p071-session-replica-reads.js';
import p051src from './p051-wal-undo.ts?raw';
import p052src from './p052-versioned-ttl-kv.ts?raw';
import p053src from './p053-mvcc-visibility.ts?raw';
import p054src from './p054-compact-sstables.ts?raw';
import p055src from './p055-merge-two-sstables.ts?raw';
import p056src from './p056-serializability.ts?raw';
import p057src from './p057-point-in-time-recovery.ts?raw';
import p065src from './p065-incremental-view.ts?raw';
import p066src from './p066-resharding-moves.ts?raw';
import p067src from './p067-pool-waiters.ts?raw';
import p068src from './p068-composite-index-plan.ts?raw';
import p069src from './p069-join-order.ts?raw';
import p070src from './p070-range-shards.ts?raw';
import p071src from './p071-session-replica-reads.ts?raw';

/**
 * Batch 10 (2026-12-07): Premium-marked Databases rows 51–57 and 65–71, built as Odyssey originals inspired by the topic.
 */
export const BATCH_10: ReadonlyArray<BankProblem<never, never>> = [
  p051,
  p052,
  p053,
  p054,
  p055,
  p056,
  p057,
  p065,
  p066,
  p067,
  p068,
  p069,
  p070,
  p071,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_10: Readonly<Record<string, string>> = {
  'sd-051': p051src,
  'sd-052': p052src,
  'sd-053': p053src,
  'sd-054': p054src,
  'sd-055': p055src,
  'sd-056': p056src,
  'sd-057': p057src,
  'sd-065': p065src,
  'sd-066': p066src,
  'sd-067': p067src,
  'sd-068': p068src,
  'sd-069': p069src,
  'sd-070': p070src,
  'sd-071': p071src,
};
