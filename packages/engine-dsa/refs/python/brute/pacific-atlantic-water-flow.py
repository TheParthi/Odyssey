from typing import Any, List, Optional

def solve(heights: List[List[int]]) -> List[List[int]]:
    rows, cols = len(heights), len(heights[0])
    pac = [[r == 0 or c == 0 for c in range(cols)] for r in range(rows)]
    atl = [[r == rows - 1 or c == cols - 1 for c in range(cols)] for r in range(rows)]
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(cols):
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if nr < 0 or nc < 0 or nr >= rows or nc >= cols or heights[nr][nc] > heights[r][c]:
                        continue
                    if pac[nr][nc] and not pac[r][c]:
                        pac[r][c] = True
                        changed = True
                    if atl[nr][nc] and not atl[r][c]:
                        atl[r][c] = True
                        changed = True
    return [[r, c] for r in range(rows) for c in range(cols) if pac[r][c] and atl[r][c]]
