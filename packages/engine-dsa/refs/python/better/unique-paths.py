from typing import Any, List, Optional
import sys

def solve(m: int, n: int) -> int:
    sys.setrecursionlimit(max(10000, 4 * (m + n) + 100))
    memo = [[0] * n for _ in range(m)]

    def paths(r, c):
        if r == 0 or c == 0:
            return 1
        if memo[r][c] > 0:
            return memo[r][c]
        memo[r][c] = paths(r - 1, c) + paths(r, c - 1)
        return memo[r][c]

    return paths(m - 1, n - 1)
