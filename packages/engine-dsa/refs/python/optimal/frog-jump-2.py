from typing import List


def solve(h: List[int]) -> int:
    best = [0]
    for i in range(1, len(h)):
        cost = max(best[i - 1], abs(h[i] - h[i - 1]))
        if i >= 2:
            cost = min(cost, max(best[i - 2], abs(h[i] - h[i - 2])))
        best.append(cost)
    return best[-1]
