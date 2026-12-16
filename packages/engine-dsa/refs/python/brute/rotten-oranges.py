from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    g = [row[:] for row in grid]
    minutes = 0
    while True:
        nxt = [row[:] for row in g]
        changed = False
        for r in range(rows):
            for c in range(cols):
                if g[r][c] != 1:
                    continue
                for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= y < rows and 0 <= x < cols and g[y][x] == 2:
                        nxt[r][c] = 2
                        changed = True
        if not changed:
            break
        g = nxt
        minutes += 1
    for row in g:
        if 1 in row:
            return -1
    return minutes
