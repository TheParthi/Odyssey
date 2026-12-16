from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            k = 1
            while r + k <= rows and c + k <= cols:
                full = all(grid[i][j] != 0 for i in range(r, r + k) for j in range(c, c + k))
                if full:
                    count += 1
                k += 1
    return count
