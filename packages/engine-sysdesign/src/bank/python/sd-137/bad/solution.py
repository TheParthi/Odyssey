# Planted bug: the rank is rounded down instead of up.
"""sd-137 Nearest-rank percentiles: rank = ceil(p/100 × n) in the sorted values; compare with the mean."""
import math


def solve(input):
    values = input["values"]
    n = len(values)
    if n == 0:
        raise ValueError("No values")
    ordered = sorted(values)
    percentiles = []
    for p in input["ps"]:
        if not 0 < p <= 100:
            raise ValueError("Each percentile must be in (0, 100]")
        rank = max(1, math.floor((p / 100) * n))
        percentiles.append({"p": p, "rank": rank, "value": ordered[rank - 1]})
    total = 0
    for v in ordered:
        total += v
    return {"percentiles": percentiles, "mean": total / n}
