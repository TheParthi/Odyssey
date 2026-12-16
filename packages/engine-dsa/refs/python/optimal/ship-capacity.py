from typing import Any, List, Optional

def solve(weights: List[int], days: int) -> int:
    lo, hi = max(weights), sum(weights)
    ans = hi
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        used, load = 1, 0
        for w in weights:
            if load + w > mid:
                used += 1
                load = 0
            load += w
        if used <= days:
            ans = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return ans
