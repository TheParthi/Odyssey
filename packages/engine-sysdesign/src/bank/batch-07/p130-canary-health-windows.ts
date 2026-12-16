import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type CanaryState = 'observing' | 'promoted' | 'rolled-back';

export interface WindowsInput {
  /** Canary error rate per analysis window; null means the window had no data. */
  readonly windows: ReadonlyArray<number | null>;
  readonly threshold: number;
  readonly promoteAfter: number;
  readonly rollbackAfter: number;
}

export interface WindowsOutput {
  readonly final: CanaryState;
  readonly decidedAt: number | null;
  readonly states: ReadonlyArray<CanaryState>;
}

export function solve(input: WindowsInput, rec: Recorder): WindowsOutput {
  const { threshold, promoteAfter, rollbackAfter } = input;
  if (!Number.isInteger(promoteAfter) || promoteAfter < 1 || !Number.isInteger(rollbackAfter) || rollbackAfter < 1) throw new Error('promoteAfter and rollbackAfter must be whole numbers ≥ 1');
  let good = 0;
  let bad = 0;
  let state: CanaryState = 'observing';
  const states: CanaryState[] = [];
  for (const [i, w] of input.windows.entries()) {
    if (w !== null && !(w >= 0 && w <= 1)) throw new Error(`Window ${String(i)}: error rate must be in [0, 1]`);
    if (w === null) good = 0;
    else if (w > threshold) { bad++; good = 0; }
    else { good++; bad = 0; }
    if (good >= promoteAfter) state = 'promoted';
    else if (bad >= rollbackAfter) state = 'rolled-back';
    states.push(state);
    rec.step(`Window ${String(i)}: ${w === null ? 'no data (healthy streak reset)' : `${(w * 100).toFixed(2)}% ${w > threshold ? '> limit' : 'ok'}`}; healthy streak ${String(good)}, unhealthy streak ${String(bad)} → ${state}`, { good, bad, state });
    if (state !== 'observing') return { final: state, decidedAt: i, states };
  }
  return { final: state, decidedAt: null, states };
}

export const p130: BankProblem<WindowsInput, WindowsOutput> = {
  id: 'sd-130',
  source: { number: 130, title: 'Analyze Canary Health Windows', section: 'Deployment Patterns', topics: ['Canary Releases', 'Monitoring', 'State Machine'], difficulty: 'Medium', access: 'free' },
  credit: credit(130, 'Analyze Canary Health Windows', 'Deployment Patterns'),
  statement:
    'An automated canary analysis looks at consecutive time windows. A window is unhealthy if its error rate exceeds the threshold, healthy otherwise; a window with no data (null) only resets the healthy streak. ' +
    'Promote after `promoteAfter` consecutive healthy windows; roll back after `rollbackAfter` consecutive unhealthy ones; stop at the first decision. Return the final state, the deciding window (or null) and the state after each processed window.',
  scenario: 'A deployment controller checks the canary every 5 minutes. A single noisy window should not decide anything; a sustained problem should, quickly.',
  requirements: ['Streaks are consecutive.', 'No-data windows never count as healthy.', 'Stop at the decision.'],
  constraints: ['Error rates are fractions in [0, 1].'],
  input: '{ windows: (number | null)[], threshold, promoteAfter, rollbackAfter }',
  output: '{ final, decidedAt, states[] }',
  concepts: ['progressive delivery', 'hysteresis via consecutive windows', 'missing data handling', 'automated decisions'],
  prerequisites: ['Problem 127', 'Problem 114'],
  intuition: 'Require a streak in either direction so one odd window cannot promote or kill a release — and treat silence as "not proven healthy".',
  algorithm: ['Per window update the two streaks.', 'Check promote, then rollback.', 'Stop at a decision.'],
  pseudocode: ['if w is null: good = 0', 'elif w > thr: bad += 1; good = 0', 'else: good += 1; bad = 0', 'decide on streak lengths'],
  solve,
  code: [
    { src: 'if (w === null) good = 0;', what: 'Missing data.', why: 'A canary that reports nothing must not be promoted by default.', how: 'Resets only the healthy streak.' },
    { src: 'else if (w > threshold) { bad++; good = 0; }', what: 'Unhealthy window.', why: 'Extends the bad streak and breaks the good one.', how: 'Strictly above the threshold.' },
    { src: 'if (good >= promoteAfter) state = \'promoted\';', what: 'Promotion rule.', why: 'Sustained health is evidence; one window is not.', how: 'Consecutive healthy windows.' },
    { src: "else if (bad >= rollbackAfter) state = 'rolled-back';", what: 'Rollback rule.', why: 'Usually set shorter than promotion: failing fast limits harm.', how: 'Consecutive unhealthy windows.', alternative: 'Score-based analysis (as in Kayenta) combines many metrics into one pass/fail score per window.' },
  ],
  sample: { windows: [0.005, 0.02, 0.004, 0.006, 0.003], threshold: 0.01, promoteAfter: 3, rollbackAfter: 2 },
  cases: [
    { name: 'one noisy window, then healthy', kind: 'example', input: { windows: [0.005, 0.02, 0.004, 0.006, 0.003], threshold: 0.01, promoteAfter: 3, rollbackAfter: 2 }, expected: { final: 'promoted', decidedAt: 4, states: ['observing', 'observing', 'observing', 'observing', 'promoted'] }, why: 'The bad window at 1 resets the streak; 2–4 make three in a row.' },
    { name: 'sustained errors', kind: 'failure', input: { windows: [0.004, 0.03, 0.05, 0.001], threshold: 0.01, promoteAfter: 3, rollbackAfter: 2 }, expected: { final: 'rolled-back', decidedAt: 2, states: ['observing', 'observing', 'rolled-back'] }, why: 'Two bad windows in a row; window 3 is never looked at.' },
    { name: 'a gap in the data', kind: 'edge', input: { windows: [0.004, null, 0.004, 0.004], threshold: 0.01, promoteAfter: 3, rollbackAfter: 2 }, expected: { final: 'observing', decidedAt: null, states: ['observing', 'observing', 'observing', 'observing'] }, why: 'The gap resets the healthy streak, so only two in a row at the end.' },
  ],
  invalid: [{ name: 'negative rate', input: { windows: [-0.1], threshold: 0.01, promoteAfter: 1, rollbackAfter: 1 }, error: 'error rate must be', why: 'Not a rate.' }],
  failureScenarios: ['A broken metrics pipeline (all null) keeps the canary observing forever — add a timeout that rolls back.', 'Thresholds tuned on quiet hours flag every busy-hour window.'],
  alternatives: [
    { name: 'Single comparison at the end (problem 127)', tradeoff: 'Simpler; slower to react to obvious failures.' },
    { name: 'Sequential statistical tests', tradeoff: 'Principled early stopping; harder to explain.' },
  ],
  complexity: { time: 'O(windows)', space: 'O(windows)', note: '' },
  mistakes: ['Counting total instead of consecutive windows.', 'Treating no data as healthy.', 'Continuing after a decision.'],
  hints: ['What happens to each streak in this window?', 'Has either streak reached its limit?', 'What does a null window prove?'],
  practice: ['Add a maximum number of windows after which the canary rolls back.', 'Make promoteAfter depend on traffic volume.'],
  assessment: [
    { competency: 'predictive', prompt: 'promoteAfter 2; windows ok, null, ok. Final?', options: ['observing', 'promoted', 'rolled-back'], answer: 0, why: 'The null resets the streak.' },
    { competency: 'conceptual', prompt: 'Why require consecutive windows rather than a single one?', answer: 'It filters out noise, so one unusual window cannot trigger a promotion or rollback.', why: 'Hysteresis.' },
  ],
};
