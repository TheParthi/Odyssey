from typing import List


def solve(heights: List[int], k: int) -> int:
    best = [0]
    for i in range(1, len(heights)):
        low = float('inf')
        for j in range(max(0, i - k), i):
            cost = max(best[j], abs(heights[i] - heights[j]))
            if cost < low:
                low = cost
        best.append(low)
    return best[-1]
