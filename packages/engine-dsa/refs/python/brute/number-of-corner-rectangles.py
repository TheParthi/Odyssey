from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    count = 0
    for r1 in range(m):
        for r2 in range(r1 + 1, m):
            for c1 in range(n):
                for c2 in range(c1 + 1, n):
                    if grid[r1][c1] == 1 and grid[r1][c2] == 1 and grid[r2][c1] == 1 and grid[r2][c2] == 1:
                        count += 1
    return count
