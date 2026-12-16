from collections import deque
from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    cap = min(grid[0][0], grid[rows - 1][cols - 1])
    values = sorted({v for row in grid for v in row if v <= cap}, reverse=True)
    for t in values:
        seen = [[False] * cols for _ in range(rows)]
        seen[0][0] = True
        queue = deque([(0, 0)])
        while queue:
            r, c = queue.popleft()
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc] and grid[nr][nc] >= t:
                    seen[nr][nc] = True
                    queue.append((nr, nc))
        if seen[rows - 1][cols - 1]:
            return t
    return -1
