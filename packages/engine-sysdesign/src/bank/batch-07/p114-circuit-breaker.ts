import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type BreakerState = 'closed' | 'open' | 'half-open';

export interface BreakerInput {
  /** Consecutive failures that open the breaker. */
  readonly threshold: number;
  /** How long the breaker stays open before allowing one trial call. */
  readonly cooldown: number;
  /** Calls in time order, with the result each would have if it went through. */
  readonly calls: ReadonlyArray<{ readonly t: number; readonly ok: boolean }>;
}

export interface BreakerOutput {
  readonly results: ReadonlyArray<'pass' | 'reject'>;
  readonly states: ReadonlyArray<BreakerState>;
}

export function solve(input: BreakerInput, rec: Recorder): BreakerOutput {
  if (!Number.isInteger(input.threshold) || input.threshold < 1 || !(input.cooldown > 0)) throw new Error('threshold must be ≥ 1 and cooldown > 0');
  let state: BreakerState = 'closed';
  let failures = 0;
  let openedAt = 0;
  const results: Array<'pass' | 'reject'> = [];
  const states: BreakerState[] = [];
  for (const c of input.calls) {
    if (state === 'open' && c.t >= openedAt + input.cooldown) state = 'half-open';
    if (state === 'open') {
      results.push('reject');
      rec.step(`t=${String(c.t)}: open until ${String(openedAt + input.cooldown)} → rejected without calling`, { state });
    } else {
      results.push('pass');
      if (state === 'half-open') {
        if (c.ok) { state = 'closed'; failures = 0; } else { state = 'open'; openedAt = c.t; }
        rec.step(`t=${String(c.t)}: trial call ${c.ok ? 'succeeded → closed' : 'failed → open again'}`, { state });
      } else {
        failures = c.ok ? 0 : failures + 1;
        if (failures >= input.threshold) { state = 'open'; openedAt = c.t; }
        rec.step(`t=${String(c.t)}: call ${c.ok ? 'ok' : 'failed'}; ${String(failures)} consecutive failure(s) → ${state}`, { state, failures });
      }
    }
    states.push(state);
  }
  return { results, states };
}

export const p114: BankProblem<BreakerInput, BreakerOutput> = {
  id: 'sd-114',
  source: { number: 114, title: 'Simulate a Circuit Breaker', section: 'Microservices', topics: ['Circuit Breaker Pattern', 'Microservices', 'State Machine'], difficulty: 'Medium', access: 'free' },
  credit: credit(114, 'Simulate a Circuit Breaker', 'Microservices'),
  statement:
    'Simulate a circuit breaker. Closed: calls pass; `threshold` consecutive failures open it (a success resets the count). Open: calls are rejected without calling, until `cooldown` has passed since it opened. The first call after that is a half-open trial: success closes the breaker, failure re-opens it from that time. ' +
    'Return pass/reject per call and the state after each call.',
  scenario: 'An inventory service is down. Without a breaker every order request waits for a timeout; with one, requests fail fast and the inventory service gets room to recover.',
  requirements: ['Consecutive failures only.', 'Rejected calls do not change state.', 'Exactly one trial call in half-open.'],
  constraints: ['Calls are given in time order.'],
  input: '{ threshold, cooldown, calls: [{ t, ok }] }',
  output: '{ results[], states[] }',
  concepts: ['circuit breaker states', 'fail fast', 'recovery probing', 'cascading failure'],
  prerequisites: ['Problem 113'],
  intuition: 'After enough failures, stop trying for a while, then test the water with one call.',
  algorithm: ['If open and cooldown passed → half-open.', 'Open → reject.', 'Half-open → trial decides closed/open.', 'Closed → count consecutive failures.'],
  pseudocode: ['if open and t >= openedAt + cooldown: half-open', 'if open: reject', 'elif half-open: closed if ok else open(t)', 'else: fails = 0 if ok else fails+1; if fails >= threshold: open(t)'],
  solve,
  code: [
    { src: "if (state === 'open' && c.t >= openedAt + input.cooldown) state = 'half-open';", what: 'Ends the cooldown.', why: 'The dependency may have recovered.', how: 'Checked lazily when a call arrives.' },
    { src: "results.push('reject');", what: 'Fails fast while open.', why: 'Saves the caller a timeout and the dependency a request.', how: 'No call is made.' },
    { src: "if (c.ok) { state = 'closed'; failures = 0; } else { state = 'open'; openedAt = c.t; }", what: 'The trial result.', why: 'One call is a cheap probe of health.', how: 'Failure restarts the cooldown.', alternative: 'Allowing a small percentage of trial calls gives a better health signal under noisy errors.' },
    { src: 'failures = c.ok ? 0 : failures + 1;', what: 'Consecutive failure count.', why: 'Occasional errors should not open the breaker.', how: 'A success resets it.' },
  ],
  sample: { threshold: 2, cooldown: 10, calls: [{ t: 0, ok: true }, { t: 1, ok: false }, { t: 2, ok: false }, { t: 5, ok: true }, { t: 12, ok: true }, { t: 13, ok: false }] },
  cases: [
    { name: 'open, wait, recover', kind: 'example', input: { threshold: 2, cooldown: 10, calls: [{ t: 0, ok: true }, { t: 1, ok: false }, { t: 2, ok: false }, { t: 5, ok: true }, { t: 12, ok: true }, { t: 13, ok: false }] }, expected: { results: ['pass', 'pass', 'pass', 'reject', 'pass', 'pass'], states: ['closed', 'closed', 'open', 'open', 'closed', 'closed'] }, why: 'Opens at 2; the trial at 12 succeeds.' },
    { name: 'success resets the count', kind: 'edge', input: { threshold: 2, cooldown: 10, calls: [{ t: 0, ok: false }, { t: 1, ok: true }, { t: 2, ok: false }] }, expected: { results: ['pass', 'pass', 'pass'], states: ['closed', 'closed', 'closed'] }, why: 'Never two failures in a row.' },
    { name: 'trial fails', kind: 'failure', input: { threshold: 1, cooldown: 5, calls: [{ t: 0, ok: false }, { t: 5, ok: false }, { t: 7, ok: true }, { t: 10, ok: true }] }, expected: { results: ['pass', 'pass', 'reject', 'pass'], states: ['open', 'open', 'open', 'closed'] }, why: 'The failed trial at 5 restarts the cooldown.' },
  ],
  invalid: [{ name: 'zero threshold', input: { threshold: 0, cooldown: 5, calls: [] }, error: 'threshold must be', why: 'Would open before any call.' }],
  failureScenarios: ['A dependency that keeps failing trials stays open (the failure case) — alert on long-open breakers.', 'One breaker shared by healthy and unhealthy hosts opens for all of them.'],
  alternatives: [
    { name: 'Retries with backoff only', tradeoff: 'Simple; keeps hammering a dead service.' },
    { name: 'Error-rate breakers over a window', tradeoff: 'Robust to bursts; needs more state.' },
  ],
  complexity: { time: 'O(calls)', space: 'O(calls)', note: 'O(1) breaker state.' },
  mistakes: ['Counting total instead of consecutive failures.', 'Letting many calls through in half-open.', 'Forgetting to restart the cooldown after a failed trial.'],
  hints: ['How many failures in a row so far?', 'Is the cooldown over?', 'What does the trial decide?'],
  practice: ['Add a "successes needed to close" parameter.', 'Plot states over time for the example.'],
  assessment: [
    { competency: 'predictive', prompt: 'Open at t=3, cooldown 4. Call at t=6?', options: ['rejected', 'trial'], answer: 0, why: '6 < 7.' },
    { competency: 'conceptual', prompt: 'What problem does a circuit breaker prevent?', answer: 'Callers piling up on timeouts to a failing dependency, which spreads the failure and slows the dependency’s recovery.', why: 'Cascading failure.' },
  ],
};
