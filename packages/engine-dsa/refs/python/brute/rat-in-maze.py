from typing import List


def solve(grid: List[List[int]]) -> List[str]:
    n = len(grid)
    out = []
    seen = [[False] * n for _ in range(n)]

    def go(r: int, c: int, path: str) -> None:
        if r < 0 or r >= n or c < 0 or c >= n:
            return
        if grid[r][c] == 0 or seen[r][c]:
            return
        if r == n - 1 and c == n - 1:
            out.append(path)
            return
        seen[r][c] = True
        go(r - 1, c, path + 'U')
        go(r, c + 1, path + 'R')
        go(r + 1, c, path + 'D')
        go(r, c - 1, path + 'L')
        seen[r][c] = False

    go(0, 0, '')
    out.sort()
    return out
