from typing import List


def solve(matrix: List[List[int]]) -> List[int]:
    m, n = len(matrix), len(matrix[0])
    seen = [[False] * n for _ in range(m)]
    dr, dc = (0, 1, 0, -1), (1, 0, -1, 0)
    out = []
    r = c = d = 0
    for _ in range(m * n):
        out.append(matrix[r][c])
        seen[r][c] = True
        nr, nc = r + dr[d], c + dc[d]
        if nr < 0 or nr >= m or nc < 0 or nc >= n or seen[nr][nc]:
            d = (d + 1) % 4
        r += dr[d]
        c += dc[d]
    return out
