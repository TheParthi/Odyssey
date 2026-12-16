import sys
from typing import List


def solve(nums: List[int]) -> bool:
    sys.setrecursionlimit(10000)
    total = sum(nums)
    if total % 2 == 1:
        return False
    goal = total // 2
    memo = [[None] * (goal + 1) for _ in nums]

    def can(i: int, t: int) -> bool:
        if i < 0 or t == 0:
            return t == 0
        if memo[i][t] is not None:
            return memo[i][t]
        memo[i][t] = can(i - 1, t) or (nums[i] <= t and can(i - 1, t - nums[i]))
        return memo[i][t]

    return can(len(nums) - 1, goal)
