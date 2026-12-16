import math
from typing import List


def solve(trees: List[List[int]]) -> List[float]:
    n = len(trees)

    def covers(c):
        return all(math.hypot(p[0] - c[0], p[1] - c[1]) <= c[2] + 1e-9 for p in trees)

    best = None
    for i in range(n):
        for j in range(i, n):
            a = trees[i]
            b = trees[j]
            cand = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, math.hypot(a[0] - b[0], a[1] - b[1]) / 2]
            if covers(cand) and (best is None or cand[2] < best[2]):
                best = cand
            for k in range(j + 1, n):
                p = trees[k]
                d = 2 * (a[0] * (b[1] - p[1]) + b[0] * (p[1] - a[1]) + p[0] * (a[1] - b[1]))
                if d == 0:
                    continue
                sa = a[0] * a[0] + a[1] * a[1]
                sb = b[0] * b[0] + b[1] * b[1]
                sp = p[0] * p[0] + p[1] * p[1]
                ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / d
                uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / d
                tri = [ux, uy, math.hypot(a[0] - ux, a[1] - uy)]
                if covers(tri) and (best is None or tri[2] < best[2]):
                    best = tri
    return best
