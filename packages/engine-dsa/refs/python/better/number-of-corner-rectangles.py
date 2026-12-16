from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    count = 0
    for r1 in range(m):
        for r2 in range(r1 + 1, m):
            shared = sum(1 for c in range(n) if grid[r1][c] == 1 and grid[r2][c] == 1)
            count += shared * (shared - 1) // 2
    return count
