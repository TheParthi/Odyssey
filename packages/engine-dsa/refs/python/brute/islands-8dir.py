from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
    label = [[r * cols + c if grid[r][c] == 1 else -1 for c in range(cols)] for r in range(rows)]
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(cols):
                if label[r][c] == -1:
                    continue
                for dy, dx in dirs:
                    y, x = r + dy, c + dx
                    if 0 <= y < rows and 0 <= x < cols and label[y][x] != -1 and label[y][x] < label[r][c]:
                        label[r][c] = label[y][x]
                        changed = True
    return sum(1 for r in range(rows) for c in range(cols) if label[r][c] == r * cols + c)
