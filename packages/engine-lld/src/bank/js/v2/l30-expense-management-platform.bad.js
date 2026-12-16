// Planted bug: MealPerDay adds up every meal in the report as if they were all on one day.
// Expense Management Platform (lld-30), v2: requirement change "Meal limit becomes per day, not per item."
// A report-level rule (MealPerDay) sums meals by date; it replaces the per-item meal CategoryLimit.

const CATEGORIES = ['meal', 'travel', 'lodging', 'gift'];

class Employee {
  constructor(id, manager) {
    this.id = id;
    this.manager = manager;
  }
  describe() {
    return this.manager === null ? `${this.id} has no manager` : `${this.id} reports to ${this.manager.id}`;
  }
}

class LineItem {
  constructor(category, amount, receipt, day) {
    this.category = category;
    this.amount = amount;
    this.receipt = receipt;
    this.day = day;
  }
  lacksReceipt(from) {
    return !this.receipt && this.amount >= from;
  }
}

class ExpenseReport {
  constructor(id, employee) {
    this.state = 'draft';
    this.items = [];
    this.route = [];
    this.id = id;
    this.employee = employee;
  }
  total() {
    return this.items.reduce((s, i) => s + i.amount, 0);
  }
  waitingFor() {
    return this.route[0];
  }
}

class CategoryLimit {
  constructor(category, limit) {
    this.category = category;
    this.limit = limit;
  }
  violation(item) {
    return item.category === this.category && item.amount > this.limit ? `${item.category} ${item.amount} over limit ${this.limit}` : null;
  }
}

class ReceiptRequired {
  constructor(from) {
    this.from = from;
  }
  violation(item) {
    return item.lacksReceipt(this.from) ? `${item.category} ${item.amount} needs a receipt` : null;
  }
}

class NotReimbursable {
  constructor(category) {
    this.category = category;
  }
  violation(item) {
    return item.category === this.category ? `${item.category} is not reimbursable` : null;
  }
}

/** A report-level rule: the meals of one day together may not exceed the limit. */
class MealPerDay {
  constructor(limit) {
    this.limit = limit;
  }
  violations(report) {
    const byDay = new Map();
    for (const i of report.items) if (i.category === 'meal') byDay.set(1, (byDay.get(i.day) ?? 0) + i.amount);
    return [...byDay.entries()].sort((a, b) => a[0] - b[0]).filter(([, sum]) => sum > this.limit).map(([, sum]) => `meal ${sum} over limit ${this.limit}`);
  }
}

/** Chain of Responsibility that builds the approval route: each link adds its approver if it applies. */
class ApprovalStep {
  constructor() {
    this.next = null;
  }
  then(next) {
    this.next = next;
    return next;
  }
  route(r) {
    const mine = this.approver(r);
    return [...(mine === null ? [] : [mine]), ...(this.next?.route(r) ?? [])];
  }
}

class ManagerApproval extends ApprovalStep {
  approver(r) {
    return r.employee.manager?.id ?? null;
  }
}

class FinanceApproval extends ApprovalStep {
  approver(r) {
    return r.total() > 5000 ? 'finance' : null;
  }
}

class CfoApproval extends ApprovalStep {
  approver(r) {
    return r.total() > 20000 ? 'cfo' : null;
  }
}

class ExpenseService {
  constructor(rules, reportRules) {
    this.reportRules = reportRules;
    this.employees = new Map();
    this.reports = [];
    this.chain = new ManagerApproval();
    this.rules = rules;
    this.chain.then(new FinanceApproval()).then(new CfoApproval());
  }
  addEmployee(id, managerId) {
    if (this.employees.has(id)) throw new Error(`Duplicate employee ${id}`);
    const manager = managerId === null ? null : this.employee(managerId);
    const e = new Employee(id, manager);
    this.employees.set(id, e);
    return e.describe();
  }
  newReport(id, employeeId) {
    if (this.reports.some((r) => r.id === id)) throw new Error(`Duplicate report ${id}`);
    this.reports.push(new ExpenseReport(id, this.employee(employeeId)));
    return `${id} draft for ${employeeId}`;
  }
  addItem(id, category, amount, receipt, day) {
    if (!CATEGORIES.includes(category)) throw new Error(`Unknown category ${category}`);
    if (!Number.isInteger(amount) || amount < 1) throw new Error('Amount must be a positive whole number');
    const r = this.report(id);
    if (r.state !== 'draft') return `refused: ${id} is ${r.state}; only drafts can change`;
    r.items.push(new LineItem(category, amount, receipt, day ?? 1));
    return `${id}: ${category} ${amount} ${receipt ? 'with' : 'without'} receipt — total ${r.total()}`;
  }
  submit(id) {
    const r = this.report(id);
    if (r.state !== 'draft') return `refused: ${id} is ${r.state}`;
    if (r.items.length === 0) return `refused: ${id} has no items`;
    const problems = [...this.reportRules.flatMap((rule) => rule.violations(r)), ...r.items.flatMap((i) => this.rules.map((rule) => rule.violation(i)).filter((v) => v !== null))];
    if (problems.length > 0) return `refused: ${id} — ${problems.join('; ')}`;
    // Nobody approves their own expenses.
    r.route = this.chain.route(r).filter((a) => a !== r.employee.id);
    r.state = r.route.length === 0 ? 'approved' : 'submitted';
    const route = r.route.length === 0 ? 'none — approved' : r.route.join(' → ');
    return `${id} submitted (total ${r.total()}); approvals: ${route}`;
  }
  approve(id, by) {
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
  reject(id, by, reason) {
    const r = this.report(id);
    if (r.state !== 'submitted') return `refused: ${id} is ${r.state}`;
    if (r.waitingFor() !== by) return `refused: ${id} is waiting for ${r.waitingFor() ?? '?'}, not ${by}`;
    // Back to draft: the employee fixes it and the whole route starts again.
    r.state = 'draft';
    r.route = [];
    return `${id} returned to ${r.employee.id} by ${by}: ${reason}`;
  }
  reimburse() {
    const due = this.reports.filter((r) => r.state === 'approved');
    if (due.length === 0) return 'nothing to reimburse';
    const byEmployee = new Map();
    for (const r of due) {
      r.state = 'paid';
      byEmployee.set(r.employee.id, [...(byEmployee.get(r.employee.id) ?? []), r]);
    }
    return [...byEmployee.entries()].map(([e, rs]) => `paid ${e} ${rs.reduce((s, r) => s + r.total(), 0)} (${rs.map((r) => r.id).join(', ')})`).join('; ');
  }
  employee(id) {
    const e = this.employees.get(id);
    if (e === undefined) throw new Error(`Unknown employee ${id}`);
    return e;
  }
  report(id) {
    const r = this.reports.find((x) => x.id === id);
    if (r === undefined) throw new Error(`Unknown report ${id}`);
    return r;
  }
}

function simulate(ops) {
  const svc = new ExpenseService([new CategoryLimit('lodging', 5000), new ReceiptRequired(500), new NotReimbursable('gift')], [new MealPerDay(1000)]);
  return ops.map((o) => {
    switch (o.op) {
      case 'employee': return svc.addEmployee(o.id, o.manager);
      case 'report': return svc.newReport(o.id, o.employee);
      case 'item': return svc.addItem(o.report, o.category, o.amount, o.receipt, o.day);
      case 'submit': return svc.submit(o.report);
      case 'approve': return svc.approve(o.report, o.by);
      case 'reject': return svc.reject(o.report, o.by, o.reason);
      case 'reimburse': return svc.reimburse();
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
