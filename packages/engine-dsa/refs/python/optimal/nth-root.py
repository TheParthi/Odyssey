from typing import Any, List, Optional

def solve(N: int, M: int) -> int:
    lo, hi = 1, M
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        p = mid ** N
        if p == M:
            return mid
        if p < M:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
