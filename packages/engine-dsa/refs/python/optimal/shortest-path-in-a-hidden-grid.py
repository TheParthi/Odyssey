from collections import deque
from typing import List


def solve(grid: List[List[str]]) -> int:
    rows = len(grid)
    sr = next(r for r in range(rows) if 'S' in grid[r])
    sc = grid[sr].index('S')
    dist = [[-1] * len(row) for row in grid]
    dist[sr][sc] = 0
    q = deque([(sr, sc)])
    while q:
        r, c = q.popleft()
        if grid[r][c] == 'T':
            return dist[r][c]
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if nr < 0 or nr >= rows or nc < 0 or nc >= len(grid[nr]):
                continue
            if grid[nr][nc] == '#' or dist[nr][nc] != -1:
                continue
            dist[nr][nc] = dist[r][c] + 1
            q.append((nr, nc))
    return -1
