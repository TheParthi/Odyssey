from typing import Any, List, Optional
from collections import deque

def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    t = max(grid[0][0], grid[n - 1][n - 1])
    while True:
        seen = [[False] * n for _ in range(n)]
        seen[0][0] = True
        queue = deque([(0, 0)])
        while queue:
            r, c = queue.popleft()
            if r == n - 1 and c == n - 1:
                return t
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= y < n and 0 <= x < n and not seen[y][x] and grid[y][x] <= t:
                    seen[y][x] = True
                    queue.append((y, x))
        t += 1
