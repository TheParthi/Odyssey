from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    seen = [[False] * cols for _ in range(rows)]
    islands = []
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != 1 or seen[r][c]:
                continue
            seen[r][c] = True
            cells = [(r, c)]
            i = 0
            while i < len(cells):
                y, x = cells[i]
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == 1 and not seen[ny][nx]:
                        seen[ny][nx] = True
                        cells.append((ny, nx))
                i += 1
            islands.append(cells)

    def same(a, b):
        if len(a) != len(b):
            return False
        dy, dx = b[0][0] - a[0][0], b[0][1] - a[0][1]
        return all(any(v == y + dy and w == x + dx for v, w in b) for y, x in a)

    distinct = 0
    for i in range(len(islands)):
        repeat = False
        for j in range(i):
            if same(islands[i], islands[j]):
                repeat = True
        if not repeat:
            distinct += 1
    return distinct
