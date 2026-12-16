from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    far = n * n + 1
    dirs = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    dist = [[far] * n for _ in range(n)]
    if grid[0][0] == 0:
        dist[0][0] = 1
    changed = True
    while changed:
        changed = False
        for r in range(n):
            for c in range(n):
                if grid[r][c] == 1:
                    continue
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    near = dist[nr][nc] if 0 <= nr < n and 0 <= nc < n else far
                    if near + 1 < dist[r][c]:
                        dist[r][c] = near + 1
                        changed = True
    return -1 if dist[n - 1][n - 1] == far else dist[n - 1][n - 1]
