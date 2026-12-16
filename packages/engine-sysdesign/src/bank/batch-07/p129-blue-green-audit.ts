import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type CutoverEvent = 'deploy-green' | 'health-ok' | 'health-fail' | 'switch' | 'smoke-ok' | 'smoke-fail' | 'rollback' | 'retire-blue';

export interface CutoverInput {
  readonly events: ReadonlyArray<CutoverEvent>;
}

export interface CutoverOutput {
  readonly valid: boolean;
  readonly live: 'blue' | 'green';
  readonly violations: ReadonlyArray<{ readonly index: number; readonly event: CutoverEvent; readonly reason: string }>;
}

const KNOWN: ReadonlyArray<string> = ['deploy-green', 'health-ok', 'health-fail', 'switch', 'smoke-ok', 'smoke-fail', 'rollback', 'retire-blue'];

export function solve(input: CutoverInput, rec: Recorder): CutoverOutput {
  let green: 'none' | 'deployed' | 'ready' | 'failed' = 'none';
  let live: 'blue' | 'green' = 'blue';
  let smoke: 'unknown' | 'ok' | 'fail' = 'unknown';
  const violations: Array<{ index: number; event: CutoverEvent; reason: string }> = [];
  input.events.forEach((e, index) => {
    if (!KNOWN.includes(e)) throw new Error(`Unknown event ${e}`);
    const bad = (reason: string): void => { violations.push({ index, event: e, reason }); rec.step(`#${String(index)} ${e}: VIOLATION — ${reason}`, { live, green }); };
    if (e === 'deploy-green') green = 'deployed';
    else if (e === 'health-ok' || e === 'health-fail') {
      if (green !== 'deployed') return bad('nothing deployed to check');
      green = e === 'health-ok' ? 'ready' : 'failed';
    } else if (e === 'switch') {
      if (green !== 'ready') return bad('green is not ready');
      if (live !== 'blue') return bad('green is already live');
      live = 'green';
      smoke = 'unknown';
    } else if (e === 'smoke-ok' || e === 'smoke-fail') {
      if (live !== 'green') return bad('smoke tests run against live green');
      smoke = e === 'smoke-ok' ? 'ok' : 'fail';
    } else if (e === 'rollback') {
      if (live !== 'green') return bad('blue is already live');
      live = 'blue';
    } else {
      if (live !== 'green' || smoke !== 'ok') return bad('green smoke test has not passed');
    }
    rec.step(`#${String(index)} ${e}: live ${live}, green ${green}, smoke ${smoke}`, { live, green, smoke });
  });
  return { valid: violations.length === 0, live, violations };
}

export const p129: BankProblem<CutoverInput, CutoverOutput> = {
  id: 'sd-129',
  source: { number: 129, title: 'Audit a Blue-Green Cutover', section: 'Deployment Patterns', topics: ['Blue-Green Deployment', 'State Machine', 'Traffic Switching'], difficulty: 'Medium', access: 'free' },
  credit: credit(129, 'Audit a Blue-Green Cutover', 'Deployment Patterns'),
  statement:
    'Audit a blue-green deployment log. Blue starts live. Rules: health checks need a deployed green; switch needs a healthy (ready) green while blue is live; smoke tests and rollback need green live; retire-blue needs green live with a passed smoke test. ' +
    'A violating event is recorded and has no effect; the audit continues. Return whether the log is valid, which colour ends live, and the violations.',
  scenario: 'An incident review asks: did anyone send production traffic to the new version before it passed health checks, or delete the old version before the new one was proven?',
  requirements: ['Rules exactly as stated.', 'Violations do not change state.', 'Unknown events are refused.'],
  constraints: ['One cutover cycle; re-deploying green resets it to deployed.'],
  input: '{ events[] }',
  output: '{ valid, live, violations: [{ index, event, reason }] }',
  concepts: ['blue-green deployment', 'instant rollback', 'deployment guard rails', 'state-machine auditing'],
  prerequisites: ['Problem 95 (state machines)'],
  intuition: 'Two full environments: switch traffic only to a proven one, and keep the old one until the new one is proven live.',
  algorithm: ['Track green status, live colour, smoke result.', 'Check each event’s precondition.', 'Record violations; otherwise apply.'],
  pseudocode: ['for i, e in events:', '  if not pre(e, state): violations.add(i, e)', '  else: state = apply(e, state)'],
  solve,
  code: [
    { src: "if (green !== 'ready') return bad('green is not ready');", what: 'Guards the switch.', why: 'Users must never be sent to an unhealthy version.', how: 'Requires a passed health check.' },
    { src: "live = 'green';", what: 'The cutover.', why: 'One router change moves all traffic at once.', how: 'Smoke status resets for the new live version.' },
    { src: "if (live !== 'green') return bad('blue is already live');", what: 'Guards rollback.', why: 'Rolling back only makes sense from green.', how: 'Precondition check.' },
    { src: "if (live !== 'green' || smoke !== 'ok') return bad('green smoke test has not passed');", what: 'Guards retiring blue.', why: 'Blue is the rollback target; deleting it early removes the safety net.', how: 'Needs green live and proven.', alternative: 'Keep blue warm for a fixed soak period before retiring, even after smoke tests.' },
  ],
  sample: { events: ['deploy-green', 'health-ok', 'switch', 'smoke-ok', 'retire-blue'] },
  cases: [
    { name: 'clean cutover', kind: 'example', input: { events: ['deploy-green', 'health-ok', 'switch', 'smoke-ok', 'retire-blue'] }, expected: { valid: true, live: 'green', violations: [] }, why: 'Every step in order.' },
    { name: 'smoke failure rolled back', kind: 'edge', input: { events: ['deploy-green', 'health-ok', 'switch', 'smoke-fail', 'rollback'] }, expected: { valid: true, live: 'blue', violations: [] }, why: 'Rollback is the system working.' },
    { name: 'rushed cutover', kind: 'failure', input: { events: ['deploy-green', 'switch', 'health-ok', 'switch', 'smoke-fail', 'retire-blue', 'rollback'] }, expected: { valid: false, live: 'blue', violations: [{ index: 1, event: 'switch', reason: 'green is not ready' }, { index: 5, event: 'retire-blue', reason: 'green smoke test has not passed' }] }, why: 'Two unsafe actions were attempted.' },
  ],
  invalid: [{ name: 'unknown event', input: { events: ['deploy-red' as CutoverEvent] }, error: 'Unknown event', why: 'Not part of the procedure.' }],
  failureScenarios: ['Retiring blue before green is proven leaves no rollback target.', 'Database schema changes that blue cannot read make “instant rollback” impossible — migrations must be backward compatible.'],
  alternatives: [
    { name: 'Canary (problem 127)', tradeoff: 'Gradual exposure; slower full rollout.' },
    { name: 'Rolling deployment', tradeoff: 'No second environment; mixed versions during rollout.' },
  ],
  complexity: { time: 'O(events)', space: 'O(violations)', note: '' },
  mistakes: ['Letting a violation change state.', 'Allowing retire-blue right after switch.', 'Forgetting to reset smoke status on switch.'],
  hints: ['What must be true before switching?', 'What is blue for after the switch?', 'Does a violation change anything?'],
  practice: ['Add a "soak" event that must follow smoke-ok before retire-blue.', 'Audit a log that deploys green twice.'],
  assessment: [
    { competency: 'predictive', prompt: 'deploy-green, health-fail, switch. Violations?', options: ['switch at #2', 'none', 'health-fail at #1'], answer: 0, why: 'Green failed its check.' },
    { competency: 'conceptual', prompt: 'Why keep blue running after the switch?', answer: 'It is the instant rollback target until green is proven in production.', why: 'Safety net.' },
  ],
};
