import sys
from typing import List


def solve(grid: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    memo = [[-1] * len(line) for line in grid]

    def paths(r: int, c: int) -> int:
        if r < 0 or c < 0 or grid[r][c] == 1:
            return 0
        if r == 0 and c == 0:
            return 1
        if memo[r][c] != -1:
            return memo[r][c]
        memo[r][c] = paths(r - 1, c) + paths(r, c - 1)
        return memo[r][c]

    return paths(len(grid) - 1, len(grid[0]) - 1)
