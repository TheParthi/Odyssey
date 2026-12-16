import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface BulkheadInput {
  /** Maximum concurrent calls per pool. */
  readonly pools: Readonly<Record<string, number>>;
  /** Requests in arrival order: time, pool, how long the call holds its slot. */
  readonly requests: ReadonlyArray<{ readonly t: number; readonly pool: string; readonly duration: number }>;
}

export interface BulkheadOutput {
  readonly results: ReadonlyArray<'admitted' | 'rejected'>;
  readonly rejected: Readonly<Record<string, number>>;
}

export function solve(input: BulkheadInput, rec: Recorder): BulkheadOutput {
  const active = new Map<string, number[]>(Object.keys(input.pools).map((p) => [p, []]));
  const rejected: Record<string, number> = Object.fromEntries(Object.keys(input.pools).map((p) => [p, 0]));
  let lastT = -Infinity;
  const results = input.requests.map((r) => {
    if (r.t < lastT) throw new Error('Requests must be in time order');
    lastT = r.t;
    const ends = active.get(r.pool);
    const max = input.pools[r.pool];
    if (ends === undefined || max === undefined) throw new Error(`Unknown pool ${r.pool}`);
    const still = ends.filter((e) => e > r.t);
    active.set(r.pool, still);
    if (still.length < max) {
      still.push(r.t + r.duration);
      rec.step(`t=${String(r.t)} ${r.pool}: ${String(still.length)}/${String(max)} slots in use → admitted`, { pool: r.pool, inUse: still.length });
      return 'admitted' as const;
    }
    rejected[r.pool] = (rejected[r.pool] ?? 0) + 1;
    rec.step(`t=${String(r.t)} ${r.pool}: pool full (${String(max)}) → rejected fast`, { pool: r.pool, inUse: still.length });
    return 'rejected' as const;
  });
  return { results, rejected };
}

const req = (t: number, pool: string, duration: number) => ({ t, pool, duration });

export const p113: BankProblem<BulkheadInput, BulkheadOutput> = {
  id: 'sd-113',
  source: { number: 113, title: 'Enforce Bulkhead Pool Admission', section: 'Microservices', topics: ['Bulkhead Pattern', 'Microservices', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(113, 'Enforce Bulkhead Pool Admission', 'Microservices'),
  statement:
    'A service gives each downstream dependency its own pool of concurrent-call slots (a bulkhead). A request arriving at time t first frees slots whose calls ended at or before t, then is admitted if a slot is free, otherwise rejected immediately. ' +
    'Return admitted/rejected per request and the rejection count per pool.',
  scenario: 'A checkout service calls payments (fast) and a recommendations service (sometimes very slow). Without separate pools, slow recommendation calls can use every thread and payments stop too.',
  requirements: ['Pools are independent.', 'A slot ending exactly at t is free at t.', 'Requests must be in time order; unknown pools are refused.'],
  constraints: ['No waiting queue: full means rejected.'],
  input: '{ pools: { name: max }, requests: [{ t, pool, duration }] }',
  output: '{ results[], rejected: { pool: count } }',
  concepts: ['bulkhead isolation', 'fail fast', 'resource partitioning', 'semaphores'],
  prerequisites: ['Problem 60 (connection pools)'],
  intuition: 'Ships have watertight compartments so one leak cannot sink the ship. Separate pools keep one slow dependency from drowning the rest.',
  algorithm: ['For each request: drop finished calls from its pool.', 'Admit if under the limit, else reject.'],
  pseudocode: ['active[p] = [e for e in active[p] if e > t]', 'if len(active[p]) < max[p]: admit; active[p].append(t + d)', 'else: reject'],
  solve,
  code: [
    { src: 'const still = ends.filter((e) => e > r.t);', what: 'Frees finished calls.', why: 'A slot is only busy while its call runs.', how: 'End at t counts as finished.' },
    { src: 'if (still.length < max) {', what: 'The admission test.', why: 'Caps concurrency per dependency.', how: 'Counts calls still running in that pool only.' },
    { src: 'still.push(r.t + r.duration);', what: 'Occupies a slot.', why: 'Until the call ends.', how: 'Stores the end time.' },
    { src: 'rejected[r.pool] = (rejected[r.pool] ?? 0) + 1;', what: 'Counts fast failures.', why: 'Rejections are the bulkhead working — and an alert signal.', how: 'Counted separately per pool.', alternative: 'A short bounded queue absorbs bursts at the cost of added latency.' },
  ],
  sample: { pools: { recs: 2, payments: 2 }, requests: [req(0, 'recs', 100), req(1, 'recs', 100), req(2, 'recs', 100), req(3, 'payments', 10), req(20, 'payments', 10), req(101, 'recs', 5)] },
  cases: [
    { name: 'slow recs do not block payments', kind: 'example', input: { pools: { recs: 2, payments: 2 }, requests: [req(0, 'recs', 100), req(1, 'recs', 100), req(2, 'recs', 100), req(3, 'payments', 10), req(20, 'payments', 10), req(101, 'recs', 5)] }, expected: { results: ['admitted', 'admitted', 'rejected', 'admitted', 'admitted', 'admitted'], rejected: { recs: 1, payments: 0 } }, why: 'Only the third recs call is refused.' },
    { name: 'slot frees exactly on time', kind: 'edge', input: { pools: { a: 1 }, requests: [req(0, 'a', 10), req(10, 'a', 1)] }, expected: { results: ['admitted', 'admitted'], rejected: { a: 0 } }, why: 'End at 10 is free at 10.' },
    { name: 'one shared pool', kind: 'failure', input: { pools: { shared: 2 }, requests: [req(0, 'shared', 100), req(1, 'shared', 100), req(3, 'shared', 10)] }, expected: { results: ['admitted', 'admitted', 'rejected'], rejected: { shared: 1 } }, why: 'Without bulkheads, the fast payment call at t=3 is refused because slow calls hold every slot.' },
  ],
  invalid: [{ name: 'unknown pool', input: { pools: { a: 1 }, requests: [req(0, 'b', 1)] }, error: 'Unknown pool', why: 'Every dependency needs a pool.' }],
  failureScenarios: ['A shared pool lets one slow dependency starve all others (the failure case).', 'Pools sized too small reject healthy traffic during bursts.'],
  alternatives: [
    { name: 'Circuit breaker (problem 114)', tradeoff: 'Stops calling a failing dependency; complements bulkheads.' },
    { name: 'Separate deployments per dependency path', tradeoff: 'Stronger isolation; more to operate.' },
  ],
  complexity: { time: 'O(requests × pool size)', space: 'O(Σ pool sizes)', note: '' },
  mistakes: ['One pool for everything.', 'Queuing without a bound.', 'Treating a call ending at t as still busy.'],
  hints: ['Which calls are still running at t?', 'In which pool?', 'Is there a free slot there?'],
  practice: ['Add a queue of size 1 per pool and replay the example.', 'Size pools using Little’s law (problem 60).'],
  assessment: [
    { competency: 'predictive', prompt: 'Pool size 1. Calls at t=0 (dur 5) and t=4. Second?', options: ['admitted', 'rejected'], answer: 1, why: 'First still runs until 5.' },
    { competency: 'conceptual', prompt: 'Why reject immediately instead of waiting?', answer: 'Waiting ties up the caller’s own threads, spreading the slowdown; failing fast keeps the caller healthy.', why: 'Fail fast.' },
  ],
};
