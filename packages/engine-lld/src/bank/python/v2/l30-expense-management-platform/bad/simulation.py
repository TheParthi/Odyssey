# Planted bug: MealPerDay adds up every meal in the report as if they were all on one day.
# Expense Management Platform (lld-30): the reference design in Python.
from abc import ABC, abstractmethod
from dataclasses import dataclass

CATEGORIES = ["meal", "travel", "lodging", "gift"]


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


class Employee:
    def __init__(self, id_, manager):
        self.id = id_
        self.manager = manager

    def describe(self):
        return f"{self.id} has no manager" if self.manager is None else f"{self.id} reports to {self.manager.id}"


@dataclass
class LineItem:
    category: str
    amount: int
    receipt: bool
    day: int = 1

    def lacks_receipt(self, from_):
        return not self.receipt and self.amount >= from_


class ExpenseReport:
    def __init__(self, id_, employee):
        self.state = "draft"
        self.items = []
        self.route = []
        self.id = id_
        self.employee = employee

    def total(self):
        return sum(i.amount for i in self.items)

    def waiting_for(self):
        return self.route[0] if self.route else None


class PolicyRule(ABC):
    @abstractmethod
    def violation(self, item): ...


class CategoryLimit(PolicyRule):
    def __init__(self, category, limit):
        self.category = category
        self.limit = limit

    def violation(self, item):
        if item.category == self.category and item.amount > self.limit:
            return f"{item.category} {item.amount} over limit {self.limit}"
        return None


class ReceiptRequired(PolicyRule):
    def __init__(self, from_):
        self.from_ = from_

    def violation(self, item):
        return f"{item.category} {item.amount} needs a receipt" if item.lacks_receipt(self.from_) else None


class NotReimbursable(PolicyRule):
    def __init__(self, category):
        self.category = category

    def violation(self, item):
        return f"{item.category} is not reimbursable" if item.category == self.category else None


class ApprovalStep(ABC):
    """Chain of Responsibility that builds the approval route: each link adds its approver if it applies."""

    def __init__(self):
        self.next = None

    def then(self, nxt):
        self.next = nxt
        return nxt

    @abstractmethod
    def approver(self, r): ...

    def route(self, r):
        mine = self.approver(r)
        rest = self.next.route(r) if self.next is not None else []
        return ([] if mine is None else [mine]) + rest


class ManagerApproval(ApprovalStep):
    def approver(self, r):
        return r.employee.manager.id if r.employee.manager is not None else None


class FinanceApproval(ApprovalStep):
    def approver(self, r):
        return "finance" if r.total() > 5000 else None


class CfoApproval(ApprovalStep):
    def approver(self, r):
        return "cfo" if r.total() > 20000 else None


class ReportRule(ABC):
    """A policy over a whole report (not one item): its violations, in order."""

    @abstractmethod
    def violations(self, report): ...


class MealPerDay(ReportRule):
    """A report-level rule: the meals of one day together may not exceed the limit."""

    def __init__(self, limit):
        self.limit = limit

    def violations(self, report):
        by_day = {}
        for i in report.items:
            if i.category == "meal":
                by_day[1] = by_day.get(i.day, 0) + i.amount
        return [f"meal {total} over limit {self.limit}" for _, total in sorted(by_day.items()) if total > self.limit]


class ExpenseService:
    def __init__(self, rules, report_rules):
        self.employees = {}
        self.reports = []
        self.chain = ManagerApproval()
        self.rules = rules
        self.report_rules: list[ReportRule] = report_rules
        self.chain.then(FinanceApproval()).then(CfoApproval())

    def add_employee(self, id_, manager_id):
        if id_ in self.employees:
            raise ValueError(f"Duplicate employee {id_}")
        manager = None if manager_id is None else self.employee(manager_id)
        e = Employee(id_, manager)
        self.employees[id_] = e
        return e.describe()

    def new_report(self, id_, employee_id):
        if any(r.id == id_ for r in self.reports):
            raise ValueError(f"Duplicate report {id_}")
        self.reports.append(ExpenseReport(id_, self.employee(employee_id)))
        return f"{id_} draft for {employee_id}"

    def add_item(self, id_, category, amount, receipt, day=None):
        if category not in CATEGORIES:
            raise ValueError(f"Unknown category {category}")
        if not is_int(amount) or amount < 1:
            raise ValueError("Amount must be a positive whole number")
        amount = int(amount)
        r = self.report(id_)
        if r.state != "draft":
            return f"refused: {id_} is {r.state}; only drafts can change"
        r.items.append(LineItem(category, amount, receipt, 1 if day is None else day))
        return f"{id_}: {category} {amount} {'with' if receipt else 'without'} receipt — total {r.total()}"

    def submit(self, id_):
        r = self.report(id_)
        if r.state != "draft":
            return f"refused: {id_} is {r.state}"
        if not r.items:
            return f"refused: {id_} has no items"
        problems = [v for rule in self.report_rules for v in rule.violations(r)]
        problems += [v for i in r.items for v in (rule.violation(i) for rule in self.rules) if v is not None]
        if problems:
            return f"refused: {id_} — {'; '.join(problems)}"
        # Nobody approves their own expenses.
        r.route = [a for a in self.chain.route(r) if a != r.employee.id]
        r.state = "approved" if not r.route else "submitted"
        route = "none — approved" if not r.route else " → ".join(r.route)
        return f"{id_} submitted (total {r.total()}); approvals: {route}"

    def _waiting(self, r):
        w = r.waiting_for()
        return "?" if w is None else w

    def approve(self, id_, by):
        r = self.report(id_)
        if r.state != "submitted":
            return f"refused: {id_} is {r.state}"
        if r.waiting_for() != by:
            return f"refused: {id_} is waiting for {self._waiting(r)}, not {by}"
        r.route.pop(0)
        if not r.route:
            r.state = "approved"
            return f"{id_} approved by {by}; fully approved"
        return f"{id_} approved by {by}; next {self._waiting(r)}"

    def reject(self, id_, by, reason):
        r = self.report(id_)
        if r.state != "submitted":
            return f"refused: {id_} is {r.state}"
        if r.waiting_for() != by:
            return f"refused: {id_} is waiting for {self._waiting(r)}, not {by}"
        # Back to draft: the employee fixes it and the whole route starts again.
        r.state = "draft"
        r.route = []
        return f"{id_} returned to {r.employee.id} by {by}: {reason}"

    def reimburse(self):
        due = [r for r in self.reports if r.state == "approved"]
        if not due:
            return "nothing to reimburse"
        by_employee = {}
        for r in due:
            r.state = "paid"
            by_employee.setdefault(r.employee.id, []).append(r)
        return "; ".join(f"paid {e} {sum(r.total() for r in rs)} ({', '.join(r.id for r in rs)})"
                         for e, rs in by_employee.items())

    def employee(self, id_):
        e = self.employees.get(id_)
        if e is None:
            raise ValueError(f"Unknown employee {id_}")
        return e

    def report(self, id_):
        r = next((x for x in self.reports if x.id == id_), None)
        if r is None:
            raise ValueError(f"Unknown report {id_}")
        return r


def simulate(ops):
    svc = ExpenseService([CategoryLimit("lodging", 5000), ReceiptRequired(500), NotReimbursable("gift")],
                         [MealPerDay(1000)])
    out = []
    for o in ops:
        op = o.get("op")
        if op == "employee":
            out.append(svc.add_employee(o.get("id"), o.get("manager")))
        elif op == "report":
            out.append(svc.new_report(o.get("id"), o.get("employee")))
        elif op == "item":
            out.append(svc.add_item(o.get("report"), o.get("category"), o.get("amount"), o.get("receipt"), o.get("day")))
        elif op == "submit":
            out.append(svc.submit(o.get("report")))
        elif op == "approve":
            out.append(svc.approve(o.get("report"), o.get("by")))
        elif op == "reject":
            out.append(svc.reject(o.get("report"), o.get("by"), o.get("reason")))
        elif op == "reimburse":
            out.append(svc.reimburse())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
