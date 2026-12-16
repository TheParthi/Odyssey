from math import isqrt
from typing import List


def solve(grid: List[str], d: int) -> int:
    MOD = 1000000007
    n, m = len(grid), len(grid[0])
    up = isqrt(d * d - 1)
    fresh = [1 if grid[n - 1][c] == '.' else 0 for c in range(m)]
    anyv = []
    for r in range(n - 1, -1, -1):
        pre = [0]
        for c in range(m):
            pre.append((pre[c] + fresh[c]) % MOD)
        anyv = []
        for c in range(m):
            lo, hi = max(0, c - d), min(m - 1, c + d)
            anyv.append((pre[hi + 1] - pre[lo]) % MOD if grid[r][c] == '.' else 0)
        if r > 0:
            pre = [0]
            for c in range(m):
                pre.append((pre[c] + anyv[c]) % MOD)
            fresh = []
            for c in range(m):
                lo, hi = max(0, c - up), min(m - 1, c + up)
                fresh.append((pre[hi + 1] - pre[lo]) % MOD if grid[r - 1][c] == '.' else 0)
    return sum(anyv) % MOD
