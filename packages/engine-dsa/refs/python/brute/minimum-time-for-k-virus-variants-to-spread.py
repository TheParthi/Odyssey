from typing import Any, List, Optional


def solve(points: List[List[int]], k: int) -> int:
    x0 = min(p[0] for p in points)
    x1 = max(p[0] for p in points)
    y0 = min(p[1] for p in points)
    y1 = max(p[1] for p in points)
    t = 0
    while True:
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                c = len([p for p in points if abs(p[0] - x) + abs(p[1] - y) <= t])
                if c >= k:
                    return t
        t += 1
