# Planted bug: a trial upgrade is stored as a pending plan change instead of switching now, so the trial-end invoice reads as a later plan move.
# Subscription and Billing System (lld-31): the reference design in Python.
import math
from abc import ABC, abstractmethod
from dataclasses import dataclass

PERIOD = 30
MISSING = object()  # a field the script left out (JavaScript's undefined)


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def js_round(x):
    """JavaScript Math.round: halves go up."""
    return math.floor(x + 0.5)


def js_str(v):
    if v is MISSING:
        return "undefined"
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)


@dataclass
class Plan:
    id: str
    price: int

    def costs_more_than(self, other):
        return self.price > other.price


@dataclass
class Coupon:
    code: str
    percent: int
    cycles: int

    def apply(self, amount):
        return js_round(amount * (100 - self.percent) / 100)


class Subscription:
    def __init__(self, id_, customer, plan, start, trial_days, coupon):
        self.pending_plan = None
        self.cancel_at_end = False
        self.failures = 0
        self.next_retry = 0
        self.due = 0
        self.id = id_
        self.customer = customer
        self.plan = plan
        self.coupon = coupon
        trial = isinstance(trial_days, (int, float)) and not isinstance(trial_days, bool) and trial_days > 0
        self.status = "trialing" if trial else "active"
        # The next renewal day. While past due it stays on the missed renewal so the cycle does not drift.
        self.period_end = start + (trial_days if trial else PERIOD)
        self.coupon_left = coupon.cycles if coupon is not None else 0


    def can_upgrade(self):
        """Plans can change while active and, since v2, during a trial."""
        return self.status == "active" or self.status == "trialing"
    def price(self):
        """What the next period costs, with the coupon if it still has cycles left."""
        if self.coupon is not None and self.coupon_left > 0:
            return self.coupon.apply(self.plan.price)
        return self.plan.price

    def coupon_note(self):
        if self.coupon is not None and self.coupon_left > 0:
            return f" ({self.coupon.code} {js_str(self.coupon.percent)}%)"
        return ""


class PaymentMethods(ABC):
    @abstractmethod
    def charge(self, customer, amount): ...


class CardsOnFile(PaymentMethods):
    def __init__(self):
        self.working = {}

    def set(self, customer, works):
        self.working[customer] = works

    def charge(self, customer, amount):
        """A simulated card either works or declines, whatever the amount."""
        w = self.working.get(customer)
        return True if w is None else w


@dataclass
class Proration:
    charge: int
    credit: int


class ProrationPolicy(ABC):
    @abstractmethod
    def prorate(self, old_price, new_price, days_left): ...


class DailyProration(ProrationPolicy):
    def prorate(self, old_price, new_price, days_left):
        return Proration(js_round(new_price * days_left / PERIOD), js_round(old_price * days_left / PERIOD))


class DunningPolicy(ABC):
    @abstractmethod
    def next_retry_day(self, day): ...

    @abstractmethod
    def exhausted(self, failures): ...


class FixedRetries(DunningPolicy):
    def __init__(self, every, max_):
        self.every = every
        self.max = max_

    def next_retry_day(self, day):
        return day + self.every

    def exhausted(self, failures):
        return failures >= self.max


@dataclass
class Event:
    sub: Subscription
    day: int


class BillingService:
    def __init__(self, cards, proration, dunning):
        self.plans = {}
        self.coupons = {}
        self.subs = []
        self.clock = 0
        self.cards = cards
        self.proration = proration
        self.dunning = dunning

    def add_plan(self, p):
        if not is_int(p.price) or p.price < 1:
            raise ValueError("Price must be a positive whole number")
        self.plans[p.id] = p
        return f"plan {p.id}: {js_str(p.price)} per {PERIOD} days"

    def add_coupon(self, c):
        if not is_int(c.percent) or c.percent < 1 or c.percent > 100:
            raise ValueError("Percent must be 1 to 100")
        self.coupons[c.code] = c
        return f"coupon {c.code}: {js_str(c.percent)}% off for {js_str(c.cycles)} cycles"

    def subscribe(self, id_, customer, plan_id, day, trial_days, code):
        self.at(day)
        if any(s.id == id_ for s in self.subs):
            raise ValueError(f"Duplicate subscription {id_}")
        if code is MISSING:
            coupon = None
        else:
            coupon = self.coupons.get(code) if isinstance(code, str) else None
            if coupon is None:
                raise ValueError(f"Unknown coupon {js_str(code)}")
        s = Subscription(id_, customer, self.plan(plan_id), day, trial_days, coupon)
        if s.status == "trialing":
            self.subs.append(s)
            return f"{id_}: {customer} on {plan_id}, trial until day {js_str(s.period_end)}"
        amount = s.price()
        note = s.coupon_note()
        if not self.cards.charge(customer, amount):
            return f"refused: first payment of {js_str(amount)} declined"
        s.coupon_left = max(0, s.coupon_left - 1)
        self.subs.append(s)
        return f"{id_}: {customer} on {plan_id}, invoice {js_str(amount)} paid{note}, renews day {js_str(s.period_end)}"

    def upgrade(self, id_, plan_id, day):
        self.at(day)
        s = self.sub(id_)
        nxt = self.plan(plan_id)
        if not s.can_upgrade():
            return f"refused: {id_} is {s.status}"
        if not nxt.costs_more_than(s.plan):
            return f"refused: {plan_id} is not an upgrade from {s.plan.id}; use downgrade"
        if s.status == "trialing":
            # Nothing has been paid yet, so there is nothing to prorate.
            was = s.plan.id
            s.pending_plan = nxt
            return f"{id_}: {was} → {plan_id} on day {js_str(day)}, no charge during trial"
        p = self.proration.prorate(s.plan.price, nxt.price, s.period_end - day)
        net = p.charge - p.credit
        if not self.cards.charge(s.customer, net):
            return f"refused: prorated charge of {js_str(net)} declined"
        from_ = s.plan.id
        s.plan = nxt
        return (f"{id_}: {from_} → {plan_id} on day {js_str(day)}, prorated charge {js_str(net)} "
                f"({js_str(p.charge)} − {js_str(p.credit)} credit)")

    def downgrade(self, id_, plan_id, day):
        self.at(day)
        s = self.sub(id_)
        nxt = self.plan(plan_id)
        if s.status != "active":
            return f"refused: {id_} is {s.status}"
        if not s.plan.costs_more_than(nxt):
            return f"refused: {plan_id} is not a downgrade from {s.plan.id}"
        # Downgrades wait for the renewal: the customer already paid for this period.
        s.pending_plan = nxt
        return f"{id_}: moves to {plan_id} on day {js_str(s.period_end)}"

    def cancel(self, id_, day):
        self.at(day)
        s = self.sub(id_)
        if not s.can_upgrade():
            return f"refused: {id_} is {s.status}"
        s.cancel_at_end = True
        return f"{id_} cancels at day {js_str(s.period_end)}"

    def reactivate(self, id_, day):
        self.at(day)
        s = self.sub(id_)
        if s.status != "suspended":
            return f"refused: {id_} is {s.status}"
        if not self.cards.charge(s.customer, s.due):
            return f"refused: payment of {js_str(s.due)} declined"
        s.status = "active"
        s.period_end = day + PERIOD
        return f"{id_} reactivated on day {js_str(day)}: paid {js_str(s.due)}, renews day {js_str(s.period_end)}"

    def advance(self, day):
        self.at(day, True)
        out = []
        e = self.next_event(day)
        while e is not None:
            out.append(f"day {js_str(e.day)}: {self.process(e.sub, e.day)}")
            e = self.next_event(day)
        return "nothing due" if not out else " | ".join(out)

    def next_event(self, limit):
        best = None
        for s in self.subs:
            if s.status == "past_due":
                d = s.next_retry
            elif s.status in ("active", "trialing"):
                d = s.period_end
            else:
                d = None
            if d is not None and d <= limit and (best is None or d < best.day):
                best = Event(s, d)
        return best

    def process(self, s, day):
        if s.status == "past_due":
            s.failures += 1
            if self.cards.charge(s.customer, s.due):
                s.status = "active"
                s.period_end += PERIOD
                return f"{s.id} retry {s.failures} paid; renews day {js_str(s.period_end)}"
            if self.dunning.exhausted(s.failures):
                s.status = "suspended"
                return f"{s.id} retry {s.failures} failed; suspended"
            s.next_retry = self.dunning.next_retry_day(day)
            return f"{s.id} retry {s.failures} failed; retry day {js_str(s.next_retry)}"
        if s.cancel_at_end:
            s.status = "cancelled"
            return f"{s.id} cancelled"
        head = ""
        if s.pending_plan is not None:
            s.plan = s.pending_plan
            s.pending_plan = None
            head = f"now {s.plan.id}; "
        what = "trial ended; invoice" if s.status == "trialing" else "renewal"
        amount = s.price()
        note = s.coupon_note()
        if self.cards.charge(s.customer, amount):
            s.status = "active"
            s.coupon_left = max(0, s.coupon_left - 1)
            s.period_end += PERIOD
            return f"{s.id} {head}{what} {js_str(amount)} paid{note}"
        s.status = "past_due"
        s.failures = 0
        s.due = amount
        s.next_retry = self.dunning.next_retry_day(day)
        return f"{s.id} {head}{what} {js_str(amount)} failed; retry day {js_str(s.next_retry)}"

    def at(self, day, advancing=False):
        """Every dated operation moves the clock forward; renewals due before it must have been processed."""
        if not is_int(day) or day < self.clock:
            raise ValueError("Days must not go backwards")
        if not advancing and self.next_event(day - 1) is not None:
            raise ValueError(f"Advance first: billing events are due before day {js_str(day)}")
        self.clock = day

    def plan(self, id_):
        p = self.plans.get(id_)
        if p is None:
            raise ValueError(f"Unknown plan {id_}")
        return p

    def sub(self, id_):
        s = next((x for x in self.subs if x.id == id_), None)
        if s is None:
            raise ValueError(f"Unknown subscription {id_}")
        return s


def simulate(ops):
    svc = BillingService(CardsOnFile(), DailyProration(), FixedRetries(3, 2))
    out = []
    for o in ops:
        op = o.get("op")
        if op == "plan":
            out.append(svc.add_plan(Plan(o.get("id"), o.get("price"))))
        elif op == "coupon":
            out.append(svc.add_coupon(Coupon(o.get("code"), o.get("percent"), o.get("cycles"))))
        elif op == "card":
            svc.cards.set(o.get("customer"), o.get("works"))
            out.append(f"{o.get('customer')} card {'works' if o.get('works') else 'declines'}")
        elif op == "subscribe":
            out.append(svc.subscribe(o.get("sub"), o.get("customer"), o.get("plan"), o.get("day"),
                                     o.get("trialDays"), o.get("coupon", MISSING)))
        elif op == "upgrade":
            out.append(svc.upgrade(o.get("sub"), o.get("plan"), o.get("day")))
        elif op == "downgrade":
            out.append(svc.downgrade(o.get("sub"), o.get("plan"), o.get("day")))
        elif op == "cancel":
            out.append(svc.cancel(o.get("sub"), o.get("day")))
        elif op == "reactivate":
            out.append(svc.reactivate(o.get("sub"), o.get("day")))
        elif op == "advance":
            out.append(svc.advance(o.get("day")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
