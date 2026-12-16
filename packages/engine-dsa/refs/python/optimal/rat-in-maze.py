from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> List[str]:
    n = len(grid)
    out: List[str] = []
    seen = [[False] * len(row) for row in grid]
    moves = [(1, 0, 'D'), (0, -1, 'L'), (0, 1, 'R'), (-1, 0, 'U')]

    def go(r: int, c: int, path: str) -> None:
        if r == n - 1 and c == n - 1:
            out.append(path)
            return
        seen[r][c] = True
        for dr, dc, ch in moves:
            y, x = r + dr, c + dc
            if y < 0 or y >= n or x < 0 or x >= n or grid[y][x] == 0 or seen[y][x]:
                continue
            go(y, x, path + ch)
        seen[r][c] = False

    if grid[0][0] == 1:
        go(0, 0, '')
    return out
