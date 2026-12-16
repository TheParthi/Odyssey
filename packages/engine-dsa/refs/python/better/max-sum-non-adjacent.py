from typing import Any, List, Optional
import sys

def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(max(10000, 4 * len(nums) + 100))
    memo = [-1] * len(nums)

    def best(i):
        if i < 0:
            return 0
        if i == 0:
            return nums[0]
        if memo[i] != -1:
            return memo[i]
        memo[i] = max(nums[i] + best(i - 2), best(i - 1))
        return memo[i]

    return best(len(nums) - 1)
