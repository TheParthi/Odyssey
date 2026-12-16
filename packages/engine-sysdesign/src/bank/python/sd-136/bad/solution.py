# Planted bug: the median bucket needs strictly more than half the observations (> instead of >=).
"""sd-136 Aggregate cumulative histograms: add bucket counts across instances (same bounds), derive per-bucket counts and the median bucket."""
import math


def solve(input):
    instances = input["instances"]
    if len(instances) == 0:
        raise ValueError("At least one instance is needed")
    bounds = [b["le"] for b in instances[0]]
    if not bounds or bounds[-1] != math.inf:
        raise ValueError("The last bucket must be le = +Inf")
    sums = [0] * len(bounds)
    for k, inst in enumerate(instances):
        if len(inst) != len(bounds) or any(b["le"] != bounds[i] for i, b in enumerate(inst)):
            raise ValueError(f"Instance {k} has different bucket boundaries")
        for i, b in enumerate(inst):
            if i > 0 and b["count"] < inst[i - 1]["count"]:
                raise ValueError(f"Instance {k}: buckets must be cumulative")
            sums[i] += b["count"]
    cumulative = [{"le": le, "count": sums[i]} for i, le in enumerate(bounds)]
    per_bucket = [c - (sums[i - 1] if i > 0 else 0) for i, c in enumerate(sums)]
    total = sums[-1]
    p50 = next((b["le"] for b in cumulative if b["count"] > total / 2), math.inf)
    return {"cumulative": cumulative, "perBucket": per_bucket, "total": total, "p50Bucket": p50}
