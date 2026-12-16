from typing import Any, List, Optional
from collections import deque

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != 1:
                continue
            seen = [[False] * cols for _ in range(rows)]
            seen[r][c] = True
            queue = deque([(r, c)])
            escapes = False
            while queue and not escapes:
                y, x = queue.popleft()
                if y == 0 or x == 0 or y == rows - 1 or x == cols - 1:
                    escapes = True
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == 1 and not seen[ny][nx]:
                        seen[ny][nx] = True
                        queue.append((ny, nx))
            if not escapes:
                count += 1
    return count
