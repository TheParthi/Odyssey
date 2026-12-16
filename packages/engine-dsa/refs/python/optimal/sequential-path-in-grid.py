from typing import List


def solve(grid: List[List[int]]) -> List[List[int]]:
    m, n = len(grid), len(grid[0])
    seen = [[False] * n for _ in range(m)]
    path = []

    def walk(r, c, nxt):
        v = grid[r][c]
        if v != 0 and v != nxt:
            return False
        seen[r][c] = True
        path.append([r, c])
        want = nxt if v == 0 else nxt + 1
        if len(path) == m * n:
            return True
        for dr, dc in ((-1, 0), (0, -1), (0, 1), (1, 0)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < m and 0 <= nc < n and not seen[nr][nc] and walk(nr, nc, want):
                return True
        seen[r][c] = False
        path.pop()
        return False

    for r in range(m):
        for c in range(n):
            if walk(r, c, 1):
                return path
    return []
