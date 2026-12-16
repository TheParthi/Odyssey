from typing import List


def solve(n: int, grid: List[str]) -> str:
    best = None

    def walk(r, c, path):
        nonlocal best
        s = path + grid[r][c]
        if r == n - 1 and c == n - 1:
            if best is None or s < best:
                best = s
            return
        if r + 1 < n:
            walk(r + 1, c, s)
        if c + 1 < n:
            walk(r, c + 1, s)

    walk(0, 0, '')
    return best
