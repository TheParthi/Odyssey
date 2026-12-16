# Planted bug: among keys used equally often, the LFU victim is the most recently used one instead of the least recently used.
# LRU Cache (lld-40): the reference design in Python.
# A map from key to entry, and an eviction policy that keeps its own doubly linked list.
from abc import ABC, abstractmethod


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


def js(v):
    """Format a value the way JavaScript's String(v) does."""
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)


class ListNode:
    def __init__(self, key):
        self.key = key
        self.prev = None
        self.next = None

    def unlink(self):
        """Splices this node out of whatever list holds it."""
        if self.prev is not None:
            self.prev.next = self.next
        if self.next is not None:
            self.next.prev = self.prev
        self.prev = None
        self.next = None


class DoublyLinkedList:
    """Doubly linked list with sentinels: every operation is O(1). Head side = most recent."""

    def __init__(self):
        self.head = ListNode("<head>")
        self.tail = ListNode("<tail>")
        self.head.next = self.tail
        self.tail.prev = self.head

    def add_front(self, n):
        n.prev = self.head
        n.next = self.head.next
        if self.head.next is not None:
            self.head.next.prev = n
        self.head.next = n

    def remove(self, n):
        n.unlink()

    def last(self):
        n = self.tail.prev
        return None if n is self.head else n

    def keys(self):
        out = []
        n = self.head.next
        while n is not None and n is not self.tail:
            out.append(n.key)
            n = n.next
        return out


class EvictionPolicy(ABC):
    name = ""

    @abstractmethod
    def inserted(self, key): ...

    @abstractmethod
    def accessed(self, key): ...

    @abstractmethod
    def removed(self, key): ...

    @abstractmethod
    def victim(self): ...

    @abstractmethod
    def order(self): ...


class ListPolicy(EvictionPolicy):
    """Shared bookkeeping: a list ordered newest-first and a map from key to node."""

    def __init__(self):
        self.list = DoublyLinkedList()
        self.nodes = {}

    def inserted(self, key):
        n = ListNode(key)
        self.nodes[key] = n
        self.list.add_front(n)

    def removed(self, key):
        n = self.nodes.get(key)
        if n is None:
            return
        self.list.remove(n)
        del self.nodes[key]

    def victim(self):
        n = self.list.last()
        return None if n is None else n.key

    def order(self):
        return self.list.keys()


class LruPolicy(ListPolicy):
    name = "LRU"

    def accessed(self, key):
        # Using a key makes it the most recent: move its node to the front.
        n = self.nodes.get(key)
        if n is None:
            return
        self.list.remove(n)
        self.list.add_front(n)


class FifoPolicy(ListPolicy):
    name = "FIFO"

    def accessed(self, key):
        # Insertion order only: reads and updates do not change who leaves first.
        pass


class LfuPolicy(ListPolicy):
    """Least frequently used: each key counts its uses; the victim has the lowest count, and among
    equal counts the least recently used (the list is still kept newest-first)."""

    name = "LFU"

    def __init__(self):
        super().__init__()
        self.uses = {}

    def inserted(self, key):
        super().inserted(key)
        self.uses[key] = 1

    def removed(self, key):
        super().removed(key)
        self.uses.pop(key, None)

    def accessed(self, key):
        n = self.nodes.get(key)
        if n is None:
            return
        self.uses[key] = self.uses.get(key, 0) + 1
        self.list.remove(n)
        self.list.add_front(n)

    def victim(self):
        best = None
        for k in self.list.keys():
            if best is None or self.uses[k] < self.uses[best]:
                best = k
        return best

    def order(self):
        return sorted(self.list.keys(), key=lambda k: -self.uses[k])


class Entry:
    def __init__(self, value, expires_at):
        self.value = value
        self.expires_at = expires_at

    def expired(self, at):
        return self.expires_at is not None and at >= self.expires_at


class Cache:
    def __init__(self, capacity, policy):
        self.capacity = capacity
        self.policy = policy
        self.entries = {}
        self.hits = 0
        self.misses = 0
        self.evictions = 0
        self.clock = 0
        if not is_int(capacity) or capacity < 1:
            raise ValueError("Capacity must be at least 1")

    def get(self, key, at):
        self.advance(at)
        e = self.entries.get(key)
        if e is None:
            self.misses += 1
            return f"get {key} → miss"
        # Expiry is lazy: an entry is removed when someone reads it after its time.
        if e.expired(at):
            self.drop(key)
            self.misses += 1
            return f"get {key} → miss (expired)"
        self.hits += 1
        self.policy.accessed(key)
        return f"get {key} → {js(e.value)}"

    def put(self, key, value, at, ttl):
        self.advance(at)
        if ttl is not None and (not is_int(ttl) or ttl < 1):
            raise ValueError("TTL must be a positive whole number")
        expires_at = None if ttl is None else at + ttl
        existing = self.entries.get(key)
        if existing is not None:
            existing.value = value
            existing.expires_at = expires_at
            self.policy.accessed(key)
            return f"put {key}={js(value)} (updated)"
        note = ""
        if len(self.entries) >= self.capacity:
            victim = self.policy.victim()
            if victim is not None:
                self.drop(victim)
                self.evictions += 1
                note = f" (evicted {victim})"
        self.entries[key] = Entry(value, expires_at)
        self.policy.inserted(key)
        return f"put {key}={js(value)}{note}"

    def stats(self):
        keys = self.policy.order()
        listed = f": {', '.join(js(k) for k in keys)}" if keys else ""
        return f"hits {self.hits}, misses {self.misses}, evictions {self.evictions}, size {len(keys)}{listed}"

    def drop(self, key):
        self.entries.pop(key, None)
        self.policy.removed(key)

    def advance(self, at):
        if not is_int(at) or at < self.clock:
            raise ValueError("Time must not go backwards")
        self.clock = at


def simulate(script):
    cache = None
    out = []

    def need():
        if cache is None:
            raise ValueError("Configure the cache first")
        return cache

    for o in script:
        op = o["op"]
        if op == "config":
            make = {"lru": LruPolicy, "fifo": FifoPolicy, "lfu": LfuPolicy}.get(o.get("policy"))
            if make is None:
                raise ValueError(f"Unknown policy {js(o.get('policy', 'undefined'))}")
            policy = make()
            cache = Cache(o.get("capacity"), policy)
            out.append(f"{policy.name} cache, capacity {o['capacity']}")
        elif op == "put":
            out.append(need().put(o["key"], o.get("value"), o.get("at"), o.get("ttl")))
        elif op == "get":
            out.append(need().get(o["key"], o.get("at")))
        elif op == "stats":
            out.append(need().stats())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
