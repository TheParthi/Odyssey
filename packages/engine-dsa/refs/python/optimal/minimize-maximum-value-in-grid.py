from typing import Any, List, Optional


def solve(grid: List[List[int]]) -> List[List[int]]:
    m, n = len(grid), len(grid[0])
    cells = sorted((grid[r][c], r, c) for r in range(m) for c in range(n))
    row_top = [0] * m
    col_top = [0] * n
    out = [[0] * n for _ in range(m)]
    for _, r, c in cells:
        val = max(row_top[r], col_top[c]) + 1
        out[r][c] = val
        row_top[r] = val
        col_top[c] = val
    return out
