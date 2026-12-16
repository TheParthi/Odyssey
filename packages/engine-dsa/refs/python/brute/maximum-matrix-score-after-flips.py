from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    top = 0
    for mask in range(1 << m):
        total = 0
        for c in range(n):
            ones = 0
            for r in range(m):
                ones += grid[r][c] ^ ((mask >> r) & 1)
            total += max(ones, m - ones) * (1 << (n - 1 - c))
        if total > top:
            top = total
    return top
