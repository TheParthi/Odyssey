from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    g = [row[:] for row in grid]
    queue = []
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if g[r][c] == 2:
                queue.append((r, c))
            elif g[r][c] == 1:
                fresh += 1
    minutes = 0
    while queue and fresh > 0:
        nxt = []
        for r, c in queue:
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= y < rows and 0 <= x < cols and g[y][x] == 1:
                    g[y][x] = 2
                    fresh -= 1
                    nxt.append((y, x))
        queue = nxt
        minutes += 1
    return minutes if fresh == 0 else -1
