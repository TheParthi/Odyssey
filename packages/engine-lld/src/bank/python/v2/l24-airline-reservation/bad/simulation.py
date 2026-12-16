# Planted bug: the gold members' part of the queue is taken from the whole waitlist, so a gold passenger waiting for another cabin is promoted into this one.
# Airline Reservation (lld-24): the reference design in Python.
# Seat assignment and refunds are strategies; a freed seat goes to the first passenger waiting for that cabin.
from abc import ABC, abstractmethod


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


class Seat:
    def __init__(self, code, row, cabin, window):
        self.code = code
        self.row = row
        self.cabin = cabin
        self.window = window
        self.holder = None

    def is_free(self):
        return self.holder is None


class Booking:
    def __init__(self, id_, passenger, flight, cabin):
        self.id = id_
        self.passenger = passenger
        self.flight = flight
        self.cabin = cabin
        self.status = "confirmed"
        self.paid = 0
        self.seat = None
        self.gold = False  # a gold member jumps the waitlist

    def confirm(self, seat):
        seat.holder = self
        self.seat = seat
        self.status = "confirmed"
        self.paid = self.flight.fare(seat.cabin)


class Flight:
    def __init__(self, id_, route, rows, business, width, economy_fare):
        self.id = id_
        self.route = route
        self.economy_fare = economy_fare
        self.seats = []
        self.waitlist = []
        if not is_int(width) or width < 2 or width > 6:
            raise ValueError("Width must be 2 to 6 seats")
        if not is_int(rows) or rows < 1 or not is_int(business) or business < 0 or business > rows:
            raise ValueError("Rows and business rows do not fit")
        width, rows = int(width), int(rows)
        letters = "ABCDEF"[:width]
        for r in range(1, rows + 1):
            for i, l in enumerate(letters):
                self.seats.append(Seat(f"{r}{l}", r, "business" if r <= business else "economy", i == 0 or i == width - 1))

    def fare(self, cabin):
        return self.economy_fare * 3 if cabin == "business" else self.economy_fare

    def seat(self, code):
        s = next((x for x in self.seats if x.code == code), None)
        if s is None:
            raise ValueError(f"No seat {code} on {self.id}")
        return s


class SeatAssignment(ABC):
    @abstractmethod
    def pick(self, flight, cabin): ...


class WindowFirst(SeatAssignment):
    """Chooses a free seat in a cabin when the passenger did not pick one."""

    def pick(self, flight, cabin):
        free = [s for s in flight.seats if s.cabin == cabin and s.is_free()]
        return next((s for s in free if s.window), free[0] if free else None)


class RefundPolicy(ABC):
    @abstractmethod
    def percent(self, days_before): ...


class TieredRefund(RefundPolicy):
    """How much of the paid amount is returned on cancellation."""

    def percent(self, days_before):
        if days_before >= 7:
            return 100
        return 50 if days_before >= 1 else 0


class ReservationSystem:
    def __init__(self, assignment, refunds):
        self.assignment = assignment
        self.refunds = refunds
        self.flights = {}
        self.bookings = []

    def add_flight(self, f):
        if f.id in self.flights:
            raise ValueError(f"Duplicate flight {f.id}")
        self.flights[f.id] = f
        biz = sum(1 for s in f.seats if s.cabin == "business")
        return (f"{f.id} {f.route}: {len(f.seats)} seats ({biz} business), "
                f"economy {f.fare('economy')}, business {f.fare('business')}")

    def book(self, passenger, flight_id, seat_code, cabin, tier=None):
        f = self.flight(flight_id)
        if tier is not None and tier != "gold" and tier != "standard":
            raise ValueError(f"Unknown tier {tier}")
        if (seat_code is None) == (cabin is None):
            raise ValueError("Give either a seat or a cabin")
        chosen = None if seat_code is None else f.seat(seat_code)
        existing = next((b for b in self.bookings
                         if b.flight is f and b.passenger == passenger and b.status != "cancelled"), None)
        if existing is not None:
            return f"refused: {passenger} is already booked on {f.id} ({existing.id})"
        if chosen is not None and not chosen.is_free():
            return f"refused: seat {chosen.code} on {f.id} is taken"
        wanted = chosen.cabin if chosen is not None else (cabin if cabin is not None else "economy")
        booking = Booking(f"B{len(self.bookings) + 1}", passenger, f, wanted)
        booking.gold = tier == "gold"
        self.bookings.append(booking)
        seat = chosen if chosen is not None else self.assignment.pick(f, wanted)
        if seat is None:
            # Full cabin: join the queue; nothing is charged until a seat is confirmed.
            booking.status = "waitlisted"
            f.waitlist.append(booking)
            pos = self.queue(f, wanted).index(booking) + 1
            return f"{booking.id}: {passenger} waitlisted on {f.id} {wanted} (position {pos})"
        booking.confirm(seat)
        return f"{booking.id}: {passenger} on {f.id} seat {seat.code} ({wanted}, {booking.paid})"

    def change(self, id_, code):
        b = self.booking(id_)
        if b.status != "confirmed" or b.seat is None:
            return f"refused: {id_} is {b.status}"
        target = b.flight.seat(code)
        if not target.is_free():
            return f"refused: seat {code} on {b.flight.id} is taken"
        if b.cabin == "business" and target.cabin == "economy":
            return f"refused: {id_} cannot move from business to economy online"
        from_ = b.seat.code
        extra = b.flight.fare(target.cabin) - b.flight.fare(b.cabin)
        vacated = b.seat
        vacated.holder = None
        target.holder = b
        b.seat = target
        b.paid += extra
        was = b.cabin
        b.cabin = target.cabin
        note = self.promote(b.flight, vacated.cabin)
        if extra > 0:
            head = f"{id_}: seat {from_} → {code} (upgrade from {was}, paid {extra})"
        else:
            head = f"{id_}: seat {from_} → {code}"
        return " | ".join([head, *note])

    def cancel(self, id_, days_before):
        if not is_int(days_before) or days_before < 0:
            raise ValueError("Days before departure must be a whole number of at least 0")
        b = self.booking(id_)
        if b.status == "cancelled":
            return f"refused: {id_} is already cancelled"
        if b.status == "waitlisted":
            b.status = "cancelled"
            b.flight.waitlist.remove(b)
            return f"{id_} removed from the waitlist"
        pct = self.refunds.percent(days_before)
        refund = (b.paid * pct) // 100
        seat = b.seat
        if seat is not None:
            seat.holder = None
        b.seat = None
        b.status = "cancelled"
        note = self.promote(b.flight, b.cabin)
        return " | ".join([f"{id_} cancelled; refund {refund} ({pct}%)", *note])

    def manifest(self, flight_id):
        f = self.flight(flight_id)
        taken = [s for s in f.seats if s.holder is not None]
        lst = ", ".join(f"{s.code} {s.holder.passenger} {s.holder.id}" for s in taken)
        queue = "" if not f.waitlist else "; waitlist " + ", ".join(f"{b.passenger} {b.id}" for b in f.waitlist)
        return f"{f.id}: {'empty' if lst == '' else lst}; {len(taken)} of {len(f.seats)} seats taken{queue}"

    def queue(self, f, cabin):
        """The cabin's waitlist in promotion order: gold members first, then by time of joining."""
        waiting = [b for b in f.waitlist if b.cabin == cabin]
        return [b for b in f.waitlist if b.gold] + [b for b in waiting if not b.gold]

    def promote(self, f, cabin):
        """A seat freed in a cabin goes to the first passenger waiting for that cabin."""
        nxt = next(iter(self.queue(f, cabin)), None)
        if nxt is None:
            return []
        seat = self.assignment.pick(f, cabin)
        if seat is None:
            return []
        f.waitlist.remove(nxt)
        nxt.confirm(seat)
        return [f"{nxt.id}: {nxt.passenger} confirmed in seat {seat.code}"]

    def flight(self, id_):
        f = self.flights.get(id_)
        if f is None:
            raise ValueError(f"Unknown flight {id_}")
        return f

    def booking(self, id_):
        b = next((x for x in self.bookings if x.id == id_), None)
        if b is None:
            raise ValueError(f"Unknown booking {id_}")
        return b


def simulate(script):
    system = ReservationSystem(WindowFirst(), TieredRefund())
    out = []
    for o in script:
        op = o.get("op")
        if op == "flight":
            fare = o.get("fare")
            if not is_int(fare) or fare < 1:
                raise ValueError("Fare must be a positive whole number")
            out.append(system.add_flight(Flight(o.get("id"), o.get("route"), o.get("rows"), o.get("business"),
                                                o.get("width"), int(fare))))
        elif op == "book":
            out.append(system.book(o.get("passenger"), o.get("flight"), o.get("seat"), o.get("cabin"), o.get("tier")))
        elif op == "change":
            out.append(system.change(o.get("booking"), o.get("seat")))
        elif op == "cancel":
            out.append(system.cancel(o.get("booking"), o.get("daysBefore")))
        elif op == "manifest":
            out.append(system.manifest(o.get("flight")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
