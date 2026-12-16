# Planted bug: waiting exactly the timeout counts as a timeout (>= instead of >).
"""sd-060 Connection pool: take the earliest-free connection; time out if the wait would exceed the limit."""
import math


def solve(input):
    size, timeout = input["poolSize"], input["acquireTimeoutMs"]
    if isinstance(size, bool) or size != int(size) or size < 1 or not timeout >= 0:
        raise ValueError("poolSize must be ≥ 1 and acquireTimeoutMs ≥ 0")
    free_at = [-math.inf] * int(size)
    last = -math.inf
    out = []
    for r in input["requests"]:
        at = r["at"]
        if at < last:
            raise ValueError("Requests must be in arrival order")
        last = at
        if not r["holdMs"] > 0:
            raise ValueError(f"{r['id']}: holdMs must be positive")
        slot = 0
        for i in range(1, len(free_at)):
            if free_at[i] < free_at[slot]:
                slot = i
        start = max(at, free_at[slot])
        waited = start - at
        if waited >= timeout:
            out.append({"id": r["id"], "status": "timeout", "waitedMs": timeout})
            continue
        free_at[slot] = start + r["holdMs"]
        out.append({"id": r["id"], "status": "ok", "waitedMs": waited})
    return out
