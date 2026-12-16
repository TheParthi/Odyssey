import type { BankProblem } from '../types.js';
import { p001 } from './p001-availability.js';
import { p002 } from './p002-littles-law.js';
import { p003 } from './p003-recovery-targets.js';
import { p004 } from './p004-amdahl.js';
import { p005 } from './p005-ring-removal.js';
import { p006 } from './p006-capacity-bottlenecks.js';
import { p007 } from './p007-partition-quorums.js';
import { p008 } from './p008-failure-domains.js';
import { p009 } from './p009-session-consistency.js';
import { p010 } from './p010-cname-chains.js';
import { p011 } from './p011-internet-checksum.js';
import { p012 } from './p012-dns-ttl-cache.js';
import p001src from './p001-availability.ts?raw';
import p002src from './p002-littles-law.ts?raw';
import p003src from './p003-recovery-targets.ts?raw';
import p004src from './p004-amdahl.ts?raw';
import p005src from './p005-ring-removal.ts?raw';
import p006src from './p006-capacity-bottlenecks.ts?raw';
import p007src from './p007-partition-quorums.ts?raw';
import p008src from './p008-failure-domains.ts?raw';
import p009src from './p009-session-consistency.ts?raw';
import p010src from './p010-cname-chains.ts?raw';
import p011src from './p011-internet-checksum.ts?raw';
import p012src from './p012-dns-ttl-cache.ts?raw';

/**
 * Batch 1 (2026-12-07): Core Concepts 1–9 and Networking 10–12 — all twelve rows of the
 * checklist's first two sections, none Premium-marked. `SOURCE_TEXT_01` holds each problem's
 * own file, so the studio shows the code that actually runs and the tests check the
 * line-by-line explanations against it.
 */
export const BATCH_01: ReadonlyArray<BankProblem<never, never>> = [
  p001,
  p002,
  p003,
  p004,
  p005,
  p006,
  p007,
  p008,
  p009,
  p010,
  p011,
  p012,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_01: Readonly<Record<string, string>> = {
  'sd-001': p001src,
  'sd-002': p002src,
  'sd-003': p003src,
  'sd-004': p004src,
  'sd-005': p005src,
  'sd-006': p006src,
  'sd-007': p007src,
  'sd-008': p008src,
  'sd-009': p009src,
  'sd-010': p010src,
  'sd-011': p011src,
  'sd-012': p012src,
};
