from typing import Any, List, Optional

def solve(grid: List[str], r1: int, c1: int, r2: int, c2: int) -> int:
    n = len(grid)

    def flood(sr, sc):
        cells = [(sr, sc)]
        seen = [[False] * n for _ in range(n)]
        seen[sr][sc] = True
        q = 0
        while q < len(cells):
            r, c = cells[q]
            q += 1
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] == '0' and not seen[nr][nc]:
                    seen[nr][nc] = True
                    cells.append((nr, nc))
        return cells

    best = 2 * n * n
    frm = flood(r1 - 1, c1 - 1)
    to = flood(r2 - 1, c2 - 1)
    for r, c in frm:
        for nr, nc in to:
            best = min(best, (r - nr) ** 2 + (c - nc) ** 2)
    return best
