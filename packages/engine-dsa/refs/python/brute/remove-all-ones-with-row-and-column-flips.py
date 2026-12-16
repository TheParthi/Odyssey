from typing import List


def solve(grid: List[List[int]]) -> bool:
    m, n = len(grid), len(grid[0])
    for mask in range(1 << n):
        good = True
        r = 0
        while r < m and good:
            first = grid[r][0] ^ (mask & 1)
            for c in range(1, n):
                if (grid[r][c] ^ ((mask >> c) & 1)) != first:
                    good = False
            r += 1
        if good:
            return True
    return False
