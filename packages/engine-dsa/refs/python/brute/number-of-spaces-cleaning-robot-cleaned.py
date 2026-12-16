from typing import List


def solve(room: List[List[int]]) -> int:
    m, n = len(room), len(room[0])
    dr = [0, 1, 0, -1]
    dc = [1, 0, -1, 0]
    clean = [[False] * n for _ in range(m)]
    r = c = d = count = 0
    for _ in range(4 * m * n):
        if not clean[r][c]:
            clean[r][c] = True
            count += 1
        nr, nc = r + dr[d], c + dc[d]
        if 0 <= nr < m and 0 <= nc < n and room[nr][nc] == 0:
            r, c = nr, nc
        else:
            d = (d + 1) % 4
    return count
