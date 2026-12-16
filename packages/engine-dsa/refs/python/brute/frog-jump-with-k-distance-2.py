from typing import List


def solve(heights: List[int], k: int) -> int:
    def worst(i):
        if i == 0:
            return 0
        best = float('inf')
        for j in range(max(0, i - k), i):
            cost = max(worst(j), abs(heights[i] - heights[j]))
            best = min(best, cost)
        return best

    return worst(len(heights) - 1)
