from typing import Any, List, Optional

def solve(bloom: List[int], k: int, m: int) -> int:
    if m * k > len(bloom):
        return -1
    lo, hi = min(bloom), max(bloom)
    ans = hi
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        run = made = 0
        for day in bloom:
            if day <= mid:
                run += 1
                if run == k:
                    made += 1
                    run = 0
            else:
                run = 0
        if made >= m:
            ans = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return ans
