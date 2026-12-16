from typing import Any, List, Optional

def solve(nums: List[int], target: int) -> List[int]:
    first = -1
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] >= target:
            if nums[mid] == target:
                first = mid
            hi = mid - 1
        else:
            lo = mid + 1
    if first == -1:
        return [-1, -1]
    last = first
    lo, hi = first, len(nums) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] == target:
            last = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return [first, last]
