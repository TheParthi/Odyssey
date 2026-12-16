import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface CanaryInput {
  readonly baseline: { readonly requests: number; readonly errors: number };
  readonly canary: { readonly requests: number; readonly errors: number };
  /** Allowed relative increase over the baseline error rate, e.g. 0.25 = 25%. */
  readonly tolerance: number;
  /** The canary needs at least this many requests before any decision. */
  readonly minRequests: number;
}

export interface CanaryOutput {
  readonly baselineRate: number;
  readonly canaryRate: number;
  readonly limit: number;
  readonly decision: 'promote' | 'rollback' | 'wait';
}

export function solve(input: CanaryInput, rec: Recorder): CanaryOutput {
  for (const [n, s] of [['baseline', input.baseline], ['canary', input.canary]] as const) {
    if (!Number.isInteger(s.requests) || !Number.isInteger(s.errors) || s.errors < 0 || s.errors > s.requests) throw new Error(`${n}: errors must be between 0 and requests`);
  }
  if (input.baseline.requests === 0) throw new Error('baseline needs traffic to compare against');
  if (!(input.tolerance >= 0)) throw new Error('tolerance must be ≥ 0');
  const baselineRate = input.baseline.errors / input.baseline.requests;
  const canaryRate = input.canary.requests === 0 ? 0 : input.canary.errors / input.canary.requests;
  const limit = baselineRate * (1 + input.tolerance);
  rec.step(`baseline ${(baselineRate * 100).toFixed(3)}%, canary ${(canaryRate * 100).toFixed(3)}%, limit ${(limit * 100).toFixed(3)}%`, { baselineRate, canaryRate, limit });
  const decision = input.canary.requests < input.minRequests ? 'wait' : canaryRate <= limit ? 'promote' : 'rollback';
  rec.step(decision === 'wait' ? `Only ${String(input.canary.requests)} canary requests (< ${String(input.minRequests)}): too few to judge` : `Canary ${decision === 'promote' ? 'within' : 'above'} the limit → ${decision}`, { decision });
  return { baselineRate, canaryRate, limit, decision };
}

export const p127: BankProblem<CanaryInput, CanaryOutput> = {
  id: 'sd-127',
  source: { number: 127, title: 'Evaluate a Canary Release', section: 'Deployment Patterns', topics: ['Canary Releases', 'Deployment', 'Math'], difficulty: 'Easy', access: 'free' },
  credit: credit(127, 'Evaluate a Canary Release', 'Deployment Patterns'),
  statement:
    'A new version (canary) serves a small share of traffic beside the current version (baseline). Compare error rates: limit = baseline rate × (1 + tolerance). With fewer than minRequests canary requests, decide "wait"; otherwise "promote" if the canary rate ≤ limit, else "rollback". Return both rates, the limit and the decision.',
  scenario: 'A payments API sends 5% of traffic to version 2.3 for an hour before deciding whether to roll it out to everyone.',
  requirements: ['Rates are errors ÷ requests.', 'Sample-size guard first.', 'Validate counts.'],
  constraints: ['No statistical test; a fixed relative tolerance stands in for one.'],
  input: '{ baseline: { requests, errors }, canary: { requests, errors }, tolerance, minRequests }',
  output: '{ baselineRate, canaryRate, limit, decision }',
  concepts: ['canary releases', 'comparing against a live baseline', 'sample size', 'automated rollback'],
  prerequisites: ['Ratios'],
  intuition: 'Compare the new version with the old one under the same traffic at the same time, and do not judge from a handful of requests.',
  algorithm: ['Compute both rates and the limit.', 'Too few canary requests → wait.', 'Otherwise compare with the limit.'],
  pseudocode: ['b = be/br; c = ce/cr; limit = b*(1+tol)', 'if cr < min: wait', 'else: promote if c <= limit else rollback'],
  solve,
  code: [
    { src: 'if (input.baseline.requests === 0) throw new Error', what: 'Needs a baseline.', why: 'Without one there is nothing to compare against.', how: 'Refuses zero baseline traffic.' },
    { src: 'const limit = baselineRate * (1 + input.tolerance);', what: 'The acceptable error rate.', why: 'Relative to the live baseline, so a bad day for everyone does not blame the canary.', how: 'Baseline × (1 + tolerance).' },
    { src: "input.canary.requests < input.minRequests ? 'wait'", what: 'Sample-size guard.', why: 'One error in 20 requests is 5% — noise, not signal.', how: 'Checked before comparing.' },
    { src: "canaryRate <= limit ? 'promote' : 'rollback'", what: 'The verdict.', why: 'Automated rollback limits how many users see a bad release.', how: 'At the limit counts as healthy.', alternative: 'A statistical test (e.g. comparing two proportions) gives a confidence level instead of a fixed tolerance.' },
  ],
  sample: { baseline: { requests: 10000, errors: 50 }, canary: { requests: 1000, errors: 6 }, tolerance: 0.25, minRequests: 500 },
  cases: [
    { name: 'healthy canary', kind: 'example', input: { baseline: { requests: 10000, errors: 50 }, canary: { requests: 1000, errors: 6 }, tolerance: 0.25, minRequests: 500 }, expected: { baselineRate: 0.005, canaryRate: 0.006, limit: 0.00625, decision: 'promote' }, why: '0.6% ≤ 0.625%.' },
    { name: 'bad canary', kind: 'failure', input: { baseline: { requests: 10000, errors: 50 }, canary: { requests: 1000, errors: 12 }, tolerance: 0.25, minRequests: 500 }, expected: { baselineRate: 0.005, canaryRate: 0.012, limit: 0.00625, decision: 'rollback' }, why: 'More than double the baseline.' },
    { name: 'too little traffic', kind: 'edge', input: { baseline: { requests: 10000, errors: 50 }, canary: { requests: 50, errors: 0 }, tolerance: 0.25, minRequests: 500 }, expected: { baselineRate: 0.005, canaryRate: 0, limit: 0.00625, decision: 'wait' }, why: 'A perfect rate on 50 requests proves little.' },
  ],
  invalid: [{ name: 'more errors than requests', input: { baseline: { requests: 10, errors: 11 }, canary: { requests: 1, errors: 0 }, tolerance: 0.1, minRequests: 1 }, error: 'between 0 and requests', why: 'Impossible counts.' }],
  failureScenarios: ['A canary that only gets easy traffic (e.g. internal users) looks healthy and is promoted.', 'A zero-error baseline makes any canary error a rollback — add an absolute floor.'],
  alternatives: [
    { name: 'Blue-green (problem 129)', tradeoff: 'Instant full switch and rollback; no gradual exposure.' },
    { name: 'Feature flags (problem 128)', tradeoff: 'Per-feature exposure within one deployment.' },
  ],
  complexity: { time: 'O(1)', space: 'O(1)', note: '' },
  mistakes: ['Comparing with yesterday instead of the live baseline.', 'Judging too early.', 'Using absolute counts instead of rates.'],
  hints: ['What are the two error rates?', 'What is the allowed maximum?', 'Is there enough canary traffic?'],
  practice: ['Add a latency check (p99) to the decision.', 'Handle a zero-error baseline with an absolute floor of 0.1%.'],
  assessment: [
    { competency: 'predictive', prompt: 'Baseline 1%, tolerance 0.5, canary 1.4% with enough traffic. Decision?', options: ['promote', 'rollback', 'wait'], answer: 0, why: 'Limit 1.5%.' },
    { competency: 'conceptual', prompt: 'Why compare against a live baseline rather than a fixed target?', answer: 'Both versions see the same traffic and conditions at the same time, so differences are due to the release.', why: 'Controlled comparison.' },
  ],
  equal: approx(1e-12),
};
