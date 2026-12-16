from collections import deque
from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    dist = [[0 if x == 1 else -1 for x in row] for row in grid]
    queue = deque((r, c) for r in range(n) for c in range(n) if grid[r][c] == 1)
    if not queue or len(queue) == n * n:
        return -1
    best = -1
    while queue:
        r, c = queue.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                best = dist[nr][nc]
                queue.append((nr, nc))
    return best
