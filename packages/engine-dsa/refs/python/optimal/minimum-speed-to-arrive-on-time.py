from typing import Any, List, Optional
import math

def solve(dist: List[int], hour: float) -> int:
    n = len(dist)
    budget = math.floor(hour * 100 + 0.5)
    lo, hi, best = 1, 100 * max(dist), -1
    while lo <= hi:
        mid = (lo + hi) // 2
        whole = 0
        for i in range(n - 1):
            whole += -(-dist[i] // mid)
        if (whole * mid + dist[n - 1]) * 100 <= budget * mid:
            best = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return best
