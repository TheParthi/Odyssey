from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    best = float('inf')

    def walk(r: int, c: int, acc: int) -> None:
        nonlocal best
        x = acc ^ grid[r][c]
        if r == m - 1 and c == n - 1:
            best = min(best, x)
            return
        if r + 1 < m:
            walk(r + 1, c, x)
        if c + 1 < n:
            walk(r, c + 1, x)

    walk(0, 0, 0)
    return int(best)
