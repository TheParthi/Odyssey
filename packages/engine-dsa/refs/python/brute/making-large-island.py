from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    n = len(grid)

    def island_size(sr, sc):
        seen = {sr * n + sc}
        stack = [(sr, sc)]
        while stack:
            r, c = stack.pop()
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if y < 0 or y >= n or x < 0 or x >= n or grid[y][x] != 1 or y * n + x in seen:
                    continue
                seen.add(y * n + x)
                stack.append((y, x))
        return len(seen)

    best = 0
    flipped = False
    for r in range(n):
        for c in range(n):
            if grid[r][c] == 1:
                continue
            flipped = True
            grid[r][c] = 1
            best = max(best, island_size(r, c))
            grid[r][c] = 0
    return best if flipped else n * n
