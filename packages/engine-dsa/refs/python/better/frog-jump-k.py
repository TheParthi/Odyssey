from typing import Any, List, Optional
import sys

def solve(heights: List[int], k: int) -> int:
    sys.setrecursionlimit(max(10000, 4 * len(heights) + 100))
    memo = [-1] * len(heights)

    def cost(i):
        if i == 0:
            return 0
        if memo[i] != -1:
            return memo[i]
        best = float('inf')
        for j in range(1, min(k, i) + 1):
            best = min(best, cost(i - j) + abs(heights[i] - heights[i - j]))
        memo[i] = best
        return best

    return cost(len(heights) - 1)
