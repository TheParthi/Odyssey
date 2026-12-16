from typing import List


def solve(grid: List[List[int]]) -> int:
    cols = len(grid[0])
    below = None
    for r in range(len(grid) - 1, -1, -1):
        layer = [[0] * cols for _ in range(cols)]
        for a in range(cols):
            for b in range(cols):
                most = 0
                if below is not None:
                    most = float('-inf')
                    for da in (-1, 0, 1):
                        na = a + da
                        if 0 <= na < cols:
                            for db in (-1, 0, 1):
                                nb = b + db
                                if 0 <= nb < cols:
                                    most = max(most, below[na][nb])
                here = grid[r][a] if a == b else grid[r][a] + grid[r][b]
                layer[a][b] = here + most
        below = layer
    return below[0][cols - 1]
