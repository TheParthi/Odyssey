import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(20000)
    n = len(nums)
    memo = [[-1] * n for _ in range(n)]

    def cost(i: int, j: int) -> int:
        if i == j:
            return 0
        if memo[i][j] != -1:
            return memo[i][j]
        best = float('inf')
        for k in range(i, j):
            best = min(best, cost(i, k) + cost(k + 1, j) + nums[i - 1] * nums[k] * nums[j])
        memo[i][j] = best
        return best

    return cost(1, n - 1)
