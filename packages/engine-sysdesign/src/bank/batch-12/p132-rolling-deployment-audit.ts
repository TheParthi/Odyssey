import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RollingInput {
  readonly replicas: number;
  readonly maxUnavailable: number;
  readonly maxSurge: number;
  readonly trace: ReadonlyArray<'start' | 'ready' | 'crash' | 'stop'>;
}

export interface RollingOutput { readonly violations: ReadonlyArray<string>; readonly complete: boolean }

export function solve(input: RollingInput, rec: Recorder): RollingOutput {
  let old = input.replicas;
  let starting = 0;
  let ready = 0;
  const violations: string[] = [];
  input.trace.forEach((ev, i) => {
    if (ev === 'start') starting++;
    else if (ev === 'ready' || ev === 'crash') {
      if (starting === 0) throw new Error(`Event ${String(i + 1)} ${ev}: no new instance is starting`);
      starting--;
      if (ev === 'ready') ready++;
    } else {
      if (old === 0) throw new Error(`Event ${String(i + 1)} stop: no old instance left`);
      old--;
    }
    const available = old + ready;
    const total = old + starting + ready;
    if (available < input.replicas - input.maxUnavailable) violations.push(`event ${String(i + 1)} ${ev}: available ${String(available)} < ${String(input.replicas - input.maxUnavailable)}`);
    if (total > input.replicas + input.maxSurge) violations.push(`event ${String(i + 1)} ${ev}: total ${String(total)} > ${String(input.replicas + input.maxSurge)}`);
    rec.step(`${ev}: old ${String(old)}, starting ${String(starting)}, new ready ${String(ready)}`, { old, starting, ready });
  });
  return { violations, complete: old === 0 && ready === input.replicas && starting === 0 };
}

const good: RollingInput['trace'] = ['start', 'ready', 'stop', 'start', 'ready', 'stop', 'start', 'ready', 'stop'];

export const p132: BankProblem<RollingInput, RollingOutput> = {
  id: 'sd-132',
  source: { number: 132, title: 'Audit a Rolling Deployment Trace', section: 'Deployment Patterns', topics: ['Rolling Deployments', 'Deployment', 'Simulation'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(132, 'Audit a Rolling Deployment Trace', 'Deployment Patterns'),
  statement:
    'A service with `replicas` old instances is rolled out to a new version. Trace events: start (a new instance begins starting), ready (a starting instance becomes ready), crash (a starting instance dies), stop (an old instance is stopped). After every event: available (old + ready new) must be ≥ replicas − maxUnavailable, and total (old + starting + ready) must be ≤ replicas + maxSurge. ' +
    'Return every violation as "event i ev: …" and whether the rollout completed (no old, no starting, ready = replicas).',
  scenario: 'A deploy tool claims it never drops below two healthy pods. Replaying its event log proves whether it kept that promise during last night’s incident.',
  requirements: ['Check both invariants after each event.', 'Report all violations.', 'Impossible events refused.'],
  constraints: ['Instances are interchangeable.'],
  input: '{ replicas, maxUnavailable, maxSurge, trace }',
  output: '{ violations, complete }',
  concepts: ['rolling updates', 'maxUnavailable / maxSurge', 'invariant checking', 'capacity during deploys'],
  prerequisites: ['Problem 129 (blue-green cutover)'],
  intuition: 'Keep three counters — old, starting, new-ready — and after every step check two simple rules: enough serving capacity, not too many machines.',
  algorithm: ['Update counters per event.', 'Check availability and surge.', 'Done when only new ready instances remain.'],
  pseudocode: ['available = old + ready ≥ N − maxUnavailable', 'total = old + starting + ready ≤ N + maxSurge'],
  solve,
  code: [
    { src: 'if (starting === 0) throw new Error', what: 'Trace validity.', why: 'Only a starting instance can become ready or crash.', how: 'Refuse impossible logs.' },
    { src: 'const available = old + ready;', what: 'Serving capacity.', why: 'Starting instances do not serve traffic yet.', how: 'Old plus ready new.' },
    { src: 'if (available < input.replicas - input.maxUnavailable) violations.push', what: 'Availability rule.', why: 'Below this, users see errors or latency.', how: 'Compare with the floor.' },
    { src: 'if (total > input.replicas + input.maxSurge) violations.push', what: 'Surge rule.', why: 'Too many instances exhaust quota or cost.', how: 'Compare with the ceiling.', alternative: 'Blue-green deploys double capacity instead of rolling, trading cost for instant rollback.' },
  ],
  sample: { replicas: 3, maxUnavailable: 1, maxSurge: 1, trace: good },
  cases: [
    { name: 'textbook rollout', kind: 'example', input: { replicas: 3, maxUnavailable: 1, maxSurge: 1, trace: good }, expected: { violations: [], complete: true }, why: 'Start one, wait for ready, stop one.' },
    { name: 'too many at once', kind: 'example', input: { replicas: 3, maxUnavailable: 1, maxSurge: 1, trace: ['start', 'start'] }, expected: { violations: ['event 2 start: total 5 > 4'], complete: false }, why: 'Surge of 2.' },
    { name: 'nothing happened', kind: 'edge', input: { replicas: 2, maxUnavailable: 0, maxSurge: 1, trace: [] }, expected: { violations: [], complete: false }, why: 'Old version still running.' },
    { name: 'stopping before the new one is ready', kind: 'failure', input: { replicas: 3, maxUnavailable: 1, maxSurge: 1, trace: ['start', 'stop', 'stop'] }, expected: { violations: ['event 3 stop: available 1 < 2'], complete: false }, why: 'The tool stopped old pods while the new one was still booting.' },
  ],
  invalid: [{ name: 'ready without start', input: { replicas: 1, maxUnavailable: 0, maxSurge: 1, trace: ['ready'] }, error: 'no new instance is starting', why: 'Impossible trace.' }],
  failureScenarios: ['Stopping old instances before new ones are ready (the failure case).', 'A crash-looping new version stalls the rollout forever.'],
  alternatives: [
    { name: 'Blue-green', tradeoff: 'Instant switch and rollback; double capacity.' },
    { name: 'Canary then roll', tradeoff: 'Catches bad versions early; slower.' },
  ],
  complexity: { time: 'O(events)', space: 'O(violations)', note: '' },
  mistakes: ['Counting starting instances as available.', 'Forgetting old instances in the surge total.', 'Only reporting the first violation.'],
  hints: ['How many instances serve traffic now?', 'How many exist in total?', 'Which limit is crossed?'],
  practice: ['Write the fastest valid trace for replicas 4, maxUnavailable 1, maxSurge 2.', 'Add a "rollback" event.'],
  assessment: [
    { competency: 'predictive', prompt: 'replicas 2, maxUnavailable 0: is "stop" first allowed?', options: ['no', 'yes'], answer: 0, why: 'Available would drop to 1.' },
    { competency: 'conceptual', prompt: 'Why do starting instances not count as available?', answer: 'They are not yet passing readiness checks, so they cannot serve requests.', why: 'Readiness.' },
  ],
};
