import sys
from typing import List


def solve(grid: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    rows, cols = len(grid), len(grid[0])
    memo = [-1] * (rows * cols * cols)

    def collect(r: int, a: int, b: int) -> int:
        if a < 0 or a >= cols or b < 0 or b >= cols:
            return -1
        key = (r * cols + a) * cols + b
        if memo[key] != -1:
            return memo[key]
        best = 0
        if r < rows - 1:
            for da in (-1, 0, 1):
                for db in (-1, 0, 1):
                    best = max(best, collect(r + 1, a + da, b + db))
        memo[key] = (grid[r][a] if a == b else grid[r][a] + grid[r][b]) + best
        return memo[key]

    return collect(0, 0, cols - 1)
