# Planted bug: the monthly total counts every transfer ever made, so the limit never resets in a new month.
# Digital Wallet (lld-33): the reference design in Python.
from dataclasses import dataclass, field


class KycTier:
    """Limits that depend on how well the user is verified."""

    def __init__(self, name, max_balance, daily_out, monthly_out):
        self.name = name
        self.max_balance = max_balance
        self.daily_out = daily_out
        self.monthly_out = monthly_out

    def cap_exceeded(self, balance):
        return self.max_balance is not None and balance > self.max_balance

    def over_daily(self, total):
        return total > self.daily_out

    def over_monthly(self, total):
        return total > self.monthly_out


TIERS = {
    "basic": KycTier("basic", 10000, 5000, 12000),
    "full": KycTier("full", None, 50000, 200000),
}


class Account:
    def __init__(self, id, tier):
        self.id = id
        self.tier = tier

    def exceeds_cap(self, balance):
        """Would this balance break the tier's cap?"""
        return self.tier.cap_exceeded(balance)


@dataclass
class Transaction:
    id: str
    kind: str
    legs: list
    fingerprint: str
    day: object
    reversed: bool = False

    def amount_for(self, account):
        return sum(d for a, d in self.legs if a == account)


class Ledger:
    """Double-entry, append-only. Balances are derived from entries; nothing is edited in place."""

    def __init__(self):
        self.txns = []
        self.balances = {}

    def post(self, tx):
        if sum(d for _, d in tx.legs) != 0:
            raise ValueError(f"Unbalanced transaction {tx.id}")
        for a, d in tx.legs:
            self.balances[a] = self.balance(a) + d
        self.txns.append(tx)

    def balance(self, account):
        return self.balances.get(account, 0)

    def find(self, id):
        return next((x for x in self.txns if x.id == id), None)

    def entries(self, account):
        return [(x.id, x.amount_for(account)) for x in self.txns if any(a == account for a, _ in x.legs)]

    def sent_in_month(self, account, day):
        month = day // MONTH
        return sum(max(0, -x.amount_for(account)) for x in self.txns if x.kind == "transfer" and month >= 0)

    def sent_on(self, account, day):
        return sum(max(0, -x.amount_for(account)) for x in self.txns if x.kind == "transfer" and x.day == day)


BANK = "#bank"
MONTH = 30  # a month is days 0–29, 30–59, ...


def money(d):
    return f"+{d}" if d >= 0 else f"−{-d}"


def positive(amount):
    ok = isinstance(amount, (int, float)) and not isinstance(amount, bool) and float(amount).is_integer()
    if not ok or amount < 1:
        raise ValueError("Amount must be a positive whole number")


class WalletService:
    def __init__(self):
        self.accounts = {}
        self.ledger = Ledger()

    def open(self, user, tier):
        if user in self.accounts:
            raise ValueError(f"Duplicate wallet {user}")
        self.accounts[user] = Account(user, TIERS.get(tier))
        return f"{user}: wallet opened ({tier} KYC)"

    def set_kyc(self, user, tier):
        self.account(user).tier = TIERS.get(tier)
        return f"{user}: KYC {tier}"

    def top_up(self, id, user, amount):
        acc = self.account(user)
        positive(amount)
        fp = f"topup|{user}|{amount}"
        replay = self.replay(id, fp)
        if replay is not None:
            return replay
        after = self.ledger.balance(user) + amount
        if acc.exceeds_cap(after):
            return f"refused: {user}'s {acc.tier.name} wallet would exceed {acc.tier.max_balance} ({after})"
        self.ledger.post(Transaction(id, "topup", [(BANK, -amount), (user, amount)], fp, None))
        return f"{id}: {user} +{amount} from bank (balance {after})"

    def transfer(self, id, frm, to, amount, day):
        src = self.account(frm)
        dst = self.account(to)
        positive(amount)
        if frm == to:
            raise ValueError("Cannot transfer to the same wallet")
        fp = f"transfer|{frm}|{to}|{amount}"
        replay = self.replay(id, fp)
        if replay is not None:
            return replay
        have = self.ledger.balance(frm)
        if have < amount:
            return f"refused: {frm} has {have}, needs {amount}"
        today = self.ledger.sent_on(frm, day) + amount
        if src.tier.over_daily(today):
            return f"refused: {frm}'s daily limit {src.tier.daily_out} would be exceeded ({today})"
        month = self.ledger.sent_in_month(frm, day) + amount
        if src.tier.over_monthly(month):
            return f"refused: {frm}'s monthly limit {src.tier.monthly_out} would be exceeded ({month})"
        if dst.exceeds_cap(self.ledger.balance(to) + amount):
            return f"refused: {to}'s {dst.tier.name} wallet would exceed {dst.tier.max_balance} ({self.ledger.balance(to) + amount})"
        self.ledger.post(Transaction(id, "transfer", [(frm, -amount), (to, amount)], fp, day))
        return f"{id}: {frm} → {to} {amount} ({frm} {self.ledger.balance(frm)}, {to} {self.ledger.balance(to)})"

    def withdraw(self, id, user, amount):
        self.account(user)
        positive(amount)
        fp = f"withdraw|{user}|{amount}"
        replay = self.replay(id, fp)
        if replay is not None:
            return replay
        have = self.ledger.balance(user)
        if have < amount:
            return f"refused: {user} has {have}, needs {amount}"
        self.ledger.post(Transaction(id, "withdraw", [(user, -amount), (BANK, amount)], fp, None))
        return f"{id}: {user} −{amount} to bank (balance {self.ledger.balance(user)})"

    def reverse(self, id):
        tx = self.ledger.find(id)
        if tx is None:
            raise ValueError(f"Unknown transaction {id}")
        if tx.kind != "transfer":
            return "refused: only transfers can be reversed"
        if tx.reversed:
            return f"refused: {id} is already reversed"
        frm, out = tx.legs[0]
        to = tx.legs[1][0]
        amount = -out
        have = self.ledger.balance(to)
        if have < amount:
            return f"refused: {to} has only {have} of {amount} to reverse"
        # A reversal is a new, opposite transaction; the original stays in the history.
        self.ledger.post(Transaction(f"{id}-rev", "reversal", [(to, -amount), (frm, amount)], f"reversal|{id}", None))
        tx.reversed = True
        return f"{id} reversed: {to} → {frm} {amount} ({frm} {self.ledger.balance(frm)}, {to} {self.ledger.balance(to)})"

    def statement(self, user):
        self.account(user)
        lines = [f"{money(d)} {id}" for id, d in self.ledger.entries(user)]
        body = "no activity" if not lines else ", ".join(lines)
        return f"{user}: {body}; balance {self.ledger.balance(user)}"

    def replay(self, id, fingerprint):
        """Same id and same request: report it was applied. Same id, different request: refuse."""
        earlier = self.ledger.find(id)
        if earlier is None:
            return None
        if earlier.fingerprint == fingerprint:
            return f"{id}: already applied"
        return f"refused: {id} was used for a different request"

    def account(self, user):
        a = self.accounts.get(user)
        if a is None:
            raise ValueError(f"Unknown wallet {user}")
        return a


def simulate(script):
    svc = WalletService()
    out = []
    for o in script:
        op = o["op"]
        if op == "open":
            out.append(svc.open(o["user"], o["kyc"]))
        elif op == "kyc":
            out.append(svc.set_kyc(o["user"], o["level"]))
        elif op == "topup":
            out.append(svc.top_up(o["id"], o["user"], o["amount"]))
        elif op == "transfer":
            out.append(svc.transfer(o["id"], o["from"], o["to"], o["amount"], o.get("day")))
        elif op == "withdraw":
            out.append(svc.withdraw(o["id"], o["user"], o["amount"]))
        elif op == "reverse":
            out.append(svc.reverse(o["id"]))
        elif op == "statement":
            out.append(svc.statement(o["user"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
