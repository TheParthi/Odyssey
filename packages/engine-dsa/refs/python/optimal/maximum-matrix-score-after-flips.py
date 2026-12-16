from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    score = m * (1 << (n - 1))
    for c in range(1, n):
        ones = sum(1 for r in range(m) if grid[r][c] == grid[r][0])
        score += max(ones, m - ones) * (1 << (n - 1 - c))
    return score
