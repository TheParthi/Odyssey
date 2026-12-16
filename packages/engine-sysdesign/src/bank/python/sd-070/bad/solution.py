# Planted bug: the capacity check opens a new shard when a load exactly reaches the cap (>= instead of >), so the binary search overshoots the minimum max load.
"""sd-070 Range shards: binary search the smallest max load, then cut greedily (leaving one range per remaining shard)."""
import math


def solve(input):
    w, k = input["weights"], input["shards"]
    if isinstance(k, bool) or k != int(k) or k < 1 or k > len(w):
        raise ValueError("Shard count must be between 1 and the number of ranges")
    if any(x < 0 for x in w):
        raise ValueError("Loads must be non-negative")

    def fits(cap):
        used, total = 1, 0
        for x in w:
            if total + x >= cap:
                used += 1
                total = x
            else:
                total += x
        return used <= k

    lo, hi = max(w), sum(w)
    while lo < hi:
        mid = math.floor((lo + hi) / 2)
        if fits(mid):
            hi = mid
        else:
            lo = mid + 1
    starts, loads = [], []
    total = 0
    for i, x in enumerate(w):
        must_cut = len(w) - i == k - len(starts)
        if not starts or total + x > lo or must_cut:
            if starts:
                loads.append(total)
            starts.append(i)
            total = 0
        total += x
    loads.append(total)
    return {"maxLoad": lo, "starts": starts, "loads": loads}
