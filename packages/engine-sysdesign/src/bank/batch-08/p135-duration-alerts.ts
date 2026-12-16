import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type RuleState = 'inactive' | 'pending' | 'firing';

export interface DurationAlertInput {
  readonly threshold: number;
  /** The condition must hold this long before the alert fires. */
  readonly forDuration: number;
  readonly samples: ReadonlyArray<{ readonly t: number; readonly value: number }>;
}

export interface DurationAlertOutput {
  readonly states: ReadonlyArray<RuleState>;
  readonly firedAt: ReadonlyArray<number>;
}

export function solve(input: DurationAlertInput, rec: Recorder): DurationAlertOutput {
  if (!(input.forDuration >= 0)) throw new Error('forDuration must be ≥ 0');
  let state: RuleState = 'inactive';
  let since = 0;
  let lastT = -Infinity;
  const firedAt: number[] = [];
  const states = input.samples.map(({ t, value }) => {
    if (t <= lastT) throw new Error('Samples must have increasing times');
    lastT = t;
    if (value <= input.threshold) state = 'inactive';
    else {
      if (state === 'inactive') { state = 'pending'; since = t; }
      if (state === 'pending' && t - since >= input.forDuration) { state = 'firing'; firedAt.push(t); }
    }
    rec.step(`t=${String(t)} value ${String(value)} ${value > input.threshold ? '>' : '≤'} ${String(input.threshold)} → ${state}${state === 'pending' ? ` since ${String(since)}` : ''}`, { state });
    return state;
  });
  return { states, firedAt };
}

const s = (t: number, value: number) => ({ t, value });

export const p135: BankProblem<DurationAlertInput, DurationAlertOutput> = {
  id: 'sd-135',
  source: { number: 135, title: 'Evaluate Duration-Based Alerts', section: 'Observability', topics: ['Alerting', 'Observability', 'State Tracking'], difficulty: 'Medium', access: 'free' },
  credit: credit(135, 'Evaluate Duration-Based Alerts', 'Observability'),
  statement:
    'An alert rule has a threshold and a "for" duration. At each sample: if the value is at or below the threshold the rule is inactive. Otherwise it becomes pending (remembering when the condition started) and fires once the condition has held for at least forDuration. ' +
    'Return the state after each sample and the times the alert started firing.',
  scenario: 'CPU above 80% for one scrape is normal; above 80% for 5 minutes needs a human. The "for" clause separates the two.',
  requirements: ['Any good sample resets to inactive.', 'Fire when t − since ≥ for.', 'forDuration 0 fires immediately.'],
  constraints: ['Samples are strictly increasing in time.'],
  input: '{ threshold, forDuration, samples: [{ t, value }] }',
  output: '{ states[], firedAt[] }',
  concepts: ['pending state', 'noise suppression', 'detection delay', 'alert state machines'],
  prerequisites: ['Problem 134'],
  intuition: 'Wait for the condition to persist before waking someone up. The price is that a short real outage may never alert.',
  algorithm: ['Good value → inactive.', 'Bad value: inactive → pending(since = t).', 'Pending and held ≥ for → firing.'],
  pseudocode: ['if v <= thr: state = inactive', 'else: if inactive: pending, since = t', '      if pending and t - since >= for: firing'],
  solve,
  code: [
    { src: "if (value <= input.threshold) state = 'inactive';", what: 'Condition cleared.', why: 'Any good sample restarts the clock.', how: 'At the threshold counts as good.' },
    { src: "if (state === 'inactive') { state = 'pending'; since = t; }", what: 'Condition starts.', why: 'Remember when, to measure persistence.', how: 'Only on the transition.' },
    { src: "if (state === 'pending' && t - since >= input.forDuration) { state = 'firing'; firedAt.push(t); }", what: 'Promotes to firing.', why: 'The problem has persisted long enough to matter.', how: 'Checked on the same sample, so for = 0 fires at once.', alternative: 'Averaging over a window (e.g. avg_over_time) smooths spikes without a separate pending state.' },
    { src: 'return { states, firedAt };', what: 'The timeline.', why: 'Shows detection delay: firing time minus start time.', how: 'One state per sample.' },
  ],
  sample: { threshold: 80, forDuration: 30, samples: [s(0, 70), s(10, 85), s(20, 90), s(40, 88), s(50, 95), s(60, 60)] },
  cases: [
    { name: 'sustained high CPU', kind: 'example', input: { threshold: 80, forDuration: 30, samples: [s(0, 70), s(10, 85), s(20, 90), s(40, 88), s(50, 95), s(60, 60)] }, expected: { states: ['inactive', 'pending', 'pending', 'firing', 'firing', 'inactive'], firedAt: [40] }, why: 'Pending from 10; 40 − 10 = 30.' },
    { name: 'no delay', kind: 'edge', input: { threshold: 80, forDuration: 0, samples: [s(0, 90)] }, expected: { states: ['firing'], firedAt: [0] }, why: 'for = 0.' },
    { name: 'short outage never alerts', kind: 'failure', input: { threshold: 80, forDuration: 30, samples: [s(0, 99), s(10, 99), s(20, 50)] }, expected: { states: ['pending', 'pending', 'inactive'], firedAt: [] }, why: 'A real 20-second outage is filtered out with the noise — the trade-off of "for".' },
  ],
  invalid: [{ name: 'negative duration', input: { threshold: 1, forDuration: -1, samples: [] }, error: 'forDuration must be', why: 'Meaningless.' }],
  failureScenarios: ['Short outages never page (the failure case) — pair with an SLO burn-rate alert.', 'A single good sample in a bad period resets the clock and delays the alert.'],
  alternatives: [
    { name: 'Burn-rate alerts on error budgets', tradeoff: 'Ties alerts to user impact; needs an SLO.' },
    { name: 'No for clause', tradeoff: 'Fast; noisy.' },
  ],
  complexity: { time: 'O(samples)', space: 'O(samples)', note: '' },
  mistakes: ['Counting samples instead of time.', 'Not resetting on a good sample.', 'Firing repeatedly while already firing.'],
  hints: ['When did the condition start?', 'Has it held long enough?', 'What does one good sample do?'],
  practice: ['Add a "keep firing for" period after recovery to avoid flapping.', 'Compute the detection delay for the example.'],
  assessment: [
    { competency: 'predictive', prompt: 'for = 20; bad at 0, 10, 20. State at 20?', options: ['firing', 'pending'], answer: 0, why: '20 − 0 ≥ 20.' },
    { competency: 'conceptual', prompt: 'What does a longer "for" trade away?', answer: 'Faster detection: alerts arrive later and short real problems may never alert.', why: 'Noise vs delay.' },
  ],
};
