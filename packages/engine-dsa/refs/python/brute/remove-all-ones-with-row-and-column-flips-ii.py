from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])

    def fewest(g):
        best = -1
        for i in range(m):
            for j in range(n):
                if g[i][j] == 1:
                    h = [[0 if (r == i or c == j) else x for c, x in enumerate(row)] for r, row in enumerate(g)]
                    sub = 1 + fewest(h)
                    if best == -1 or sub < best:
                        best = sub
        return 0 if best == -1 else best

    return fewest(grid)
