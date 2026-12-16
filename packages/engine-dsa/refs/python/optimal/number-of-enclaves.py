from collections import deque
from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    seen = [[False] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            edge = r == 0 or c == 0 or r == rows - 1 or c == cols - 1
            if edge and grid[r][c] == 1:
                seen[r][c] = True
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and grid[y][x] == 1 and not seen[y][x]:
                seen[y][x] = True
                queue.append((y, x))
    return sum(1 for r in range(rows) for c in range(cols) if grid[r][c] == 1 and not seen[r][c])
