# Planted bug: the ranking compares size before floor, so a smaller room on another floor still beats one on the organiser's floor.
# Meeting Room Booking (lld-19): the reference design in Python.
# Room rules are specifications that combine with And, so new criteria need no new selection code.
from abc import ABC, abstractmethod


def hhmm(m):
    return f"{m // 60:02d}:{m % 60:02d}"


def item(s):
    return s.lower()


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def locale_key(s):
    # Close to JavaScript's localeCompare for plain names: case-insensitive first.
    return (s.casefold(), s.swapcase())


class Room:
    def __init__(self, name, capacity, equipment, floor=0):
        self.name = name
        self.capacity = capacity
        self.equipment = equipment
        self.floor = floor


class FloorFirstRanking:
    """Ranking strategy: rooms on the organiser's floor first, then the smallest, then by name."""

    def __init__(self, floor):
        self.floor = floor

    def key(self, r):
        near = 0 if self.floor is not None and r.floor == self.floor else 1
        return (r.capacity, near, locale_key(r.name))


class RoomSpec(ABC):
    @abstractmethod
    def matches(self, room): ...


class CapacitySpec(RoomSpec):
    def __init__(self, people):
        self.people = people

    def matches(self, room):
        return room.capacity >= self.people


class EquipmentSpec(RoomSpec):
    def __init__(self, name):
        self.item = name

    def matches(self, room):
        return item(self.item) in room.equipment


class AndSpec(RoomSpec):
    def __init__(self, specs):
        self.specs = specs

    def matches(self, room):
        return all(s.matches(room) for s in self.specs)


class Meeting:
    def __init__(self, id_, organizer, people, room, start, end):
        self.id = id_
        self.organizer = organizer
        self.people = people
        self.room = room
        self.start = start
        self.end = end
        self.cancelled = False

    def overlaps(self, start, end):
        return not self.cancelled and self.start < end and start < self.end


class Scheduler:
    def __init__(self):
        self.rooms = []
        self.meetings = []

    def add_room(self, name, capacity, equipment, floor=0):
        if not is_int(floor) or floor < 0:
            raise ValueError("Floor must be a whole number")
        if any(r.name == name for r in self.rooms):
            raise ValueError(f"Room {name} already exists")
        if not is_int(capacity) or capacity < 1:
            raise ValueError("Capacity must be at least 1")
        self.rooms.append(Room(name, capacity, {item(e) for e in equipment}, int(floor)))
        return f"room {name}"

    def book(self, organizer, attendees, start, end, needs, floor=None):
        ranking = FloorFirstRanking(floor)
        if not is_int(start) or not is_int(end) or end <= start:
            raise ValueError("Meeting must end after it starts")
        start, end = int(start), int(end)
        people = [organizer, *[a for a in attendees if a != organizer]]
        # People cannot be in two meetings at once, whichever room.
        for person in people:
            clash = next((m for m in self.meetings if m.overlaps(start, end) and person in m.people), None)
            if clash is not None:
                return f"refused: {person} is busy ({clash.id})"
        spec = AndSpec([CapacitySpec(len(people)), *[EquipmentSpec(n) for n in needs]])
        candidates = sorted(
            (r for r in self.rooms
             if spec.matches(r) and not any(m.room is r and m.overlaps(start, end) for m in self.meetings)),
            key=ranking.key)
        when = f"{hhmm(start)}–{hhmm(end)}"
        if not candidates:
            with_ = f" with {', '.join(needs)}" if needs else ""
            return f"refused: no room for {len(people)} people{with_} at {when}"
        room = candidates[0]
        m = Meeting(f"M{len(self.meetings) + 1}", organizer, people, room, start, end)
        self.meetings.append(m)
        return f"{m.id}: {room.name} {when}, {len(people)} people"

    def cancel(self, id_, by):
        m = next((x for x in self.meetings if x.id == id_), None)
        if m is None:
            raise ValueError(f"Unknown meeting {id_}")
        if m.cancelled:
            return f"refused: {id_} already cancelled"
        if m.organizer != by:
            return f"refused: only {m.organizer} can cancel {id_}"
        m.cancelled = True
        return f"{id_} cancelled ({len(m.people) - 1} attendees notified)"

    def schedule(self, room_name):
        room = next((r for r in self.rooms if r.name == room_name), None)
        if room is None:
            raise ValueError(f"Unknown room {room_name}")
        lst = [f"{m.id} {hhmm(m.start)}–{hhmm(m.end)}"
               for m in sorted((m for m in self.meetings if m.room is room and not m.cancelled), key=lambda m: m.start)]
        return f"{room_name}: {'free all day' if not lst else ', '.join(lst)}"


def simulate(script):
    s = Scheduler()
    out = []
    for o in script:
        op = o.get("op")
        if op == "room":
            out.append(s.add_room(o.get("name"), o.get("capacity"), o.get("equipment"), o["floor"] if o.get("floor") is not None else 0))
        elif op == "book":
            out.append(s.book(o.get("organizer"), o.get("attendees"), o.get("start"), o.get("end"), o.get("needs"), o.get("floor")))
        elif op == "cancel":
            out.append(s.cancel(o.get("meeting"), o.get("by")))
        elif op == "schedule":
            out.append(s.schedule(o.get("room")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
