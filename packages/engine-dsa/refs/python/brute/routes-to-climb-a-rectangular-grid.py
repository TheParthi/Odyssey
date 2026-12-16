import sys
from typing import List


def solve(grid: List[str], d: int) -> int:
    MOD = 1000000007
    n = len(grid)
    m = len(grid[0])
    sys.setrecursionlimit(10000 + 4 * n)

    def walk(r, c, side):
        ways = 1 if r == 0 else 0
        for nc in range(m):
            dc = nc - c
            if not side and nc != c and grid[r][nc] == '.' and dc * dc <= d * d:
                ways = (ways + walk(r, nc, True)) % MOD
            if r > 0 and grid[r - 1][nc] == '.' and dc * dc + 1 <= d * d:
                ways = (ways + walk(r - 1, nc, False)) % MOD
        return ways

    total = 0
    for c in range(m):
        if grid[n - 1][c] == '.':
            total = (total + walk(n - 1, c, False)) % MOD
    return total
