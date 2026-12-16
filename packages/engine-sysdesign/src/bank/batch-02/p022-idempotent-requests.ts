import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface IdemRequest {
  readonly at: number;
  /** The Idempotency-Key header the client sent. */
  readonly key: string;
  /** A fingerprint of the request body (here, the body itself). */
  readonly body: string;
}

export interface IdemInput {
  /** How long a key is remembered, in seconds. */
  readonly retentionSeconds: number;
  readonly requests: ReadonlyArray<IdemRequest>;
}

export type Outcome = { readonly result: 'processed'; readonly response: string } | { readonly result: 'replayed'; readonly response: string } | { readonly result: 'conflict' };

export function solve(input: IdemInput, rec: Recorder): ReadonlyArray<Outcome> {
  if (!(input.retentionSeconds > 0)) throw new Error('retentionSeconds must be positive');
  const store = new Map<string, { body: string; response: string; expiresAt: number }>();
  let processed = 0;
  let last = -Infinity;
  return input.requests.map((r) => {
    if (r.at < last) throw new Error('Requests must be in time order');
    last = r.at;
    if (r.key.trim() === '') throw new Error('Every request needs an idempotency key');
    const seen = store.get(r.key);
    if (seen !== undefined && r.at < seen.expiresAt) {
      if (seen.body !== r.body) { rec.step(`t=${String(r.at)} key ${r.key} reused with a different body → conflict`, { key: r.key }); return { result: 'conflict' as const }; }
      rec.step(`t=${String(r.at)} key ${r.key} seen before → replay ${seen.response} without running again`, { key: r.key, response: seen.response });
      return { result: 'replayed' as const, response: seen.response };
    }
    processed++;
    const response = `charge-${String(processed)}`;
    store.set(r.key, { body: r.body, response, expiresAt: r.at + input.retentionSeconds });
    rec.step(`t=${String(r.at)} key ${r.key} ${seen === undefined ? 'new' : 'expired'} → run it: ${response}`, { key: r.key, response, remembered: store.size });
    return { result: 'processed' as const, response };
  });
}

const req = (at: number, key: string, body: string): IdemRequest => ({ at, key, body });

export const p022: BankProblem<IdemInput, ReadonlyArray<Outcome>> = {
  id: 'sd-022',
  source: { number: 22, title: 'Deduplicate Idempotent Requests', section: 'API Fundamentals', topics: ['Idempotency', 'API Design', 'Hash Map'], difficulty: 'Easy', access: 'free' },
  credit: credit(22, 'Deduplicate Idempotent Requests', 'API Fundamentals'),
  statement:
    'A payment API accepts an idempotency key with each request. The first request with a key runs (producing charge-1, charge-2, … in order) and its response is stored for retentionSeconds. ' +
    'A later request with the same key and body inside that window gets the stored response without running again; same key with a different body is a conflict; after the window the key is forgotten and runs again.',
  scenario: 'A mobile client times out waiting for "pay" and retries. Without deduplication the customer is charged twice; with it, the retry returns the first charge.',
  requirements: ['Replay returns the original response exactly.', 'A changed body under the same key is rejected, not replayed.', 'Keys expire at at + retentionSeconds (gone at that instant).'],
  constraints: ['Requests in time order; one server (no concurrency in this exercise).'],
  input: '{ retentionSeconds, requests: [{ at, key, body }] }',
  output: '[processed { response } | replayed { response } | conflict]',
  concepts: ['idempotency keys', 'at-least-once retries', 'request fingerprinting', 'retention windows'],
  prerequisites: ['Hash maps'],
  intuition: 'Retries are inevitable over unreliable networks; the server makes them harmless by remembering what it already did for each key.',
  algorithm: ['Look up the key.', 'If present and unexpired: same body → replay; different body → conflict.', 'Otherwise run the request and store body, response and expiry.'],
  pseudocode: ['s = store[key]', 'if s and at < s.expires:', '  return s.body == body ? replay(s.response) : conflict', 'resp = run(); store[key] = (body, resp, at + T); return resp'],
  solve,
  code: [
    { src: 'if (seen !== undefined && r.at < seen.expiresAt) {', what: 'Is this key still remembered?', why: 'Outside the window the server can no longer promise deduplication.', how: 'Strict "<": at exactly the expiry the key is gone.' },
    { src: 'if (seen.body !== r.body)', what: 'Detects key reuse for a different request.', why: 'Replaying charge-1 for a different amount would silently do the wrong thing.', how: 'Compares a fingerprint of the body.', alternative: 'Ignore the body and always replay — simpler, but a client bug that reuses keys goes unnoticed.' },
    { src: "return { result: 'replayed' as const, response: seen.response };", what: 'Returns the stored response.', why: 'The client must see the same result as the first call.', how: 'Nothing runs, so no second charge.' },
    { src: 'store.set(r.key, { body: r.body, response, expiresAt: r.at + input.retentionSeconds });', what: 'Remembers the outcome.', why: 'This is what makes later retries safe.', how: 'In a real system this write must be atomic with the charge, or a crash between them breaks the guarantee.' },
  ],
  sample: { retentionSeconds: 3600, requests: [req(0, 'k1', 'pay 10'), req(5, 'k1', 'pay 10'), req(6, 'k2', 'pay 7'), req(7, 'k1', 'pay 99'), req(3600, 'k1', 'pay 10')] },
  cases: [
    { name: 'retry returns the first charge', kind: 'example', input: { retentionSeconds: 3600, requests: [req(0, 'k1', 'pay 10'), req(5, 'k1', 'pay 10'), req(6, 'k2', 'pay 7')] }, expected: [{ result: 'processed', response: 'charge-1' }, { result: 'replayed', response: 'charge-1' }, { result: 'processed', response: 'charge-2' }], why: 'One charge per key.' },
    { name: 'key reused with a new body', kind: 'failure', input: { retentionSeconds: 60, requests: [req(0, 'k', 'pay 10'), req(1, 'k', 'pay 99')] }, expected: [{ result: 'processed', response: 'charge-1' }, { result: 'conflict' }], why: 'A client bug caught instead of replayed.' },
    { name: 'expired key runs again', kind: 'edge', input: { retentionSeconds: 60, requests: [req(0, 'k', 'a'), req(60, 'k', 'a')] }, expected: [{ result: 'processed', response: 'charge-1' }, { result: 'processed', response: 'charge-2' }], why: 'At the boundary the key is forgotten — why retention must outlast the longest retry.' },
  ],
  invalid: [
    { name: 'empty key', input: { retentionSeconds: 60, requests: [req(0, ' ', 'x')] }, error: 'idempotency key', why: 'Deduplication needs a key.' },
    { name: 'out of order', input: { retentionSeconds: 60, requests: [req(5, 'a', 'x'), req(1, 'b', 'x')] }, error: 'time order', why: 'Expiry depends on order.' },
  ],
  failureScenarios: ['Two copies of a request arriving at the same moment on two servers both see "new" unless the key is claimed atomically (a unique insert or a lock).', 'A crash after charging but before storing the response lets a retry charge again.'],
  alternatives: [
    { name: 'Naturally idempotent operations (PUT with a full resource)', tradeoff: 'No key store needed; not possible for "create a charge".' },
    { name: 'Database unique constraint on the key', tradeoff: 'Atomic and durable; ties deduplication to one database.' },
  ],
  complexity: { time: 'O(1) per request', space: 'O(keys within retention)', note: 'Expired keys should be cleaned up in the background.' },
  mistakes: ['Replaying for a different body.', 'Storing the key only after the side effect, non-atomically.', 'A retention window shorter than the client’s retry schedule.'],
  hints: ['What must the server remember about each key?', 'Two requests share a key — when are they the same request?', 'How long must memory last?'],
  practice: ['Add an "in progress" state: what should a retry get while the first call is still running?', 'Pick a retention period for a client that retries for up to 24 hours.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why reject the same key with a different body instead of replaying?', answer: 'It is a different request; replaying would return a result for something the client did not ask for, hiding a bug.', why: 'Fingerprinting.' },
    { competency: 'diagnostic', prompt: 'Duplicates still happen, but only under load with two servers. Cause?', answer: 'Both servers check, find no key, and run before either stores it — the check-and-insert is not atomic.', why: 'Race condition.' },
  ],
};
