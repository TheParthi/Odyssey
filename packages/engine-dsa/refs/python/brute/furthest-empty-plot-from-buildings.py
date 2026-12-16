from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    best = -1
    for r in range(n):
        for c in range(n):
            if grid[r][c] == 0:
                near = None
                for br in range(n):
                    for bc in range(n):
                        if grid[br][bc] == 1:
                            d = abs(r - br) + abs(c - bc)
                            near = d if near is None else min(near, d)
                if near is not None:
                    best = max(best, near)
    return best
