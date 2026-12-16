# Planted bug: the blocklist check is placed after the cap check, so a flagged customer's oversized payment is refused for the wrong reason.
# Payment Processing (lld-21): the reference design in Python.
# Gateways are pluggable, risk checks form a chain, and an idempotency key never charges twice.
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


class Payment:
    def __init__(self, id_, customer, amount, method, failure):
        self.id = id_
        self.customer = customer
        self.amount = amount
        self.method = method
        self.failure = failure
        self.refunded = 0
        self.status = "captured" if failure is None else "failed"

    def refundable(self):
        return 0 if self.status == "failed" else self.amount - self.refunded

    def describe(self):
        if self.failure is None:
            return f"captured {self.amount} via {self.method}"
        return f"failed ({self.failure})"


class Gateway(ABC):
    @abstractmethod
    def charge(self, customer, amount): ...

    @abstractmethod
    def refund(self, customer, amount): ...


class CardGateway(Gateway):
    def charge(self, customer, amount):
        return "card declined: over limit 50000" if amount > 50000 else None

    def refund(self, customer, amount):
        pass  # The card network credits the card; nothing to track here.


class UpiGateway(Gateway):
    def charge(self, customer, amount):
        return None

    def refund(self, customer, amount):
        pass  # Credited to the payer's bank account by the network.


class WalletGateway(Gateway):
    def __init__(self):
        self.balances = {}

    def top_up(self, customer, amount):
        nxt = self.balances.get(customer, 0) + amount
        self.balances[customer] = nxt
        return nxt

    def charge(self, customer, amount):
        balance = self.balances.get(customer, 0)
        if balance < amount:
            return f"wallet declined: balance {balance} < {amount}"
        self.balances[customer] = balance - amount
        return None

    def refund(self, customer, amount):
        self.top_up(customer, amount)


class GatewayRegistry:
    def __init__(self):
        self.wallet = WalletGateway()
        self.by_method = {"card": CardGateway(), "upi": UpiGateway(), "wallet": self.wallet}
        self.down = set()

    def get(self, method):
        gateway = self.by_method.get(method)
        if gateway is None:
            raise ValueError(f"Unknown method {method}")
        return gateway

    def set_down(self, method, down):
        self.get(method)
        if down:
            self.down.add(method)
        else:
            self.down.discard(method)

    def is_down(self, method):
        return method in self.down


@dataclass
class PaymentRequest:
    customer: str
    amount: int


class PaymentCheck(ABC):
    """Chain of Responsibility: each check may refuse; otherwise it passes the request on."""

    def __init__(self):
        self.next = None

    def then(self, nxt):
        self.next = nxt
        return nxt

    @abstractmethod
    def reason(self, req): ...

    def check(self, req):
        r = self.reason(req)
        if r is not None:
            return r
        return self.next.check(req) if self.next is not None else None


class CapCheck(PaymentCheck):
    def reason(self, req):
        return f"{req.amount} exceeds the 100000 single-payment cap" if req.amount > 100000 else None


class BlocklistCheck(PaymentCheck):
    """Refuses payments from flagged customers."""

    def __init__(self):
        super().__init__()
        self.flagged = set()

    def flag(self, customer):
        self.flagged.add(customer)

    def reason(self, req):
        return f"{req.customer} is blocked" if req.customer in self.flagged else None


class VelocityCheck(PaymentCheck):
    def __init__(self, attempts):
        super().__init__()
        self.attempts = attempts

    def reason(self, req):
        return f"{req.customer} reached 3 payment attempts" if self.attempts(req.customer) >= 3 else None


@dataclass
class KeyRecord:
    fingerprint: str
    payment: Payment


class PaymentProcessor:
    def __init__(self, gateways):
        self.gateways = gateways
        self.payments = []
        self.keys = {}
        self.blocklist = BlocklistCheck()
        self.checks: PaymentCheck = CapCheck()
        self.checks.then(self.blocklist).then(VelocityCheck(lambda c: sum(1 for p in self.payments if p.customer == c)))

    def flag(self, customer):
        if not isinstance(customer, str) or customer == "":
            raise ValueError("Name the customer to flag")
        self.blocklist.flag(customer)
        return f"{customer} flagged"

    def pay(self, key, customer, amount, method):
        if not is_int(amount) or amount < 1:
            raise ValueError("Amount must be a positive whole number")
        amount = int(amount)
        gateway = self.gateways.get(method)
        fingerprint = f"{customer}|{amount}|{method}"
        earlier = self.keys.get(key)
        if earlier is not None:
            if earlier.fingerprint != fingerprint:
                return f"refused: key {key} was used for a different payment"
            return f"{earlier.payment.id}: replay — {earlier.payment.describe()}"
        refusal = self.checks.check(PaymentRequest(customer, amount))
        if refusal is not None:
            return f"refused: {refusal}"
        failure = f"{method} unavailable" if self.gateways.is_down(method) else gateway.charge(customer, amount)
        payment = Payment(f"P{len(self.payments) + 1}", customer, amount, method, failure)
        self.payments.append(payment)
        self.keys[key] = KeyRecord(fingerprint, payment)
        return f"{payment.id}: {payment.describe()}"

    def refund(self, id_, amount):
        if not is_int(amount) or amount < 1:
            raise ValueError("Amount must be a positive whole number")
        amount = int(amount)
        p = self.find(id_)
        if p.status == "failed":
            return f"refused: {id_} was not captured"
        if amount > p.refundable():
            return f"refused: {id_} has only {p.refundable()} refundable"
        self.gateways.get(p.method).refund(p.customer, amount)
        p.refunded += amount
        left = p.refundable()
        p.status = "refunded" if left == 0 else "partially refunded"
        return f"{id_}: refunded {amount} ({'fully refunded' if left == 0 else f'{left} left'})"

    def status(self, id_):
        p = self.find(id_)
        if p.failure is not None:
            return f"{id_}: failed — {p.failure}"
        return f"{id_}: {p.status} — captured {p.amount}, refunded {p.refunded}"

    def find(self, id_):
        p = next((x for x in self.payments if x.id == id_), None)
        if p is None:
            raise ValueError(f"Unknown payment {id_}")
        return p


def simulate(script):
    gateways = GatewayRegistry()
    processor = PaymentProcessor(gateways)
    out = []
    for o in script:
        op = o.get("op")
        if op == "wallet":
            amount = o.get("amount")
            if not is_int(amount) or amount < 0:
                raise ValueError("Top-up must be a whole number of at least 0")
            out.append(f"{o.get('customer')} wallet {gateways.wallet.top_up(o.get('customer'), int(amount))}")
        elif op == "outage":
            gateways.set_down(o.get("method"), o.get("down"))
            out.append(f"{o.get('method')} {'down' if o.get('down') else 'up'}")
        elif op == "flag":
            out.append(processor.flag(o.get("customer")))
        elif op == "pay":
            out.append(processor.pay(o.get("key"), o.get("customer"), o.get("amount"), o.get("method")))
        elif op == "refund":
            out.append(processor.refund(o.get("payment"), o.get("amount")))
        elif op == "status":
            out.append(processor.status(o.get("payment")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
