from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    lo, hi = max(nums), sum(nums)
    while lo < hi:
        cap = (lo + hi) // 2
        parts, s = 1, 0
        for x in nums:
            if s + x > cap:
                parts += 1
                s = x
            else:
                s += x
        if parts <= k:
            hi = cap
        else:
            lo = cap + 1
    return lo
