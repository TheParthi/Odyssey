# Planted bug: entering fire mode adds the ground floor but keeps the cars' other stops, so cars still serve old calls.
# Elevator System (lld-10): the reference design in Python.
# Cars follow SCAN; hall calls go to the cheapest car chosen by a dispatcher.
from abc import ABC, abstractmethod


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


def js(x):
    """Format a number the way JavaScript's String(x) does for simple values."""
    if isinstance(x, float) and x.is_integer():
        return str(int(x))
    return str(x)


class Elevator:
    def __init__(self, id):
        self.id = id
        self.floor = 0
        self.direction = "idle"
        self.in_service = True
        self.stops = {}  # an insertion-ordered set of floors

    def heading(self):
        if len(self.stops) == 0:
            return "idle"
        above = any(s > self.floor for s in self.stops)
        below = any(s < self.floor for s in self.stops)
        if self.direction == "up" and above:
            return "up"
        if self.direction == "down" and below:
            return "down"
        nearest = sorted(self.stops, key=lambda s: (abs(s - self.floor), s))[0]
        return "up" if nearest > self.floor else "down"

    def tick(self):
        self.direction = self.heading()
        if self.direction == "idle":
            return None
        self.floor += 1 if self.direction == "up" else -1
        if self.floor not in self.stops:
            return None
        del self.stops[self.floor]
        if len(self.stops) == 0:
            self.direction = "idle"
        return self.floor


class Dispatcher(ABC):
    @abstractmethod
    def pick(self, cars, floor, floors): ...


class NearestCarDispatcher(Dispatcher):
    def pick(self, cars, floor, floors):
        best = None
        best_cost = float("inf")
        for car in cars:
            if not car.in_service:
                continue
            h = car.heading()
            towards = h == "idle" or (h == "up" and floor >= car.floor) or (h == "down" and floor <= car.floor)
            cost = abs(floor - car.floor) + (0 if towards else 2 * floors)
            if cost < best_cost:
                best = car
                best_cost = cost
        return best


class FireMode:
    """Fire mode: every car in service heads for the ground floor, and calls and buttons are refused."""

    def enter(self, cars):
        for car in cars:
            if car.floor != 0:
                car.stops[0] = True

    def refuse(self):
        return "refused: fire mode"


class Building:
    def __init__(self, floors, count, dispatcher):
        self.floors = floors
        self.dispatcher = dispatcher
        self.time = 0
        self.cars = [Elevator(f"E{i + 1}") for i in range(count)]
        self.fire = None

    def call(self, floor):
        self.check(floor)
        if self.fire is not None:
            return self.fire.refuse()
        car = self.dispatcher.pick(self.cars, floor, self.floors)
        if car is None:
            return "refused: no elevator available"
        if car.floor == floor and len(car.stops) == 0:
            return f"call {floor} → {car.id} (already there)"
        car.stops[floor] = True
        return f"call {floor} → {car.id}"

    def set_fire(self, on):
        if not on:
            if self.fire is None:
                raise ValueError("The building is not in fire mode")
            self.fire = None
            return "fire mode off"
        if self.fire is not None:
            return "already in fire mode"
        self.fire = FireMode()
        self.fire.enter([c for c in self.cars if c.in_service])
        return "fire mode on"

    def go(self, id, floor):
        self.check(floor)
        car = self.car(id)
        if self.fire is not None:
            return self.fire.refuse()
        if not car.in_service:
            return f"refused: {id} is out of service"
        if car.floor != floor:
            car.stops[floor] = True
        return f"{id} button {floor}"

    def outage(self, id):
        car = self.car(id)
        car.in_service = False
        moved = list(car.stops)
        car.stops.clear()
        car.direction = "idle"
        moves = []
        for f in moved:
            result = self.call(f)
            if result.startswith("refused"):
                moves.append(f"{f} unassigned")
            else:
                parts = result.split("→ ")
                moves.append(f"{f} → {parts[1] if len(parts) > 1 else ''}")
        return f"{id} out of service; {'no stops' if len(moves) == 0 else 'stops ' + ', '.join(moves)}"

    def step(self, times):
        if not is_whole(times) or times < 1:
            raise ValueError("Steps must be a positive whole number")
        events = []
        for _ in range(int(times)):
            self.time += 1
            for car in self.cars:
                opened = car.tick()
                if opened is not None:
                    events.append(f"t{self.time}: {car.id} opens at {opened}")
        status = ", ".join(f"{c.id}@{c.floor} {c.direction if c.in_service else 'out'}" for c in self.cars)
        return f"{'no stops' if len(events) == 0 else '; '.join(events)} | {status}"

    def check(self, floor):
        if not is_whole(floor) or floor < 0 or floor >= self.floors:
            raise ValueError(f"Floor {js(floor)} is outside 0..{self.floors - 1}")

    def car(self, id):
        c = next((x for x in self.cars if x.id == id), None)
        if c is None:
            raise ValueError(f"Unknown elevator {id}")
        return c


def simulate(script):
    b = None

    def need():
        if b is None:
            raise ValueError("Create the building first")
        return b

    out = []
    for o in script:
        op = o["op"]
        if op == "building":
            b = Building(o["floors"], o["cars"], NearestCarDispatcher())
            out.append(f"{o['floors']} floors, {o['cars']} car(s)")
        elif op == "fire":
            out.append(need().set_fire(o.get("on") is True))
        elif op == "call":
            out.append(need().call(o["floor"]))
        elif op == "go":
            out.append(need().go(o["car"], o["floor"]))
        elif op == "outage":
            out.append(need().outage(o["car"]))
        elif op == "step":
            out.append(need().step(o["times"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
