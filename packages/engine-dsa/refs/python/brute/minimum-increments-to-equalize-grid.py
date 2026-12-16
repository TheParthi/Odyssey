from typing import List


def solve(grid: List[List[int]], k: int) -> int:
    m, n = len(grid), len(grid[0])
    target = max(max(row) for row in grid)
    failed = set()
    while True:
        cur = [row[:] for row in grid]
        ops = 0
        bad = -1
        for r in range(m - k + 1):
            if bad >= 0:
                break
            for c in range(n - k + 1):
                x = target - cur[r][c]
                if x < 0:
                    bad = r * n + c
                    break
                if x > 0:
                    ops += x
                    for i in range(r, r + k):
                        for j in range(c, c + k):
                            cur[i][j] += x
        if bad < 0:
            for r in range(m):
                if bad >= 0:
                    break
                for c in range(n):
                    if cur[r][c] != target:
                        bad = r * n + c
                        break
        if bad < 0:
            return ops
        over = cur[bad // n][bad % n] - target
        if over < 0 or bad in failed:
            return -1
        failed.add(bad)
        target += over
