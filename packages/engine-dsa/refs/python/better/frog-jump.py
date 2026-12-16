from typing import Any, List, Optional
import sys

def solve(heights: List[int]) -> int:
    sys.setrecursionlimit(max(10000, 4 * len(heights) + 100))
    memo = [-1] * len(heights)

    def cost(i):
        if i == 0:
            return 0
        if memo[i] != -1:
            return memo[i]
        best = cost(i - 1) + abs(heights[i] - heights[i - 1])
        if i > 1:
            best = min(best, cost(i - 2) + abs(heights[i] - heights[i - 2]))
        memo[i] = best
        return best

    return cost(len(heights) - 1)
