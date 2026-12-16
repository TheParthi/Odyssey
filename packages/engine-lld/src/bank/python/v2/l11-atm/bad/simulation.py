# Planted bug: the daily counter is never added to, so a card can withdraw past the limit in several smaller amounts.
# ATM (lld-11): the reference design in Python.
# The ATM's behaviour depends on its state: idle, card inserted, authenticated.
from abc import ABC, abstractmethod

DENOMINATIONS = [2000, 500, 100]
MAX_PIN_TRIES = 3


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


DAILY_LIMIT = 20000


class Account:
    def __init__(self, card, pin, balance):
        self.card = card
        self.pin = pin
        self.balance = balance
        self.blocked = False
        self.withdrawn_today = 0


class BankService:
    def __init__(self):
        self.accounts = {}

    def new_day(self):
        for a in self.accounts.values():
            a.withdrawn_today = 0

    def open(self, a):
        if a.card in self.accounts:
            raise ValueError(f"Card {a.card} already exists")
        self.accounts[a.card] = a

    def find(self, card):
        return self.accounts.get(card)


class CashDispenser:
    def __init__(self):
        self.count = {d: 0 for d in DENOMINATIONS}

    def load(self, notes):
        for d in DENOMINATIONS:
            n = notes.get(str(d))
            if n is None:
                n = 0
            if not is_whole(n) or n < 0:
                raise ValueError("Note counts must be whole numbers, not negative")
            self.count[d] = self.count.get(d, 0) + int(n)

    def plan(self, amount):
        take = {}
        left = amount
        for d in DENOMINATIONS:
            n = min(left // d, self.count.get(d, 0))
            if n > 0:
                take[d] = n
            left -= n * d
        return take if left == 0 else None

    def dispense(self, plan):
        for d, n in plan.items():
            self.count[d] = self.count.get(d, 0) - n
        return " ".join(f"{n}×{d}" for d, n in plan.items())


class AtmState(ABC):
    @abstractmethod
    def insert(self, atm, card): ...

    @abstractmethod
    def pin(self, atm, pin): ...

    @abstractmethod
    def withdraw(self, atm, amount): ...

    @abstractmethod
    def balance(self, atm): ...

    @abstractmethod
    def eject(self, atm): ...


class IdleState(AtmState):
    def insert(self, atm, card):
        account = atm.bank.find(card)
        if account is None:
            return "refused: card not recognised"
        if account.blocked:
            return "refused: card blocked"
        atm.account = account
        atm.tries = 0
        atm.state = CARD_IN
        return f"card {card} inserted"

    def pin(self, atm, pin):
        return "refused: insert card first"

    def withdraw(self, atm, amount):
        return "refused: insert card first"

    def balance(self, atm):
        return "refused: insert card first"

    def eject(self, atm):
        return "no card"


class CardInsertedState(AtmState):
    def insert(self, atm, card):
        return "refused: card already inserted"

    def pin(self, atm, pin):
        account = atm.current()
        if pin == account.pin:
            atm.state = AUTHENTICATED
            return "PIN accepted"
        atm.tries += 1
        if atm.tries < MAX_PIN_TRIES:
            return f"wrong PIN ({MAX_PIN_TRIES - atm.tries} left)"
        account.blocked = True
        atm.reset()
        return "card retained"

    def withdraw(self, atm, amount):
        return "refused: enter PIN first"

    def balance(self, atm):
        return "refused: enter PIN first"

    def eject(self, atm):
        atm.reset()
        return "card ejected"


class AuthenticatedState(AtmState):
    def insert(self, atm, card):
        return "refused: card already inserted"

    def pin(self, atm, pin):
        return "PIN already accepted"

    def withdraw(self, atm, amount):
        if amount % 100 != 0:
            return "refused: amount must be a multiple of 100"
        account = atm.current()
        if amount > account.balance:
            return "refused: insufficient funds"
        if account.withdrawn_today + amount > DAILY_LIMIT:
            return f"refused: daily limit, {DAILY_LIMIT - account.withdrawn_today} left today"
        # Plan the notes before touching the balance, so a failure leaves the account unchanged.
        plan = atm.cash.plan(amount)
        if plan is None:
            return f"refused: cannot dispense {amount}"
        account.balance -= amount
        return f"dispensed {atm.cash.dispense(plan)}"

    def balance(self, atm):
        return f"balance {atm.current().balance}"

    def eject(self, atm):
        atm.reset()
        return "card ejected"


IDLE = IdleState()
CARD_IN = CardInsertedState()
AUTHENTICATED = AuthenticatedState()


class Atm:
    def __init__(self, bank, cash):
        self.bank = bank
        self.cash = cash
        self.state = IDLE
        self.account = None
        self.tries = 0

    def current(self):
        if self.account is None:
            raise ValueError("No card in the machine")
        return self.account

    def reset(self):
        self.account = None
        self.tries = 0
        self.state = IDLE


def simulate(script):
    bank = BankService()
    atm = Atm(bank, CashDispenser())
    out = []
    for o in script:
        op = o["op"]
        if op == "day":
            bank.new_day()
            out.append("new day")
        elif op == "load":
            atm.cash.load(o["notes"])
            out.append("cash loaded")
        elif op == "account":
            bank.open(Account(o["card"], o["pin"], o["balance"]))
            out.append(f"account {o['card']}")
        elif op == "insert":
            out.append(atm.state.insert(atm, o["card"]))
        elif op == "pin":
            out.append(atm.state.pin(atm, o["pin"]))
        elif op == "withdraw":
            if not is_whole(o["amount"]) or o["amount"] <= 0:
                raise ValueError("Amount must be a positive whole number")
            out.append(atm.state.withdraw(atm, int(o["amount"])))
        elif op == "balance":
            out.append(atm.state.balance(atm))
        elif op == "eject":
            out.append(atm.state.eject(atm))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
