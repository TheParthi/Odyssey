# Planted bug: the retry does not exclude the restaurant that rejected, so the order can go straight back to it.
# Food Ordering System (lld-14): the reference design in Python.
# Orders walk a fixed status flow; listeners (observers) react to every status change.
from abc import ABC, abstractmethod

FLOW = ["PLACED", "ACCEPTED", "PREPARING", "READY", "PICKED_UP", "DELIVERED"]


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


class Restaurant:
    def __init__(self, id, capacity, menu):
        self.id = id
        self.capacity = capacity
        self.menu = menu
        self.load = 0

    def can_serve(self, items):
        return self.load < self.capacity and all(i in self.menu for i in items)

    def quote(self, items):
        return sum(self.menu.get(item, 0) * qty for item, qty in items.items())


class RestaurantSelector(ABC):
    @abstractmethod
    def select(self, candidates, items): ...


class CheapestSelector(RestaurantSelector):
    def select(self, candidates, items):
        best = None
        for r in candidates:
            if r.can_serve(items) and (best is None or r.quote(items) < best.quote(items)):
                best = r
        return best


class Order:
    def __init__(self, id, user, restaurant, total):
        self.id = id
        self.user = user
        self.restaurant = restaurant
        self.total = total
        self.status = "PLACED"
        # What was asked for, and the restaurants that already rejected it: kept to place it again.
        self.raw = None
        self.excluded = []


class StatusListener(ABC):
    @abstractmethod
    def on_status(self, order): ...


class CustomerNotifier(StatusListener):
    def on_status(self, order):
        return None if order.status == "PLACED" else f"{order.user} notified"


class KitchenLoad(StatusListener):
    def on_status(self, order):
        if order.status == "PLACED":
            order.restaurant.load += 1
        if order.status in ("READY", "CANCELLED", "REJECTED"):
            order.restaurant.load -= 1
        return None


class OrderService:
    def __init__(self, selector, listeners):
        self.selector = selector
        self.listeners = listeners
        self.restaurants = []
        self.orders = {}
        self.seq = 1

    def add_restaurant(self, r):
        self.restaurants.append(r)

    def place(self, user, raw, excluded=()):
        items = dict(raw)
        if len(items) == 0:
            raise ValueError("Order is empty")
        for q in items.values():
            if not is_whole(q) or q < 1:
                raise ValueError("Quantity must be a whole number of at least 1")
        r = self.selector.select([x for x in self.restaurants if x not in excluded], items)
        if r is None:
            return "refused: no restaurant can take this order"
        order = Order(f"O{self.seq}", user, r, r.quote(items))
        self.seq += 1
        order.raw = raw
        order.excluded = list(excluded)
        self.orders[order.id] = order
        self.publish(order)
        return f"{order.id} → {r.id}, total {order.total}"

    def advance(self, id):
        order = self.get(id)
        if order.status in ("CANCELLED", "REJECTED") or order.status == FLOW[-1]:
            return f"refused: {id} already {order.status}"
        order.status = FLOW[FLOW.index(order.status) + 1]
        return self.publish(order)

    def reject(self, id):
        order = self.get(id)
        if order.status != "PLACED":
            return f"refused: {id} is {order.status}"
        order.status = "REJECTED"
        line = self.publish(order)
        retry = self.place(order.user, order.raw, [*order.excluded])
        return f"{line}; {retry}"

    def cancel(self, id):
        order = self.get(id)
        if order.status != "PLACED" and order.status != "ACCEPTED":
            return f"refused: {id} is {order.status}"
        order.status = "CANCELLED"
        return self.publish(order)

    def publish(self, order):
        notes = [n for n in (l.on_status(order) for l in self.listeners) if n is not None]
        return f"{order.id} {order.status}{'' if len(notes) == 0 else ' (' + ', '.join(notes) + ')'}"

    def get(self, id):
        o = self.orders.get(id)
        if o is None:
            raise ValueError(f"Unknown order {id}")
        return o


def simulate(script):
    svc = OrderService(CheapestSelector(), [KitchenLoad(), CustomerNotifier()])
    out = []
    for o in script:
        op = o["op"]
        if op == "restaurant":
            svc.add_restaurant(Restaurant(o["id"], o["capacity"], dict(o["menu"])))
            out.append(f"restaurant {o['id']}")
        elif op == "order":
            out.append(svc.place(o["user"], o["items"]))
        elif op == "advance":
            out.append(svc.advance(o["order"]))
        elif op == "reject":
            out.append(svc.reject(o["order"]))
        elif op == "cancel":
            out.append(svc.cancel(o["order"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
