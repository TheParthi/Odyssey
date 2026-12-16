from typing import List


def solve(grid: List[List[int]]) -> int:
    R, C = len(grid), len(grid[0])
    rows = [r for r in range(R) for c in range(C) if grid[r][c] == 1]
    cols = [c for c in range(C) for r in range(R) if grid[r][c] == 1]
    mr, mc = rows[len(rows) >> 1], cols[len(cols) >> 1]
    return sum(abs(r - mr) for r in rows) + sum(abs(c - mc) for c in cols)
