import sys
from typing import List


def solve(nums: List[int]) -> bool:
    sys.setrecursionlimit(10000)
    total = sum(nums)
    if total % 2 == 1:
        return False

    def can(i: int, t: int) -> bool:
        if i < 0 or t == 0:
            return t == 0
        return can(i - 1, t) or (nums[i] <= t and can(i - 1, t - nums[i]))

    return can(len(nums) - 1, total // 2)
