from math import isqrt
from typing import List


def solve(grid: List[str], d: int) -> int:
    MOD = 1000000007
    n = len(grid)
    m = len(grid[0])
    up = isqrt(d * d - 1)
    fresh = [1 if grid[n - 1][c] == '.' else 0 for c in range(m)]
    anyv = []
    for r in range(n - 1, -1, -1):
        anyv = []
        for c in range(m):
            ways = fresh[c]
            for c2 in range(max(0, c - d), min(m - 1, c + d) + 1):
                if c2 != c and grid[r][c] == '.':
                    ways = (ways + fresh[c2]) % MOD
            anyv.append(ways)
        if r > 0:
            fresh = []
            for c in range(m):
                ways = 0
                for c2 in range(max(0, c - up), min(m - 1, c + up) + 1):
                    ways = (ways + anyv[c2]) % MOD
                fresh.append(ways if grid[r - 1][c] == '.' else 0)
    total = 0
    for c in range(m):
        total = (total + anyv[c]) % MOD
    return total
