from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    big = rows * cols
    dist = [[big] * cols for _ in range(rows)]
    dist[0][0] = 0
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(cols):
                near = min(dist[r - 1][c] if r > 0 else big, dist[r + 1][c] if r + 1 < rows else big,
                           dist[r][c - 1] if c > 0 else big, dist[r][c + 1] if c + 1 < cols else big)
                if near + grid[r][c] < dist[r][c]:
                    dist[r][c] = near + grid[r][c]
                    changed = True
    return dist[rows - 1][cols - 1]
