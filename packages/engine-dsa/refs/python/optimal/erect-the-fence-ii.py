import math
from typing import List


def solve(trees: List[List[int]]) -> List[float]:
    def inside(c, q):
        return math.hypot(q[0] - c[0], q[1] - c[1]) <= c[2] + 1e-9

    def through3(a, b, p):
        d = 2 * (a[0] * (b[1] - p[1]) + b[0] * (p[1] - a[1]) + p[0] * (a[1] - b[1]))
        sa = a[0] * a[0] + a[1] * a[1]
        sb = b[0] * b[0] + b[1] * b[1]
        sp = p[0] * p[0] + p[1] * p[1]
        ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / d
        uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / d
        return [ux, uy, math.hypot(a[0] - ux, a[1] - uy)]

    c = [float(trees[0][0]), float(trees[0][1]), 0.0]
    for i in range(1, len(trees)):
        if inside(c, trees[i]):
            continue
        c = [float(trees[i][0]), float(trees[i][1]), 0.0]
        for j in range(i):
            if inside(c, trees[j]):
                continue
            c = [(trees[i][0] + trees[j][0]) / 2, (trees[i][1] + trees[j][1]) / 2,
                 math.hypot(trees[i][0] - trees[j][0], trees[i][1] - trees[j][1]) / 2]
            for k in range(j):
                if not inside(c, trees[k]):
                    c = through3(trees[i], trees[j], trees[k])
    return c
