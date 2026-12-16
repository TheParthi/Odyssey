# Planted bug: the shares split divides by the number of people instead of the total weight, so 2:1:1 shares come out wrong.
# Splitwise (lld-15): the reference design in Python.
# Amounts are whole cents; split rules are strategies; debts are kept pairwise.
from abc import ABC, abstractmethod


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


# Integer cents: the leftover cents go one each to the first participants.
def spread(amount, weights, total):
    base = [(amount * w) // total for w in weights]
    left = amount - sum(base)
    i = 0
    while left > 0:
        base[i % len(base)] += 1
        i += 1
        left -= 1
    return base


class SplitStrategy(ABC):
    @abstractmethod
    def shares(self, amount, count, input): ...


class EqualSplit(SplitStrategy):
    def shares(self, amount, count, input):
        return spread(amount, [1] * count, count)


class ExactSplit(SplitStrategy):
    def shares(self, amount, count, input):
        if len(input) != count:
            raise ValueError("Give one exact share per participant")
        if sum(input) != amount:
            raise ValueError(f"Exact shares must add up to {amount}")
        return list(input)


class PercentSplit(SplitStrategy):
    def shares(self, amount, count, input):
        if len(input) != count:
            raise ValueError("Give one percentage per participant")
        if sum(input) != 100:
            raise ValueError("Percentages must add up to 100")
        return spread(amount, input, 100)


class SharesSplit(SplitStrategy):
    """Split by weights, e.g. 2:1:1: each person pays their weight over the total weight."""

    def shares(self, amount, count, input):
        if len(input) != count:
            raise ValueError("Give one share weight per participant")
        if any(not is_whole(w) or w < 1 for w in input):
            raise ValueError("Share weights must be whole numbers of at least 1")
        return spread(amount, input, count)


# Pairwise debts: key (a, b) with a < b; a positive value means a owes b.
class BalanceSheet:
    def __init__(self):
        self.pair = {}

    @staticmethod
    def key(x, y):
        return (x, y) if x < y else (y, x)

    def add(self, debtor, creditor, amount):
        if debtor == creditor or amount == 0:
            return
        a, b = self.key(debtor, creditor)
        signed = amount if debtor == a else -amount
        self.pair[(a, b)] = self.pair.get((a, b), 0) + signed

    def owed(self, debtor, creditor):
        a, b = self.key(debtor, creditor)
        v = self.pair.get((a, b), 0)
        return max(0, v if debtor == a else -v)

    def lines(self):
        out = []
        for (a, b), v in sorted(self.pair.items(), key=lambda kv: f"{kv[0][0]}|{kv[0][1]}"):
            if v > 0:
                out.append(f"{a} owes {b} {v}")
            if v < 0:
                out.append(f"{b} owes {a} {-v}")
        return out

    def nets(self):
        net = {}
        for (a, b), v in self.pair.items():
            net[a] = net.get(a, 0) - v
            net[b] = net.get(b, 0) + v
        return net


# Fewer transfers: the biggest debtor repeatedly pays the biggest creditor.
class DebtSimplifier:
    def plan(self, nets):
        people = [[id, v] for id, v in nets.items() if v != 0]
        out = []
        while True:
            people.sort(key=lambda p: (p[1], p[0]))
            if len(people) == 0 or people[0][1] >= 0:
                break
            debtor = people[0]
            creditor = people[-1]
            amount = min(-debtor[1], creditor[1])
            out.append(f"{debtor[0]} pays {creditor[0]} {amount}")
            debtor[1] += amount
            creditor[1] -= amount
        return out


class ExpenseManager:
    def __init__(self):
        self.users = set()
        self.sheet = BalanceSheet()
        self.strategies = {"equal": EqualSplit(), "exact": ExactSplit(), "percent": PercentSplit(), "shares": SharesSplit()}

    def add_user(self, id):
        self.users.add(id)

    def expense(self, paid_by, amount, split, among, input):
        for u in [paid_by, *among]:
            self.known(u)
        if not is_whole(amount) or amount <= 0:
            raise ValueError("Amount must be a positive whole number")
        if len(among) == 0:
            raise ValueError("An expense needs at least one participant")
        shares = self.strategies[split].shares(amount, len(among), input)
        for i, u in enumerate(among):
            self.sheet.add(u, paid_by, shares[i] if i < len(shares) else 0)
        parts = ", ".join(f"{u} {shares[i] if i < len(shares) else 0}" for i, u in enumerate(among))
        return f"{paid_by} paid {amount}: {parts}"

    def settle(self, frm, to, amount):
        self.known(frm)
        self.known(to)
        owed = self.sheet.owed(frm, to)
        if amount > owed:
            return f"refused: {frm} owes {to} {owed}"
        self.sheet.add(to, frm, amount)
        return f"{frm} paid {to} {amount}"

    def balances(self):
        lines = self.sheet.lines()
        return "all settled" if len(lines) == 0 else "; ".join(lines)

    def simplify(self):
        plan = DebtSimplifier().plan(self.sheet.nets())
        return "nothing to pay" if len(plan) == 0 else "; ".join(plan)

    def known(self, u):
        if u not in self.users:
            raise ValueError(f"Unknown user {u}")


def simulate(script):
    m = ExpenseManager()
    out = []
    for o in script:
        op = o["op"]
        if op == "user":
            m.add_user(o["id"])
            out.append(f"user {o['id']}")
        elif op == "expense":
            out.append(m.expense(o["paidBy"], o["amount"], o["split"], o["among"], o.get("shares") or []))
        elif op == "settle":
            out.append(m.settle(o["from"], o["to"], o["amount"]))
        elif op == "balances":
            out.append(m.balances())
        elif op == "simplify":
            out.append(m.simplify())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
