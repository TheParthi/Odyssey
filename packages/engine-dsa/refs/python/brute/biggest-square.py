from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    m = len(grid[0])
    best = 0
    for r in range(n):
        for c in range(m):
            k = 1
            while r + k <= n and c + k <= m:
                full = True
                for i in range(r, r + k):
                    for j in range(c, c + k):
                        if grid[i][j] == 0:
                            full = False
                if not full:
                    break
                best = max(best, k * k)
                k += 1
    return best
