import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export const PERMS = { READ: 1, WRITE: 2, DELETE: 4, ADMIN: 8 } as const;
export type Perm = keyof typeof PERMS;

export interface RbacInput {
  readonly roles: Readonly<Record<string, { readonly perms: ReadonlyArray<Perm>; readonly inherits: ReadonlyArray<string> }>>;
  readonly user: { readonly roles: ReadonlyArray<string>; readonly deny: ReadonlyArray<Perm> };
  readonly request: ReadonlyArray<Perm>;
}

export interface RbacOutput {
  readonly mask: number;
  readonly names: ReadonlyArray<Perm>;
  readonly allowed: boolean;
}

function maskOf(perms: ReadonlyArray<Perm>): number {
  let m = 0;
  for (const p of perms) {
    const bit = PERMS[p];
    if (bit === undefined) throw new Error(`Unknown permission ${String(p)}`);
    m |= bit;
  }
  return m;
}

export function solve(input: RbacInput, rec: Recorder): RbacOutput {
  const done = new Map<string, number>();
  const resolve = (role: string, path: ReadonlyArray<string>): number => {
    if (path.includes(role)) throw new Error(`Role inheritance cycle: ${[...path, role].join(' → ')}`);
    const cached = done.get(role);
    if (cached !== undefined) return cached;
    const r = input.roles[role];
    if (r === undefined) throw new Error(`Unknown role ${role}`);
    let m = maskOf(r.perms);
    for (const parent of r.inherits) m |= resolve(parent, [...path, role]);
    done.set(role, m);
    rec.step(`role ${role} → mask ${m.toString(2).padStart(4, '0')}`, { role, mask: m });
    return m;
  };
  let granted = 0;
  for (const role of input.user.roles) granted |= resolve(role, []);
  const mask = granted & ~maskOf(input.user.deny);
  const needed = maskOf(input.request);
  const allowed = (mask & needed) === needed;
  rec.step(`granted ${granted.toString(2).padStart(4, '0')} minus deny → ${mask.toString(2).padStart(4, '0')}; need ${needed.toString(2).padStart(4, '0')} → ${allowed ? 'allow' : 'deny'}`, { mask, needed, allowed });
  const names = (Object.keys(PERMS) as Perm[]).filter((p) => (mask & PERMS[p]) !== 0);
  return { mask, names, allowed };
}

const roles = {
  viewer: { perms: ['READ' as Perm], inherits: [] },
  editor: { perms: ['WRITE' as Perm], inherits: ['viewer'] },
  moderator: { perms: ['DELETE' as Perm], inherits: ['editor'] },
};

export const p148: BankProblem<RbacInput, RbacOutput> = {
  id: 'sd-148',
  source: { number: 148, title: 'Check Effective RBAC Permissions', section: 'Security', topics: ['RBAC', 'Security', 'Bit Manipulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(148, 'Check Effective RBAC Permissions', 'Security'),
  statement:
    'Permissions are bits: READ = 1, WRITE = 2, DELETE = 4, ADMIN = 8. A role grants some permissions and inherits all permissions of its parent roles. A user’s effective mask is the OR of all their roles (with inheritance), with explicitly denied permissions removed. ' +
    'A request is allowed only if every needed bit is in the mask. Return the mask, the permission names in bit order, and the decision. Refuse unknown roles or permissions and inheritance cycles.',
  scenario: 'A content platform has viewers, editors and moderators. A moderator under investigation keeps their role but has DELETE explicitly denied.',
  requirements: ['Inheritance is transitive.', 'Deny overrides grants.', 'All requested bits must be present.'],
  constraints: ['Four permissions; one user.'],
  input: '{ roles: { name: { perms, inherits } }, user: { roles, deny }, request }',
  output: '{ mask, names[], allowed }',
  concepts: ['role-based access control', 'role hierarchies', 'bitmask permission checks', 'deny overrides'],
  prerequisites: ['Bitwise OR / AND / NOT', 'DFS'],
  intuition: 'Each permission is a light switch; roles turn switches on, deny turns them off, and a request needs all its switches on.',
  algorithm: ['Resolve each role’s mask recursively (memoised, cycle-checked).', 'OR the user’s roles; AND NOT the deny mask.', 'Check needed ⊆ mask.'],
  pseudocode: ['mask(role) = bits(role.perms) | OR(mask(p) for p in role.inherits)', 'eff = OR(mask(r) for r in user.roles) & ~bits(deny)', 'allowed = (eff & need) == need'],
  solve,
  code: [
    { src: 'if (path.includes(role)) throw new Error(`Role inheritance cycle', what: 'Detects cycles.', why: 'A cycle would recurse forever and usually signals a config mistake.', how: 'Tracks the current path.' },
    { src: 'for (const parent of r.inherits) m |= resolve(parent, [...path, role]);', what: 'Inheritance.', why: 'An editor can do everything a viewer can.', how: 'OR of parent masks.' },
    { src: 'const mask = granted & ~maskOf(input.user.deny);', what: 'Applies explicit denies.', why: 'Deny must win over any grant, however it was inherited.', how: 'AND with the complement.' },
    { src: 'const allowed = (mask & needed) === needed;', what: 'The permission check.', why: 'Every needed permission must be present, not just one.', how: 'Subset test with bits.', alternative: 'Attribute-based access control decides with rules over user, resource and context instead of fixed role bits.' },
  ],
  sample: { roles, user: { roles: ['moderator'], deny: [] }, request: ['WRITE', 'DELETE'] },
  cases: [
    { name: 'moderator deletes', kind: 'example', input: { roles, user: { roles: ['moderator'], deny: [] }, request: ['WRITE', 'DELETE'] }, expected: { mask: 7, names: ['READ', 'WRITE', 'DELETE'], allowed: true }, why: 'DELETE + inherited WRITE and READ.' },
    { name: 'explicit deny', kind: 'edge', input: { roles, user: { roles: ['moderator'], deny: ['DELETE'] }, request: ['DELETE'] }, expected: { mask: 3, names: ['READ', 'WRITE'], allowed: false }, why: 'Deny overrides the role.' },
    { name: 'role never assigned', kind: 'failure', input: { roles, user: { roles: [], deny: [] }, request: ['READ'] }, expected: { mask: 0, names: [], allowed: false }, why: 'Default deny: a new employee without roles can read nothing.' },
  ],
  invalid: [{ name: 'inheritance cycle', input: { roles: { a: { perms: [], inherits: ['b'] }, b: { perms: [], inherits: ['a'] } }, user: { roles: ['a'], deny: [] }, request: [] }, error: 'cycle', why: 'Misconfiguration.' }],
  failureScenarios: ['Role explosion: many near-duplicate roles that nobody can audit.', 'Checking "any" instead of "all" bits grants partial permissions.'],
  alternatives: [
    { name: 'ABAC / policy engines', tradeoff: 'Context-aware; harder to reason about.' },
    { name: 'Per-user ACLs', tradeoff: 'Precise; unmanageable at scale.' },
  ],
  complexity: { time: 'O(roles + inherits)', space: 'O(roles)', note: 'Memoised; checks are O(1) bit operations.' },
  mistakes: ['OR-ing deny instead of removing it.', '(mask & need) !== 0 as the check.', 'Not detecting cycles.'],
  hints: ['What does each role give, including parents?', 'What does deny remove?', 'Are all needed bits present?'],
  practice: ['Add ADMIN that inherits moderator and check a request for all four.', 'Store masks in a database column and query users with DELETE.'],
  assessment: [
    { competency: 'predictive', prompt: 'Mask 0101, request 0100. Allowed?', options: ['yes', 'no'], answer: 0, why: '0101 & 0100 = 0100.' },
    { competency: 'conceptual', prompt: 'Why should deny override grants?', answer: 'So a specific restriction cannot be undone by some role inherited elsewhere.', why: 'Least privilege.' },
  ],
};
