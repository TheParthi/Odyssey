from typing import Any, List, Optional

def solve(arr: List[int]) -> Result:
    lo, hi = 0, len(arr) - 1
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if arr[mid] < arr[mid + 1]:
            lo = mid + 1
        else:
            hi = mid
    return Result(arr, lo)
