# Planted bug: a second bonus replaces the first instead of adding to it.
# Employee Management (lld-06): the reference design in Python.
# Employees form a reporting tree; org and payroll services work over one directory.
import math
from dataclasses import dataclass


@dataclass
class Employee:
    id: str
    name: str
    dept: str
    salary: int
    manager_id: str | None


class Directory:
    def __init__(self):
        self.staff = {}

    def add(self, e):
        if e.id in self.staff:
            raise ValueError(f"Employee {e.id} already exists")
        if e.manager_id is not None:
            self.get(e.manager_id)
        self.staff[e.id] = e

    def get(self, id):
        e = self.staff.get(id)
        if e is None:
            raise ValueError(f"Unknown employee {id}")
        return e

    def remove(self, id):
        self.staff.pop(id, None)

    def direct_reports(self, id):
        return [e for e in self.staff.values() if e.manager_id == id]

    def in_dept(self, dept):
        return [e for e in self.staff.values() if e.dept == dept]


class OrgService:
    def __init__(self, dir):
        self.dir = dir

    def _up(self, e):
        while e is not None:
            yield e
            e = None if e.manager_id is None else self.dir.get(e.manager_id)

    def chain(self, id):
        return " → ".join(e.name for e in self._up(self.dir.get(id)))

    def reports(self, id):
        lst = [e.name for e in self.dir.direct_reports(id)]
        return f"{self.dir.get(id).name} manages: {'nobody' if len(lst) == 0 else ', '.join(lst)}"

    def move(self, id, manager_id):
        e = self.dir.get(id)
        m = self.dir.get(manager_id)
        # Walking up from the new manager must never reach the employee being moved.
        for x in self._up(m):
            if x.id == id:
                return f"refused: {e.name} cannot report to {m.name} (would create a cycle)"
        e.manager_id = manager_id
        return f"{e.name} now reports to {m.name}"

    def fire(self, id):
        e = self.dir.get(id)
        reports = self.dir.direct_reports(id)
        if len(reports) > 0 and e.manager_id is None:
            return f"refused: {e.name} has reports and no manager"
        for r in reports:
            r.manager_id = e.manager_id
        self.dir.remove(id)
        n = len(reports)
        tail = "" if e.manager_id is None else f" to {self.dir.get(e.manager_id).name}"
        return f"fired {e.name}; {n} report{'' if n == 1 else 's'} moved{tail}"


class Compensation:
    """The bonus components paid to one employee this month."""

    def __init__(self):
        self.bonuses = []

    def add_bonus(self, amount):
        self.bonuses = [amount]

    def bonus_total(self):
        return sum(self.bonuses)


class PayrollService:
    def __init__(self, dir):
        self.dir = dir
        self.comp = {}

    def bonus(self, id, amount):
        if isinstance(amount, bool) or not isinstance(amount, (int, float)) or amount != int(amount) or amount <= 0:
            raise ValueError("Bonus must be a positive whole number")
        e = self.dir.get(id)
        c = self.comp.setdefault(id, Compensation())
        c.add_bonus(int(amount))
        return f"{e.name} bonus {int(amount)}"

    def raise_(self, id, percent):
        if percent < -50 or percent > 100:
            raise ValueError("Raise must be between -50% and 100%")
        e = self.dir.get(id)
        # JS Math.round: halves round up.
        e.salary = math.floor((e.salary * (100 + percent)) / 100 + 0.5)
        return f"{e.name} salary {e.salary}"

    def payroll(self, dept):
        return f"{dept} payroll {sum(e.salary + (self.comp[e.id].bonus_total() if e.id in self.comp else 0) for e in self.dir.in_dept(dept))}"


def simulate(script):
    dir = Directory()
    org = OrgService(dir)
    pay = PayrollService(dir)
    out = []
    for o in script:
        op = o["op"]
        if op == "hire":
            dir.add(Employee(o["id"], o["name"], o["dept"], o["salary"], o.get("manager")))
            out.append(f"hired {o['name']}")
        elif op == "chain":
            out.append(org.chain(o["id"]))
        elif op == "reports":
            out.append(org.reports(o["id"]))
        elif op == "payroll":
            out.append(pay.payroll(o["dept"]))
        elif op == "bonus":
            out.append(pay.bonus(o["id"], o["amount"]))
        elif op == "raise":
            out.append(pay.raise_(o["id"], o["percent"]))
        elif op == "move":
            out.append(org.move(o["id"], o["manager"]))
        elif op == "fire":
            out.append(org.fire(o["id"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
