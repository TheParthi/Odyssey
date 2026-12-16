from bisect import bisect_left
from typing import List


def solve(nums: List[int], target: int) -> bool:
    lo = bisect_left(nums, target)
    last = lo + len(nums) // 2
    return last < len(nums) and nums[last] == target
