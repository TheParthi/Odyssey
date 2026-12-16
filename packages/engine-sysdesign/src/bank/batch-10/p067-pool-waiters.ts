import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PoolRequest { readonly id: string; readonly at: number; readonly priority: number; readonly hold: number; readonly timeout: number }

export interface PoolInput { readonly size: number; readonly requests: ReadonlyArray<PoolRequest> }

export function solve(input: PoolInput, rec: Recorder): ReadonlyArray<string> {
  if (!Number.isInteger(input.size) || input.size < 1) throw new Error('Pool size must be a positive integer');
  if (new Set(input.requests.map((q) => q.id)).size !== input.requests.length) throw new Error('Request ids must be unique');
  const result = new Map<string, string>();
  const pending = [...input.requests].sort((a, b) => a.at - b.at);
  const releases: number[] = [];
  let free = input.size;
  let waiting: PoolRequest[] = [];
  const better = (a: PoolRequest, b: PoolRequest): number => b.priority - a.priority || a.at - b.at || (a.id < b.id ? -1 : 1);
  while (pending.length > 0 || releases.length > 0) {
    const t = Math.min(pending[0]?.at ?? Infinity, ...releases);
    for (let i = releases.length - 1; i >= 0; i--) if (releases[i] === t) { releases.splice(i, 1); free++; }
    while (pending[0] !== undefined && pending[0].at === t) waiting.push(pending.shift() as PoolRequest);
    for (const w of waiting.filter((x) => x.at + x.timeout < t)) result.set(w.id, `timeout@${String(w.at + w.timeout)}`);
    waiting = waiting.filter((x) => x.at + x.timeout >= t).sort(better);
    while (free > 0 && waiting.length > 0) {
      const w = waiting.shift() as PoolRequest;
      free--;
      releases.push(t + w.hold);
      result.set(w.id, `granted@${String(t)}`);
    }
    rec.step(`t=${String(t)}: free ${String(free)}, waiting [${waiting.map((w) => w.id).join(', ')}]`, { t, free });
  }
  for (const w of waiting) result.set(w.id, `timeout@${String(w.at + w.timeout)}`);
  return input.requests.map((q) => result.get(q.id) ?? 'unknown');
}

const q = (id: string, at: number, priority: number, hold: number, timeout: number): PoolRequest => ({ id, at, priority, hold, timeout });
const requests = [q('A', 0, 1, 5, 10), q('B', 1, 1, 3, 2), q('C', 2, 5, 2, 10), q('D', 3, 1, 1, 10)];

export const p067: BankProblem<PoolInput, ReadonlyArray<string>> = {
  id: 'sd-067',
  source: { number: 67, title: 'Schedule Connection Pool Waiters', section: 'Databases', topics: ['Connection Pooling', 'Scheduling', 'Priority Queue', 'Timeouts'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(67, 'Schedule Connection Pool Waiters', 'Databases'),
  statement:
    'A pool holds `size` database connections. Each request arrives at `at`, wants a connection for `hold` time units, and gives up if not served by at + timeout (it may still be served exactly at that moment). When connections are free, waiters are served highest priority first, then earliest arrival, then id. ' +
    'At each moment: finished connections return first, then arrivals join, then expired waiters leave, then free connections are handed out. Return "granted@T" or "timeout@T" per request, in input order.',
  scenario: 'An API has 20 database connections and 500 concurrent requests. Checkout requests should jump the queue ahead of reports, and nobody should wait forever.',
  requirements: ['Event order exactly as stated.', 'Priority, then FIFO.', 'Timeouts reported at the deadline.'],
  constraints: ['Times are integers; hold > 0.'],
  input: '{ size, requests: [{ id, at, priority, hold, timeout }] }',
  output: 'string[]',
  concepts: ['connection pooling', 'priority queues', 'acquire timeouts', 'discrete-event simulation'],
  prerequisites: ['Priority queues'],
  intuition: 'Only two things change the pool: a request arriving and a connection coming back. Jump from one such moment to the next, and at each one give free connections to the most important waiters still willing to wait.',
  algorithm: ['Next event time = min(next arrival, next release).', 'Release, enqueue, expire, grant.', 'Leftover waiters time out.'],
  pseudocode: ['while events: t = next', '  free += releases at t; waiting += arrivals at t', '  drop waiters with deadline < t', '  while free and waiting: grant best'],
  solve,
  code: [
    { src: 'const better = (a: PoolRequest, b: PoolRequest): number => b.priority - a.priority || a.at - b.at || (a.id < b.id ? -1 : 1);', what: 'Waiter ordering.', why: 'Critical requests first; FIFO among equals prevents starvation inside a class.', how: 'Three-key comparison.' },
    { src: 'const t = Math.min(pending[0]?.at ?? Infinity, ...releases);', what: 'Next event.', why: 'Nothing changes between events.', how: 'Earliest arrival or release.' },
    { src: 'for (const w of waiting.filter((x) => x.at + x.timeout < t)) result.set(w.id, `timeout@${String(w.at + w.timeout)}`);', what: 'Drops expired waiters.', why: 'A caller that gave up must not receive a connection it will never use.', how: 'Deadline strictly before now.' },
    { src: 'releases.push(t + w.hold);', what: 'Schedules the return.', why: 'That moment is the next chance for waiters.', how: 'Grant time plus hold.', alternative: 'Real pools also cap total waiters and fail fast when the queue is full.' },
  ],
  sample: { size: 1, requests },
  cases: [
    { name: 'priority and a timeout', kind: 'example', input: { size: 1, requests }, expected: ['granted@0', 'timeout@3', 'granted@5', 'granted@7'], why: 'B gives up at 3; C outranks D at 5.' },
    { name: 'enough connections', kind: 'edge', input: { size: 2, requests: [q('A', 0, 1, 5, 0), q('B', 0, 1, 5, 0)] }, expected: ['granted@0', 'granted@0'], why: 'No waiting.' },
    { name: 'a slow query starves the pool', kind: 'failure', input: { size: 1, requests: [q('slow', 0, 1, 100, 0), q('B', 1, 9, 1, 5), q('C', 2, 9, 1, 5)] }, expected: ['granted@0', 'timeout@6', 'timeout@7'], why: 'One connection held for 100 units makes everyone else time out, whatever their priority — the classic pool-exhaustion outage.' },
  ],
  invalid: [{ name: 'empty pool', input: { size: 0, requests }, error: 'positive integer', why: 'Nothing to hand out.' }],
  failureScenarios: ['A leaked or slow connection exhausts the pool (the failure case).', 'Strict priority can starve low-priority work forever.'],
  alternatives: [
    { name: 'Plain FIFO', tradeoff: 'Fair and simple; no fast lane for critical work.' },
    { name: 'Separate pools per class', tradeoff: 'Isolation; idle capacity in one cannot help another.' },
  ],
  complexity: { time: 'O(E · W log W)', space: 'O(requests)', note: 'E events, W waiters; a heap would make each grant O(log W).' },
  mistakes: ['Granting to expired waiters.', 'Ignoring releases at the same instant as arrivals.', 'Starving within a priority by LIFO.'],
  hints: ['When can anything change?', 'Who is still willing to wait?', 'Who is most important?'],
  practice: ['Add aging: priority grows by 1 per 10 units waited.', 'Report each request’s wait time.'],
  assessment: [
    { competency: 'predictive', prompt: 'Waiter arrives at 4 with timeout 3; a connection frees at 7. Served?', options: ['yes', 'no'], answer: 0, why: 'Deadline 7 is inclusive.' },
    { competency: 'conceptual', prompt: 'Why should a pool have an acquire timeout at all?', answer: 'So callers fail fast and free their own resources instead of piling up when the database is slow.', why: 'Back-pressure.' },
  ],
};
