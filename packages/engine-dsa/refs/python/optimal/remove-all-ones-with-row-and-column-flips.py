from typing import List


def solve(grid: List[List[int]]) -> bool:
    top = grid[0]
    for r in range(1, len(grid)):
        same = grid[r][0] == top[0]
        for c in range(1, len(top)):
            if (grid[r][c] == top[c]) != same:
                return False
    return True
