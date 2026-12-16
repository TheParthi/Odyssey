from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> List[List[int]]:
    rows, cols = len(grid), len(grid[0])
    ans = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            seen = [[False] * cols for _ in range(rows)]
            seen[r][c] = True
            level = [(r, c)]
            d = 0
            while not any(grid[y][x] == 1 for y, x in level):
                nxt = []
                for y, x in level:
                    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if 0 <= ny < rows and 0 <= nx < cols and not seen[ny][nx]:
                            seen[ny][nx] = True
                            nxt.append((ny, nx))
                level = nxt
                d += 1
            ans[r][c] = d
    return ans
