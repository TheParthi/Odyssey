from typing import Any, List, Optional

def solve(n: int, batteries: List[int]) -> int:
    total = sum(batteries)
    lo, hi, best = 1, total // n, 0
    while lo <= hi:
        mid = (lo + hi) // 2
        power = 0
        for b in batteries:
            power += min(b, mid)
        if power >= n * mid:
            best = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return best
