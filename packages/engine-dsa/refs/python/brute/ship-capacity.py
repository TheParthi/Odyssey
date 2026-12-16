from typing import List


def solve(weights: List[int], days: int) -> int:
    low, total = max(weights), sum(weights)
    for cap in range(low, total):
        used, load = 1, 0
        for w in weights:
            if load + w > cap:
                used += 1
                load = 0
            load += w
        if used <= days:
            return cap
    return total
