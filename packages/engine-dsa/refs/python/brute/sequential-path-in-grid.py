from typing import Any, List, Optional

def solve(grid: List[List[int]]) -> List[List[int]]:
    m, n = len(grid), len(grid[0])
    k = sum(1 for row in grid for x in row if x != 0)
    seen = [[False] * n for _ in range(m)]
    path = []
    moves = [(-1, 0), (0, -1), (0, 1), (1, 0)]

    def walk(r, c):
        seen[r][c] = True
        path.append([r, c])
        if len(path) == m * n:
            order = [grid[a][b] for a, b in path if grid[a][b] != 0]
            ok = len(order) == k
            for i, x in enumerate(order):
                if x != i + 1:
                    ok = False
            if ok:
                return True
        else:
            for dr, dc in moves:
                nr, nc = r + dr, c + dc
                if nr < 0 or nr >= m or nc < 0 or nc >= n or seen[nr][nc]:
                    continue
                if walk(nr, nc):
                    return True
        seen[r][c] = False
        path.pop()
        return False

    for r in range(m):
        for c in range(n):
            if walk(r, c):
                return path
    return []
