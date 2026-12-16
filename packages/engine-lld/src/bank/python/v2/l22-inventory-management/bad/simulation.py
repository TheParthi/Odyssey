# Planted bug: the reorder listener does not remember it already asked, so every change while stock is low sends another reorder.
# Inventory Management (lld-22): the reference design in Python.
# Allocation is a swappable strategy; a low-stock listener observes every change in availability.
from abc import ABC, abstractmethod


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def locale_key(s):
    return (s.casefold(), s.swapcase())


class Product:
    def __init__(self, sku, name, threshold):
        self.sku = sku
        self.name = name
        self.threshold = threshold

    def is_low(self, available):
        return available < self.threshold


class Warehouse:
    def __init__(self, name):
        self.name = name
        self.on_hand = {}
        self.reserved = {}

    def held(self, sku):
        return self.on_hand.get(sku, 0)

    def reserved_of(self, sku):
        return self.reserved.get(sku, 0)

    def free(self, sku):
        return self.held(sku) - self.reserved_of(sku)

    def add(self, sku, qty):
        self.on_hand[sku] = self.held(sku) + qty

    def remove(self, sku, qty):
        self.on_hand[sku] = self.held(sku) - qty

    def reserve(self, sku, qty):
        self.reserved[sku] = self.reserved_of(sku) + qty

    def unreserve(self, sku, qty):
        self.reserved[sku] = self.reserved_of(sku) - qty


def by_most_free(sku, ws):
    return sorted((w for w in ws if w.free(sku) > 0), key=lambda w: (-w.free(sku), locale_key(w.name)))


class AllocationStrategy(ABC):
    label = ""

    @abstractmethod
    def allocate(self, sku, qty, warehouses): ...


class MostStockFirst(AllocationStrategy):
    label = "most stock first (may split)"

    def allocate(self, sku, qty, warehouses):
        out = []
        left = qty
        for w in by_most_free(sku, warehouses):
            if left == 0:
                break
            take = min(left, w.free(sku))
            out.append((w, take))
            left -= take
        return out if left == 0 else None


class SingleWarehouse(AllocationStrategy):
    label = "single warehouse"

    def allocate(self, sku, qty, warehouses):
        w = next((x for x in by_most_free(sku, warehouses) if x.free(sku) >= qty), None)
        return None if w is None else [(w, qty)]


class StockListener(ABC):
    @abstractmethod
    def on_change(self, product, available): ...


class LowStockAlert(StockListener):
    """Observer: told the available quantity after every stock change."""

    def __init__(self):
        self.alerted = set()

    def on_change(self, product, available):
        low = product.is_low(available)
        if low and product.sku not in self.alerted:
            self.alerted.add(product.sku)
            return f"alert: {product.name} low ({available} < {product.threshold})"
        if not low and product.sku in self.alerted:
            self.alerted.discard(product.sku)
            return f"{product.name} restocked ({available})"
        return None


class Reservation:
    def __init__(self, order, product, lines):
        self.order = order
        self.product = product
        self.lines = lines
        self.state = "held"

    def total(self):
        return sum(q for _, q in self.lines)


class ReorderListener(StockListener):
    """Observer: asks purchasing for a reorder once each time a product falls low."""

    def __init__(self):
        self.quantities = {}
        self.requested = set()

    def set_reorder(self, sku, qty):
        self.quantities[sku] = qty

    def on_change(self, product, available):
        qty = self.quantities.get(product.sku)
        if qty is None:
            return None
        if not product.is_low(available):
            self.requested.discard(product.sku)
            return None
        self.requested.add(product.sku)
        return f"purchasing: reorder {qty} {product.name}"


def positive(qty):
    if not is_int(qty) or qty < 1:
        raise ValueError("Quantity must be a positive whole number")
    return int(qty)


class Inventory:
    def __init__(self):
        self.products = {}
        self.warehouses = []
        self.reservations = {}
        self.reorders = ReorderListener()
        self.listeners: list[StockListener] = [LowStockAlert(), self.reorders]
        self.strategy = MostStockFirst()

    def add_product(self, sku, name, threshold):
        if sku in self.products:
            raise ValueError(f"Duplicate SKU {sku}")
        if not is_int(threshold) or threshold < 0:
            raise ValueError("Threshold must be a whole number of at least 0")
        self.products[sku] = Product(sku, name, int(threshold))
        return f"{name} ({sku}): alert below {int(threshold)}"

    def receive(self, warehouse, sku, qty):
        p = self.product(sku)
        w = self.warehouse(warehouse, True)
        w.add(sku, positive(qty))
        return self.notify(p, f"{w.name} +{int(qty)} {p.name} ({w.name} has {w.held(sku)})")

    def reserve(self, order, sku, qty):
        p = self.product(sku)
        qty = positive(qty)
        if order in self.reservations:
            return f"refused: order {order} already exists"
        if self.available(sku) < qty:
            return f"refused: only {self.available(sku)} {p.name} available"
        lines = self.strategy.allocate(sku, qty, self.warehouses)
        if lines is None:
            return f"refused: no single warehouse has {qty} {p.name}"
        for w, q in lines:
            w.reserve(sku, q)
        self.reservations[order] = Reservation(order, p, lines)
        where = ", ".join(f"{w.name} {q}" for w, q in lines)
        return self.notify(p, f"{order} reserved {qty} {p.name} ({where})")

    def release(self, order):
        r = self.reservation(order)
        if r.state != "held":
            return f"refused: {order} is already {r.state}"
        for w, q in r.lines:
            w.unreserve(r.product.sku, q)
        r.state = "released"
        return self.notify(r.product, f"{order} released {r.total()} {r.product.name}")

    def ship(self, order):
        r = self.reservation(order)
        if r.state != "held":
            return f"refused: {order} is already {r.state}"
        # Shipping turns a reservation into a removal: both counts fall, availability does not change.
        for w, q in r.lines:
            w.unreserve(r.product.sku, q)
            w.remove(r.product.sku, q)
        r.state = "shipped"
        return self.notify(r.product, f"{order} shipped {r.total()} {r.product.name}")

    def transfer(self, from_, to, sku, qty):
        p = self.product(sku)
        qty = positive(qty)
        if from_ == to:
            raise ValueError("Transfer needs two different warehouses")
        src = self.warehouse(from_, False)
        if src.free(sku) < qty:
            return f"refused: {from_} has only {src.free(sku)} free {p.name}"
        dst = self.warehouse(to, True)
        src.remove(sku, qty)
        dst.add(sku, qty)
        return self.notify(p, f"moved {qty} {p.name} {from_} → {to}")

    def stock(self, sku):
        p = self.product(sku)
        parts = [f"{w.name} {w.held(sku)} ({w.reserved_of(sku)} reserved)"
                 for w in self.warehouses if w.held(sku) > 0 or w.reserved_of(sku) > 0]
        return f"{p.name}: {'none held' if not parts else ', '.join(parts)}; available {self.available(sku)}"

    def available(self, sku):
        return sum(w.free(sku) for w in self.warehouses)

    def notify(self, p, message):
        notes = [n for n in (l.on_change(p, self.available(p.sku)) for l in self.listeners) if n is not None]
        return " | ".join([message, *notes])

    def reorder(self, sku, qty):
        p = self.product(sku)
        self.reorders.set_reorder(sku, positive(qty))
        return f"reorder {p.name}: {int(qty)} when below {p.threshold}"

    def product(self, sku):
        p = self.products.get(sku)
        if p is None:
            raise ValueError(f"Unknown SKU {sku}")
        return p

    def warehouse(self, name, create):
        w = next((x for x in self.warehouses if x.name == name), None)
        if w is None:
            if not create:
                raise ValueError(f"Unknown warehouse {name}")
            w = Warehouse(name)
            self.warehouses.append(w)
        return w

    def reservation(self, order):
        r = self.reservations.get(order)
        if r is None:
            raise ValueError(f"Unknown order {order}")
        return r


def simulate(script):
    inv = Inventory()
    out = []
    for o in script:
        op = o.get("op")
        if op == "reorder":
            out.append(inv.reorder(o.get("sku"), o.get("qty")))
        elif op == "add":
            out.append(inv.add_product(o.get("sku"), o.get("name"), o.get("threshold")))
        elif op == "strategy":
            inv.strategy = SingleWarehouse() if o.get("name") == "single" else MostStockFirst()
            out.append(f"allocation: {inv.strategy.label}")
        elif op == "receive":
            out.append(inv.receive(o.get("warehouse"), o.get("sku"), o.get("qty")))
        elif op == "reserve":
            out.append(inv.reserve(o.get("order"), o.get("sku"), o.get("qty")))
        elif op == "release":
            out.append(inv.release(o.get("order")))
        elif op == "ship":
            out.append(inv.ship(o.get("order")))
        elif op == "transfer":
            out.append(inv.transfer(o.get("from"), o.get("to"), o.get("sku"), o.get("qty")))
        elif op == "stock":
            out.append(inv.stock(o.get("sku")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
