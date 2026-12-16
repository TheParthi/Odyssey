from typing import Any, List, Optional

def solve(heights: List[int], k: int) -> int:
    def cost(i):
        if i == 0:
            return 0
        best = float('inf')
        for j in range(1, min(k, i) + 1):
            best = min(best, cost(i - j) + abs(heights[i] - heights[i - j]))
        return best

    return cost(len(heights) - 1)
