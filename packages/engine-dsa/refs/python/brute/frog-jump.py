from typing import Any, List, Optional

def solve(heights: List[int]) -> int:
    def cost(i):
        if i == 0:
            return 0
        best = cost(i - 1) + abs(heights[i] - heights[i - 1])
        if i > 1:
            best = min(best, cost(i - 2) + abs(heights[i] - heights[i - 2]))
        return best

    return cost(len(heights) - 1)
