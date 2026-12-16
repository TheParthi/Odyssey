# Planted bug: the AllOf filter accepts a message when any one attribute matches, not all of them.
# Pub Sub System (lld-42): the reference design in Python.
# Each subscription has its own queue; one message in flight; three failed attempts dead-letter it.
from abc import ABC, abstractmethod
from collections import deque
from dataclasses import dataclass

MAX_ATTEMPTS = 3

_MISSING = object()


def js(v):
    """Format a value the way JavaScript's String(v) does."""
    if isinstance(v, bool):
        return "true" if v else "false"
    if v is None:
        return "null"
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)


@dataclass
class Message:
    id: str
    topic: str
    body: object
    attrs: dict

    def attr(self, key):
        return self.attrs.get(key, _MISSING)


class MessageFilter(ABC):
    @abstractmethod
    def matches(self, m): ...

    @abstractmethod
    def describe(self): ...


class AcceptAll(MessageFilter):
    def matches(self, m):
        return True

    def describe(self):
        return "all messages"


class AttributeFilter(MessageFilter):
    def __init__(self, key, value):
        self.key = key
        self.value = value

    def matches(self, m):
        v = m.attr(self.key)
        return v is not _MISSING and isinstance(v, bool) == isinstance(self.value, bool) and v == self.value

    def describe(self):
        return f"only {self.condition()}"

    def condition(self):
        """The key=value this filter checks."""
        return f"{self.key}={js(self.value)}"


class AllOf(MessageFilter):
    """Composite: a message passes only when every part matches."""

    def __init__(self, parts):
        self.parts: list[AttributeFilter] = parts

    def matches(self, m):
        return any(p.matches(m) for p in self.parts)

    def describe(self):
        return "only " + " and ".join(p.condition() for p in self.parts)


@dataclass
class DeadLetter:
    sub: str
    msg: Message


class DeadLetterQueue:
    def __init__(self):
        self.items = []

    def add(self, sub, msg):
        self.items.append(DeadLetter(sub, msg))

    def list(self):
        if not self.items:
            return "dead letters: none"
        parts = [f'{x.sub}/{x.msg.id} "{js(x.msg.body)}"' for x in self.items]
        return f"dead letters: {', '.join(parts)}"


class Subscription:
    def __init__(self, name, topic, filter):
        self.name = name
        self.topic = topic
        self.filter = filter
        self.queue = deque()
        self.in_flight = None
        self.attempts = {}
        self.acked = 0
        self.dead = 0

    def offer(self, m):
        if not self.filter.matches(m):
            return False
        self.queue.append(m)
        return True

    def pull(self):
        if self.in_flight is not None:
            return f"refused: {self.name} must ack or nack {self.in_flight.id} first"
        if not self.queue:
            return f"{self.name}: nothing to pull"
        m = self.queue.popleft()
        n = self.attempts.get(m.id, 0) + 1
        self.attempts[m.id] = n
        self.in_flight = m
        return f"{self.name} ← {m.id} \"{js(m.body)}\" (attempt {n})"

    def ack(self):
        m = self.in_flight
        if m is None:
            return f"refused: {self.name} has nothing in flight"
        self.in_flight = None
        self.acked += 1
        return f"{self.name} acked {m.id}"

    def nack(self, dlq):
        m = self.in_flight
        if m is None:
            return f"refused: {self.name} has nothing in flight"
        self.in_flight = None
        n = self.attempts.get(m.id, 0)
        if n >= MAX_ATTEMPTS:
            dlq.add(self.name, m)
            self.dead += 1
            return f"{self.name} nacked {m.id}; dead-lettered after {n} attempts"
        # Back to the head, not the tail, so this subscription still sees messages in publish order.
        self.queue.appendleft(m)
        return f"{self.name} nacked {m.id}; redeliver (attempt {n} of {MAX_ATTEMPTS})"

    def undelivered(self):
        return len(self.queue) + (0 if self.in_flight is None else 1)

    def stats(self):
        flying = "0" if self.in_flight is None else "1"
        return f"{self.name}: {len(self.queue)} queued, {flying} in flight, {self.acked} acked, {self.dead} dead-lettered"


class Topic:
    def __init__(self, name):
        self.name = name
        self.log = []
        self.subscribers = []

    def append(self, m):
        self.log.append(m)
        return [s.name for s in self.subscribers if s.offer(m)]

    def retained(self):
        return self.log


class Broker:
    def __init__(self):
        self.topics = {}
        self.subs = {}
        self.dlq = DeadLetterQueue()
        self.seq = 0

    def create_topic(self, name):
        if name in self.topics:
            return f"refused: topic {name} exists"
        self.topics[name] = Topic(name)
        return f"topic {name} created"

    def subscribe(self, name, topic_name, filter, from_start):
        topic = self.topic(topic_name)
        if name in self.subs:
            return f"refused: subscription {name} exists"
        if isinstance(filter, list):
            if not filter:
                raise ValueError("A filter list needs at least one filter")
            f = AllOf([AttributeFilter(x.get("key"), x.get("value")) for x in filter])
        else:
            f = AcceptAll() if filter is None else AttributeFilter(filter.get("key"), filter.get("value"))
        s = Subscription(name, topic_name, f)
        replayed = 0
        if from_start:
            for m in topic.retained():
                if s.offer(m):
                    replayed += 1
        topic.subscribers.append(s)
        self.subs[name] = s
        tail = f"; replayed {replayed}" if from_start else ""
        return f"{name} subscribed to {topic_name} ({s.filter.describe()}){tail}"

    def publish(self, topic_name, body, attrs):
        topic = self.topic(topic_name)
        self.seq += 1
        to = topic.append(Message(f"m{self.seq}", topic_name, body, attrs))
        return f"m{self.seq} on {topic_name} → {'no subscribers' if not to else ', '.join(to)}"

    def unsubscribe(self, name):
        s = self.sub(name)
        topic = self.topic(s.topic)
        topic.subscribers.remove(s)
        del self.subs[name]
        return f"{name} unsubscribed ({s.undelivered()} undelivered dropped)"

    def sub(self, name):
        s = self.subs.get(name)
        if s is None:
            raise ValueError(f"Unknown subscription {name}")
        return s

    def dead_letters(self):
        return self.dlq

    def topic(self, name):
        x = self.topics.get(name)
        if x is None:
            raise ValueError(f"Unknown topic {name}")
        return x


def simulate(script):
    b = Broker()
    out = []
    for o in script:
        op = o["op"]
        if op == "topic":
            out.append(b.create_topic(o["name"]))
        elif op == "subscribe":
            from_start = o.get("fromStart")
            out.append(b.subscribe(o["sub"], o["topic"], o.get("filters") if o.get("filters") is not None else o.get("filter"), False if from_start is None else from_start))
        elif op == "publish":
            attrs = o.get("attrs")
            out.append(b.publish(o["topic"], o.get("body"), {} if attrs is None else attrs))
        elif op == "pull":
            out.append(b.sub(o["sub"]).pull())
        elif op == "ack":
            out.append(b.sub(o["sub"]).ack())
        elif op == "nack":
            out.append(b.sub(o["sub"]).nack(b.dead_letters()))
        elif op == "unsubscribe":
            out.append(b.unsubscribe(o["sub"]))
        elif op == "stats":
            out.append(b.sub(o["sub"]).stats())
        elif op == "dlq":
            out.append(b.dead_letters().list())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
