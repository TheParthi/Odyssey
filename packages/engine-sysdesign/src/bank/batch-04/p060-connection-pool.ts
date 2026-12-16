import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PoolInput {
  readonly poolSize: number;
  /** A waiting request gives up after this long. */
  readonly acquireTimeoutMs: number;
  /** Requests in arrival order; each holds a connection for holdMs once it gets one. */
  readonly requests: ReadonlyArray<{ readonly id: string; readonly at: number; readonly holdMs: number }>;
}

export type PoolOutput = ReadonlyArray<{ readonly id: string; readonly status: 'ok' | 'timeout'; readonly waitedMs: number }>;

export function solve(input: PoolInput, rec: Recorder): PoolOutput {
  const { poolSize, acquireTimeoutMs } = input;
  if (!Number.isInteger(poolSize) || poolSize < 1 || !(acquireTimeoutMs >= 0)) throw new Error('poolSize must be ≥ 1 and acquireTimeoutMs ≥ 0');
  /** When each connection becomes free. */
  const freeAt: number[] = Array.from({ length: poolSize }, () => -Infinity);
  let last = -Infinity;
  return input.requests.map((r) => {
    if (r.at < last) throw new Error('Requests must be in arrival order');
    last = r.at;
    if (!(r.holdMs > 0)) throw new Error(`${r.id}: holdMs must be positive`);
    let slot = 0;
    for (let i = 1; i < freeAt.length; i++) if ((freeAt[i] ?? 0) < (freeAt[slot] ?? 0)) slot = i;
    const start = Math.max(r.at, freeAt[slot] ?? 0);
    const waitedMs = start - r.at;
    if (waitedMs > acquireTimeoutMs) {
      rec.step(`t=${String(r.at)} ${r.id}: earliest free connection at ${String(start)} → would wait ${String(waitedMs)} ms > ${String(acquireTimeoutMs)} → timeout`, { freeAt: [...freeAt] });
      return { id: r.id, status: 'timeout' as const, waitedMs: acquireTimeoutMs };
    }
    freeAt[slot] = start + r.holdMs;
    rec.step(`t=${String(r.at)} ${r.id}: gets connection ${String(slot)} at ${String(start)} (waited ${String(waitedMs)} ms), holds until ${String(start + r.holdMs)}`, { freeAt: [...freeAt] });
    return { id: r.id, status: 'ok' as const, waitedMs };
  });
}

const q = (id: string, at: number, holdMs: number) => ({ id, at, holdMs });

export const p060: BankProblem<PoolInput, PoolOutput> = {
  id: 'sd-060',
  source: { number: 60, title: 'Design a Connection Pool Queue', section: 'Databases', topics: ['Connection Pooling', 'Databases', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(60, 'Design a Connection Pool Queue', 'Databases'),
  statement:
    'A database connection pool has poolSize connections. Requests arrive in order; each takes the connection that frees up earliest, waiting if all are busy, and holds it for holdMs. A request that would wait longer than acquireTimeoutMs gives up (timeout) and takes no connection. ' +
    'Serve in arrival order (first come, first served) and report each request’s status and wait.',
  scenario: 'An API has a pool of 10 connections. One slow report query holds connections for seconds, and ordinary requests start timing out with "could not acquire connection" although the database itself is idle.',
  requirements: ['FIFO: earlier arrivals are served first.', 'Use the earliest-free connection.', 'A timed-out request does not consume a connection.', 'Report waited time (capped at the timeout for failures).'],
  constraints: ['Arrival order is service order; the pool never grows.'],
  input: '{ poolSize, acquireTimeoutMs, requests: [{ id, at, holdMs }] }',
  output: '[{ id, status: ok | timeout, waitedMs }]',
  concepts: ['connection pooling', 'queueing for a scarce resource', 'acquire timeouts', 'Little’s Law for pool sizing'],
  prerequisites: ['Problem 2 (Little’s Law)'],
  intuition: 'A pool is a small number of doors. Long holders block the doors; the queue in front grows even though the room behind is empty.',
  algorithm: ['For each request in order: find the connection free soonest.', 'Start = max(arrival, that time).', 'If the wait exceeds the timeout: fail.', 'Else hold the connection until start + holdMs.'],
  pseudocode: ['for r in requests:', '  c = argmin(freeAt)', '  start = max(r.at, freeAt[c])', '  if start - r.at > timeout: fail', '  else freeAt[c] = start + r.hold'],
  solve,
  code: [
    { src: 'for (let i = 1; i < freeAt.length; i++) if ((freeAt[i] ?? 0) < (freeAt[slot] ?? 0)) slot = i;', what: 'Finds the connection free soonest.', why: 'Minimises this request’s wait.', how: 'Linear scan; a min-heap is O(log n).' },
    { src: 'const start = Math.max(r.at, freeAt[slot] ?? 0);', what: 'When the request actually starts.', why: 'It cannot start before arriving or before the connection is free.', how: 'The wait is start − arrival.' },
    { src: 'if (waitedMs > acquireTimeoutMs) {', what: 'Applies the acquire timeout.', why: 'Waiting forever turns a slow database into a hung API.', how: 'Strictly greater: waiting exactly the timeout still succeeds.', alternative: 'Fail fast with no queue (timeout 0) — protects latency, rejects more under bursts.' },
    { src: 'freeAt[slot] = start + r.holdMs;', what: 'Occupies the connection.', why: 'Later requests see it busy until then.', how: 'Timed-out requests never reach this line.' },
  ],
  sample: { poolSize: 2, acquireTimeoutMs: 100, requests: [q('report', 0, 5000), q('a', 10, 50), q('b', 20, 50), q('c', 30, 50), q('d', 40, 50)] },
  cases: [
    { name: 'one slow query starves the pool', kind: 'failure', input: { poolSize: 2, acquireTimeoutMs: 100, requests: [q('report', 0, 5000), q('a', 10, 50), q('b', 20, 50), q('c', 30, 50), q('d', 40, 50)] }, expected: [{ id: 'report', status: 'ok', waitedMs: 0 }, { id: 'a', status: 'ok', waitedMs: 0 }, { id: 'b', status: 'ok', waitedMs: 40 }, { id: 'c', status: 'ok', waitedMs: 80 }, { id: 'd', status: 'timeout', waitedMs: 100 }], why: 'Only one connection serves everyone else; the queue grows until d times out.' },
    { name: 'enough connections', kind: 'example', input: { poolSize: 3, acquireTimeoutMs: 10, requests: [q('a', 0, 20), q('b', 1, 20), q('c', 2, 20)] }, expected: [{ id: 'a', status: 'ok', waitedMs: 0 }, { id: 'b', status: 'ok', waitedMs: 0 }, { id: 'c', status: 'ok', waitedMs: 0 }], why: 'No waiting.' },
    { name: 'waiting exactly the timeout', kind: 'edge', input: { poolSize: 1, acquireTimeoutMs: 10, requests: [q('a', 0, 10), q('b', 0, 5)] }, expected: [{ id: 'a', status: 'ok', waitedMs: 0 }, { id: 'b', status: 'ok', waitedMs: 10 }], why: 'Boundary succeeds.' },
  ],
  invalid: [{ name: 'empty pool', input: { poolSize: 0, acquireTimeoutMs: 1, requests: [] }, error: 'poolSize', why: 'Nothing could be served.' }],
  failureScenarios: ['A connection leak (never returned) shrinks the pool permanently until every request times out.', 'Raising pool size across 50 app servers can exceed the database’s own connection limit.'],
  alternatives: [
    { name: 'Separate pools per workload', tradeoff: 'Reports cannot starve user traffic (a bulkhead, problem 113); fewer connections each.' },
    { name: 'External pooler (e.g. PgBouncer)', tradeoff: 'Shares connections across app servers; another component to run.' },
  ],
  complexity: { time: 'O(n · p)', space: 'O(p)', note: 'n requests, p connections.' },
  mistakes: ['Letting timed-out requests hold a connection.', 'Sizing the pool without Little’s Law (rate × hold time).', 'Mixing long and short queries in one pool.'],
  hints: ['When is each connection next free?', 'When can this request start?', 'Is that too long to wait?'],
  practice: ['Size the pool for 200 rps at 25 ms per query with 50% headroom.', 'Give the report its own pool of 1 and rerun the failure case.'],
  assessment: [
    { competency: 'applicative', prompt: '400 rps, each query holds a connection 20 ms. Minimum pool size?', options: ['4', '8', '20', '400'], answer: 1, why: 'L = λW = 400 × 0.02.' },
    { competency: 'diagnostic', prompt: 'Many "could not acquire connection" errors while database CPU is idle. Likely cause?', answer: 'Connections are held for long periods (slow queries, leaks, or transactions left open), so the pool is exhausted even though the database has spare capacity.', why: 'Pool starvation.' },
  ],
};
