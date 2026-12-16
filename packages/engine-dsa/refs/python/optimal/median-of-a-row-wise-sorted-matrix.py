from bisect import bisect_right
from typing import List


def solve(grid: List[List[int]]) -> int:
    half = len(grid) * len(grid[0]) // 2
    lo = min(row[0] for row in grid)
    hi = max(row[-1] for row in grid)
    while lo < hi:
        mid = (lo + hi) // 2
        count = sum(bisect_right(row, mid) for row in grid)
        if count <= half:
            lo = mid + 1
        else:
            hi = mid
    return lo
