import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)
    n = len(nums)
    memo = [None] * n

    def hop(i):
        if i == n - 1:
            return 0
        if memo[i] is not None:
            return memo[i]
        best = 0
        for j in range(i + 1, n):
            best = max(best, (j - i) * nums[j] + hop(j))
        memo[i] = best
        return best

    return hop(0)
