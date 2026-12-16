from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    total = 0
    for sr in range(n):
        for sc in range(n):
            if grid[sr][sc] == -1:
                continue
            seen = [[False] * n for _ in range(n)]
            seen[sr][sc] = True
            stack = [(sr, sc)]
            while stack:
                r, c = stack.pop()
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] != -1 and not seen[nr][nc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
            for x in range(n):
                for y in range(n):
                    if grid[x][y] != -1 and not seen[x][y]:
                        total += grid[x][y]
    return total
