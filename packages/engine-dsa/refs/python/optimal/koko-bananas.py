from typing import Any, List, Optional

def solve(piles: List[int], h: int) -> int:
    lo, hi = 1, max(piles)
    ans = hi
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        hours = sum(-(-p // mid) for p in piles)
        if hours <= h:
            ans = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return ans
