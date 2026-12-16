import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RotationStep { readonly op: 'create' | 'accept' | 'use' | 'unaccept' | 'delete'; readonly v: string }

export interface RotationInput { readonly current: string; readonly plan: ReadonlyArray<RotationStep> }

export interface RotationOutput { readonly log: ReadonlyArray<string>; readonly accepted: ReadonlyArray<string>; readonly inUse: string }

export function solve(input: RotationInput, rec: Recorder): RotationOutput {
  const exists = new Set([input.current]);
  const accepted = new Set([input.current]);
  let inUse = input.current;
  const list = (): string => `[${[...accepted].sort().join(', ')}]`;
  const log = input.plan.map(({ op, v }) => {
    let out: string;
    if (op === 'create') { exists.add(v); out = 'ok'; }
    else if (!exists.has(v)) out = `rejected: ${v} does not exist`;
    else if (op === 'accept') { accepted.add(v); out = 'ok'; }
    else if (op === 'use') { inUse = v; out = accepted.has(v) ? 'ok' : `OUTAGE: clients present ${v}, server accepts ${list()}`; }
    else if (op === 'unaccept') { accepted.delete(v); out = v === inUse ? `OUTAGE: clients present ${v}, server accepts ${list()}` : 'ok'; }
    else if (op === 'delete') {
      if (accepted.has(v) || inUse === v) out = `rejected: ${v} still in use`;
      else { exists.delete(v); out = 'ok'; }
    } else throw new Error(`Unknown step ${String(op)}`);
    rec.step(`${op} ${v} → ${out}`, { accepted: [...accepted], inUse });
    return out;
  });
  return { log, accepted: [...accepted].sort(), inUse };
}

const plan: RotationStep[] = [
  { op: 'create', v: 'v2' }, { op: 'accept', v: 'v2' }, { op: 'use', v: 'v2' }, { op: 'delete', v: 'v1' }, { op: 'unaccept', v: 'v1' }, { op: 'delete', v: 'v1' },
];

export const p150: BankProblem<RotationInput, RotationOutput> = {
  id: 'sd-150',
  source: { number: 150, title: 'Rotate Credentials Without Downtime', section: 'Security', topics: ['Secrets Management', 'Credential Rotation', 'State Machine'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(150, 'Rotate Credentials Without Downtime', 'Security'),
  statement:
    'A server accepts a set of credential versions; clients all present one version. Starting with `current` created, accepted and in use, replay a rotation plan: create v; accept v (server starts accepting it); use v (clients switch); unaccept v (server stops accepting it); delete v (refused while accepted or in use). Steps on a version that does not exist are rejected. ' +
    'Any moment where clients present a version the server does not accept is logged as an OUTAGE. Return the log, the accepted versions and the version in use.',
  scenario: 'A database password must change every 90 days. Done in the wrong order, every app instance fails to connect for the minutes between the two changes.',
  requirements: ['Two versions may be valid at once.', 'Outages detected at the step that causes them.', 'Deleting live credentials refused.'],
  constraints: ['All clients switch together.'],
  input: '{ current, plan: [{ op, v }] }',
  output: '{ log, accepted, inUse }',
  concepts: ['dual credentials', 'expand-and-contract rotation', 'state machines', 'zero-downtime changes'],
  prerequisites: ['Problem 148 (RBAC permissions)'],
  intuition: 'Overlap is the trick: first teach the server the new password while the old still works, then move clients, and only then forget the old one.',
  algorithm: ['Track existing, accepted, in-use.', 'Apply each step.', 'Flag steps that leave clients unaccepted.'],
  pseudocode: ['create → accept → use → unaccept old → delete old', 'outage if inUse ∉ accepted'],
  solve,
  code: [
    { src: 'else if (!exists.has(v)) out = `rejected: ${v} does not exist`;', what: 'Existence check.', why: 'A server cannot accept a secret that was never created.', how: 'Reject the step.' },
    { src: "else if (op === 'use') { inUse = v; out = accepted.has(v) ? 'ok' : `OUTAGE: clients present ${v}, server accepts ${list()}`; }", what: 'Clients switch.', why: 'Switching before the server accepts the new version locks everyone out.', how: 'Check acceptance.' },
    { src: "else if (op === 'unaccept') { accepted.delete(v); out = v === inUse ? `OUTAGE: clients present ${v}, server accepts ${list()}` : 'ok'; }", what: 'Server stops accepting.', why: 'Removing the version clients still use is an outage.', how: 'Compare with in-use.' },
    { src: 'if (accepted.has(v) || inUse === v) out = `rejected: ${v} still in use`;', what: 'Safe delete.', why: 'Deleting a live secret cannot be undone.', how: 'Refuse while accepted or used.', alternative: 'Managed secret stores rotate with staging labels (current / pending / previous).' },
  ],
  sample: { current: 'v1', plan },
  cases: [
    { name: 'safe rotation with one refused delete', kind: 'example', input: { current: 'v1', plan }, expected: { log: ['ok', 'ok', 'ok', 'rejected: v1 still in use', 'ok', 'ok'], accepted: ['v2'], inUse: 'v2' }, why: 'v1 can be deleted only after the server stops accepting it.' },
    { name: 'empty plan', kind: 'edge', input: { current: 'v1', plan: [] }, expected: { log: [], accepted: ['v1'], inUse: 'v1' }, why: 'Nothing changes.' },
    { name: 'clients switched first', kind: 'failure', input: { current: 'v1', plan: [{ op: 'create', v: 'v2' }, { op: 'use', v: 'v2' }, { op: 'accept', v: 'v2' }] }, expected: { log: ['ok', 'OUTAGE: clients present v2, server accepts [v1]', 'ok'], accepted: ['v1', 'v2'], inUse: 'v2' }, why: 'Between the two steps every connection was refused.' },
  ],
  invalid: [{ name: 'unknown step', input: { current: 'v1', plan: [{ op: 'rotate' as 'create', v: 'v1' }] }, error: 'Unknown step', why: 'Only the five operations exist.' }],
  failureScenarios: ['Switching clients before the server accepts (the failure case).', 'Forgetting to retire old credentials leaves them valid forever.'],
  alternatives: [
    { name: 'Short-lived dynamic credentials', tradeoff: 'No rotation project; needs a secrets broker.' },
    { name: 'Maintenance window', tradeoff: 'Simple; planned downtime.' },
  ],
  complexity: { time: 'O(steps · versions)', space: 'O(versions)', note: '' },
  mistakes: ['Changing the server password in place.', 'Deleting before unaccepting.', 'Assuming all clients switch instantly.'],
  hints: ['Which versions does the server accept now?', 'Which do clients present?', 'Is the second in the first?'],
  practice: ['Model clients switching gradually (some on v1, some on v2).', 'Add automatic rollback on outage.'],
  assessment: [
    { competency: 'predictive', prompt: 'accept v2, unaccept v1, use v2. Outage?', options: ['yes, at unaccept v1', 'no'], answer: 0, why: 'Clients still present v1.' },
    { competency: 'conceptual', prompt: 'Why accept two credential versions at once during rotation?', answer: 'So clients can switch at their own pace while both the old and new secret still work.', why: 'Overlap.' },
  ],
};
