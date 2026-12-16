import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface BucketInput {
  /** Most tokens the bucket holds; also the largest burst. It starts full. */
  readonly capacity: number;
  /** Tokens added per second. */
  readonly refillPerSecond: number;
  readonly requests: ReadonlyArray<{ readonly at: number; readonly cost: number }>;
}

export function solve(input: BucketInput, rec: Recorder): ReadonlyArray<boolean> {
  const { capacity, refillPerSecond: rate } = input;
  if (!(capacity > 0) || !(rate >= 0)) throw new Error('capacity must be positive and refillPerSecond not negative');
  let tokens = capacity;
  let lastAt: number | null = null;
  return input.requests.map(({ at, cost }) => {
    if (lastAt !== null && at < lastAt) throw new Error('Requests must be in time order');
    if (!(cost > 0)) throw new Error('cost must be positive');
    if (lastAt !== null) tokens = Math.min(capacity, tokens + (at - lastAt) * rate);
    lastAt = at;
    const allowed = tokens >= cost;
    if (allowed) tokens -= cost;
    rec.step(`t=${String(at)} cost ${String(cost)}: ${allowed ? 'allow' : 'reject'}, ${tokens.toFixed(2)} tokens left`, { at, tokens, allowed });
    return allowed;
  });
}

const r = (at: number, cost = 1) => ({ at, cost });

export const p030: BankProblem<BucketInput, ReadonlyArray<boolean>> = {
  id: 'sd-030',
  source: { number: 30, title: 'Design a Token Bucket Rate Limiter', section: 'Caching', topics: ['Rate Limiting', 'API Design', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(30, 'Design a Token Bucket Rate Limiter', 'Caching'),
  statement:
    'A bucket holds up to `capacity` tokens and starts full. Tokens are added continuously at refillPerSecond, never above capacity. A request costing c tokens is allowed if at least c tokens are present, and then removes them; ' +
    'otherwise it is rejected and removes nothing. Return allow/reject per request.',
  scenario: 'A public API promises 10 requests per second on average but wants to let a client send a burst of up to 20 after being idle, without letting it sustain more than 10 per second.',
  requirements: ['Refill lazily from elapsed time; no background timer.', 'Cap at capacity.', 'Rejections cost nothing.'],
  constraints: ['Requests in time order; fractional tokens allowed.'],
  input: '{ capacity, refillPerSecond, requests: [{ at, cost }] }',
  output: 'boolean[]',
  concepts: ['token bucket', 'burst vs sustained rate', 'lazy refill', 'weighted requests'],
  prerequisites: ['Problem 29 (sliding log) for comparison'],
  intuition: 'Tokens are permission that accumulates while a client is quiet, up to a ceiling. The ceiling is the burst; the refill rate is the long-run limit.',
  algorithm: ['On each request add (elapsed × rate) tokens, capped.', 'If tokens ≥ cost: allow and subtract.', 'Else reject.'],
  pseudocode: ['tokens = min(cap, tokens + (t - last) * rate); last = t', 'if tokens >= cost: tokens -= cost; allow', 'else reject'],
  solve,
  code: [
    { src: 'let tokens = capacity;', what: 'Starts the bucket full.', why: 'A new or long-idle client may burst immediately — the behaviour the scenario wants.', how: 'Starting empty instead would delay a new client’s first requests.' },
    { src: 'if (lastAt !== null) tokens = Math.min(capacity, tokens + (at - lastAt) * rate);', what: 'Lazy refill.', why: 'Computing refill on demand needs no timer and gives the same result as continuous refill.', how: 'Elapsed seconds times rate, capped at capacity so idle time cannot bank unlimited burst.' },
    { src: 'const allowed = tokens >= cost;', what: 'The decision.', why: 'A request may spend only permission it has.', how: 'Weighted requests (cost > 1) let expensive calls use more of the budget.' },
    { src: 'if (allowed) tokens -= cost;', what: 'Spends tokens only on success.', why: 'Rejected requests should not drain the bucket further.', how: 'Leaves tokens unchanged on reject.', alternative: 'A leaky bucket queues requests and releases them at a fixed rate — smooths output instead of rejecting.' },
  ],
  sample: { capacity: 3, refillPerSecond: 1, requests: [r(0), r(0), r(0), r(0), r(0.5), r(1), r(5, 3)] },
  cases: [
    { name: 'burst then sustained rate', kind: 'example', input: { capacity: 3, refillPerSecond: 1, requests: [r(0), r(0), r(0), r(0), r(1), r(1)] }, expected: [true, true, true, false, true, false], why: 'Three at once (the burst); then one per second.' },
    { name: 'idle time is capped', kind: 'edge', input: { capacity: 2, refillPerSecond: 1, requests: [r(0), r(0), r(100), r(100), r(100)] }, expected: [true, true, true, true, false], why: '100 idle seconds refill only to capacity 2.' },
    { name: 'weighted request too big', kind: 'failure', input: { capacity: 5, refillPerSecond: 1, requests: [r(0, 6), r(0, 5)] }, expected: [false, true], why: 'A cost above capacity can never pass — a configuration bug to catch.' },
  ],
  invalid: [{ name: 'zero capacity', input: { capacity: 0, refillPerSecond: 1, requests: [] }, error: 'capacity must be positive', why: 'Nothing could pass.' }],
  failureScenarios: ['A cost larger than capacity is rejected forever.', 'Clock jumps backwards on one node break lazy refill; real limiters use a monotonic clock.', 'Per-node buckets behind a load balancer multiply the real limit by the node count.'],
  alternatives: [
    { name: 'Sliding window log', tradeoff: 'Exact count in a window, no bursts beyond the limit; more memory.' },
    { name: 'Leaky bucket (queue)', tradeoff: 'Smooth output rate; adds waiting instead of rejecting.' },
    { name: 'GCRA', tradeoff: 'Equivalent behaviour storing one timestamp instead of a token count; used in some network equipment.' },
  ],
  complexity: { time: 'O(1) per request', space: 'O(1) per client', note: 'Two numbers per bucket.' },
  mistakes: ['Refilling without the capacity cap.', 'Subtracting tokens on rejection.', 'Running a timer per client instead of lazy refill.'],
  hints: ['How many tokens appeared since the last request?', 'What stops idle time from banking a huge burst?', 'When are tokens removed?'],
  practice: ['Choose capacity and rate for "100 per minute, bursts of 20".', 'Implement it with GCRA and check both give the same answers on the sample.'],
  assessment: [
    { competency: 'predictive', prompt: 'capacity 10, rate 2/s, empty at t=0. Tokens at t=3?', options: ['2', '6', '10', '0'], answer: 1, why: '3 s × 2 = 6, below the cap.' },
    { competency: 'conceptual', prompt: 'What do capacity and refill rate each control?', answer: 'Capacity: the largest burst. Refill rate: the long-run average rate allowed.', why: 'The two knobs.' },
  ],
};
