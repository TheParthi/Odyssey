from typing import Any, List, Optional

def solve(nums: List[int], target: int) -> int:
    def first_at_least(x: int) -> int:
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = lo + (hi - lo) // 2
            if nums[mid] < x:
                lo = mid + 1
            else:
                hi = mid
        return lo

    return first_at_least(target + 1) - first_at_least(target)
