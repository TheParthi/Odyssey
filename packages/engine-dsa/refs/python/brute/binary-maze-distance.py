from typing import Any, List, Optional

def solve(grid: List[List[int]], source: List[int], destination: List[int]) -> int:
    rows, cols = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * cols for _ in range(rows)]
    dist[source[0]][source[1]] = 0
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == 0:
                    continue
                m = INF
                for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= y < rows and 0 <= x < cols and dist[y][x] < m:
                        m = dist[y][x]
                best = 1 + m
                if best < dist[r][c]:
                    dist[r][c] = best
                    changed = True
    d = dist[destination[0]][destination[1]]
    return -1 if d == INF else d
