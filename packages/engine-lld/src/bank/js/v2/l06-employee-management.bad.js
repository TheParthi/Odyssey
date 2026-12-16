// Planted bug: a second bonus replaces the first instead of adding to it.
// Employee Management (lld-06), v2: requirement change "Payroll must include bonuses paid this month."
// A Compensation record per employee holds the bonus components; PayrollService sums salary and bonuses.
// Employees form a reporting tree; org and payroll services work over one directory.

class Employee {
  constructor(id, name, dept, salary, managerId) {
    this.id = id;
    this.name = name;
    this.dept = dept;
    this.salary = salary;
    this.managerId = managerId;
  }
}

class Directory {
  constructor() {
    this.staff = new Map();
  }

  add(e) {
    if (this.staff.has(e.id)) throw new Error(`Employee ${e.id} already exists`);
    if (e.managerId !== null) this.get(e.managerId);
    this.staff.set(e.id, e);
  }
  get(id) {
    const e = this.staff.get(id);
    if (e === undefined) throw new Error(`Unknown employee ${id}`);
    return e;
  }
  remove(id) {
    this.staff.delete(id);
  }
  directReports(id) {
    return [...this.staff.values()].filter((e) => e.managerId === id);
  }
  inDept(dept) {
    return [...this.staff.values()].filter((e) => e.dept === dept);
  }
}

class OrgService {
  constructor(dir) {
    this.dir = dir;
  }

  chain(id) {
    const names = [];
    for (let e = this.dir.get(id); e !== null; e = e.managerId === null ? null : this.dir.get(e.managerId)) names.push(e.name);
    return names.join(' → ');
  }
  reports(id) {
    const list = this.dir.directReports(id).map((e) => e.name);
    return `${this.dir.get(id).name} manages: ${list.length === 0 ? 'nobody' : list.join(', ')}`;
  }
  move(id, managerId) {
    const e = this.dir.get(id);
    const m = this.dir.get(managerId);
    // Walking up from the new manager must never reach the employee being moved.
    for (let x = m; x !== null; x = x.managerId === null ? null : this.dir.get(x.managerId)) {
      if (x.id === id) return `refused: ${e.name} cannot report to ${m.name} (would create a cycle)`;
    }
    e.managerId = managerId;
    return `${e.name} now reports to ${m.name}`;
  }
  fire(id) {
    const e = this.dir.get(id);
    const reports = this.dir.directReports(id);
    if (reports.length > 0 && e.managerId === null) return `refused: ${e.name} has reports and no manager`;
    for (const r of reports) r.managerId = e.managerId;
    this.dir.remove(id);
    return `fired ${e.name}; ${reports.length} report${reports.length === 1 ? '' : 's'} moved${e.managerId === null ? '' : ` to ${this.dir.get(e.managerId).name}`}`;
  }
}

class Compensation {
  constructor() {
    this.bonuses = [];
  }
  addBonus(amount) {
    this.bonuses = [amount];
  }
  bonusTotal() {
    return this.bonuses.reduce((s, b) => s + b, 0);
  }
}

class PayrollService {
  constructor(dir) {
    this.dir = dir;
    this.comp = new Map();
  }
  bonus(id, amount) {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Bonus must be a positive whole number');
    const e = this.dir.get(id);
    const c = this.comp.get(id) ?? new Compensation();
    c.addBonus(amount);
    this.comp.set(id, c);
    return `${e.name} bonus ${amount}`;
  }
  raise(id, percent) {
    if (percent < -50 || percent > 100) throw new Error('Raise must be between -50% and 100%');
    const e = this.dir.get(id);
    e.salary = Math.round((e.salary * (100 + percent)) / 100);
    return `${e.name} salary ${e.salary}`;
  }
  payroll(dept) {
    return `${dept} payroll ${this.dir.inDept(dept).reduce((s, e) => s + e.salary + (this.comp.get(e.id)?.bonusTotal() ?? 0), 0)}`;
  }
}

function simulate(script) {
  const dir = new Directory();
  const org = new OrgService(dir);
  const pay = new PayrollService(dir);
  return script.map((o) => {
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
      case 'bonus':
        return pay.bonus(o.id, o.amount);
      case 'raise':
        return pay.raise(o.id, o.percent);
      case 'move':
        return org.move(o.id, o.manager);
      case 'fire':
        return org.fire(o.id);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
