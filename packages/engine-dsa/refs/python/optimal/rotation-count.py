from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    last = nums[-1]
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] > last:
            lo = mid + 1
        else:
            hi = mid
    return lo
