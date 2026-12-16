# Planted bug: a slot whose call ends exactly now is still counted as busy.
"""sd-113 Bulkhead admission: each pool has its own concurrency limit, so one slow dependency cannot take every slot."""
import math


def solve(input):
    pools = input["pools"]
    active = {p: [] for p in pools}
    rejected = {p: 0 for p in pools}
    last_t = -math.inf
    results = []
    for r in input["requests"]:
        if r["t"] < last_t:
            raise ValueError("Requests must be in time order")
        last_t = r["t"]
        if r["pool"] not in active:
            raise ValueError(f"Unknown pool {r['pool']}")
        still = [e for e in active[r["pool"]] if e >= r["t"]]
        active[r["pool"]] = still
        if len(still) < pools[r["pool"]]:
            still.append(r["t"] + r["duration"])
            results.append("admitted")
        else:
            rejected[r["pool"]] += 1
            results.append("rejected")
    return {"results": results, "rejected": rejected}
