# Planted bug: the staff rule is checked the wrong way round, so on weekdays staff are kept off level 1 and visitors may use it.
# Parking Lot (lld-09): the reference design in Python.
# Spot sizes rank S < M < L; the spot-choosing rule is a swappable strategy.
from abc import ABC, abstractmethod
from dataclasses import dataclass

ORDER = ["S", "M", "L"]


def rank(s):
    return ORDER.index(s)


@dataclass
class Vehicle:
    plate: str
    size: str
    staff: bool = False


class Spot:
    def __init__(self, id, size):
        self.id = id
        self.size = size
        self.vehicle = None

    def fits(self, v):
        return self.vehicle is None and rank(self.size) >= rank(v.size)


class Level:
    def __init__(self, number, layout):
        self.number = number
        self.spots = []
        for i, ch in enumerate(layout):
            if ch not in ("S", "M", "L"):
                raise ValueError(f'Unknown spot size "{ch}"')
            self.spots.append(Spot(f"L{number}-{i + 1}", ch))


class SpotStrategy(ABC):
    @abstractmethod
    def choose(self, levels, v): ...


class FirstFit(SpotStrategy):
    def choose(self, levels, v):
        for level in levels:
            for s in level.spots:
                if s.fits(v):
                    return s
        return None


class BestFit(SpotStrategy):
    def choose(self, levels, v):
        best = None
        for level in levels:
            for s in level.spots:
                if s.fits(v) and (best is None or rank(s.size) < rank(best.size)):
                    best = s
        return best


class StaffRule:
    """On weekdays level 1 is for staff only: the levels a vehicle may use, before a strategy chooses."""

    def __init__(self):
        self.weekday = False

    def levels_for(self, levels, v):
        if self.weekday and v.staff:
            return [l for l in levels if l.number != 1]
        return levels


class ParkingLot:
    def __init__(self, levels):
        self.levels = levels
        self.parked = {}
        self.strategy: SpotStrategy = BestFit()
        self.rule = StaffRule()

    def park(self, v):
        if v.plate in self.parked:
            raise ValueError(f"{v.plate} is already parked")
        spot = self.strategy.choose(self.rule.levels_for(self.levels, v), v)
        if spot is None:
            return f"refused: no spot for {v.size}"
        spot.vehicle = v
        self.parked[v.plate] = spot
        return f"{v.plate} → {spot.id} ({spot.size})"

    def leave(self, plate):
        spot = self.parked.get(plate)
        if spot is None:
            raise ValueError(f"{plate} is not parked here")
        spot.vehicle = None
        del self.parked[plate]
        return f"{plate} left {spot.id}"

    def board(self):
        free = []
        for size in ORDER:
            n = sum(1 for l in self.levels for s in l.spots if s.size == size and s.vehicle is None)
            free.append(f"{size}:{n}")
        return f"free {' '.join(free)}"


def simulate(script):
    lot = None

    def need():
        if lot is None:
            raise ValueError("Build the lot first")
        return lot

    out = []
    for o in script:
        op = o["op"]
        if op == "lot":
            lot = ParkingLot([Level(i + 1, layout) for i, layout in enumerate(o["levels"])])
            out.append(f"lot with {len(o['levels'])} level(s)")
        elif op == "strategy":
            need().strategy = BestFit() if o["name"] == "best" else FirstFit()
            out.append(f"strategy {o['name']}")
        elif op == "park":
            out.append(need().park(Vehicle(o["plate"], o["size"], o.get("staff") is True)))
        elif op == "day":
            weekday = o.get("weekday") is True
            need().rule.weekday = weekday
            out.append("weekday: level 1 staff only" if weekday else "weekend: all levels open")
        elif op == "leave":
            out.append(need().leave(o["plate"]))
        elif op == "board":
            out.append(need().board())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
