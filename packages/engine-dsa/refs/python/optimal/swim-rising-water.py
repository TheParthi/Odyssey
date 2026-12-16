import heapq
from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    seen = [[False] * n for _ in range(n)]
    pq = [(grid[0][0], 0, 0)]
    seen[0][0] = True
    while pq:
        t, r, c = heapq.heappop(pq)
        if r == n - 1 and c == n - 1:
            return t
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < n and 0 <= x < n and not seen[y][x]:
                seen[y][x] = True
                heapq.heappush(pq, (max(t, grid[y][x]), y, x))
    return -1
