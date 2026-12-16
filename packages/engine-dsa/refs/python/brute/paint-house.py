from typing import List


def solve(costs: List[List[int]]) -> int:
    n = len(costs)

    def paint(i, prev):
        if i == n:
            return 0
        best = float('inf')
        for c in range(3):
            if c != prev:
                best = min(best, costs[i][c] + paint(i + 1, c))
        return best

    return paint(0, -1)
