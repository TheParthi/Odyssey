from typing import List


def solve(n: int, mines: List[List[int]]) -> int:
    grid = [[1] * n for _ in range(n)]
    for r, c in mines:
        grid[r][c] = 0
    best = 0
    for r in range(n):
        for c in range(n):
            k = 0
            while (r - k >= 0 and r + k < n and c - k >= 0 and c + k < n
                   and grid[r - k][c] == 1 and grid[r + k][c] == 1
                   and grid[r][c - k] == 1 and grid[r][c + k] == 1):
                k += 1
            best = max(best, k)
    return best
