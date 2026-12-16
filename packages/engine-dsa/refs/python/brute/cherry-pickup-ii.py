import sys
from typing import List


def solve(grid: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    cols = len(grid[0])

    def pick(r: int, a: int, b: int) -> float:
        if a < 0 or a >= cols or b < 0 or b >= cols:
            return float('-inf')
        here = grid[r][a] if a == b else grid[r][a] + grid[r][b]
        if r == len(grid) - 1:
            return here
        most = max(pick(r + 1, a + da, b + db) for da in (-1, 0, 1) for db in (-1, 0, 1))
        return here + most

    return pick(0, 0, cols - 1)
