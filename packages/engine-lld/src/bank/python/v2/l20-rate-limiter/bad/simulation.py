# Planted bug: the factory forgets the client's plan for the sliding log and builds it with the default limit.
# Rate Limiter (lld-20): the reference design in Python.
# Time is passed in, never read from a clock, so every decision is exact and testable.
import math
from abc import ABC, abstractmethod
from dataclasses import dataclass


def num(x):
    if isinstance(x, float) and x.is_integer():
        return str(int(x))
    return str(x)


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


@dataclass
class Decision:
    allowed: bool
    remaining: int
    retry_in_ms: int

    def __str__(self):
        if self.allowed:
            return f"allowed (remaining {num(self.remaining)})"
        return f"rejected (retry in {num(self.retry_in_ms)} ms)"


class Limiter(ABC):
    @abstractmethod
    def try_acquire(self, at): ...


class FixedWindow(Limiter):
    def __init__(self, limit, w):
        self.limit = limit
        self.w = w
        self.window = -1
        self.count = 0

    def try_acquire(self, at):
        current = math.floor(at / self.w)
        if current != self.window:
            self.window = current
            self.count = 0
        if self.count >= self.limit:
            return Decision(False, 0, (current + 1) * self.w - at)
        self.count += 1
        return Decision(True, self.limit - self.count, 0)


class SlidingLog(Limiter):
    def __init__(self, limit, w):
        self.limit = limit
        self.w = w
        self.log = []

    def try_acquire(self, at):
        # Keep only requests inside the last w milliseconds: (at - w, at].
        while self.log and self.log[0] <= at - self.w:
            self.log.pop(0)
        if len(self.log) >= self.limit:
            return Decision(False, 0, self.log[0] + self.w - at)
        self.log.append(at)
        return Decision(True, self.limit - len(self.log), 0)


class TokenBucket(Limiter):
    """Tokens are stored multiplied by w so refills stay whole numbers: one token = w units, refill = limit units per ms."""

    def __init__(self, limit, w):
        self.limit = limit
        self.w = w
        self.units = limit * w
        self.last = None

    def try_acquire(self, at):
        if self.last is not None:
            self.units = min(self.limit * self.w, self.units + (at - self.last) * self.limit)
        self.last = at
        if self.units < self.w:
            return Decision(False, 0, math.ceil((self.w - self.units) / self.limit))
        self.units -= self.w
        return Decision(True, math.floor(self.units / self.w), 0)


class LimiterFactory:
    def __init__(self, algorithm, limit, window_ms):
        self.algorithm = algorithm
        self.limit = limit
        self.window_ms = window_ms
        self.plans = {}  # a client's own limit (its plan)
        if algorithm not in ("fixed", "sliding", "bucket"):
            raise ValueError(f"Unknown algorithm {algorithm}")
        if not is_int(limit) or limit < 1 or not is_int(window_ms) or window_ms < 1:
            raise ValueError("Limit and window must be positive whole numbers")

    def set_plan(self, client, limit):
        if not is_int(limit) or limit < 1:
            raise ValueError("Limit and window must be positive whole numbers")
        self.plans[client] = limit

    def create(self, client):
        limit = self.plans.get(client, self.limit)
        if self.algorithm == "fixed":
            return FixedWindow(limit, self.window_ms)
        if self.algorithm == "sliding":
            return SlidingLog(self.limit, self.window_ms)
        return TokenBucket(limit, self.window_ms)


@dataclass
class Entry:
    limiter: Limiter
    last: int


class RateLimiter:
    def __init__(self, factory):
        self.factory = factory
        self.per_client = {}

    def plan(self, client, limit):
        if client in self.per_client:
            raise ValueError(f"Plan must be set before {client}'s first request")
        self.factory.set_plan(client, limit)
        return f"{client}: {num(limit)} per {num(self.factory.window_ms)} ms"

    def request(self, client, at):
        entry = self.per_client.get(client)
        if entry is None:
            entry = Entry(self.factory.create(client), at)
            self.per_client[client] = entry
        if at < entry.last:
            raise ValueError(f"Time went backwards for {client}")
        entry.last = at
        return f"{client}@{num(at)}: {entry.limiter.try_acquire(at)}"


def simulate(script):
    rl = None
    out = []
    for o in script:
        op = o.get("op")
        if op == "config":
            rl = RateLimiter(LimiterFactory(o.get("algorithm"), o.get("limit"), o.get("windowMs")))
            out.append(f"{o.get('algorithm')}: {num(o.get('limit'))} per {num(o.get('windowMs'))} ms")
        elif op == "plan":
            if rl is None:
                raise ValueError("Configure the limiter first")
            out.append(rl.plan(o.get("client"), o.get("limit")))
        elif op == "request":
            if rl is None:
                raise ValueError("Configure the limiter first")
            out.append(rl.request(o.get("client"), o.get("at")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
