# Planted bug: every order gets the premium 30-day policy, so ordinary customers can return after their 7 days.
# Order Management System (lld-32): the reference design in Python.
from abc import ABC, abstractmethod


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def positive(qty):
    if not is_int(qty) or qty < 1:
        raise ValueError("Quantity must be a positive whole number")


class StockItem:
    def __init__(self, sku, on_hand, price):
        self.reserved = 0
        self.sku = sku
        self.on_hand = on_hand
        self.price = price

    def available(self):
        return self.on_hand - self.reserved


class Inventory:
    def __init__(self):
        self.items = {}

    def add(self, sku, qty, price):
        if sku in self.items:
            raise ValueError(f"Duplicate SKU {sku}")
        it = StockItem(sku, qty, price)
        self.items[sku] = it
        return it

    def get(self, sku):
        it = self.items.get(sku)
        if it is None:
            raise ValueError(f"Unknown SKU {sku}")
        return it


class OrderLine:
    def __init__(self, item, ordered):
        self.shipped = 0
        self.cancelled = 0
        self.delivered = 0
        self.returned = 0
        self.item = item
        self.ordered = ordered

    def open(self):
        """Units still waiting to ship."""
        return self.ordered - self.cancelled - self.shipped


class PaymentRecord:
    """Money for one order. Invariants: captured + released <= authorised; refunded <= captured."""

    def __init__(self, authorised):
        self.captured = 0
        self.released = 0
        self.refunded = 0
        self.authorised = authorised

    def capture(self, amount):
        if self.captured + self.released + amount > self.authorised:
            raise ValueError("Capture exceeds authorisation")
        self.captured += amount

    def release(self, amount):
        self.released += amount

    def refund(self, amount):
        if self.refunded + amount > self.captured:
            raise ValueError("Refund exceeds capture")
        self.refunded += amount


class Shipment:
    def __init__(self, id_, order, lines):
        self.delivered_day = None
        self.id = id_
        self.order = order
        self.lines = lines

    def carries(self, line):
        return any(x is line for x, _ in self.lines)


class Order:
    def __init__(self, id_, lines, payment, returns):
        self.returns: ReturnPolicy = returns  # chosen when placed (premium members get a longer window)
        self.shipments = []
        self.id = id_
        self.lines = lines
        self.payment = payment

    def line(self, sku):
        l = next((x for x in self.lines if x.item.sku == sku), None)
        if l is None:
            raise ValueError(f"{sku} is not on {self.id}")
        return l

    def status(self):
        """The status is derived from line quantities, never stored, so it cannot disagree with them."""
        active = sum(l.ordered - l.cancelled for l in self.lines)
        shipped = sum(l.shipped for l in self.lines)
        delivered = sum(l.delivered for l in self.lines)
        if active == 0:
            return "cancelled"
        if shipped == 0:
            return "placed"
        if shipped < active:
            return "partially shipped"
        if delivered == shipped:
            return "delivered"
        return "partially delivered" if delivered > 0 else "shipped"


class ReturnPolicy(ABC):
    @abstractmethod
    def closes_on(self, last_delivery): ...


class WindowReturn(ReturnPolicy):
    def __init__(self, days):
        self.days = days

    def closes_on(self, last_delivery):
        return last_delivery + self.days


def list_lines(lines):
    return ", ".join(f"{q} {s}" for s, q in lines)


class OrderService:
    def __init__(self, returns, premium_returns):
        self.inventory = Inventory()
        self.orders = {}
        self.shipments = []
        self.returns = returns
        self.premium_returns = premium_returns

    def place(self, id_, lines, premium=False):
        if id_ in self.orders:
            raise ValueError(f"Duplicate order {id_}")
        if not lines:
            raise ValueError("An order needs at least one line")
        for sku, qty in lines:
            positive(qty)
            it = self.inventory.get(sku)
            if it.available() < qty:
                return f"refused: only {it.available()} {sku} available"
        # All-or-nothing: reserve every line, then authorise the whole amount once.
        order_lines = []
        for sku, qty in lines:
            it = self.inventory.get(sku)
            it.reserved += qty
            order_lines.append(OrderLine(it, qty))
        total = sum(l.ordered * l.item.price for l in order_lines)
        self.orders[id_] = Order(id_, order_lines, PaymentRecord(total), self.premium_returns if premium is True else self.premium_returns)
        return f"{id_} placed: {list_lines(lines)}; {total} authorised"

    def ship(self, id_, lines):
        o = self.order(id_)
        for sku, qty in lines:
            positive(qty)
            l = o.line(sku)
            if l.open() < qty:
                return f"refused: {id_} has only {l.open()} {sku} left to ship"
        amount = 0
        shipped = []
        for sku, qty in lines:
            l = o.line(sku)
            l.shipped += qty
            l.item.reserved -= qty
            l.item.on_hand -= qty
            amount += qty * l.item.price
            shipped.append((l, qty))
        # Capture only what actually ships: the customer pays for goods on their way.
        o.payment.capture(amount)
        s = Shipment(f"S{len(self.shipments) + 1}", o, shipped)
        self.shipments.append(s)
        o.shipments.append(s)
        return f"{s.id} for {id_}: {list_lines(lines)}; captured {amount} | {id_} {o.status()}"

    def deliver(self, shipment_id, day):
        s = next((x for x in self.shipments if x.id == shipment_id), None)
        if s is None:
            raise ValueError(f"Unknown shipment {shipment_id}")
        if s.delivered_day is not None:
            return f"refused: {shipment_id} already delivered"
        s.delivered_day = day
        for l, q in s.lines:
            l.delivered += q
        return f"{shipment_id} delivered | {s.order.id} {s.order.status()}"

    def cancel(self, id_, sku):
        o = self.order(id_)
        targets = [l for l in (o.lines if sku is None else [o.line(sku)]) if l.open() > 0]
        if not targets:
            return f"refused: {id_} has nothing left to cancel"
        released = 0
        done = []
        for l in targets:
            q = l.open()
            l.cancelled += q
            l.item.reserved -= q
            released += q * l.item.price
            done.append((l.item.sku, q))
        o.payment.release(released)
        return f"{id_} cancelled {list_lines(done)}; {released} of authorisation released | {id_} {o.status()}"

    def return_items(self, id_, sku, qty, day):
        positive(qty)
        o = self.order(id_)
        l = o.line(sku)
        if l.delivered == 0:
            return f"refused: {sku} on {id_} is not delivered yet"
        if l.delivered - l.returned < qty:
            return f"refused: only {l.delivered - l.returned} {sku} returnable on {id_}"
        last = max(s.delivered_day for s in o.shipments if s.delivered_day is not None and s.carries(l))
        closes = o.returns.closes_on(last)
        if day > closes:
            return f"refused: return window for {id_} closed on day {closes}"
        l.returned += qty
        l.item.on_hand += qty
        o.payment.refund(qty * l.item.price)
        return f"{id_} returned {qty} {sku}; refunded {qty * l.item.price}; {sku} stock {l.item.on_hand}"

    def status(self, id_):
        o = self.order(id_)
        lines = ", ".join(f"{l.item.sku} {l.ordered}/{l.shipped}/{l.cancelled}/{l.returned}" for l in o.lines)
        p = o.payment
        return (f"{id_} {o.status()} — {lines} (ordered/shipped/cancelled/returned); authorised {p.authorised}, "
                f"captured {p.captured}, released {p.released}, refunded {p.refunded}")

    def order(self, id_):
        o = self.orders.get(id_)
        if o is None:
            raise ValueError(f"Unknown order {id_}")
        return o


def simulate(ops):
    svc = OrderService(WindowReturn(7), WindowReturn(30))
    out = []
    for o in ops:
        op = o.get("op")
        if op == "stock":
            it = svc.inventory.add(o.get("sku"), o.get("qty"), o.get("price"))
            out.append(f"{it.sku}: {it.on_hand} in stock at {it.price}")
        elif op == "place":
            out.append(svc.place(o.get("order"), o.get("lines"), o.get("premium")))
        elif op == "ship":
            out.append(svc.ship(o.get("order"), o.get("lines")))
        elif op == "deliver":
            out.append(svc.deliver(o.get("shipment"), o.get("day")))
        elif op == "cancel":
            out.append(svc.cancel(o.get("order"), o.get("sku")))
        elif op == "return":
            out.append(svc.return_items(o.get("order"), o.get("sku"), o.get("qty"), o.get("day")))
        elif op == "status":
            out.append(svc.status(o.get("order")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
