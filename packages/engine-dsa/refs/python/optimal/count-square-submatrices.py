from typing import List


def solve(grid: List[List[int]]) -> int:
    cols = len(grid[0])
    side = [[0] * cols for _ in grid]
    count = 0
    for r in range(len(grid)):
        for c in range(cols):
            if grid[r][c] == 1:
                if r == 0 or c == 0:
                    side[r][c] = 1
                else:
                    side[r][c] = 1 + min(side[r - 1][c], side[r][c - 1], side[r - 1][c - 1])
                count += side[r][c]
    return count
