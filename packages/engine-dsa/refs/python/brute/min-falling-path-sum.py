import sys
from typing import List


def solve(grid: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    cols = len(grid[0])

    def best(r: int, c: int) -> float:
        if c < 0 or c >= cols:
            return float('inf')
        if r == 0:
            return grid[0][c]
        return grid[r][c] + min(best(r - 1, c - 1), best(r - 1, c), best(r - 1, c + 1))

    return min(best(len(grid) - 1, c) for c in range(cols))
