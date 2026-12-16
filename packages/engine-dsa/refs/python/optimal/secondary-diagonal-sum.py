from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    return sum(grid[i][n - 1 - i] for i in range(n))
