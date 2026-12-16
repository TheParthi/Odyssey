from typing import Any, List, Optional

def solve(nums: List[int], x: int) -> List[int]:
    floor, ceil = -1, -1
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] == x:
            return [x, x]
        if nums[mid] < x:
            floor = nums[mid]
            lo = mid + 1
        else:
            ceil = nums[mid]
            hi = mid - 1
    return [floor, ceil]
