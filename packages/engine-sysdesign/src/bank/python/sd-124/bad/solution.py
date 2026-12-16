# Planted bug: an entry is kept until strictly after its expiry, so an id seen again exactly at expiry is called a duplicate.
"""sd-124 Stream de-duplication with a TTL: remember each id until it expires; state size is bounded by the TTL."""
import math


def solve(input):
    ttl = input["ttl"]
    if not ttl > 0:
        raise ValueError("ttl must be positive")
    seen = {}
    max_state = 0
    last_t = -math.inf
    results = []
    for e in input["events"]:
        t = e["t"]
        if t < last_t:
            raise ValueError("Events must be in time order")
        last_t = t
        seen = {k: exp for k, exp in seen.items() if exp >= t}
        dup = e["id"] in seen
        if not dup:
            seen[e["id"]] = t + ttl
        max_state = max(max_state, len(seen))
        results.append("dup" if dup else "new")
    return {"results": results, "maxState": max_state}
