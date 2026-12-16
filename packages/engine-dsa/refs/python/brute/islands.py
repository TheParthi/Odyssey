from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    label = [[r * cols + c if v == 1 else -1 for c, v in enumerate(row)] for r, row in enumerate(grid)]
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(cols):
                if label[r][c] == -1:
                    continue
                for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= y < rows and 0 <= x < cols and label[y][x] != -1 and label[y][x] < label[r][c]:
                        label[r][c] = label[y][x]
                        changed = True
    return sum(1 for r in range(rows) for c in range(cols) if label[r][c] == r * cols + c)
