# Planted bug: the walk phase is entered after every all-red, not only after the last phase of the cycle.
# Traffic Signal Control System (lld-36): the reference design in Python.
# State pattern: each signal state knows how long it lasts and what comes next.
import math
from abc import ABC, abstractmethod

INF = math.inf


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


class SignalState(ABC):
    @abstractmethod
    def describe(self): ...

    @abstractmethod
    def duration(self, c): ...

    @abstractmethod
    def next(self, c): ...


class GreenState(SignalState):
    def __init__(self, phase):
        self.phase = phase

    def describe(self):
        return "green"

    def duration(self, c):
        # An emergency vehicle's direction stays green until the emergency is cleared.
        return INF if c.preempt == self.phase else c.phase(self.phase)["green"]

    def next(self, c):
        return YellowState(self.phase)


class YellowState(SignalState):
    def __init__(self, phase):
        self.phase = phase

    def describe(self):
        return "yellow"

    def duration(self, c):
        return c.phase(self.phase)["yellow"]

    def next(self, c):
        # Maintenance requested during this yellow: the junction flashes red once the yellow ends.
        if c.to_flash:
            c.to_flash = False
            return FlashingState()
        return AllRedState(c.preempt if c.preempt is not None else (self.phase + 1) % len(c.phases))


class AllRedState(SignalState):
    """A short all-red gap clears the junction before the next direction moves."""

    def __init__(self, upcoming):
        self.upcoming = upcoming

    def describe(self):
        return "all red"

    def duration(self, c):
        return c.all_red

    def next(self, c):
        # The cycle has ended when the upcoming phase is the first one again: pedestrians cross then.
        if c.preempt is None and c.walk > 0:
            return WalkState()
        return GreenState(c.preempt if c.preempt is not None else self.upcoming)


class WalkState(SignalState):
    """Every vehicle phase is red while pedestrians cross; then the cycle starts again."""

    def describe(self):
        return "pedestrians walk"

    def duration(self, c):
        return c.walk

    def next(self, c):
        return GreenState(c.preempt if c.preempt is not None else 0)


class FlashingState(SignalState):
    def describe(self):
        return "flashing red"

    def duration(self, c):
        return INF

    def next(self, c):
        return self


class Controller:
    def __init__(self, phases, all_red, walk=None):
        self.phases = phases
        self.all_red = all_red
        self.walk = 0 if walk is None else walk
        if not is_int(self.walk) or self.walk < 0:
            raise ValueError("Walk must be a whole number of seconds")
        self.now = 0
        self.preempt = None
        self.to_flash = False
        if len(phases) < 2:
            raise ValueError("A junction needs at least two phases")
        for p in phases:
            g, y = p.get("green"), p.get("yellow")
            if not is_int(g) or g < 1 or not is_int(y) or y < 1:
                raise ValueError("Green and yellow must be positive whole seconds")
        if not is_int(all_red) or all_red < 0:
            raise ValueError("All-red must be a whole number of seconds")
        self.state = GreenState(0)
        self.left = self.state.duration(self)

    def phase(self, i):
        if i is None or i < 0 or i >= len(self.phases):
            raise ValueError(f"No phase {i}")
        return self.phases[i]

    def index(self, name):
        for i, p in enumerate(self.phases):
            if p["name"] == name:
                return i
        raise ValueError(f"Unknown phase {name}")

    def label(self, s=None):
        s = self.state if s is None else s
        if isinstance(s, (GreenState, YellowState)):
            return f"{self.phase(s.phase)['name']} {s.describe()}"
        return s.describe()

    def tick(self, seconds):
        if not is_int(seconds) or seconds < 0:
            raise ValueError("Seconds must be a whole number of at least 0")
        changes = []
        rest = seconds
        while rest >= self.left:
            rest -= self.left
            self.now += self.left
            self.enter(self.state.next(self))
            held = " (held)" if self.left == INF and isinstance(self.state, GreenState) else ""
            changes.append(f"t={self.now} {self.label()}{held}")
        self.left -= rest
        self.now += rest
        return f"no change (t={self.now})" if not changes else "; ".join(changes)

    def status(self):
        if isinstance(self.state, FlashingState):
            return f"t={self.now}: flashing red"
        if self.left == INF:
            return f"t={self.now}: {self.label()} (held for emergency)"
        return f"t={self.now}: {self.label()} ({self.left} s left)"

    def emergency(self, name):
        target = self.index(name)
        if isinstance(self.state, FlashingState) or self.to_flash:
            return "refused: signal is in maintenance"
        if self.preempt is not None:
            return f"refused: emergency for {self.phase(self.preempt)['name']} already active"
        self.preempt = target
        if isinstance(self.state, GreenState):
            if self.state.phase == target:
                self.left = INF
                return f"emergency for {name}: {name} green held"
            # Cut the current green short, but never skip yellow: drivers need the warning.
            self.enter(YellowState(self.state.phase))
            return f"emergency for {name}: t={self.now} {self.label()}"
        return f"emergency for {name}: {name} green after {self.label()}"

    def clear(self):
        if self.preempt is None:
            return "refused: no emergency active"
        self.preempt = None
        if isinstance(self.state, GreenState) and self.left == INF:
            self.left = self.state.duration(self)
            return f"emergency cleared at t={self.now}: {self.label()} for {self.left} s"
        return f"emergency cleared at t={self.now}"

    def flash(self, on):
        if on:
            if isinstance(self.state, FlashingState) or self.to_flash:
                return "refused: already in maintenance"
            self.preempt = None
            # Never skip yellow: a green ends through yellow, and the junction flashes red after it.
            if isinstance(self.state, GreenState):
                self.enter(YellowState(self.state.phase))
            if isinstance(self.state, YellowState):
                self.to_flash = True
                return f"t={self.now} {self.label()} (entering maintenance)"
            self.enter(FlashingState())
            return f"t={self.now} {self.label()} (maintenance)"
        if self.to_flash:
            self.to_flash = False
            return f"t={self.now} maintenance cancelled: {self.label()}"
        if not isinstance(self.state, FlashingState):
            return "refused: not in maintenance"
        # Leave through an all-red gap: no direction goes green straight from flashing red.
        self.enter(AllRedState(0))
        return f"t={self.now} {self.label()} (leaving maintenance)"

    def enter(self, s):
        self.state = s
        self.left = s.duration(self)


def simulate(script):
    c = None
    out = []

    def need():
        if c is None:
            raise ValueError("Set up the junction first")
        return c

    for o in script:
        op = o["op"]
        if op == "setup":
            c = Controller(o["phases"], o.get("allRed"), o.get("walk"))
            total = sum(p["green"] + p["yellow"] + o["allRed"] for p in o["phases"]) + c.walk
            cycle = ", ".join(f"{p['name']} {p['green']}+{p['yellow']}" for p in o["phases"])
            walk = f", walk {c.walk}" if c.walk > 0 else ""
            out.append(f"cycle: {cycle}, all-red {o['allRed']}{walk} ({total} s)")
        elif op == "tick":
            out.append(need().tick(o.get("seconds")))
        elif op == "status":
            out.append(need().status())
        elif op == "emergency":
            out.append(need().emergency(o["phase"]))
        elif op == "clear":
            out.append(need().clear())
        elif op == "flash":
            out.append(need().flash(o.get("on")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
