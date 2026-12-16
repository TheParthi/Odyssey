from typing import List


def solve(points: List[List[int]]) -> bool:
    n = len(points)
    sign = 0
    for i in range(n):
        ax, ay = points[i]
        bx, by = points[(i + 1) % n]
        cx, cy = points[(i + 2) % n]
        cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx)
        if cross == 0:
            continue
        sg = 1 if cross > 0 else -1
        if sign != 0 and sg != sign:
            return False
        sign = sg
    return True
