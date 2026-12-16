# Planted bug: the finder does not restart the run at a taken seat, so a "group" can straddle an already-held seat.
# Movie Ticket Booking (lld-12): the reference design in Python.
# Seats are held for a few minutes, then confirmed into a booking or released by expiry.
from abc import ABC, abstractmethod
from dataclasses import dataclass

HOLD_MINUTES = 10


@dataclass
class SeatHold:
    id: str
    user: str
    show_id: str
    seat_ids: list
    expires_at: int
    confirmed: bool = False

    def live(self, at):
        return not self.confirmed and at < self.expires_at


class Seat:
    def __init__(self, id, tier):
        self.id = id
        self.tier = tier
        self.booked_by = None
        self.hold = None

    def is_free(self, at):
        return self.booked_by is None and (self.hold is None or not self.hold.live(at))


class Show:
    def __init__(self, id, rows, cols, premium_rows):
        self.id = id
        self.seats = {}
        for r in range(rows):
            for c in range(1, cols + 1):
                seat_id = f"{chr(65 + r)}{c}"
                self.seats[seat_id] = Seat(seat_id, "premium" if r >= rows - premium_rows else "regular")

    def seat(self, id):
        s = self.seats.get(id)
        if s is None:
            raise ValueError(f"Unknown seat {id} in show {self.id}")
        return s


class Pricing(ABC):
    @abstractmethod
    def price(self, seat): ...


class TierPricing(Pricing):
    def price(self, seat):
        return 250 if seat.tier == "premium" else 150


@dataclass
class Booking:
    id: str
    user: str
    show_id: str
    seat_ids: list
    amount: int
    cancelled: bool = False


class SeatFinder:
    """Finds N adjacent free seats in one row, scanning rows and seats in order."""

    def find(self, show, count, at):
        rows = {}
        for s in show.seats.values():
            rows.setdefault(s.id[0], []).append(s)
        for seats in rows.values():
            run = []
            for s in seats:
                if s.is_free(at):
                    run = [*run, s]
                if len(run) == count:
                    return [x.id for x in run]
        return None


class BookingService:
    def __init__(self, pricing):
        self.finder = SeatFinder()
        self.pricing = pricing
        self.shows = {}
        self.holds = {}
        self.bookings = {}
        self.hold_seq = 1
        self.booking_seq = 1

    def add_show(self, s):
        self.shows[s.id] = s

    def group(self, user, show_id, count, at):
        if isinstance(count, bool) or not isinstance(count, (int, float)) or count != int(count) or count < 1:
            raise ValueError("Group size must be at least one")
        seat_ids = self.finder.find(self.show(show_id), count, at)
        if seat_ids is None:
            return f"refused: no {int(count)} seats together"
        return self.hold(user, show_id, seat_ids, at)

    def hold(self, user, show_id, seat_ids, at):
        if len(seat_ids) == 0:
            raise ValueError("Choose at least one seat")
        show = self.show(show_id)
        seats = [show.seat(id) for id in seat_ids]
        # All seats or none: check every seat before holding any.
        taken = next((s for s in seats if not s.is_free(at)), None)
        if taken is not None:
            return f"refused: {taken.id} not available"
        hold = SeatHold(f"H{self.hold_seq}", user, show_id, seat_ids, at + HOLD_MINUTES)
        self.hold_seq += 1
        for s in seats:
            s.hold = hold
        self.holds[hold.id] = hold
        total = sum(self.pricing.price(s) for s in seats)
        return f"{hold.id} held {','.join(seat_ids)} for {user} until {hold.expires_at}, total {total}"

    def confirm(self, user, hold_id, at):
        hold = self.holds.get(hold_id)
        if hold is None:
            raise ValueError(f"Unknown hold {hold_id}")
        if hold.user != user:
            raise ValueError(f"Hold {hold_id} belongs to another user")
        if not hold.live(at):
            return f"refused: hold {hold_id} expired"
        show = self.show(hold.show_id)
        seats = [show.seat(id) for id in hold.seat_ids]
        hold.confirmed = True
        for s in seats:
            s.booked_by = user
        amount = sum(self.pricing.price(s) for s in seats)
        booking = Booking(f"B{self.booking_seq}", user, show.id, hold.seat_ids, amount)
        self.booking_seq += 1
        self.bookings[booking.id] = booking
        return f"{booking.id} confirmed {','.join(hold.seat_ids)} for {user}, paid {amount}"

    def cancel(self, booking_id):
        b = self.bookings.get(booking_id)
        if b is None:
            raise ValueError(f"Unknown booking {booking_id}")
        if b.cancelled:
            return f"refused: {booking_id} already cancelled"
        show = self.show(b.show_id)
        for id in b.seat_ids:
            s = show.seat(id)
            s.booked_by = None
            s.hold = None
        b.cancelled = True
        return f"{booking_id} cancelled, refund {b.amount}"

    def available(self, show_id, at):
        show = self.show(show_id)
        free = sum(1 for s in show.seats.values() if s.is_free(at))
        return f"free {free} of {len(show.seats)}"

    def show(self, id):
        s = self.shows.get(id)
        if s is None:
            raise ValueError(f"Unknown show {id}")
        return s


def simulate(script):
    svc = BookingService(TierPricing())
    out = []
    for o in script:
        op = o["op"]
        if op == "show":
            svc.add_show(Show(o["id"], o["rows"], o["cols"], o["premiumRows"]))
            out.append(f"show {o['id']}")
        elif op == "group":
            out.append(svc.group(o["user"], o["show"], o["count"], o["at"]))
        elif op == "hold":
            out.append(svc.hold(o["user"], o["show"], o["seats"], o["at"]))
        elif op == "confirm":
            out.append(svc.confirm(o["user"], o["hold"], o["at"]))
        elif op == "cancel":
            out.append(svc.cancel(o["booking"]))
        elif op == "available":
            out.append(svc.available(o["show"], o["at"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
