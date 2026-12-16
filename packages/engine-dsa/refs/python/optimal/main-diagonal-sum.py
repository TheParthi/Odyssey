from typing import List


def solve(grid: List[List[int]]) -> int:
    return sum(grid[i][i] for i in range(len(grid)))
