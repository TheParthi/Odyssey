from typing import List


def solve(grid: List[List[str]]) -> int:
    m, n = len(grid), len(grid[0])
    col_hits = [0] * n
    row_hits = 0
    best = 0
    for i in range(m):
        for j in range(n):
            if j == 0 or grid[i][j - 1] == 'W':
                row_hits = 0
                k = j
                while k < n and grid[i][k] != 'W':
                    if grid[i][k] == 'E':
                        row_hits += 1
                    k += 1
            if i == 0 or grid[i - 1][j] == 'W':
                col_hits[j] = 0
                k = i
                while k < m and grid[k][j] != 'W':
                    if grid[k][j] == 'E':
                        col_hits[j] += 1
                    k += 1
            if grid[i][j] == '0':
                best = max(best, row_hits + col_hits[j])
    return best
