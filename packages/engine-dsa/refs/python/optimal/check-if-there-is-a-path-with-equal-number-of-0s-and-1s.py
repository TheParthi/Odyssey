from typing import List


def solve(grid: List[List[int]]) -> bool:
    m, n = len(grid), len(grid[0])
    if (m + n - 1) % 2 == 1:
        return False
    lo = [[0] * n for _ in range(m)]
    hi = [[0] * n for _ in range(m)]
    for r in range(m):
        for c in range(n):
            v = grid[r][c]
            if r == 0 and c == 0:
                lo[r][c] = hi[r][c] = v
            elif r == 0:
                lo[r][c] = lo[r][c - 1] + v
                hi[r][c] = hi[r][c - 1] + v
            elif c == 0:
                lo[r][c] = lo[r - 1][c] + v
                hi[r][c] = hi[r - 1][c] + v
            else:
                lo[r][c] = min(lo[r - 1][c], lo[r][c - 1]) + v
                hi[r][c] = max(hi[r - 1][c], hi[r][c - 1]) + v
    half = (m + n - 1) // 2
    return lo[m - 1][n - 1] <= half <= hi[m - 1][n - 1]
