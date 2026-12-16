import sys
from typing import List


def solve(grid: List[List[int]]) -> bool:
    sys.setrecursionlimit(10000)
    m, n = len(grid), len(grid[0])
    memo = {}

    def walk(r, c, bal):
        now = bal + (1 if grid[r][c] == 1 else -1)
        if r == m - 1 and c == n - 1:
            return now == 0
        key = (r, c, now)
        if key in memo:
            return memo[key]
        found = False
        if r + 1 < m:
            found = walk(r + 1, c, now)
        if not found and c + 1 < n:
            found = walk(r, c + 1, now)
        memo[key] = found
        return found

    return walk(0, 0, 0)
