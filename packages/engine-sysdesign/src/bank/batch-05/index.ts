import type { BankProblem } from '../types.js';
import { p072 } from './p072-rack-aware-replicas.js';
import { p073 } from './p073-xor-recovery.js';
import { p074 } from './p074-stripe-health.js';
import { p077 } from './p077-missed-heartbeats.js';
import { p078 } from './p078-bully-election.js';
import { p079 } from './p079-fencing-tokens.js';
import { p080 } from './p080-g-counter-merge.js';
import { p081 } from './p081-gossip-spread.js';
import { p082 } from './p082-lamport-clock.js';
import { p083 } from './p083-majority-side-leader.js';
import { p084 } from './p084-quorum-read.js';
import { p085 } from './p085-raft-commit-index.js';
import p072src from './p072-rack-aware-replicas.ts?raw';
import p073src from './p073-xor-recovery.ts?raw';
import p074src from './p074-stripe-health.ts?raw';
import p077src from './p077-missed-heartbeats.ts?raw';
import p078src from './p078-bully-election.ts?raw';
import p079src from './p079-fencing-tokens.ts?raw';
import p080src from './p080-g-counter-merge.ts?raw';
import p081src from './p081-gossip-spread.ts?raw';
import p082src from './p082-lamport-clock.ts?raw';
import p083src from './p083-majority-side-leader.ts?raw';
import p084src from './p084-quorum-read.ts?raw';
import p085src from './p085-raft-commit-index.ts?raw';

/**
 * Batch 5 (2026-12-07): the free Storage Systems rows (72–74) and Distributed System Concepts (77–85).
 */
export const BATCH_05: ReadonlyArray<BankProblem<never, never>> = [
  p072,
  p073,
  p074,
  p077,
  p078,
  p079,
  p080,
  p081,
  p082,
  p083,
  p084,
  p085,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_05: Readonly<Record<string, string>> = {
  'sd-072': p072src,
  'sd-073': p073src,
  'sd-074': p074src,
  'sd-077': p077src,
  'sd-078': p078src,
  'sd-079': p079src,
  'sd-080': p080src,
  'sd-081': p081src,
  'sd-082': p082src,
  'sd-083': p083src,
  'sd-084': p084src,
  'sd-085': p085src,
};
