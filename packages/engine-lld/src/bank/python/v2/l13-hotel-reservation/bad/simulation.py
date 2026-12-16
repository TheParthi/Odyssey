# Planted bug: the checkout total is recomputed from the first night rate, so weekend nights are lost from the final bill.
# Hotel Reservation (lld-13): the reference design in Python.
# Stays are half-open day ranges [from, to); a reservation moves booked -> checked-in -> checked-out, or is cancelled.
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


class RateCard:
    def __init__(self):
        self.nightly = {"single": 100, "double": 150, "suite": 300}
        self.weekend = set()  # the days whose night costs 20% more

    def parse(self, type):
        if type not in ("single", "double", "suite"):
            raise ValueError(f"Unknown room type {type}")
        return type

    def rate(self, type):
        return self.nightly[type]

    def price(self, type, night):
        base = self.nightly[type]
        return base * 6 // 5 if night in self.weekend else base

    def stay(self, type, frm, to):
        return sum(self.price(type, night) for night in range(frm, to))


@dataclass(eq=False)
class Room:
    no: object
    type: str


class Reservation:
    def __init__(self, id, guest, room, frm, to, nightly, total):
        self.id = id
        self.guest = guest
        self.room = room
        self.frm = frm
        self.to = to
        self.nightly = nightly
        self.total = total
        self.status = "booked"

    def nights(self):
        return self.to - self.frm

    def overlaps(self, frm, to):
        return self.status != "cancelled" and self.status != "checked-out" and self.frm < to and frm < self.to


class CancellationPolicy(ABC):
    @abstractmethod
    def fee(self, r, day): ...


class TwoDayPolicy(CancellationPolicy):
    def fee(self, r, day):
        return 0 if r.frm - day >= 2 else r.nightly


class Hotel:
    def __init__(self, rates, policy):
        self.rates = rates
        self.policy = policy
        self.rooms = []
        self.reservations = {}
        self.seq = 1

    def add_room(self, no, type):
        if any(r.no == no for r in self.rooms):
            raise ValueError(f"Room {no} already exists")
        self.rooms.append(Room(no, self.rates.parse(type)))
        return f"room {no}"

    def free_rooms(self, type, frm, to):
        if not is_whole(frm) or not is_whole(to) or to <= frm:
            raise ValueError("Stay must be at least one night")
        busy = list(self.reservations.values())
        return [room for room in self.rooms
                if room.type == type and not any(r.room is room and r.overlaps(frm, to) for r in busy)]

    def reserve(self, guest, type_name, frm, to):
        type = self.rates.parse(type_name)
        free = self.free_rooms(type, frm, to)
        if len(free) == 0:
            return f"refused: no {type} free for days {frm}–{to}"
        room = free[0]
        r = Reservation(f"R{self.seq}", guest, room, frm, to, self.rates.price(type, frm), self.rates.stay(type, frm, to))
        self.seq += 1
        self.reservations[r.id] = r
        return f"{r.id}: room {room.no} ({type}) days {frm}–{to}, {r.nights()} nights, {r.total}"

    def available(self, type_name, frm, to):
        return f"{len(self.free_rooms(self.rates.parse(type_name), frm, to))} free"

    def cancel(self, id, day):
        r = self.get(id)
        if r.status != "booked":
            return f"refused: {id} is {r.status}"
        r.status = "cancelled"
        return f"{id} cancelled, fee {self.policy.fee(r, day)}"

    def check_in(self, id, day):
        r = self.get(id)
        if r.status != "booked":
            return f"refused: {id} is {r.status}"
        if day != r.frm:
            return f"refused: {id} starts on day {r.frm}"
        r.status = "checked-in"
        return f"{id} checked in"

    def check_out(self, id):
        r = self.get(id)
        if r.status != "checked-in":
            return f"refused: {id} is {r.status}"
        r.status = "checked-out"
        return f"{id} checked out, total {r.nights() * r.nightly}"

    def get(self, id):
        r = self.reservations.get(id)
        if r is None:
            raise ValueError(f"Unknown reservation {id}")
        return r


def simulate(script):
    hotel = Hotel(RateCard(), TwoDayPolicy())
    out = []
    for o in script:
        op = o["op"]
        if op == "weekend":
            for d in o["days"]:
                hotel.rates.weekend.add(d)
            out.append(f"weekend nights {', '.join(str(d) for d in o['days'])}")
        elif op == "room":
            out.append(hotel.add_room(o["no"], o["type"]))
        elif op == "reserve":
            out.append(hotel.reserve(o["guest"], o["type"], o["from"], o["to"]))
        elif op == "available":
            out.append(hotel.available(o["type"], o["from"], o["to"]))
        elif op == "cancel":
            out.append(hotel.cancel(o["res"], o["day"]))
        elif op == "checkin":
            out.append(hotel.check_in(o["res"], o["day"]))
        elif op == "checkout":
            out.append(hotel.check_out(o["res"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
