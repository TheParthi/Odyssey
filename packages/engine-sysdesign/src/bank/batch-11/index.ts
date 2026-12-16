import type { BankProblem } from '../types.js';
import { p075 } from './p075-multipart-upload.js';
import { p076 } from './p076-object-versioning.js';
import { p086 } from './p086-joint-consensus.js';
import { p087 } from './p087-compare-vector-clocks.js';
import { p088 } from './p088-vector-clock-receive.js';
import { p089 } from './p089-hybrid-logical-clock.js';
import { p090 } from './p090-lease-lock.js';
import { p091 } from './p091-transform-position.js';
import { p092 } from './p092-paxos-acceptor.js';
import { p099 } from './p099-outbox-retry-dlq.js';
import { p100 } from './p100-saga-compensation-order.js';
import { p101 } from './p101-saga-retries.js';
import { p102 } from './p102-ordered-idempotent-consumer.js';
import { p103 } from './p103-idempotent-reservation.js';
import p075src from './p075-multipart-upload.ts?raw';
import p076src from './p076-object-versioning.ts?raw';
import p086src from './p086-joint-consensus.ts?raw';
import p087src from './p087-compare-vector-clocks.ts?raw';
import p088src from './p088-vector-clock-receive.ts?raw';
import p089src from './p089-hybrid-logical-clock.ts?raw';
import p090src from './p090-lease-lock.ts?raw';
import p091src from './p091-transform-position.ts?raw';
import p092src from './p092-paxos-acceptor.ts?raw';
import p099src from './p099-outbox-retry-dlq.ts?raw';
import p100src from './p100-saga-compensation-order.ts?raw';
import p101src from './p101-saga-retries.ts?raw';
import p102src from './p102-ordered-idempotent-consumer.ts?raw';
import p103src from './p103-idempotent-reservation.ts?raw';

/**
 * Batch 11 (2026-12-07): Premium-marked rows 75, 76, 86–92, 99–103 (Storage, Distributed System Concepts, Distributed Transactions), built as Odyssey originals inspired by the topic.
 */
export const BATCH_11: ReadonlyArray<BankProblem<never, never>> = [
  p075,
  p076,
  p086,
  p087,
  p088,
  p089,
  p090,
  p091,
  p092,
  p099,
  p100,
  p101,
  p102,
  p103,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_11: Readonly<Record<string, string>> = {
  'sd-075': p075src,
  'sd-076': p076src,
  'sd-086': p086src,
  'sd-087': p087src,
  'sd-088': p088src,
  'sd-089': p089src,
  'sd-090': p090src,
  'sd-091': p091src,
  'sd-092': p092src,
  'sd-099': p099src,
  'sd-100': p100src,
  'sd-101': p101src,
  'sd-102': p102src,
  'sd-103': p103src,
};
