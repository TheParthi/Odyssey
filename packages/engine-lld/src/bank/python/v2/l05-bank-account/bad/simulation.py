# Planted bug: every account is given the premium 1000 overdraft, not only premium ones.
# Bank Account (lld-05): the reference design in Python.
# Money moves only as balanced ledger transactions; balances are sums of entries.
from dataclasses import dataclass

# The bank's own side of cash moving in and out. It may go negative; customer accounts may not.
CASH = "__cash__"


@dataclass
class Entry:
    account: str
    amount: int


class Transaction:
    def __init__(self, id, label, legs):
        self.reversed = False
        self.id = id
        self.label = label
        self.legs = legs


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


class Ledger:
    def __init__(self):
        self.txs = {}
        self.next = 1

    def balance(self, account):
        return sum(e.amount for tx in self.txs.values() for e in tx.legs if e.account == account)

    # Posts a balanced transaction, or refuses it if any customer account would go below zero.
    def post(self, label, legs, minimum):
        if sum(e.amount for e in legs) != 0:
            raise ValueError("Transaction legs must sum to zero")
        for e in legs:
            after = self.balance(e.account) + e.amount
            if e.account != CASH and after < minimum(e.account):
                return f"refused: {e.account} has {self.balance(e.account)}, needs {-e.amount}"
        tx = Transaction(f"tx{self.next}", label, legs)
        self.next += 1
        self.txs[tx.id] = tx
        return tx

    def find(self, id):
        tx = self.txs.get(id)
        if tx is None:
            raise ValueError(f"Unknown transaction {id}")
        return tx

    def total(self):
        return sum(e.amount for tx in self.txs.values() for e in tx.legs)


@dataclass
class Account:
    id: str
    overdraft: int = 0


class Bank:
    def __init__(self):
        self.accounts = {}
        self.ledger = Ledger()

    def open(self, id, premium=False):
        if id in self.accounts:
            raise ValueError(f"Account {id} already exists")
        self.accounts[id] = Account(id, 1000)
        return f"opened {id} (premium, overdraft 1000)" if premium else f"opened {id}"

    def deposit(self, id, amount):
        return self.move(f"deposit {amount} to {id}", CASH, self.known(id), amount)

    def withdraw(self, id, amount):
        return self.move(f"withdraw {amount} from {id}", self.known(id), CASH, amount)

    def transfer(self, frm, to, amount):
        return self.move(f"transfer {amount} {frm}→{to}", self.known(frm), self.known(to), amount)

    def reverse(self, tx_id):
        original = self.ledger.find(tx_id)
        if original.reversed:
            return f"refused: {tx_id} already reversed"
        result = self.ledger.post(f"reversal of {tx_id}", [Entry(e.account, -e.amount) for e in original.legs], self.minimum)
        if isinstance(result, str):
            return result
        original.reversed = True
        return f"{result.id}: {result.label}"

    def balance(self, id):
        return f"{id} balance {self.ledger.balance(self.known(id))}"

    def audit(self):
        return "ledger balanced" if self.ledger.total() == 0 else "LEDGER OUT OF BALANCE"

    def move(self, label, frm, to, amount):
        if not is_whole(amount) or amount <= 0:
            raise ValueError("Amount must be a positive whole number")
        result = self.ledger.post(label, [Entry(frm, -amount), Entry(to, amount)], self.minimum)
        return result if isinstance(result, str) else f"{result.id}: {result.label}"

    def minimum(self, id):
        return -self.accounts[id].overdraft

    def known(self, id):
        if id not in self.accounts:
            raise ValueError(f"Unknown account {id}")
        return id


def simulate(script):
    bank = Bank()
    out = []
    for o in script:
        op = o["op"]
        if op == "open":
            out.append(bank.open(o["id"], o.get("premium") is True))
        elif op == "deposit":
            out.append(bank.deposit(o["id"], o["amount"]))
        elif op == "withdraw":
            out.append(bank.withdraw(o["id"], o["amount"]))
        elif op == "transfer":
            out.append(bank.transfer(o["from"], o["to"], o["amount"]))
        elif op == "reverse":
            out.append(bank.reverse(o["tx"]))
        elif op == "balance":
            out.append(bank.balance(o["id"]))
        elif op == "audit":
            out.append(bank.audit())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
