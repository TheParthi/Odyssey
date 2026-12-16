from typing import List


def solve(grid: List[List[int]], k: int) -> int:
    m, n = len(grid), len(grid[0])
    total = 0
    for r1 in range(m):
        for c1 in range(n):
            limit = n - c1
            for r2 in range(r1, m):
                row = grid[r2]
                w = 0
                while c1 + w < n and row[c1 + w] <= k and (w == 0 or row[c1 + w - 1] >= row[c1 + w]):
                    w += 1
                limit = min(limit, w)
                if limit == 0:
                    break
                total += limit
    return total
