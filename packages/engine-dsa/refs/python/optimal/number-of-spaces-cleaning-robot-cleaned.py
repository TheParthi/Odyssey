from typing import List


def solve(room: List[List[int]]) -> int:
    m, n = len(room), len(room[0])
    dr = (0, 1, 0, -1)
    dc = (1, 0, -1, 0)
    seen = set()
    clean = set()
    r = c = d = 0
    while (r, c, d) not in seen:
        seen.add((r, c, d))
        clean.add((r, c))
        nr, nc = r + dr[d], c + dc[d]
        if 0 <= nr < m and 0 <= nc < n and room[nr][nc] == 0:
            r, c = nr, nc
        else:
            d = (d + 1) % 4
    return len(clean)
