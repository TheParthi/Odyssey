import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SlidingInput {
  /** At most `limit` requests per client in any window of `windowSeconds`. */
  readonly limit: number;
  readonly windowSeconds: number;
  readonly requests: ReadonlyArray<{ readonly client: string; readonly at: number }>;
}

export function solve(input: SlidingInput, rec: Recorder): ReadonlyArray<boolean> {
  const { limit, windowSeconds: w } = input;
  if (!Number.isInteger(limit) || limit < 1 || !(w > 0)) throw new Error('limit must be a whole number ≥ 1 and windowSeconds positive');
  const logs = new Map<string, number[]>();
  let last = -Infinity;
  return input.requests.map(({ client, at }) => {
    if (at < last) throw new Error('Requests must be in time order');
    last = at;
    const log = logs.get(client) ?? [];
    while (log.length > 0 && (log[0] ?? 0) <= at - w) log.shift();
    const allowed = log.length < limit;
    if (allowed) log.push(at);
    logs.set(client, log);
    rec.step(`t=${String(at)} ${client}: ${String(log.length - (allowed ? 1 : 0))} in (${String(at - w)}, ${String(at)}] → ${allowed ? 'allow' : 'reject'}`, { client, log: [...log], allowed });
    return allowed;
  });
}

const r = (client: string, at: number) => ({ client, at });

export const p029: BankProblem<SlidingInput, ReadonlyArray<boolean>> = {
  id: 'sd-029',
  source: { number: 29, title: 'Design a Sliding Window Log Rate Limiter', section: 'Caching', topics: ['Rate Limiting', 'API Design', 'Queue'], difficulty: 'Medium', access: 'free' },
  credit: credit(29, 'Design a Sliding Window Log Rate Limiter', 'Caching'),
  statement:
    'Allow each client at most `limit` requests in any window of `windowSeconds`. Keep, per client, a log of the times of its allowed requests; for a request at time t, first drop log entries at or before t − window, ' +
    'then allow it (and log it) if fewer than `limit` remain. Rejected requests are not logged. Return allow/reject per request.',
  scenario: 'A login endpoint must allow 5 attempts per minute per account — exactly, with no burst at minute boundaries that a fixed-window counter would let through.',
  requirements: ['The window is (t − w, t]: an entry exactly w seconds old no longer counts.', 'Only allowed requests are logged.', 'Clients are independent.'],
  constraints: ['Requests in time order; one limiter instance.'],
  input: '{ limit, windowSeconds, requests: [{ client, at }] }',
  output: 'boolean[] — true for allowed',
  concepts: ['rate limiting', 'sliding window log', 'fixed window boundary burst', 'memory per client'],
  prerequisites: ['Queues'],
  intuition: 'Remember exactly when each recent request happened; the count in the last w seconds is then exact, at the cost of storing up to `limit` times per client.',
  algorithm: ['Get the client’s log.', 'Remove times ≤ t − w from the front (the log is sorted).', 'If fewer than limit remain, allow and append t; else reject.'],
  pseudocode: ['log = logs[client]', 'while log and log.front <= t - w: pop front', 'if len(log) < limit: log.push(t); allow', 'else reject'],
  solve,
  code: [
    { src: 'const log = logs.get(client) ?? [];', what: 'Finds this client’s log.', why: 'Limits apply per client, so each has its own history.', how: 'A new client starts with an empty log.' },
    { src: 'while (log.length > 0 && (log[0] ?? 0) <= at - w) log.shift();', what: 'Evicts times outside the window.', why: 'Only the last w seconds count.', how: 'The log is in time order, so expired entries are all at the front.', alternative: 'A ring buffer or deque avoids `shift`’s O(n) cost in JavaScript; same logic.' },
    { src: 'const allowed = log.length < limit;', what: 'The decision.', why: 'Exactly `limit` requests may be in any window.', how: 'Counts what survived eviction.' },
    { src: 'if (allowed) log.push(at);', what: 'Logs only allowed requests.', why: 'Logging rejections would let a client lock itself out forever by retrying.', how: 'Rejected attempts leave the log unchanged.', alternative: 'Some limiters count rejected attempts on purpose (to punish hammering); a policy choice.' },
  ],
  sample: { limit: 3, windowSeconds: 60, requests: [r('a', 0), r('a', 10), r('a', 20), r('a', 30), r('a', 60), r('b', 61)] },
  cases: [
    { name: 'limit reached, then the oldest slides out', kind: 'example', input: { limit: 3, windowSeconds: 60, requests: [r('a', 0), r('a', 10), r('a', 20), r('a', 30), r('a', 60)] }, expected: [true, true, true, false, true], why: 'At 60 the entry at 0 has left the window (60 − 60 = 0, and 0 ≤ 0).' },
    { name: 'clients are independent', kind: 'edge', input: { limit: 1, windowSeconds: 10, requests: [r('a', 0), r('b', 0), r('a', 5)] }, expected: [true, true, false], why: 'b has its own log.' },
    { name: 'no boundary burst', kind: 'failure', input: { limit: 2, windowSeconds: 60, requests: [r('a', 58), r('a', 59), r('a', 61), r('a', 62)] }, expected: [true, true, false, false], why: 'A fixed per-minute counter would allow 4 in 4 seconds here; the sliding log allows 2.' },
  ],
  invalid: [{ name: 'zero limit', input: { limit: 0, windowSeconds: 1, requests: [] }, error: 'limit', why: 'Nothing could ever pass.' }],
  failureScenarios: ['Memory grows with limit × clients: a limit of 10,000 per hour for a million clients is a lot of timestamps.', 'Behind several gateway nodes, each with its own log, a client gets limit × nodes requests unless the log is shared (e.g. in Redis).'],
  alternatives: [
    { name: 'Fixed window counter', tradeoff: 'One counter per client; allows up to 2× limit across a window boundary.' },
    { name: 'Sliding window counter', tradeoff: 'Weights the previous window’s count; near-exact with O(1) memory.' },
    { name: 'Token bucket (problem 30)', tradeoff: 'Allows controlled bursts and a steady rate; O(1) memory.' },
  ],
  complexity: { time: 'O(1) amortised per request (each entry evicted once)', space: 'O(limit) per client', note: 'Exact counting is what the memory buys.' },
  mistakes: ['Off by one at the window edge.', 'Logging rejected requests.', 'Sharing one log across clients.'],
  hints: ['What do you need to know to count requests in the last w seconds exactly?', 'Which entries can you throw away?', 'Do rejected requests count?'],
  practice: ['Rewrite as a sliding window counter and find an input where the two disagree.', 'Sketch how to keep the log in a shared store for several gateway nodes.'],
  assessment: [
    { competency: 'predictive', prompt: 'limit 2, window 10. Requests at 0, 5, 9, 10. Last one allowed?', options: ['Yes', 'No'], answer: 0, why: 'At 10 the entry at 0 leaves the window, leaving one (5).' },
    { competency: 'conceptual', prompt: 'What does the sliding log buy over a fixed window, and at what cost?', answer: 'Exact limits with no boundary bursts, at the cost of storing a timestamp per allowed request.', why: 'Core trade-off.' },
  ],
};
