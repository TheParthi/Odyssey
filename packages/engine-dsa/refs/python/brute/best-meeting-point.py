from typing import List


def solve(grid: List[List[int]]) -> int:
    homes = []
    for r in range(len(grid)):
        for c in range(len(grid[0])):
            if grid[r][c] == 1:
                homes.append((r, c))
    best = -1
    for r in range(len(grid)):
        for c in range(len(grid[0])):
            total = 0
            for hr, hc in homes:
                total += abs(hr - r) + abs(hc - c)
            if best == -1 or total < best:
                best = total
    return best
