from typing import List


def solve(grid: List[List[int]]) -> int:
    rows = []
    cols = []
    for r in range(len(grid)):
        for c in range(len(grid[0])):
            if grid[r][c] == 1:
                rows.append(r)
                cols.append(c)
    best_row = -1
    for r in range(len(grid)):
        cost = 0
        for x in rows:
            cost += abs(x - r)
        if best_row == -1 or cost < best_row:
            best_row = cost
    best_col = -1
    for c in range(len(grid[0])):
        cost = 0
        for y in cols:
            cost += abs(y - c)
        if best_col == -1 or cost < best_col:
            best_col = cost
    return best_row + best_col
