# Planted bug: the demand check looks only at tickets issued before the hold, so a multi-ticket hold that crosses 80% pays the old price for all of it.
# Event Booking System (lld-34): the reference design in Python.
import math
from abc import ABC, abstractmethod
from types import SimpleNamespace

HOLD_MINUTES = 10

PER_CUSTOMER = 4


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


def js_round(x):
    return math.floor(x + 0.5)


class Hold:
    def __init__(self, id, customer, event, type, qty):
        self.state = "held"
        self.amount = 0
        self.until = 0
        self.id = id
        self.customer = customer
        self.event = event
        self.type = type
        self.qty = qty

    def counts(self):
        return self.state in ("held", "paid", "waitlisted")


class TicketType:
    def __init__(self, spec):
        # Tickets held or paid. Held tickets count, so two buyers can never pay for the same seat.
        self.issued = 0
        self.waitlist = []
        self.spec = spec

    def available(self):
        return self.spec["capacity"] - self.issued


class PricingPolicy(ABC):
    @abstractmethod
    def price(self, type, qty): ...


class EarlyBirdPricing(PricingPolicy):
    def price(self, type, qty):
        total = 0
        for i in range(qty):
            total += type.spec["earlyPrice"] if type.issued + i < type.spec["early"] else type.spec["price"]
        return total


class DemandPricing(PricingPolicy):
    """Once 80% of a type is issued, each further ticket costs 10% more (rounded) than the inner pricing says."""

    def __init__(self, inner: PricingPolicy):
        self.inner = inner

    def price(self, type, qty):
        total = 0
        for i in range(qty):
            base = self.inner.price(SimpleNamespace(issued=type.issued + i, spec=type.spec), 1)
            total += math.floor(base * 1.1 + 0.5) if type.issued * 5 >= type.spec["capacity"] * 4 else base
        return total


class RefundPolicy(ABC):
    @abstractmethod
    def refund(self, amount): ...


class PercentFee(RefundPolicy):
    def __init__(self, percent):
        self.percent = percent

    def refund(self, amount):
        return math.floor(amount * (100 - self.percent) / 100)


class EventListing:
    def __init__(self, id, specs):
        self.cancelled = False
        self.types = {}
        self.id = id
        for s in specs:
            for n in (s.get("capacity"), s.get("early"), s.get("earlyPrice"), s.get("price")):
                if not is_int(n) or n < 0:
                    raise ValueError("Capacities and prices must be whole numbers")
            if s["early"] > s["capacity"]:
                raise ValueError("Early-bird tickets cannot exceed capacity")
            self.types[s["name"]] = TicketType(s)

    def type(self, name):
        ty = self.types.get(name)
        if ty is None:
            raise ValueError(f"Unknown ticket type {name} for {self.id}")
        return ty


class BookingService:
    def __init__(self, pricing, refunds):
        self.events = {}
        self.holds = []
        self.clock = 0
        self.pricing: PricingPolicy = pricing
        self.refunds = refunds

    def add_event(self, e):
        if e.id in self.events:
            raise ValueError(f"Duplicate event {e.id}")
        self.events[e.id] = e
        parts = []
        for t in e.types.values():
            s = t.spec
            detail = f"first {s['early']} at {s['earlyPrice']}, then {s['price']}" if s["early"] > 0 else str(s["price"])
            parts.append(f"{s['name']} {s['capacity']} ({detail})")
        return f"{e.id}: {', '.join(parts)}"

    def hold(self, id, customer, event_id, type_name, qty, at):
        self.advance(at)
        if any(h.id == id for h in self.holds):
            raise ValueError(f"Duplicate hold {id}")
        if not is_int(qty) or qty < 1:
            raise ValueError("Quantity must be a positive whole number")
        e = self.event(event_id)
        ty = e.type(type_name)
        if e.cancelled:
            return f"refused: {event_id} is cancelled"
        has = sum(h.qty for h in self.holds if h.customer == customer and h.type is ty and h.counts())
        if has + qty > PER_CUSTOMER:
            return f"refused: {customer} may have at most {PER_CUSTOMER} {type_name} tickets for {event_id} (has {has})"
        h = Hold(id, customer, e, ty, qty)
        self.holds.append(h)
        # Strict FIFO: if anyone is already waiting, newcomers queue behind them even when a few tickets are free.
        if len(ty.waitlist) > 0 or ty.available() < qty:
            h.state = "waitlisted"
            ty.waitlist.append(h)
            return f"{id}: {customer} waitlisted for {qty} {type_name} (position {len(ty.waitlist)})"
        self.grant(h, at)
        return f"{id}: {customer} holds {qty} {type_name} for {h.amount} until {h.until}"

    def pay(self, id, at):
        self.advance(at)
        h = self.find(id)
        if h.state != "held":
            return f"refused: {id} is {h.state}"
        if at >= h.until:
            return f"refused: {id} expired at {h.until}"
        h.state = "paid"
        return f"{id} paid {h.amount}"

    def refund(self, id, at):
        self.advance(at)
        h = self.find(id)
        if h.state != "paid":
            return f"refused: {id} is not paid"
        h.state = "refunded"
        h.type.issued -= h.qty
        back = self.refunds.refund(h.amount)
        fee = 0 if h.amount - back == 0 else js_round((h.amount - back) * 100 / h.amount)
        return " | ".join([f"{id} refunded {back} ({fee}% fee)", *self.promote(h.type, at)])

    def tick(self, at):
        self.advance(at)
        out = []
        for h in [x for x in self.holds if x.state == "held" and x.until <= at]:
            h.state = "expired"
            h.type.issued -= h.qty
            out.append(f"{h.id} expired: {h.qty} {h.type.spec['name']} released")
            out.extend(self.promote(h.type, at))
        return "nothing expired" if not out else " | ".join(out)

    def cancel_event(self, event_id, at):
        self.advance(at)
        e = self.event(event_id)
        if e.cancelled:
            return f"refused: {event_id} is already cancelled"
        e.cancelled = True
        count = 0
        total = 0
        for h in [x for x in self.holds if x.event is e]:
            if h.state == "paid":
                count += 1
                total += h.amount
                h.state = "refunded"
            elif h.state in ("held", "waitlisted"):
                h.state = "cancelled"
        # The organiser cancelled, so buyers get everything back: no fee.
        return f"{event_id} cancelled: {count} booking{'' if count == 1 else 's'} refunded in full ({total})"

    def promote(self, ty, at):
        """Released tickets go to the head of the waitlist, in order, while the head's request fits."""
        out = []
        while ty.waitlist and ty.waitlist[0].qty <= ty.available():
            head = ty.waitlist.pop(0)
            self.grant(head, at)
            out.append(f"{head.id}: {head.customer} now holds {head.qty} {ty.spec['name']} for {head.amount} until {head.until}")
        return out

    def grant(self, h, at):
        h.amount = self.pricing.price(h.type, h.qty)
        h.type.issued += h.qty
        h.state = "held"
        h.until = at + HOLD_MINUTES

    def advance(self, at):
        if not is_int(at) or at < self.clock:
            raise ValueError("Time must not go backwards")
        self.clock = at

    def event(self, id):
        e = self.events.get(id)
        if e is None:
            raise ValueError(f"Unknown event {id}")
        return e

    def find(self, id):
        h = next((x for x in self.holds if x.id == id), None)
        if h is None:
            raise ValueError(f"Unknown hold {id}")
        return h


def simulate(script):
    svc = BookingService(DemandPricing(EarlyBirdPricing()), PercentFee(10))
    out = []
    for o in script:
        op = o["op"]
        if op == "event":
            out.append(svc.add_event(EventListing(o["id"], o["types"])))
        elif op == "hold":
            out.append(svc.hold(o["hold"], o["customer"], o["event"], o["type"], o.get("qty"), o.get("at")))
        elif op == "pay":
            out.append(svc.pay(o["hold"], o.get("at")))
        elif op == "refund":
            out.append(svc.refund(o["hold"], o.get("at")))
        elif op == "tick":
            out.append(svc.tick(o.get("at")))
        elif op == "cancelEvent":
            out.append(svc.cancel_event(o["event"], o.get("at")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
