from typing import Any, List, Optional


def solve(grid: List[List[int]]) -> List[List[int]]:
    m, n = len(grid), len(grid[0])
    out = [[1] * n for _ in range(m)]
    changed = True
    while changed:
        changed = False
        for r in range(m):
            for c in range(n):
                for k in range(n):
                    if grid[r][k] < grid[r][c] and out[r][k] + 1 > out[r][c]:
                        out[r][c] = out[r][k] + 1
                        changed = True
                for k in range(m):
                    if grid[k][c] < grid[r][c] and out[k][c] + 1 > out[r][c]:
                        out[r][c] = out[k][c] + 1
                        changed = True
    return out
