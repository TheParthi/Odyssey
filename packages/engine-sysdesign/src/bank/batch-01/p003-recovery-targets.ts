import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface RecoveryInput {
  /** Mean time between failures, in hours. */
  readonly mtbfHours: number;
  /** Mean time to repair today, in hours. */
  readonly currentMttrHours: number;
  /** The availability promised, e.g. 0.999. */
  readonly targetAvailability: number;
}

export interface RecoveryPlan {
  readonly currentAvailability: number;
  readonly meetsTarget: boolean;
  /** The slowest average repair that still meets the target, in minutes. */
  readonly maxMttrMinutes: number;
  /** Or: the failure spacing needed at today's repair time, in hours. */
  readonly requiredMtbfHours: number;
}

export function solve(input: RecoveryInput, rec: Recorder): RecoveryPlan {
  const { mtbfHours: mtbf, currentMttrHours: mttr, targetAvailability: target } = input;
  if (!(mtbf > 0) || !(mttr >= 0)) throw new Error('MTBF must be positive and MTTR not negative');
  if (!(target > 0 && target < 1)) throw new Error('Target availability must be strictly between 0 and 1');
  const currentAvailability = mtbf / (mtbf + mttr);
  rec.step(`Today: MTBF / (MTBF + MTTR) = ${String(mtbf)} / ${String(mtbf + mttr)} = ${currentAvailability.toFixed(6)}`, { currentAvailability });
  const maxMttrHours = (mtbf * (1 - target)) / target;
  rec.step(`Keeping MTBF, repairs must average at most MTBF × (1 − A) / A = ${(maxMttrHours * 60).toFixed(2)} minutes`, { maxMttrMinutes: maxMttrHours * 60 });
  const requiredMtbfHours = (mttr * target) / (1 - target);
  rec.step(`Keeping MTTR, failures must be at least MTTR × A / (1 − A) = ${requiredMtbfHours.toFixed(2)} hours apart`, { requiredMtbfHours });
  const meetsTarget = currentAvailability >= target;
  rec.step(meetsTarget ? 'The target is met today.' : 'The target is not met: shorten repairs or make failures rarer.', { meetsTarget });
  return { currentAvailability, meetsTarget, maxMttrMinutes: maxMttrHours * 60, requiredMtbfHours };
}

export const p003: BankProblem<RecoveryInput, RecoveryPlan> = {
  id: 'sd-003',
  source: { number: 3, title: 'Plan Reliability Recovery Targets', section: 'Core Concepts', topics: ['Reliability', 'MTBF', 'MTTR'], difficulty: 'Easy', access: 'free' },
  credit: credit(3, 'Plan Reliability Recovery Targets', 'Core Concepts'),
  statement:
    'A service fails on average every MTBF hours and takes MTTR hours to repair. Compute its availability today, whether it meets a target, ' +
    'the longest average repair that would meet the target at today’s failure rate, and the failure spacing that would meet it at today’s repair time.',
  scenario:
    'An on-call team is asked to commit to 99.9%. Failures happen roughly monthly and recovery takes about an hour. Should they invest in faster recovery or in fewer failures — and by how much?',
  requirements: ['Use steady-state availability A = MTBF / (MTBF + MTTR).', 'Return both levers: max MTTR and required MTBF.', 'Refuse non-positive MTBF, negative MTTR and targets of 0 or 1.'],
  constraints: ['Averages only; real failures cluster.', 'A target of exactly 1 is refused: no finite numbers reach it.'],
  input: '{ mtbfHours, currentMttrHours, targetAvailability }',
  output: '{ currentAvailability, meetsTarget, maxMttrMinutes, requiredMtbfHours }',
  concepts: ['MTBF', 'MTTR', 'steady-state availability', 'error budgets'],
  prerequisites: ['Problem 1 (availability)', 'Rearranging a fraction'],
  intuition: 'Each failure costs one repair time of downtime. Availability is the share of a cycle (up then down) spent up, so you can trade fewer failures against faster repairs.',
  algorithm: ['A = MTBF / (MTBF + MTTR).', 'Solve the same equation for MTTR with A fixed: MTTR = MTBF (1 − A) / A.', 'Solve it for MTBF: MTBF = MTTR × A / (1 − A).', 'Compare today’s A with the target.'],
  pseudocode: ['A_now = mtbf / (mtbf + mttr)', 'max_mttr = mtbf * (1 - target) / target', 'need_mtbf = mttr * target / (1 - target)', 'return A_now, A_now >= target, max_mttr, need_mtbf'],
  solve,
  code: [
    { src: "if (!(target > 0 && target < 1))", what: 'Keeps the target strictly between 0 and 1.', why: 'A target of 1 makes 1 − A zero, so the formulas would demand zero repair time or infinite spacing.', how: 'Throws with a message rather than returning Infinity.' },
    { src: 'const currentAvailability = mtbf / (mtbf + mttr);', what: 'Availability today.', why: 'Over one failure cycle the service is up for MTBF and down for MTTR.', how: 'Up time divided by the whole cycle.' },
    { src: 'const maxMttrHours = (mtbf * (1 - target)) / target;', what: 'The repair budget per failure.', why: 'Shows how fast recovery must be if failures stay as frequent.', how: 'From A = MTBF / (MTBF + MTTR), multiply out and isolate MTTR.', alternative: 'Express it as a yearly error budget (minutes of downtime per year) — the same fact viewed over a year instead of per incident.' },
    { src: 'const requiredMtbfHours = (mttr * target) / (1 - target);', what: 'The failure spacing needed at today’s repair speed.', why: 'The other lever: prevention instead of recovery.', how: 'The same equation solved for MTBF.' },
    { src: 'const meetsTarget = currentAvailability >= target;', what: 'Compares today with the promise.', why: 'The headline answer for the team.', how: 'Exactly-at-target counts as meeting it.' },
  ],
  sample: { mtbfHours: 720, currentMttrHours: 1, targetAvailability: 0.999 },
  cases: [
    { name: 'monthly failures, one-hour repairs, three nines', kind: 'example', input: { mtbfHours: 720, currentMttrHours: 1, targetAvailability: 0.999 }, expected: { currentAvailability: 720 / 721, meetsTarget: false, maxMttrMinutes: (720 * 0.001 / 0.999) * 60, requiredMtbfHours: 0.999 / 0.001 }, why: '720/721 ≈ 0.99861, just short of three nines: repairs must average under about 43 minutes.' },
    { name: 'four nines with the same team', kind: 'example', input: { mtbfHours: 720, currentMttrHours: 1, targetAvailability: 0.9999 }, expected: { currentAvailability: 720 / 721, meetsTarget: false, maxMttrMinutes: (720 * 0.0001 / 0.9999) * 60, requiredMtbfHours: 0.9999 / 0.0001 }, why: 'Four nines needs repairs under about 4.3 minutes, or a failure only every ~417 days.' },
    { name: 'instant repair', kind: 'edge', input: { mtbfHours: 100, currentMttrHours: 0, targetAvailability: 0.99 }, expected: { currentAvailability: 1, meetsTarget: true, maxMttrMinutes: (100 * 0.01 / 0.99) * 60, requiredMtbfHours: 0 }, why: 'Zero repair time gives availability 1 and needs no spacing.' },
    { name: 'a flapping service', kind: 'failure', input: { mtbfHours: 2, currentMttrHours: 0.5, targetAvailability: 0.99 }, expected: { currentAvailability: 0.8, meetsTarget: false, maxMttrMinutes: (2 * 0.01 / 0.99) * 60, requiredMtbfHours: 0.5 * 0.99 / 0.01 }, why: 'Failing every two hours makes 99% almost impossible to reach by faster repair alone.' },
  ],
  invalid: [
    { name: 'target of 100%', input: { mtbfHours: 720, currentMttrHours: 1, targetAvailability: 1 }, error: 'strictly between', why: 'Unreachable by any finite numbers.' },
    { name: 'zero MTBF', input: { mtbfHours: 0, currentMttrHours: 1, targetAvailability: 0.9 }, error: 'MTBF must be positive', why: 'A service that is never up has no cycle.' },
  ],
  failureScenarios: [
    'Failures cluster (a bad deploy causes three in a day): averages hide the incident that breaks the monthly promise.',
    'MTTR is dominated by detection time; a fast fix after a slow alert still blows the budget.',
  ],
  alternatives: [
    { name: 'Error budget per period', tradeoff: 'Budget downtime per month instead of per failure — easier to track against SLOs, but hides whether the problem is frequency or duration.' },
    { name: 'Separate MTTD / MTTR', tradeoff: 'Splitting detection from repair shows where time goes, at the cost of more data to collect.' },
  ],
  complexity: { time: 'O(1)', space: 'O(1)', note: 'Three formulas.' },
  mistakes: ['Computing MTTR / MTBF instead of MTBF / (MTBF + MTTR).', 'Mixing hours and minutes.', 'Promising "five nines" without checking that repair would have to take seconds.'],
  hints: ['Draw one cycle: up for MTBF, down for MTTR.', 'Availability is the up share of that cycle.', 'Fix A and solve the same fraction for the unknown.'],
  practice: ['How much faster must recovery get to move from 99.9% to 99.95% at MTBF 720 h?', 'Add detection time as a separate input and show how it changes the plan.'],
  assessment: [
    { competency: 'predictive', prompt: 'MTBF 99 h, MTTR 1 h. Availability?', options: ['0.9899', '0.99', '0.999', '0.01'], answer: 1, why: '99 / 100 = 0.99.' },
    { competency: 'transfer', prompt: 'Your team cannot reduce failures. Which lever remains, and what limits it?', answer: 'Faster recovery (lower MTTR): automation, rollbacks, quicker alerts. It is limited by detection time and by repairs that need humans.', why: 'Applies the model to a decision.' },
  ],
  equal: approx(1e-6),
};
