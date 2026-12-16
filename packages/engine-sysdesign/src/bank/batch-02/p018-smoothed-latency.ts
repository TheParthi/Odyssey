import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export type LatencyOp = { readonly op: 'observe'; readonly backend: string; readonly ms: number } | { readonly op: 'pick' };

export interface SmoothedInput {
  readonly backends: ReadonlyArray<string>;
  /** Weight of the newest observation, 0 < alpha ≤ 1. */
  readonly alpha: number;
  /** Assumed latency for a backend never observed, so new backends get tried. */
  readonly initialMs: number;
  readonly ops: ReadonlyArray<LatencyOp>;
}

export interface SmoothedOutput {
  readonly picks: ReadonlyArray<string>;
  readonly finalEstimates: Readonly<Record<string, number>>;
}

export function solve(input: SmoothedInput, rec: Recorder): SmoothedOutput {
  const { alpha, backends } = input;
  if (!(alpha > 0 && alpha <= 1)) throw new Error('alpha must be in (0, 1]');
  if (backends.length === 0) throw new Error('Give at least one backend');
  const estimate = new Map(backends.map((b) => [b, input.initialMs]));
  const picks: string[] = [];
  for (const op of input.ops) {
    if (op.op === 'observe') {
      const old = estimate.get(op.backend);
      if (old === undefined) throw new Error(`Unknown backend ${op.backend}`);
      if (!(op.ms >= 0)) throw new Error('Latency must not be negative');
      const next = alpha * op.ms + (1 - alpha) * old;
      estimate.set(op.backend, next);
      rec.step(`${op.backend} took ${String(op.ms)} ms: estimate ${old.toFixed(2)} → ${next.toFixed(2)}`, { backend: op.backend, estimate: next });
    } else {
      let best = backends[0] ?? '';
      for (const b of backends) if ((estimate.get(b) ?? Infinity) < (estimate.get(best) ?? Infinity)) best = b;
      picks.push(best);
      rec.step(`pick → ${best} (${backends.map((b) => `${b}=${(estimate.get(b) ?? 0).toFixed(2)}`).join(', ')})`, { picked: best, estimates: Object.fromEntries(estimate) });
    }
  }
  return { picks, finalEstimates: Object.fromEntries(estimate) };
}

const o = (backend: string, ms: number): LatencyOp => ({ op: 'observe', backend, ms });
const P: LatencyOp = { op: 'pick' };

export const p018: BankProblem<SmoothedInput, SmoothedOutput> = {
  id: 'sd-018',
  source: { number: 18, title: 'Balance by Smoothed Latency', section: 'Load Balancing', topics: ['Load Balancing', 'Latency', 'Moving Average'], difficulty: 'Medium', access: 'free' },
  credit: credit(18, 'Balance by Smoothed Latency', 'Load Balancing'),
  statement:
    'A balancer keeps an exponentially weighted moving average (EWMA) of each backend’s latency: new = alpha × observed + (1 − alpha) × old, starting from initialMs. ' +
    'Process observe and pick operations in order; each pick returns the backend with the lowest current estimate (the first listed on a tie). Return the picks and the final estimates.',
  scenario: 'One of three replicas sits on a noisy host and is intermittently slow. Round robin keeps sending it a third of traffic; latency-aware balancing should steer away from it while it is slow and come back when it recovers.',
  requirements: ['Update only the observed backend.', 'Ties go to the first backend in the list.', 'Refuse alpha outside (0, 1], unknown backends and negative latencies.'],
  constraints: ['Observations arrive in order.', 'No time decay between observations in this exercise.'],
  input: '{ backends, alpha, initialMs, ops: (observe { backend, ms } | pick)[] }',
  output: '{ picks: string[], finalEstimates }',
  concepts: ['EWMA', 'latency-aware load balancing', 'reaction speed vs noise', 'optimistic initial values'],
  prerequisites: ['Weighted averages'],
  intuition: 'An EWMA remembers the past but leans toward the recent. A large alpha reacts fast but jumps on every spike; a small alpha is calm but slow to notice a real slowdown.',
  algorithm: ['Set every estimate to initialMs.', 'observe: blend the new latency into that backend’s estimate.', 'pick: return the lowest estimate.'],
  pseudocode: ['est[b] = initial for all b', 'observe(b, ms): est[b] = a*ms + (1-a)*est[b]', 'pick: argmin(est) (first on tie)'],
  solve,
  code: [
    { src: 'const estimate = new Map(backends.map((b) => [b, input.initialMs]));', what: 'Optimistic starting estimates.', why: 'A backend with no data must still receive some traffic, or it can never prove itself.', how: 'A low initialMs means new backends get tried first.' },
    { src: 'const next = alpha * op.ms + (1 - alpha) * old;', what: 'The EWMA update.', why: 'Weights recent latency more without storing a window of samples.', how: 'O(1) memory per backend; older samples fade geometrically by (1 − alpha) per update.', alternative: 'A sliding-window mean or percentile is easier to explain but needs the samples stored.' },
    { src: 'if ((estimate.get(b) ?? Infinity) < (estimate.get(best) ?? Infinity)) best = b;', what: 'Chooses the lowest estimate.', why: 'Sends the next request where it should finish soonest.', how: 'Strict "<" keeps the earlier backend on a tie.', alternative: 'Power of two choices (problem 20) compares only two random backends — avoids every balancer herding onto the same "fastest" one.' },
    { src: 'picks.push(best);', what: 'Records the decision.', why: 'The picks are the output a learner compares with their own prediction.', how: 'A pick does not change any estimate; only observations do.' },
  ],
  sample: { backends: ['a', 'b', 'c'], alpha: 0.5, initialMs: 10, ops: [o('a', 20), o('b', 8), o('c', 100), P, o('b', 40), P, o('c', 10), o('c', 10), P] },
  cases: [
    { name: 'steer away from a slow replica', kind: 'example', input: { backends: ['a', 'b', 'c'], alpha: 0.5, initialMs: 10, ops: [o('a', 20), o('b', 8), o('c', 100), P, o('b', 40), P] }, expected: { picks: ['b', 'a'], finalEstimates: { a: 15, b: 24.5, c: 55 } }, why: 'b is best (9) until a 40 ms sample lifts it to 24.5; a (15) wins next.' },
    { name: 'untried backends first', kind: 'edge', input: { backends: ['a', 'b'], alpha: 0.3, initialMs: 0, ops: [o('a', 5), P] }, expected: { picks: ['b'], finalEstimates: { a: 1.5, b: 0 } }, why: 'An initial estimate of 0 makes an untried backend look best.' },
    { name: 'alpha 1 forgets history', kind: 'edge', input: { backends: ['a'], alpha: 1, initialMs: 7, ops: [o('a', 30), o('a', 2)] }, expected: { picks: [], finalEstimates: { a: 2 } }, why: 'Only the last observation counts.' },
    { name: 'a one-off spike', kind: 'failure', input: { backends: ['a', 'b'], alpha: 0.9, initialMs: 10, ops: [o('a', 10), o('b', 12), o('a', 500), P, o('a', 10), P] }, expected: { picks: ['b', 'b'], finalEstimates: { a: 10 * 0.9 + 0.1 * (0.9 * 500 + 0.1 * 10), b: 11.8 } }, why: 'With a high alpha one spike keeps a avoided even after it recovers to 10 ms (estimate ≈ 54.1).' },
  ],
  invalid: [
    { name: 'alpha 0', input: { backends: ['a'], alpha: 0, initialMs: 1, ops: [] }, error: 'alpha', why: 'Estimates would never change.' },
    { name: 'unknown backend', input: { backends: ['a'], alpha: 0.5, initialMs: 1, ops: [o('z', 1)] }, error: 'Unknown backend z', why: 'Typo guard.' },
  ],
  failureScenarios: ['Herding: if many balancers all pick the same "fastest" backend, it becomes the slowest — the reason for randomised choices.', 'A backend that fails fast (errors in 1 ms) looks like the best one; error rates must be considered too.'],
  alternatives: [
    { name: 'Round robin', tradeoff: 'Ignores latency entirely; fair and simple, poor with uneven backends.' },
    { name: 'Least requests (problem 19)', tradeoff: 'Uses in-flight counts, which react instantly to slowness without tuning alpha.' },
    { name: 'Peak EWMA', tradeoff: 'Jumps up immediately on a slow sample and decays slowly — cautious about slow backends.' },
  ],
  complexity: { time: 'O(1) per observe, O(B) per pick', space: 'O(B)', note: 'B backends.' },
  mistakes: ['Swapping alpha and 1 − alpha.', 'Starting estimates at a high value so new backends are never tried.', 'Treating fast errors as good latency.'],
  hints: ['Write the update with alpha = 0.5 and try three samples by hand.', 'Which backend has the smallest number right now?', 'What should an untried backend’s number be?'],
  practice: ['Find the alpha at which the spike case picks a again after one 10 ms sample.', 'Add an error penalty: a failed request counts as 1,000 ms.'],
  assessment: [
    { competency: 'predictive', prompt: 'alpha 0.5, estimate 20, new sample 10. New estimate?', options: ['10', '15', '20', '30'], answer: 1, why: '0.5·10 + 0.5·20.' },
    { competency: 'conceptual', prompt: 'What does a small alpha trade away?', answer: 'Speed of reaction: it smooths noise but takes many samples to notice a real slowdown or recovery.', why: 'The tuning trade-off.' },
  ],
  equal: approx(1e-9),
};
