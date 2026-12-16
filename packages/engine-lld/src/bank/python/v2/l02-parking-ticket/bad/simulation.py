# Planted bug: the EV decorator takes the first hour off every car, not only electric ones.
# Parking Ticket (lld-02), v2: requirement change "Electric cars get the first hour free."
# A decorator around the fee policy subtracts the first hour for EV tickets; HourlyFee is untouched.
# Times are minutes since opening. Every started hour is charged, with a minimum of one hour.
import math


class Ticket:
    def __init__(self, id, plate, type, in_at, ev=False):
        self.closed = False
        self.id = id
        self.plate = plate
        self.type = type
        self.in_at = in_at
        self.ev = ev


class HourlyFee:
    def __init__(self):
        self.per_hour = {"car": 20, "bike": 10, "truck": 50}

    def fee(self, ticket, out_at):
        hours = max(1, math.ceil((out_at - ticket.in_at) / 60))
        return hours * self.per_hour[ticket.type]

    def lost_fee(self):
        return 200


class EvFirstHourFree:
    """Electric cars get the first hour free: a decorator around another fee policy."""

    def __init__(self, inner: HourlyFee):
        self.inner = inner

    def fee(self, ticket, out_at):
        full = self.inner.fee(ticket, out_at)
        if ticket.type != "car":
            return full
        return max(0, full - self.inner.per_hour[ticket.type])

    def lost_fee(self):
        return self.inner.lost_fee()


class SpaceCounter:
    def __init__(self, car, bike, truck):
        self.free = {"car": car, "bike": bike, "truck": truck}

    def take(self, type):
        if self.free[type] == 0:
            return False
        self.free[type] -= 1
        return True

    def release(self, type):
        self.free[type] += 1


class TicketOffice:
    def __init__(self, spaces, pricing):
        self.tickets = {}
        self.next = 1
        self.spaces = spaces
        self.pricing: HourlyFee | EvFirstHourFree = pricing

    def enter(self, plate, type, at, ev=False):
        if ev and type != "car":
            raise ValueError(f"Only cars can be electric, not a {type}")
        if not self.spaces.take(type):
            return f"refused: no {type} space"
        ticket = Ticket(f"T{self.next}", plate, type, at, ev)
        self.next += 1
        self.tickets[ticket.id] = ticket
        return f"ticket {ticket.id} for {plate} ({type})"

    def exit(self, id, at):
        ticket = self.tickets.get(id)
        if ticket is None:
            raise ValueError(f"Unknown ticket {id}")
        if ticket.closed:
            raise ValueError(f"Ticket {id} already closed")
        if at < ticket.in_at:
            raise ValueError(f"Exit time is before entry for {id}")
        return self.close(ticket, self.pricing.fee(ticket, at))

    def lost(self, plate):
        ticket = next((x for x in self.tickets.values() if x.plate == plate and not x.closed), None)
        if ticket is None:
            raise ValueError(f"No open ticket for {plate}")
        return f"lost ticket for {plate}: {self.close(ticket, self.pricing.lost_fee())}"

    def close(self, ticket, amount):
        ticket.closed = True
        self.spaces.release(ticket.type)
        return f"{ticket.id} paid {amount}"


def simulate(script):
    office = None

    def need():
        if office is None:
            raise ValueError("The car park is not open yet")
        return office

    out = []
    for o in script:
        op = o["op"]
        if op == "open":
            office = TicketOffice(SpaceCounter(o["car"], o["bike"], o["truck"]), EvFirstHourFree(HourlyFee()))
            out.append("open")
        elif op == "enter":
            out.append(need().enter(o["plate"], o["type"], o["at"], o.get("ev") is True))
        elif op == "exit":
            out.append(need().exit(o["ticket"], o["at"]))
        elif op == "lost":
            out.append(need().lost(o["plate"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
