import type { BankProblem } from '../types.js';
import { p093 } from './p093-two-phase-commit.js';
import { p094 } from './p094-outbox-relay-select.js';
import { p095 } from './p095-three-phase-participant.js';
import { p096 } from './p096-three-phase-split.js';
import { p097 } from './p097-transaction-audit.js';
import { p098 } from './p098-outbox-checkpoint.js';
import { p104 } from './p104-count-min-estimate.js';
import { p105 } from './p105-geohash-encode.js';
import { p106 } from './p106-hyperloglog-merge.js';
import { p107 } from './p107-quadtree-quadrants.js';
import { p108 } from './p108-rtree-query.js';
import { p109 } from './p109-cms-heavy-hitters.js';
import p093src from './p093-two-phase-commit.ts?raw';
import p094src from './p094-outbox-relay-select.ts?raw';
import p095src from './p095-three-phase-participant.ts?raw';
import p096src from './p096-three-phase-split.ts?raw';
import p097src from './p097-transaction-audit.ts?raw';
import p098src from './p098-outbox-checkpoint.ts?raw';
import p104src from './p104-count-min-estimate.ts?raw';
import p105src from './p105-geohash-encode.ts?raw';
import p106src from './p106-hyperloglog-merge.ts?raw';
import p107src from './p107-quadtree-quadrants.ts?raw';
import p108src from './p108-rtree-query.ts?raw';
import p109src from './p109-cms-heavy-hitters.ts?raw';

/**
 * Batch 6 (2026-12-07): the free Distributed Transactions rows (93–98) and Distributed Data Structures (104–109).
 */
export const BATCH_06: ReadonlyArray<BankProblem<never, never>> = [
  p093,
  p094,
  p095,
  p096,
  p097,
  p098,
  p104,
  p105,
  p106,
  p107,
  p108,
  p109,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_06: Readonly<Record<string, string>> = {
  'sd-093': p093src,
  'sd-094': p094src,
  'sd-095': p095src,
  'sd-096': p096src,
  'sd-097': p097src,
  'sd-098': p098src,
  'sd-104': p104src,
  'sd-105': p105src,
  'sd-106': p106src,
  'sd-107': p107src,
  'sd-108': p108src,
  'sd-109': p109src,
};
