from typing import Any, List, Optional


def solve(nums: List[int]) -> bool:
    n = len(nums)
    lo = nums[0]
    for x in nums[1:]:
        if x < lo:
            lo = x
    for v in range(lo, lo + n):
        found = False
        for x in nums:
            if x == v:
                found = True
        if not found:
            return False
    return True
