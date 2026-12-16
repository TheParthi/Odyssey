import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)
    total = sum(nums)
    memo = [[-1] * (total + 1) for _ in nums]

    def best(i: int, a: int) -> int:
        if i < 0:
            return abs(total - 2 * a)
        if memo[i][a] != -1:
            return memo[i][a]
        memo[i][a] = min(best(i - 1, a + nums[i]), best(i - 1, a))
        return memo[i][a]

    return best(len(nums) - 1, 0)
