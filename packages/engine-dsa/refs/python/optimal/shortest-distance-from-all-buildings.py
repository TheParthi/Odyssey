from collections import deque
from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    reach = [[0] * cols for _ in range(rows)]
    dsum = [[0] * cols for _ in range(rows)]
    total = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != 1:
                continue
            total += 1
            seen = [[False] * cols for _ in range(rows)]
            seen[r][c] = True
            q = deque([(r, c, 0)])
            while q:
                cr, cc, d = q.popleft()
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    y, x = cr + dr, cc + dc
                    if 0 <= y < rows and 0 <= x < cols and not seen[y][x] and grid[y][x] == 0:
                        seen[y][x] = True
                        reach[y][x] += 1
                        dsum[y][x] += d + 1
                        q.append((y, x, d + 1))
    best = -1
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 0 and reach[r][c] == total and (best == -1 or dsum[r][c] < best):
                best = dsum[r][c]
    return best
