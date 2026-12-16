from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    label = [[0] * n for _ in range(n)]
    size = [0]
    for r in range(n):
        for c in range(n):
            if grid[r][c] == 0 or label[r][c] > 0:
                continue
            lid = len(size)
            label[r][c] = lid
            stack = [(r, c)]
            count = 0
            while stack:
                y, x = stack.pop()
                count += 1
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < n and 0 <= nx < n and grid[ny][nx] == 1 and label[ny][nx] == 0:
                        label[ny][nx] = lid
                        stack.append((ny, nx))
            size.append(count)
    best = max(size)
    for r in range(n):
        for c in range(n):
            if grid[r][c] == 1:
                continue
            ids = set()
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= y < n and 0 <= x < n and label[y][x] > 0:
                    ids.add(label[y][x])
            best = max(best, 1 + sum(size[i] for i in ids))
    return best
