from typing import List


def solve(mat: List[List[int]]) -> int:
    m, n = len(mat), len(mat[0])
    hor = [[0] * n for _ in range(m)]
    ver = [[0] * n for _ in range(m)]
    dia = [[0] * n for _ in range(m)]
    anti = [[0] * n for _ in range(m)]
    best = 0
    for r in range(m):
        for c in range(n):
            if mat[r][c] == 1:
                hor[r][c] = hor[r][c - 1] + 1 if c > 0 else 1
                ver[r][c] = ver[r - 1][c] + 1 if r > 0 else 1
                dia[r][c] = dia[r - 1][c - 1] + 1 if r > 0 and c > 0 else 1
                anti[r][c] = anti[r - 1][c + 1] + 1 if r > 0 and c + 1 < n else 1
                best = max(best, hor[r][c], ver[r][c], dia[r][c], anti[r][c])
    return best
