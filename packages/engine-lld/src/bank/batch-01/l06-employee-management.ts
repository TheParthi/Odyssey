import { lldCredit, t, type LldProblem } from '../types.js';

export type StaffOp =
  | { readonly op: 'hire'; readonly id: string; readonly name: string; readonly dept: string; readonly salary: number; readonly manager?: string }
  | { readonly op: 'chain'; readonly id: string }
  | { readonly op: 'reports'; readonly id: string }
  | { readonly op: 'payroll'; readonly dept: string }
  | { readonly op: 'raise'; readonly id: string; readonly percent: number }
  | { readonly op: 'move'; readonly id: string; readonly manager: string }
  | { readonly op: 'fire'; readonly id: string };

class Employee {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly dept: string,
    public salary: number,
    public managerId: string | null,
  ) {}
}

class Directory {
  private readonly staff = new Map<string, Employee>();

  add(e: Employee): void {
    if (this.staff.has(e.id)) throw new Error(`Employee ${e.id} already exists`);
    if (e.managerId !== null) this.get(e.managerId);
    this.staff.set(e.id, e);
  }
  get(id: string): Employee {
    const e = this.staff.get(id);
    if (e === undefined) throw new Error(`Unknown employee ${id}`);
    return e;
  }
  remove(id: string): void {
    this.staff.delete(id);
  }
  directReports(id: string): Employee[] {
    return [...this.staff.values()].filter((e) => e.managerId === id);
  }
  inDept(dept: string): Employee[] {
    return [...this.staff.values()].filter((e) => e.dept === dept);
  }
}

class OrgService {
  constructor(private readonly dir: Directory) {}

  chain(id: string): string {
    const names: string[] = [];
    for (let e: Employee | null = this.dir.get(id); e !== null; e = e.managerId === null ? null : this.dir.get(e.managerId)) names.push(e.name);
    return names.join(' → ');
  }
  reports(id: string): string {
    const list = this.dir.directReports(id).map((e) => e.name);
    return `${this.dir.get(id).name} manages: ${list.length === 0 ? 'nobody' : list.join(', ')}`;
  }
  move(id: string, managerId: string): string {
    const e = this.dir.get(id);
    const m = this.dir.get(managerId);
    // Walking up from the new manager must never reach the employee being moved.
    for (let x: Employee | null = m; x !== null; x = x.managerId === null ? null : this.dir.get(x.managerId)) {
      if (x.id === id) return `refused: ${e.name} cannot report to ${m.name} (would create a cycle)`;
    }
    e.managerId = managerId;
    return `${e.name} now reports to ${m.name}`;
  }
  fire(id: string): string {
    const e = this.dir.get(id);
    const reports = this.dir.directReports(id);
    if (reports.length > 0 && e.managerId === null) return `refused: ${e.name} has reports and no manager`;
    for (const r of reports) r.managerId = e.managerId;
    this.dir.remove(id);
    return `fired ${e.name}; ${String(reports.length)} report${reports.length === 1 ? '' : 's'} moved${e.managerId === null ? '' : ` to ${this.dir.get(e.managerId).name}`}`;
  }
}

class PayrollService {
  constructor(private readonly dir: Directory) {}
  raise(id: string, percent: number): string {
    if (percent < -50 || percent > 100) throw new Error('Raise must be between -50% and 100%');
    const e = this.dir.get(id);
    e.salary = Math.round((e.salary * (100 + percent)) / 100);
    return `${e.name} salary ${String(e.salary)}`;
  }
  payroll(dept: string): string {
    return `${dept} payroll ${String(this.dir.inDept(dept).reduce((s, e) => s + e.salary, 0))}`;
  }
}

function simulate(ops: ReadonlyArray<StaffOp>): string[] {
  const dir = new Directory();
  const org = new OrgService(dir);
  const pay = new PayrollService(dir);
  return ops.map((o) => {
    switch (o.op) {
      case 'hire':
        dir.add(new Employee(o.id, o.name, o.dept, o.salary, o.manager ?? null));
        return `hired ${o.name}`;
      case 'chain':
        return org.chain(o.id);
      case 'reports':
        return org.reports(o.id);
      case 'payroll':
        return pay.payroll(o.dept);
      case 'raise':
        return pay.raise(o.id, o.percent);
      case 'move':
        return org.move(o.id, o.manager);
      case 'fire':
        return org.fire(o.id);
    }
  });
}

const source = { number: 6, title: 'Employee Management', level: 'Beginner', origin: 'owner-brief' } as const;
const team: ReadonlyArray<StaffOp> = [
  { op: 'hire', id: 'A', name: 'Al', dept: 'Exec', salary: 5000 },
  { op: 'hire', id: 'B', name: 'Bo', dept: 'Eng', salary: 2000, manager: 'A' },
  { op: 'hire', id: 'C', name: 'Cy', dept: 'Eng', salary: 1500, manager: 'B' },
  { op: 'hire', id: 'D', name: 'Di', dept: 'Sales', salary: 1800, manager: 'A' },
];
const teamOut = ['hired Al', 'hired Bo', 'hired Cy', 'hired Di'];

export const l06: LldProblem<ReadonlyArray<StaffOp>, string[]> = {
  id: 'lld-06',
  source,
  credit: lldCredit(source, [{ label: 'low-level-design-primer — questions list (employee platform prompt)', url: 'https://github.com/prasadgujar/low-level-design-primer/blob/master/questions.md' }]),
  statement:
    'Design an employee management module: HR hires people into departments with a salary and a manager, looks up anyone’s reporting chain and direct reports, gives raises, totals payroll per department, moves people between managers without ever creating a loop, and removes people while keeping their reports attached to the organisation.',
  functional: ['Hire with department, salary and optional manager.', 'Reporting chain up to the top, and direct reports.', 'Raise by a percentage; payroll per department.', 'Move to a new manager; fire and re-attach reports.'],
  nonFunctional: ['The org chart is always a tree (no cycles).', 'Org-chart rules and pay rules change independently.'],
  clarifying: [
    { question: 'Multiple top-level people?', assumption: 'Allowed (anyone without a manager), but the top cannot be removed while they have reports.' },
    { question: 'When someone leaves?', assumption: 'Their reports move to that person’s manager.' },
    { question: 'Raise limits?', assumption: 'Between −50% and +100%, rounded to whole units.' },
  ],
  entities: [
    { name: 'Employee', responsibility: 'One person’s identity, department, salary and manager link.' },
    { name: 'Directory', responsibility: 'Stores and finds employees; answers simple queries.' },
    { name: 'OrgService', responsibility: 'Reporting-line rules: chains, reports, moves, leavers.' },
    { name: 'PayrollService', responsibility: 'Pay rules: raises and payroll totals.' },
  ],
  relationships: [
    { from: 'Directory', to: 'Employee', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'The directory holds employees.' },
    { from: 'OrgService', to: 'Directory', kind: 'association', multiplicity: '1 → 1', why: 'Org rules read and update reporting links.' },
    { from: 'PayrollService', to: 'Directory', kind: 'association', multiplicity: '1 → 1', why: 'Pay rules read and update salaries.' },
    { from: 'Employee', to: 'Employee', kind: 'association', multiplicity: '0..* → 0..1 (manager)', why: 'Each person has at most one manager, stored by id.' },
  ],
  model: {
    types: [
      t('emp', 'Employee', 'class', ['salary:record']),
      t('dir', 'Directory', 'class', ['add:storage', 'get:storage', 'remove:storage', 'directReports:storage', 'inDept:storage'], [['staff', 'emp']]),
      t('org', 'OrgService', 'class', ['chain:org', 'reports:org', 'move:org', 'fire:org'], [['dir', 'dir']]),
      t('pay', 'PayrollService', 'class', ['raise:pay', 'payroll:pay'], [['dir', 'dir']]),
    ],
  },
  patterns: [
    { name: 'Tree by parent reference', where: 'Employee.managerId', why: 'Storing the manager’s id (not a list of children) keeps one source of truth; children are a query.' },
    { name: 'Service split by reason to change', where: 'OrgService vs PayrollService', why: 'HR policy on reporting lines and finance policy on pay change for different reasons, at different times, by different people.' },
  ],
  simulate,
  code: [
    { src: 'public managerId: string | null,', what: 'Each employee stores only its manager’s id.', why: 'One link per person makes the tree easy to keep consistent.', how: 'Direct reports are found by filtering on managerId.' },
    { src: 'if (e.managerId !== null) this.get(e.managerId);', what: 'A new hire’s manager must exist.', why: 'A dangling manager id would break every chain query.', how: 'get() throws for an unknown id.' },
    { src: '// Walking up from the new manager must never reach the employee being moved.', what: 'The cycle check before a move.', why: 'Moving Al under his own report would make the chain loop forever.', how: 'Follow managers upward from the target; finding the mover means a cycle.' },
    { src: 'for (const r of reports) r.managerId = e.managerId;', what: 'Leavers’ reports move up one level.', why: 'Nobody becomes detached from the organisation.', how: 'Done before removing the leaver.' },
    { src: 'e.salary = Math.round((e.salary * (100 + percent)) / 100);', what: 'Percentage raise rounded to whole units.', why: 'Salaries stay integers.', how: 'Range checked first.' },
  ],
  sample: [...team, { op: 'chain', id: 'C' }, { op: 'reports', id: 'A' }, { op: 'payroll', dept: 'Eng' }],
  cases: [
    { name: 'chain, reports, payroll', kind: 'example', input: [...team, { op: 'chain', id: 'C' }, { op: 'reports', id: 'A' }, { op: 'payroll', dept: 'Eng' }], expected: [...teamOut, 'Cy → Bo → Al', 'Al manages: Bo, Di', 'Eng payroll 3500'], why: 'Basic queries over the tree.' },
    { name: 'raise, top of chain, no reports', kind: 'edge', input: [...team, { op: 'raise', id: 'B', percent: 10 }, { op: 'payroll', dept: 'Eng' }, { op: 'chain', id: 'A' }, { op: 'reports', id: 'C' }], expected: [...teamOut, 'Bo salary 2200', 'Eng payroll 3700', 'Al', 'Cy manages: nobody'], why: 'Single-element chain and empty report list.' },
    { name: 'cycle refused, leaver’s reports move up', kind: 'failure', input: [...team, { op: 'move', id: 'A', manager: 'C' }, { op: 'fire', id: 'B' }, { op: 'chain', id: 'C' }, { op: 'fire', id: 'A' }], expected: [...teamOut, 'refused: Al cannot report to Cy (would create a cycle)', 'fired Bo; 1 report moved to Al', 'Cy → Al', 'refused: Al has reports and no manager'], why: 'The tree invariant holds through moves and removals.' },
  ],
  invalid: [
    { name: 'unknown manager', input: [{ op: 'hire', id: 'X', name: 'X', dept: 'Eng', salary: 1, manager: 'Q' }], error: 'Unknown employee', why: 'Managers must exist.' },
    { name: 'duplicate id', input: [...team, { op: 'hire', id: 'A', name: 'Ann', dept: 'Eng', salary: 1 }], error: 'already exists', why: 'Ids are unique.' },
    { name: 'absurd raise', input: [...team, { op: 'raise', id: 'B', percent: 500 }], error: 'Raise must be', why: 'Pay changes are bounded.' },
  ],
  edgeCases: ['Moving someone under their own manager (no change).', 'Firing someone with no reports.', 'A department with nobody in it (payroll 0).', 'The top person asking for a chain.'],
  extensions: ['Effective-dated salary history.', 'Skip-level reports and headcount per subtree.', 'Roles and permissions (who may give raises).'],
  alternatives: [
    { name: 'Children lists on each manager', tradeoff: 'Fast report lookups; two links per edge that must be kept in sync.' },
    { name: 'One EmployeeManager class for everything', tradeoff: 'Fewer files; pay and org rules tangled together.' },
  ],
  tradeoffs: [
    { decision: 'Report lookup', chose: 'Filter by managerId', gaveUp: 'O(1) child lists (index later if needed).' },
    { decision: 'Leaver handling', chose: 'Reports move to the leaver’s manager', gaveUp: 'Asking HR to choose each time.' },
  ],
  hints: ['How do you represent “who reports to whom” with one link per person?', 'Which operation could turn the tree into a loop?', 'Check upward from the new manager before a move; re-attach reports before removing someone; split org rules from pay rules.'],
  rubric: [
    { dimension: 'Tree integrity', weak: 'Cycles possible.', solid: 'Cycle check on move.', strong: 'Cycle check plus safe removal and existing-manager check on hire.' },
    { dimension: 'Responsibilities', weak: 'One manager class does all.', solid: 'Storage separate.', strong: 'Org and pay services separate, each with one reason to change.' },
    { dimension: 'Queries', weak: 'Hard-coded depth.', solid: 'Loop up the chain.', strong: 'Clear and bounded traversal.' },
    { dimension: 'Money', weak: 'Floats.', solid: 'Integers.', strong: 'Integers with bounded changes.' },
  ],
  requirementChanges: [
    { change: 'Matrix organisation: a person can have a line manager and a project manager.', impact: 'The single managerId is no longer enough.', response: 'Keep the line manager as the tree; add a separate many-to-many ProjectAssignment.' },
    { change: 'Payroll must include bonuses paid this month.', impact: 'Pay data grows beyond a salary field.', response: 'A Compensation record per employee with components; PayrollService sums them.' },
  ],
  assessment: [
    { competency: 'diagnostic', prompt: 'A chain query never finishes. Which operation most likely broke the data?', options: ['hire', 'move without a cycle check', 'payroll'], answer: 1, why: 'Only re-parenting can create a loop.' },
    { competency: 'predictive', prompt: 'Salary 1500, raise 7%. New salary?', options: ['1605', '1600', '1606'], answer: 0, why: '1500 × 1.07 = 1605.' },
    { competency: 'applicative', prompt: 'Add “total salary under a manager, all levels”. Where does it go and how?', answer: 'OrgService (it walks reporting lines): recursively sum salaries of direct reports and their reports.', why: 'Placing a feature by reason to change.' },
  ],
};
