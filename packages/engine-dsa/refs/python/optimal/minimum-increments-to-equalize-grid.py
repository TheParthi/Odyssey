from typing import List


def solve(grid: List[List[int]], k: int) -> int:
    m, n = len(grid), len(grid[0])
    top = max(max(row) for row in grid)
    P = [[0] * (n + 1) for _ in range(m + 1)]
    ops = 0
    tiles = 0
    low = float('inf')
    shift = None
    for r in range(m):
        for c in range(n):
            r1 = max(0, r - k + 1)
            c1 = max(0, c - k + 1)
            base = P[r][c + 1] + P[r + 1][c] - P[r][c]
            need = top - grid[r][c] - (base - P[r1][c + 1] - P[r + 1][c1] + P[r1][c1])
            if r <= m - k and c <= n - k:
                P[r + 1][c + 1] = base + need
                ops += need
                if r % k == 0 and c % k == 0:
                    tiles += 1
                    low = min(low, need)
                elif need < 0:
                    return -1
            else:
                P[r + 1][c + 1] = base
                if r < m - m % k and c < n - n % k:
                    if need != 0:
                        return -1
                elif shift is None:
                    shift = -need
                elif shift != -need:
                    return -1
    if shift is None:
        shift = -low
    if low + shift < 0:
        return -1
    return int(ops + shift * tiles)
