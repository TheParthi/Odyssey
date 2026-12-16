from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    total = 0
    for r in range(n):
        for c in range(n):
            if r + c == n - 1:
                total += grid[r][c]
    return total
