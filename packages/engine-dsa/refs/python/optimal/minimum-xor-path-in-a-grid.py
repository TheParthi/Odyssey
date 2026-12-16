from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    can = []
    for r in range(m):
        row = []
        can.append(row)
        for c in range(n):
            here = set()
            g = grid[r][c]
            if r == 0 and c == 0:
                here.add(grid[0][0])
            if r > 0:
                here.update(v ^ g for v in can[r - 1][c])
            if c > 0:
                here.update(v ^ g for v in row[c - 1])
            row.append(here)
    return min(can[m - 1][n - 1])
