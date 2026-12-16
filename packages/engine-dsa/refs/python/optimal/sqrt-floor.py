from typing import Any, List, Optional

def solve(n: int) -> int:
    ans = 0
    lo, hi = 1, n
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if mid * mid <= n:
            ans = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return ans
