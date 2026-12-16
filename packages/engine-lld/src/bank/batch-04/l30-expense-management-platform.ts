import { lldCredit, t, type LldProblem } from '../types.js';

export type ExpenseOp =
  | { readonly op: 'employee'; readonly id: string; readonly manager: string | null }
  | { readonly op: 'report'; readonly id: string; readonly employee: string }
  | { readonly op: 'item'; readonly report: string; readonly category: string; readonly amount: number; readonly receipt: boolean }
  | { readonly op: 'submit'; readonly report: string }
  | { readonly op: 'approve'; readonly report: string; readonly by: string }
  | { readonly op: 'reject'; readonly report: string; readonly by: string; readonly reason: string }
  | { readonly op: 'reimburse' };

const CATEGORIES = ['meal', 'travel', 'lodging', 'gift'];

class Employee {
  constructor(readonly id: string, readonly manager: Employee | null) {}
  describe(): string {
    return this.manager === null ? `${this.id} has no manager` : `${this.id} reports to ${this.manager.id}`;
  }
}

class LineItem {
  constructor(readonly category: string, readonly amount: number, readonly receipt: boolean) {}
  lacksReceipt(from: number): boolean {
    return !this.receipt && this.amount >= from;
  }
}

type ReportState = 'draft' | 'submitted' | 'approved' | 'paid';

class ExpenseReport {
  state: ReportState = 'draft';
  readonly items: LineItem[] = [];
  route: string[] = [];
  constructor(readonly id: string, readonly employee: Employee) {}
  total(): number {
    return this.items.reduce((s, i) => s + i.amount, 0);
  }
  waitingFor(): string | undefined {
    return this.route[0];
  }
}

/** One expense policy. Every rule runs, so the employee sees all problems at once. */
interface PolicyRule {
  violation(item: LineItem): string | null;
}

class CategoryLimit implements PolicyRule {
  constructor(private readonly category: string, private readonly limit: number) {}
  violation(item: LineItem): string | null {
    return item.category === this.category && item.amount > this.limit ? `${item.category} ${String(item.amount)} over limit ${String(this.limit)}` : null;
  }
}

class ReceiptRequired implements PolicyRule {
  constructor(private readonly from: number) {}
  violation(item: LineItem): string | null {
    return item.lacksReceipt(this.from) ? `${item.category} ${String(item.amount)} needs a receipt` : null;
  }
}

class NotReimbursable implements PolicyRule {
  constructor(private readonly category: string) {}
  violation(item: LineItem): string | null {
    return item.category === this.category ? `${item.category} is not reimbursable` : null;
  }
}

/** Chain of Responsibility that builds the approval route: each link adds its approver if it applies. */
abstract class ApprovalStep {
  private next: ApprovalStep | null = null;
  then(next: ApprovalStep): ApprovalStep {
    this.next = next;
    return next;
  }
  route(r: ExpenseReport): string[] {
    const mine = this.approver(r);
    return [...(mine === null ? [] : [mine]), ...(this.next?.route(r) ?? [])];
  }
  protected abstract approver(r: ExpenseReport): string | null;
}

class ManagerApproval extends ApprovalStep {
  protected override approver(r: ExpenseReport): string | null {
    return r.employee.manager?.id ?? null;
  }
}

class FinanceApproval extends ApprovalStep {
  protected override approver(r: ExpenseReport): string | null {
    return r.total() > 5000 ? 'finance' : null;
  }
}

class CfoApproval extends ApprovalStep {
  protected override approver(r: ExpenseReport): string | null {
    return r.total() > 20000 ? 'cfo' : null;
  }
}

class ExpenseService {
  private readonly employees = new Map<string, Employee>();
  private readonly reports: ExpenseReport[] = [];
  private readonly chain: ApprovalStep = new ManagerApproval();
  constructor(private readonly rules: ReadonlyArray<PolicyRule>) {
    this.chain.then(new FinanceApproval()).then(new CfoApproval());
  }

  addEmployee(id: string, managerId: string | null): string {
    if (this.employees.has(id)) throw new Error(`Duplicate employee ${id}`);
    const manager = managerId === null ? null : this.employee(managerId);
    const e = new Employee(id, manager);
    this.employees.set(id, e);
    return e.describe();
  }

  newReport(id: string, employeeId: string): string {
    if (this.reports.some((r) => r.id === id)) throw new Error(`Duplicate report ${id}`);
    this.reports.push(new ExpenseReport(id, this.employee(employeeId)));
    return `${id} draft for ${employeeId}`;
  }

  addItem(id: string, category: string, amount: number, receipt: boolean): string {
    if (!CATEGORIES.includes(category)) throw new Error(`Unknown category ${category}`);
    if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
    const r = this.report(id);
    if (r.state !== 'draft') return `refused: ${id} is ${r.state}; only drafts can change`;
    r.items.push(new LineItem(category, amount, receipt));
    return `${id}: ${category} ${String(amount)} ${receipt ? 'with' : 'without'} receipt — total ${String(r.total())}`;
  }

  submit(id: string): string {
    const r = this.report(id);
    if (r.state !== 'draft') return `refused: ${id} is ${r.state}`;
    if (r.items.length === 0) return `refused: ${id} has no items`;
    const problems = r.items.flatMap((i) => this.rules.map((rule) => rule.violation(i)).filter((v): v is string => v !== null));
    if (problems.length > 0) return `refused: ${id} — ${problems.join('; ')}`;
    // Nobody approves their own expenses.
    r.route = this.chain.route(r).filter((a) => a !== r.employee.id);
    r.state = r.route.length === 0 ? 'approved' : 'submitted';
    const route = r.route.length === 0 ? 'none — approved' : r.route.join(' → ');
    return `${id} submitted (total ${String(r.total())}); approvals: ${route}`;
  }

  approve(id: string, by: string): string {
    const r = this.report(id);
    if (r.state !== 'submitted') return `refused: ${id} is ${r.state}`;
    if (r.waitingFor() !== by) return `refused: ${id} is waiting for ${r.waitingFor() ?? '?'}, not ${by}`;
    r.route.shift();
    if (r.route.length === 0) {
      r.state = 'approved';
      return `${id} approved by ${by}; fully approved`;
    }
    return `${id} approved by ${by}; next ${r.waitingFor() ?? '?'}`;
  }

  reject(id: string, by: string, reason: string): string {
    const r = this.report(id);
    if (r.state !== 'submitted') return `refused: ${id} is ${r.state}`;
    if (r.waitingFor() !== by) return `refused: ${id} is waiting for ${r.waitingFor() ?? '?'}, not ${by}`;
    // Back to draft: the employee fixes it and the whole route starts again.
    r.state = 'draft';
    r.route = [];
    return `${id} returned to ${r.employee.id} by ${by}: ${reason}`;
  }

  reimburse(): string {
    const due = this.reports.filter((r) => r.state === 'approved');
    if (due.length === 0) return 'nothing to reimburse';
    const byEmployee = new Map<string, ExpenseReport[]>();
    for (const r of due) {
      r.state = 'paid';
      byEmployee.set(r.employee.id, [...(byEmployee.get(r.employee.id) ?? []), r]);
    }
    return [...byEmployee.entries()].map(([e, rs]) => `paid ${e} ${String(rs.reduce((s, r) => s + r.total(), 0))} (${rs.map((r) => r.id).join(', ')})`).join('; ');
  }

  private employee(id: string): Employee {
    const e = this.employees.get(id);
    if (e === undefined) throw new Error(`Unknown employee ${id}`);
    return e;
  }
  private report(id: string): ExpenseReport {
    const r = this.reports.find((x) => x.id === id);
    if (r === undefined) throw new Error(`Unknown report ${id}`);
    return r;
  }
}

function simulate(ops: ReadonlyArray<ExpenseOp>): string[] {
  const svc = new ExpenseService([new CategoryLimit('meal', 1000), new CategoryLimit('lodging', 5000), new ReceiptRequired(500), new NotReimbursable('gift')]);
  return ops.map((o) => {
    switch (o.op) {
      case 'employee':
        return svc.addEmployee(o.id, o.manager);
      case 'report':
        return svc.newReport(o.id, o.employee);
      case 'item':
        return svc.addItem(o.report, o.category, o.amount, o.receipt);
      case 'submit':
        return svc.submit(o.report);
      case 'approve':
        return svc.approve(o.report, o.by);
      case 'reject':
        return svc.reject(o.report, o.by, o.reason);
      case 'reimburse':
        return svc.reimburse();
    }
  });
}

const source = { number: 30, title: 'Expense Management Platform', level: 'Advanced', origin: 'owner-brief' } as const;
const emp = (id: string, manager: string | null): ExpenseOp => ({ op: 'employee', id, manager });
const item = (report: string, category: string, amount: number, receipt: boolean): ExpenseOp => ({ op: 'item', report, category, amount, receipt });
const submit = (report: string): ExpenseOp => ({ op: 'submit', report });
const approve = (report: string, by: string): ExpenseOp => ({ op: 'approve', report, by });

export const l30: LldProblem<ReadonlyArray<ExpenseOp>, string[]> = {
  id: 'lld-30',
  source,
  credit: lldCredit(source, [{ label: 'techinterview.org — LLD expense management', url: 'https://www.techinterview.org/post/3233472034/lld-expense-management/' }]),
  statement:
    'Design a company expense platform: employees fill expense reports with line items, the report is checked against expense policy (category limits, receipts above an amount, non-reimbursable categories), then routed for approval — manager always, finance above 5000, the CFO above 20000. Any approver can send it back to draft; approved reports are reimbursed in a batch, one payment per employee.',
  functional: [
    'Register employees and their managers.',
    'Create reports and add line items while in draft.',
    'Check all policy rules on submit and report every violation.',
    'Build the approval route from the report; approve in order; reject back to draft.',
    'Reimburse approved reports, grouped per employee.',
  ],
  nonFunctional: ['Policies and approval levels change without editing the workflow.', 'No one approves their own report.', 'State transitions are explicit and guarded.'],
  clarifying: [
    { question: 'Are violations checked when adding items or on submit?', assumption: 'On submit, all at once.' },
    { question: 'After a rejection, who approves again?', assumption: 'The whole route, recomputed from the new total.' },
    { question: 'Someone with no manager and a small report?', assumption: 'Approved automatically.' },
    { question: 'Partial approval of some items?', assumption: 'No; whole reports only.' },
  ],
  entities: [
    { name: 'ExpenseService', responsibility: 'Facade: employees, reports, submission, approvals, reimbursement.' },
    { name: 'Employee', responsibility: 'Id and manager.' },
    { name: 'ExpenseReport', responsibility: 'Items, state, remaining approval route.' },
    { name: 'LineItem', responsibility: 'Category, amount, receipt flag.' },
    { name: 'PolicyRule', responsibility: 'Finds one kind of violation in an item.' },
    { name: 'CategoryLimit', responsibility: 'Per-item cap for a category.' },
    { name: 'ReceiptRequired', responsibility: 'Receipt needed from an amount.' },
    { name: 'NotReimbursable', responsibility: 'Excluded category.' },
    { name: 'ApprovalStep', responsibility: 'One link in the route-building chain.' },
    { name: 'ManagerApproval', responsibility: 'Adds the employee’s manager.' },
    { name: 'FinanceApproval', responsibility: 'Adds finance above 5000.' },
    { name: 'CfoApproval', responsibility: 'Adds the CFO above 20000.' },
  ],
  relationships: [
    { from: 'ExpenseService', to: 'ExpenseReport', kind: 'composition', multiplicity: '1 → 0..*', why: 'All reports.' },
    { from: 'ExpenseService', to: 'Employee', kind: 'composition', multiplicity: '1 → 0..*', why: 'The org chart.' },
    { from: 'ExpenseReport', to: 'LineItem', kind: 'composition', multiplicity: '1 → 0..*', why: 'The claimed expenses.' },
    { from: 'ExpenseReport', to: 'Employee', kind: 'association', multiplicity: '0..* → 1', why: 'Who claims.' },
    { from: 'Employee', to: 'Employee', kind: 'association', multiplicity: '0..* → 0..1 manager', why: 'Reporting line.' },
    { from: 'ExpenseService', to: 'PolicyRule', kind: 'aggregation', multiplicity: '1 → 1..*', why: 'Checked on submit.' },
    { from: 'ExpenseService', to: 'ApprovalStep', kind: 'association', multiplicity: '1 → 1 (head)', why: 'Builds the route.' },
    { from: 'CategoryLimit', to: 'PolicyRule', kind: 'realization', multiplicity: '', why: 'One expense policy.' },
    { from: 'ReceiptRequired', to: 'PolicyRule', kind: 'realization', multiplicity: '', why: 'One expense policy.' },
    { from: 'NotReimbursable', to: 'PolicyRule', kind: 'realization', multiplicity: '', why: 'One expense policy.' },
    { from: 'ManagerApproval', to: 'ApprovalStep', kind: 'inheritance', multiplicity: '', why: 'One approval level.' },
    { from: 'FinanceApproval', to: 'ApprovalStep', kind: 'inheritance', multiplicity: '', why: 'One approval level.' },
    { from: 'CfoApproval', to: 'ApprovalStep', kind: 'inheritance', multiplicity: '', why: 'One approval level.' },
  ],
  model: {
    types: [
      t('svc', 'ExpenseService', 'class', ['addEmployee:expenses', 'newReport:expenses', 'addItem:expenses', 'submit:expenses', 'approve:expenses', 'reject:expenses', 'reimburse:expenses'], [['reports', 'rep'], ['employees', 'emp'], ['rules', 'rule'], ['chain', 'step']]),
      t('emp', 'Employee', 'class', ['describe:org'], [['manager', null]]),
      t('rep', 'ExpenseReport', 'class', ['total:report', 'waitingFor:report'], [['items', 'line'], ['employee', 'emp']]),
      t('line', 'LineItem', 'class', ['lacksReceipt:policy']),
      t('rule', 'PolicyRule', 'interface', ['violation:policy']),
      t('lim', 'CategoryLimit', 'class', ['violation:policy'], [], ['rule']),
      t('rcpt', 'ReceiptRequired', 'class', ['violation:policy'], [], ['rule']),
      t('excl', 'NotReimbursable', 'class', ['violation:policy'], [], ['rule']),
      t('step', 'ApprovalStep', 'abstract', ['route:approval', 'then:approval', '-approver:approval']),
      t('mgr', 'ManagerApproval', 'class', ['-approver:approval'], [], ['step']),
      t('fin', 'FinanceApproval', 'class', ['-approver:approval'], [], ['step']),
      t('cfo', 'CfoApproval', 'class', ['-approver:approval'], [], ['step']),
    ],
  },
  patterns: [
    { name: 'Chain of Responsibility', where: 'ApprovalStep links', why: 'Approval levels are added or re-thresholded often; each link knows only its own rule.' },
    { name: 'Specification-style rules', where: 'PolicyRule implementations', why: 'Each policy is a small testable class; all are evaluated so the employee sees every problem.' },
    { name: 'State machine', where: 'ExpenseReport.state', why: 'draft → submitted → approved → paid, with rejection back to draft.' },
  ],
  simulate,
  code: [
    { src: 'return [...(mine === null ? [] : [mine]), ...(this.next?.route(r) ?? [])];', what: 'Each link contributes zero or one approver.', why: 'The route is data, decided once at submit.', how: 'Order of links = order of approvals.' },
    { src: 'const problems = r.items.flatMap((i) => this.rules.map((rule) => rule.violation(i)).filter((v): v is string => v !== null));', what: 'Every rule on every item.', why: 'Fixing one problem at a time wastes everyone’s time.', how: 'All messages joined in the refusal.' },
    { src: '// Nobody approves their own expenses.', what: 'Self-approval removed from the route.', why: 'Basic financial control.', how: 'Filter after building.' },
    { src: 'if (r.waitingFor() !== by) return `refused: ${id} is waiting for ${r.waitingFor() ?? \'?\'}, not ${by}`;', what: 'Approvals in order, by the right person.', why: 'Finance should see only manager-approved reports.', how: 'The route is a queue.' },
    { src: '// Back to draft: the employee fixes it and the whole route starts again.', what: 'Rejection semantics.', why: 'A changed report needs fresh approvals.', how: 'Route recomputed at the next submit.' },
  ],
  sample: [emp('mo', null), emp('ana', 'mo'), { op: 'report', id: 'E1', employee: 'ana' }, item('E1', 'meal', 300, false), submit('E1')],
  cases: [
    {
      name: 'manager then finance, reimbursement',
      kind: 'example',
      input: [emp('mo', null), emp('ana', 'mo'), { op: 'report', id: 'E1', employee: 'ana' }, item('E1', 'travel', 6000, true), item('E1', 'meal', 800, true), submit('E1'), approve('E1', 'mo'), approve('E1', 'finance'), { op: 'reimburse' }, { op: 'reimburse' }],
      expected: [
        'mo has no manager',
        'ana reports to mo',
        'E1 draft for ana',
        'E1: travel 6000 with receipt — total 6000',
        'E1: meal 800 with receipt — total 6800',
        'E1 submitted (total 6800); approvals: mo → finance',
        'E1 approved by mo; next finance',
        'E1 approved by finance; fully approved',
        'paid ana 6800 (E1)',
        'nothing to reimburse',
      ],
      why: 'Above 5000 finance joins the route; a second batch finds nothing.',
    },
    {
      name: 'rejection restarts the route; CFO level; auto-approval',
      kind: 'edge',
      input: [emp('ceo', null), emp('mo', 'ceo'), emp('bo', 'mo'), { op: 'report', id: 'E1', employee: 'bo' }, item('E1', 'lodging', 4000, true), item('E1', 'travel', 18000, true), submit('E1'), approve('E1', 'mo'), { op: 'reject', report: 'E1', by: 'finance', reason: 'split the hotel bill' }, item('E1', 'meal', 300, false), submit('E1'), { op: 'report', id: 'E2', employee: 'ceo' }, item('E2', 'meal', 200, false), submit('E2')],
      expected: [
        'ceo has no manager',
        'mo reports to ceo',
        'bo reports to mo',
        'E1 draft for bo',
        'E1: lodging 4000 with receipt — total 4000',
        'E1: travel 18000 with receipt — total 22000',
        'E1 submitted (total 22000); approvals: mo → finance → cfo',
        'E1 approved by mo; next finance',
        'E1 returned to bo by finance: split the hotel bill',
        'E1: meal 300 without receipt — total 22300',
        'E1 submitted (total 22300); approvals: mo → finance → cfo',
        'E2 draft for ceo',
        'E2: meal 200 without receipt — total 200',
        'E2 submitted (total 200); approvals: none — approved',
      ],
      why: 'After rejection mo must approve again; a small receipt-less meal is fine; the CEO’s small report needs no one.',
    },
    {
      name: 'violations, wrong approver, locked report',
      kind: 'failure',
      input: [emp('mo', null), emp('ana', 'mo'), { op: 'report', id: 'E1', employee: 'ana' }, submit('E1'), item('E1', 'meal', 1200, true), item('E1', 'travel', 600, false), item('E1', 'gift', 100, false), submit('E1'), { op: 'report', id: 'E2', employee: 'ana' }, item('E2', 'meal', 900, true), submit('E2'), approve('E2', 'ana'), item('E2', 'meal', 50, false), approve('E2', 'mo'), approve('E2', 'mo')],
      expected: [
        'mo has no manager',
        'ana reports to mo',
        'E1 draft for ana',
        'refused: E1 has no items',
        'E1: meal 1200 with receipt — total 1200',
        'E1: travel 600 without receipt — total 1800',
        'E1: gift 100 without receipt — total 1900',
        'refused: E1 — meal 1200 over limit 1000; travel 600 needs a receipt; gift is not reimbursable',
        'E2 draft for ana',
        'E2: meal 900 with receipt — total 900',
        'E2 submitted (total 900); approvals: mo',
        'refused: E2 is waiting for mo, not ana',
        'refused: E2 is submitted; only drafts can change',
        'E2 approved by mo; fully approved',
        'refused: E2 is approved',
      ],
      why: 'All three violations are reported together; a submitted report cannot change.',
    },
  ],
  invalid: [
    { name: 'unknown category', input: [emp('a', null), { op: 'report', id: 'E1', employee: 'a' }, item('E1', 'spa', 10, true)], error: 'Unknown category', why: 'Not in the policy.' },
    { name: 'unknown manager', input: [emp('ana', 'ghost')], error: 'Unknown employee ghost', why: 'Managers must exist first.' },
    { name: 'zero amount', input: [emp('a', null), { op: 'report', id: 'E1', employee: 'a' }, item('E1', 'meal', 0, true)], error: 'positive whole number', why: 'Nothing to claim.' },
  ],
  edgeCases: ['Finance submits their own large report (finance removed from the route).', 'Exactly 5000 (no finance step).', 'A rejection at the last step.', 'Two approved reports for one employee paid together.'],
  extensions: ['Delegation while an approver is on leave.', 'Escalation if an approver does not act within N days.', 'Multi-currency items converted at the expense date.', 'Per-diem rules for travel days.'],
  alternatives: [
    { name: 'Fixed if-else approval routing', tradeoff: 'Fine for one company; every threshold change is a code change in the core.' },
    { name: 'Checking policy as items are added', tradeoff: 'Faster feedback; harder to allow drafts with known problems.' },
  ],
  tradeoffs: [
    { decision: 'Route timing', chose: 'Computed at submit and stored', gaveUp: 'Reacting to org changes mid-approval.' },
    { decision: 'Rejection', chose: 'Back to draft, full re-approval', gaveUp: 'Resuming from the rejecting step.' },
  ],
  hints: [
    'Which rules apply to one item, and which to the whole report?',
    'How would you add “legal must approve gifts” without touching existing approvers?',
    'Policy rules over items; a chain of approval steps producing a route; a report state machine with a queue of approvers.',
  ],
  rubric: [
    { dimension: 'Policy', weak: 'Hard-coded checks.', solid: 'Rules list.', strong: 'Independent rules, all violations reported.' },
    { dimension: 'Approval', weak: 'Single approver.', solid: 'Thresholds.', strong: 'Chain-built ordered route, no self-approval, right-person checks.' },
    { dimension: 'Lifecycle', weak: 'Booleans.', solid: 'States.', strong: 'Guarded states, rejection loop, locked submitted reports.' },
    { dimension: 'Payment', weak: 'Per report.', solid: 'Batch.', strong: 'Batch grouped per employee, idempotent via paid state.' },
  ],
  requirementChanges: [
    { change: 'Legal must approve any report with a gift.', impact: 'New approval level.', response: 'A LegalApproval link returning "legal" when a gift item exists (and gifts become reimbursable).' },
    { change: 'Meal limit becomes per day, not per item.', impact: 'A report-level rule.', response: 'Add a report-level rule interface; MealPerDay sums meals by date.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'An employee whose manager is mo submits 25000. Route?', options: ['mo → finance → cfo', 'mo → cfo', 'finance → cfo'], answer: 0, why: 'All three links apply.' },
    { competency: 'conceptual', prompt: 'Why store the route at submit instead of recomputing on every approval?', answer: 'Approvers must see a stable path; recomputing could add or drop steps mid-way if thresholds or the org chart change.', why: 'Predictability and auditability.' },
  ],
};
