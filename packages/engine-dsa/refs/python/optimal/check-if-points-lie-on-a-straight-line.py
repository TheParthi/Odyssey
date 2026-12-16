from typing import List


def solve(points: List[List[int]]) -> bool:
    x0, y0 = points[0]
    dx = points[1][0] - x0
    dy = points[1][1] - y0
    for k in range(2, len(points)):
        if dx * (points[k][1] - y0) - dy * (points[k][0] - x0) != 0:
            return False
    return True
