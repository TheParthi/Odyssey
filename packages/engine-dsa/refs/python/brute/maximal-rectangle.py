from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    best = 0
    for r1 in range(rows):
        for c1 in range(cols):
            width = cols - c1
            r2 = r1
            while r2 < rows and width > 0:
                w = 0
                while w < width and grid[r2][c1 + w] == 1:
                    w += 1
                width = w
                best = max(best, width * (r2 - r1 + 1))
                r2 += 1
    return best
