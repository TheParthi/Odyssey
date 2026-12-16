from typing import Any, List, Optional

def solve(stalls: List[int], cows: int) -> int:
    s = sorted(stalls)
    lo, hi = 1, s[-1] - s[0]
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        placed, last = 1, s[0]
        for x in s[1:]:
            if x - last >= mid:
                placed += 1
                last = x
        if placed >= cows:
            lo = mid + 1
        else:
            hi = mid - 1
    return hi
