from typing import Any, List, Optional

def solve(nums: List[int]) -> bool:
    n = len(nums)
    i = 0
    while 2 * i + 1 < n:
        l, r = 2 * i + 1, 2 * i + 2
        if nums[i] > nums[l]:
            return False
        if r < n and nums[i] > nums[r]:
            return False
        i += 1
    return True
