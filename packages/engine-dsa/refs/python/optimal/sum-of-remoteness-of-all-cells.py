from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid)
    seen = [[False] * n for _ in range(n)]
    allsum = sum(v for row in grid for v in row if v != -1)
    total = 0
    for sr in range(n):
        for sc in range(n):
            if grid[sr][sc] == -1 or seen[sr][sc]:
                continue
            seen[sr][sc] = True
            stack = [(sr, sc)]
            size = s = 0
            while stack:
                r, c = stack.pop()
                size += 1
                s += grid[r][c]
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] != -1 and not seen[nr][nc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
            total += size * (allsum - s)
    return total
