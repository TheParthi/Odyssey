from typing import List


def solve(points: List[List[int]]) -> bool:
    n = len(points)
    for i in range(n):
        ax, ay = points[i]
        bx, by = points[(i + 1) % n]
        pos = False
        neg = False
        for j in range(n):
            side = (bx - ax) * (points[j][1] - ay) - (by - ay) * (points[j][0] - ax)
            if side > 0:
                pos = True
            if side < 0:
                neg = True
        if pos and neg:
            return False
    return True
