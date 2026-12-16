from typing import List


def solve(grid: List[List[str]]) -> int:
    m, n = len(grid), len(grid[0])
    row = [[0] * n for _ in range(m)]
    col = [[0] * n for _ in range(m)]
    best = 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] == 'W':
                continue
            e = 1 if grid[i][j] == 'E' else 0
            row[i][j] = (row[i][j - 1] if j > 0 else 0) + e
            col[i][j] = (col[i - 1][j] if i > 0 else 0) + e
    for i in range(m - 1, -1, -1):
        for j in range(n - 1, -1, -1):
            if grid[i][j] == 'W':
                continue
            if j + 1 < n and grid[i][j + 1] != 'W':
                row[i][j] = row[i][j + 1]
            if i + 1 < m and grid[i + 1][j] != 'W':
                col[i][j] = col[i + 1][j]
            if grid[i][j] == '0':
                best = max(best, row[i][j] + col[i][j])
    return best
