# Planted bug: the discount starts after 7 days instead of at 7, so an exactly one-week rental pays full price.
# Car Rental System (lld-18): the reference design in Python.
# Add-ons are decorators: each wraps a price quote and adds its own charge.
import math
from abc import ABC, abstractmethod

DAILY = {"economy": 40, "suv": 70, "luxury": 150}


def num(x):
    """Format a number the way JavaScript's String(x) does."""
    if isinstance(x, float) and x.is_integer():
        return str(int(x))
    return str(x)


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def car_type(s):
    if s not in DAILY:
        raise ValueError(f"Unknown car type {s}")
    return s


class Quote(ABC):
    @abstractmethod
    def cost(self, days): ...

    @abstractmethod
    def parts(self, days): ...


class DailyRate(Quote):
    def __init__(self, type_):
        self.type = type_

    def cost(self, days):
        return DAILY[self.type] * days

    def parts(self, days):
        return [f"{self.type} {num(self.cost(days))}"]


class LongRentalDiscount(Quote):
    """Decorator around the whole chain: 10% off everything when the rental is 7 days or more."""

    def __init__(self, inner: Quote):
        self.inner = inner

    def off(self, days):
        return math.floor(self.inner.cost(days) * 0.1 + 0.5) if days > 7 else 0

    def cost(self, days):
        return self.inner.cost(days) - self.off(days)

    def parts(self, days):
        off = self.off(days)
        return self.inner.parts(days) if off == 0 else [*self.inner.parts(days), f"discount -{off}"]


class AddOn(Quote):
    """Decorator: an add-on wraps another quote and adds its own charge."""
    label = ""

    def __init__(self, inner):
        self.inner = inner

    @abstractmethod
    def extra(self, days): ...

    def cost(self, days):
        return self.inner.cost(days) + self.extra(days)

    def parts(self, days):
        return [*self.inner.parts(days), f"{self.label} {num(self.extra(days))}"]


class Insurance(AddOn):
    label = "insurance"

    def extra(self, days):
        return 20 * days


class Gps(AddOn):
    label = "gps"

    def extra(self, days):
        return 5 * days


class ChildSeat(AddOn):
    label = "childseat"

    def extra(self, days):
        return 10


ADDONS = {"insurance": Insurance, "gps": Gps, "childseat": ChildSeat}


class Car:
    def __init__(self, plate, type_):
        self.plate = plate
        self.type = type_
        self.in_maintenance = False


class Reservation:
    def __init__(self, id_, car, from_, to, quote):
        self.id = id_
        self.car = car
        self.from_ = from_
        self.to = to
        self.quote = quote
        self.status = "reserved"

    def days(self):
        return self.to - self.from_

    def blocks(self, from_, to):
        return self.status != "returned" and self.from_ < to and from_ < self.to


class RentalService:
    def __init__(self):
        self.cars = []
        self.reservations = {}
        self.seq = 1

    def add_car(self, plate, type_):
        if any(c.plate == plate for c in self.cars):
            raise ValueError(f"Car {plate} already exists")
        self.cars.append(Car(plate, car_type(type_)))
        return f"car {plate}"

    def reserve(self, customer, type_name, from_, to, addons):
        type_ = car_type(type_name)
        if not is_int(from_) or not is_int(to) or to <= from_:
            raise ValueError("A rental is at least one day")
        quote: Quote = DailyRate(type_)
        for a in addons:
            wrap = ADDONS.get(a)
            if wrap is None:
                raise ValueError(f"Unknown add-on {a}")
            quote = wrap(quote)
        quote = LongRentalDiscount(quote)
        busy = list(self.reservations.values())
        car = next((c for c in self.cars if c.type == type_ and not c.in_maintenance
                    and not any(r.car is c and r.blocks(from_, to) for r in busy)), None)
        if car is None:
            return f"refused: no {type_} free for days {num(from_)}–{num(to)}"
        r = Reservation(f"K{self.seq}", car, from_, to, quote)
        self.seq += 1
        self.reservations[r.id] = r
        days = r.days()
        return (f"{r.id} for {customer}: {car.plate} ({type_}) days {num(from_)}–{num(to)}, "
                f"{num(quote.cost(days))} [{' + '.join(quote.parts(days))}]")

    def pickup(self, id_):
        r = self.get(id_)
        if r.status != "reserved":
            return f"refused: {id_} is {r.status}"
        r.status = "picked-up"
        return f"{id_} picked up {r.car.plate}"

    def give_back(self, id_, day):
        r = self.get(id_)
        if r.status != "picked-up":
            return f"refused: {id_} is {r.status}"
        r.status = "returned"
        base = r.quote.cost(r.days())
        late = max(0, day - r.to)
        # Late days cost one and a half times the car's daily rate.
        fee = late * DAILY[r.car.type] * 1.5
        if late == 0:
            return f"{id_} returned on time, total {num(base)}"
        return f"{id_} returned {num(late)} days late, total {num(base + fee)}"

    def maintenance(self, plate):
        car = next((c for c in self.cars if c.plate == plate), None)
        if car is None:
            raise ValueError(f"Unknown car {plate}")
        car.in_maintenance = True
        return f"{plate} in maintenance"

    def get(self, id_):
        r = self.reservations.get(id_)
        if r is None:
            raise ValueError(f"Unknown reservation {id_}")
        return r


def simulate(script):
    svc = RentalService()
    out = []
    for o in script:
        op = o.get("op")
        if op == "car":
            out.append(svc.add_car(o.get("plate"), o.get("type")))
        elif op == "reserve":
            out.append(svc.reserve(o.get("customer"), o.get("type"), o.get("from"), o.get("to"), o.get("addons")))
        elif op == "pickup":
            out.append(svc.pickup(o.get("res")))
        elif op == "return":
            out.append(svc.give_back(o.get("res"), o.get("day")))
        elif op == "maintenance":
            out.append(svc.maintenance(o.get("plate")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
