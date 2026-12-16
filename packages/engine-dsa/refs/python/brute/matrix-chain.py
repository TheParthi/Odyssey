import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(20000)

    def cost(i: int, j: int) -> int:
        if i == j:
            return 0
        best = float('inf')
        for k in range(i, j):
            best = min(best, cost(i, k) + cost(k + 1, j) + nums[i - 1] * nums[k] * nums[j])
        return best

    return cost(1, len(nums) - 1)
