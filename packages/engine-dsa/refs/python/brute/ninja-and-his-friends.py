from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])

    def collect(r: int, a: int, b: int) -> int:
        if a < 0 or a >= cols or b < 0 or b >= cols:
            return -1
        here = grid[r][a] if a == b else grid[r][a] + grid[r][b]
        if r == rows - 1:
            return here
        best = -1
        for da in (-1, 0, 1):
            for db in (-1, 0, 1):
                best = max(best, collect(r + 1, a + da, b + db))
        return here + best

    return collect(0, 0, cols - 1)
