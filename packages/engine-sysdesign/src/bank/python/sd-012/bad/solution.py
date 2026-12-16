# Planted bug: an entry is still served at exactly its expiry time (>= kept instead of >).
"""sd-012 DNS TTL cache: entries expire at put time + TTL; when full, evict the entry closest to expiry."""
import math


def solve(input):
    capacity = input["capacity"]
    if isinstance(capacity, bool) or capacity != int(capacity) or capacity < 1:
        raise ValueError("capacity must be a whole number ≥ 1")
    entries = {}  # name -> (address, expires_at), in insertion order
    results = []
    now = -math.inf
    for op in input["ops"]:
        if op["at"] < now:
            raise ValueError(f"Time went backwards at {op['op']} {op['name']}")
        now = op["at"]
        name = op["name"].lower()
        entries = {n: e for n, e in entries.items() if e[1] >= now}
        if op["op"] == "put":
            ttl = op["ttl"]
            if not ttl >= 0:
                raise ValueError(f"TTL for {name} must not be negative")
            if ttl == 0:
                continue
            if name not in entries and len(entries) >= capacity:
                victim, soonest = None, math.inf
                for n, e in entries.items():
                    if e[1] < soonest:
                        soonest, victim = e[1], n
                if victim is not None:
                    del entries[victim]
            entries[name] = (op["address"], now + ttl)
        else:
            hit = entries.get(name)
            results.append(None if hit is None else hit[0])
    return results
