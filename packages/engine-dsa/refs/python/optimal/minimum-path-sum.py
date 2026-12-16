from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    row = [float('inf')] * n
    row[0] = 0
    for r in range(m):
        row[0] += grid[r][0]
        for c in range(1, n):
            row[c] = min(row[c], row[c - 1]) + grid[r][c]
    return row[n - 1]
