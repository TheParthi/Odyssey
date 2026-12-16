import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SodInput {
  /** Pairs of roles one person may never hold together. */
  readonly conflicts: ReadonlyArray<readonly [string, string]>;
  readonly requests: ReadonlyArray<{ readonly user: string; readonly role: string; readonly action: 'grant' | 'revoke' }>;
}

export interface SodOutput {
  readonly results: ReadonlyArray<'granted' | 'rejected' | 'revoked' | 'noop'>;
  /** Users with at least one role, sorted, each with sorted roles. */
  readonly final: ReadonlyArray<readonly [string, ReadonlyArray<string>]>;
}

export function solve(input: SodInput, rec: Recorder): SodOutput {
  const conflictsOf = new Map<string, Set<string>>();
  for (const [a, b] of input.conflicts) {
    if (a === b) throw new Error(`A role cannot conflict with itself (${a})`);
    conflictsOf.set(a, (conflictsOf.get(a) ?? new Set()).add(b));
    conflictsOf.set(b, (conflictsOf.get(b) ?? new Set()).add(a));
  }
  const held = new Map<string, Set<string>>();
  const results = input.requests.map((r) => {
    const roles = held.get(r.user) ?? new Set<string>();
    held.set(r.user, roles);
    let res: 'granted' | 'rejected' | 'revoked' | 'noop';
    if (r.action === 'revoke') res = roles.delete(r.role) ? 'revoked' : 'noop';
    else if (roles.has(r.role)) res = 'noop';
    else {
      const clash = [...roles].find((x) => conflictsOf.get(r.role)?.has(x) === true);
      if (clash !== undefined) res = 'rejected';
      else { roles.add(r.role); res = 'granted'; }
      if (clash !== undefined) rec.step(`${r.user} + ${r.role}: conflicts with held role ${clash} → rejected`, { user: r.user });
    }
    rec.step(`${r.action} ${r.role} for ${r.user} → ${res}; now [${[...roles].sort().join(', ')}]`, { user: r.user, res });
    return res;
  });
  const final = [...held]
    .filter(([, rs]) => rs.size > 0)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([u, rs]) => [u, [...rs].sort()] as const);
  return { results, final };
}

const conflicts: Array<readonly [string, string]> = [['payer', 'approver'], ['dev', 'auditor']];

export const p149: BankProblem<SodInput, SodOutput> = {
  id: 'sd-149',
  source: { number: 149, title: 'Enforce RBAC Separation of Duty', section: 'Security', topics: ['RBAC', 'Authorization', 'Hash Map', 'State Machine'], difficulty: 'Medium', access: 'free' },
  credit: credit(149, 'Enforce RBAC Separation of Duty', 'Security'),
  statement:
    'Some role pairs must never be held by the same person (static separation of duty). Process grant/revoke requests in order: a grant is rejected if the user holds a role that conflicts with it; granting a role already held, or revoking one not held, is a no-op. ' +
    'Return each result and the final assignments (users with roles, sorted). Refuse a role listed as conflicting with itself.',
  scenario: 'In a finance system the person who creates a payment must not be able to approve it; in engineering, a developer must not audit their own changes.',
  requirements: ['Conflicts are symmetric.', 'Rejected grants change nothing.', 'Sorted final state.'],
  constraints: ['Static SoD only (not per-transaction).'],
  input: '{ conflicts: [roleA, roleB][], requests: [{ user, role, action }] }',
  output: '{ results[], final: [user, roles[]][] }',
  concepts: ['separation of duty', 'conflict-of-interest rules', 'state per user', 'fraud prevention'],
  prerequisites: ['Problem 148'],
  intuition: 'Fraud usually needs two powers in one pair of hands. Refuse to put them there.',
  algorithm: ['Build a symmetric conflict map.', 'For each request update the user’s role set, rejecting conflicting grants.'],
  pseudocode: ['grant: if role in held: noop elif any conflict(role, h) for h in held: reject else add', 'revoke: removed ? revoked : noop'],
  solve,
  code: [
    { src: 'conflictsOf.set(b, (conflictsOf.get(b) ?? new Set()).add(a));', what: 'Makes conflicts symmetric.', why: 'Holding payer then approver is as bad as the reverse.', how: 'Stored both ways.' },
    { src: "if (r.action === 'revoke') res = roles.delete(r.role) ? 'revoked' : 'noop';", what: 'Revocation.', why: 'Removing a role may make a previously rejected grant possible.', how: 'delete returns whether it existed.' },
    { src: 'const clash = [...roles].find((x) => conflictsOf.get(r.role)?.has(x) === true);', what: 'Finds a conflicting held role.', why: 'The grant must be refused before it takes effect.', how: 'Checks the new role’s conflict set.' },
    { src: "else { roles.add(r.role); res = 'granted'; }", what: 'Grants a safe role.', why: 'Only when no conflict exists.', how: 'Adds to the set.', alternative: 'Dynamic SoD allows both roles but forbids using both on the same transaction.' },
  ],
  sample: {
    conflicts,
    requests: [
      { user: 'alice', role: 'payer', action: 'grant' },
      { user: 'alice', role: 'approver', action: 'grant' },
      { user: 'bob', role: 'approver', action: 'grant' },
      { user: 'alice', role: 'payer', action: 'revoke' },
      { user: 'alice', role: 'approver', action: 'grant' },
      { user: 'carol', role: 'dev', action: 'revoke' },
    ],
  },
  cases: [
    {
      name: 'role changes over a week', kind: 'example',
      input: {
        conflicts,
        requests: [
          { user: 'alice', role: 'payer', action: 'grant' },
          { user: 'alice', role: 'approver', action: 'grant' },
          { user: 'bob', role: 'approver', action: 'grant' },
          { user: 'alice', role: 'payer', action: 'revoke' },
          { user: 'alice', role: 'approver', action: 'grant' },
          { user: 'carol', role: 'dev', action: 'revoke' },
        ],
      },
      expected: { results: ['granted', 'rejected', 'granted', 'revoked', 'granted', 'noop'], final: [['alice', ['approver']], ['bob', ['approver']]] },
      why: 'Alice can approve only after giving up payer.',
    },
    { name: 'duplicate grant', kind: 'edge', input: { conflicts, requests: [{ user: 'dan', role: 'dev', action: 'grant' }, { user: 'dan', role: 'dev', action: 'grant' }] }, expected: { results: ['granted', 'noop'], final: [['dan', ['dev']]] }, why: 'Idempotent.' },
    { name: 'developer asks to audit', kind: 'failure', input: { conflicts, requests: [{ user: 'eve', role: 'dev', action: 'grant' }, { user: 'eve', role: 'auditor', action: 'grant' }] }, expected: { results: ['granted', 'rejected'], final: [['eve', ['dev']]] }, why: 'Eve would review her own changes.' },
  ],
  invalid: [{ name: 'self-conflict', input: { conflicts: [['x', 'x']], requests: [] }, error: 'cannot conflict with itself', why: 'Nobody could hold x.' }],
  failureScenarios: ['Conflicts checked only at grant time miss roles inherited later through hierarchies.', 'Emergency "break-glass" grants bypass SoD and must be logged and reviewed.'],
  alternatives: [
    { name: 'Dynamic SoD (per transaction)', tradeoff: 'More flexible; checks at every action.' },
    { name: 'Periodic access reviews only', tradeoff: 'Cheap; violations exist until the review.' },
  ],
  complexity: { time: 'O(requests × roles held)', space: 'O(assignments + conflicts)', note: '' },
  mistakes: ['One-directional conflicts.', 'Letting a rejected grant partially apply.', 'Treating revoke of a missing role as an error.'],
  hints: ['What does the user hold now?', 'Does the new role clash with any of it?', 'What does a revoke unlock?'],
  practice: ['Add role inheritance and check conflicts on the effective roles.', 'Report existing violations when a new conflict rule is added.'],
  assessment: [
    { competency: 'predictive', prompt: 'Frank holds approver; grant payer. Result?', options: ['rejected', 'granted', 'noop'], answer: 0, why: 'Symmetric conflict.' },
    { competency: 'conceptual', prompt: 'What fraud does payer/approver separation prevent?', answer: 'One person creating and approving their own payment, e.g. to themselves.', why: 'Two-person rule.' },
  ],
};
