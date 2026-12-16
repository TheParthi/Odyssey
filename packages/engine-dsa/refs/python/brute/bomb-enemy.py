from typing import List


def solve(grid: List[List[str]]) -> int:
    m, n = len(grid), len(grid[0])
    best = 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] != '0':
                continue
            kills = 0
            r = i - 1
            while r >= 0 and grid[r][j] != 'W':
                kills += grid[r][j] == 'E'
                r -= 1
            r = i + 1
            while r < m and grid[r][j] != 'W':
                kills += grid[r][j] == 'E'
                r += 1
            c = j - 1
            while c >= 0 and grid[i][c] != 'W':
                kills += grid[i][c] == 'E'
                c -= 1
            c = j + 1
            while c < n and grid[i][c] != 'W':
                kills += grid[i][c] == 'E'
                c += 1
            best = max(best, kills)
    return best
