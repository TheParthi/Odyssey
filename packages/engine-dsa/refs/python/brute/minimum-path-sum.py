from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])

    def cost(r, c):
        if r == 0 and c == 0:
            return grid[0][0]
        best = float("inf")
        if r > 0:
            best = min(best, cost(r - 1, c))
        if c > 0:
            best = min(best, cost(r, c - 1))
        return best + grid[r][c]

    return cost(m - 1, n - 1)
