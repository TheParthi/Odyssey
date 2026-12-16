# Planted bug: an entry is still served at exactly its expiry time (<= instead of <).
"""sd-045 Coalescing cache misses: concurrent misses for a key wait on the one fetch in flight."""
import math


def solve(input):
    fetch_ms, ttl_ms = input["fetchMs"], input["ttlMs"]
    if not fetch_ms > 0 or not ttl_ms > 0:
        raise ValueError("fetchMs and ttlMs must be positive")
    state = {}
    fetches = 0
    last = -math.inf
    results = []
    for g in input["gets"]:
        at, key = g["at"], g["key"]
        if at < last:
            raise ValueError("gets must be in time order")
        last = at
        s = state.get(key)
        if s is not None and s[0] <= at <= s[1]:
            results.append("hit")
        elif s is not None and at < s[0] and input["coalesce"]:
            results.append("miss-wait")
        else:
            fetches += 1
            ready_at = at + fetch_ms
            state[key] = (ready_at, ready_at + ttl_ms)
            results.append("miss-fetch")
    return {"results": results, "backendFetches": fetches}
