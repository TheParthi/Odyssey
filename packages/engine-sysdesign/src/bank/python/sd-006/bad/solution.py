# Planted bug: a stage's limit ignores calls per request (raw capacity is used as the limit).
"""sd-006 Capacity bottlenecks: each stage's load, utilisation and limit; the lowest limit is the bottleneck."""
import sys


def solve(input):
    if not input["stages"]:
        raise ValueError("Give at least one stage")
    offered = input["offeredRps"]
    if not offered >= 0:
        raise ValueError("offeredRps must not be negative")
    stages = []
    for s in input["stages"]:
        capacity, calls = s["capacityRps"], s["callsPerRequest"]
        if not capacity > 0 or not calls >= 0:
            raise ValueError(f"{s['name']}: capacity must be positive and calls per request not negative")
        load = offered * calls
        limit = capacity
        stages.append({"name": s["name"], "loadRps": load, "utilisation": load / capacity, "limitRps": limit})
    worst = min(stages, key=lambda s: s["limitRps"])  # min keeps the first of equals
    return {
        "stages": stages,
        "bottleneck": worst["name"],
        "maxSustainableRps": worst["limitRps"],
        "overloaded": [s["name"] for s in stages if s["utilisation"] > 1],
    }
