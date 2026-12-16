import sys
from typing import List


def solve(grid: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    rows, cols = len(grid), len(grid[0])
    total = rows * cols
    owner = [-1] * total
    seen = []

    def augment(cell):
        c = cell % cols
        for nx in (cell + cols, cell - cols, cell + 1 if c + 1 < cols else -1, cell - 1 if c > 0 else -1):
            if nx < 0 or nx >= total or grid[nx // cols][nx % cols] != 1 or seen[nx]:
                continue
            seen[nx] = True
            if owner[nx] == -1 or augment(owner[nx]):
                owner[nx] = cell
                return True
        return False

    matched = 0
    for cell in range(total):
        r, c = divmod(cell, cols)
        if grid[r][c] == 1 and (r + c) % 2 == 0:
            seen = [False] * total
            if augment(cell):
                matched += 1
    return matched
