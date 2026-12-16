from math import gcd
from typing import List


def solve(points: List[List[int]]) -> int:
    best = 1
    for i in range(len(points)):
        slopes = {}
        for j in range(i + 1, len(points)):
            dx = points[j][0] - points[i][0]
            dy = points[j][1] - points[i][1]
            g = gcd(abs(dx), abs(dy))
            dx //= g
            dy //= g
            if dx < 0 or (dx == 0 and dy < 0):
                dx, dy = -dx, -dy
            c = slopes.get((dx, dy), 1) + 1
            slopes[(dx, dy)] = c
            best = max(best, c)
    return best
