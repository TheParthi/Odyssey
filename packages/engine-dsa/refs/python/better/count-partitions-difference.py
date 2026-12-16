import sys
from typing import List


def solve(nums: List[int], d: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    total = sum(nums)
    if total < d or (total - d) % 2 == 1:
        return 0
    goal = (total - d) // 2
    memo = [[-1] * (goal + 1) for _ in nums]

    def ways(i: int, t: int) -> int:
        if i < 0:
            return 1 if t == 0 else 0
        if memo[i][t] != -1:
            return memo[i][t]
        memo[i][t] = (ways(i - 1, t) + (ways(i - 1, t - nums[i]) if nums[i] <= t else 0)) % MOD
        return memo[i][t]

    return ways(len(nums) - 1, goal)
