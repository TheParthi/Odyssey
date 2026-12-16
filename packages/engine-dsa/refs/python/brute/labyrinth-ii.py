from typing import Any, List, Optional

def solve(grid: List[str], r: int, c: int, maxLeft: int, maxRight: int) -> int:
    rows, cols = len(grid), len(grid[0])
    unreached = rows * cols
    lefts = [[unreached] * cols for _ in range(rows)]
    lefts[r][c] = 0
    changed = True
    while changed:
        changed = False
        for y in range(rows):
            for x in range(cols):
                v = lefts[y][x]
                if v == unreached:
                    continue
                if y > 0 and grid[y - 1][x] == '.' and v < lefts[y - 1][x]:
                    lefts[y - 1][x] = v
                    changed = True
                if y + 1 < rows and grid[y + 1][x] == '.' and v < lefts[y + 1][x]:
                    lefts[y + 1][x] = v
                    changed = True
                if x + 1 < cols and grid[y][x + 1] == '.' and v < lefts[y][x + 1]:
                    lefts[y][x + 1] = v
                    changed = True
                if x > 0 and grid[y][x - 1] == '.' and v + 1 < lefts[y][x - 1]:
                    lefts[y][x - 1] = v + 1
                    changed = True
    count = 0
    for y in range(rows):
        for x in range(cols):
            used = lefts[y][x]
            if used < unreached and used <= maxLeft and used + x - c <= maxRight:
                count += 1
    return count
