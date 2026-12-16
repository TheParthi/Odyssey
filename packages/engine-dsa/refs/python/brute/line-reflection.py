from typing import Any, List, Optional


def solve(points: List[List[int]]) -> bool:
    min_x = min(p[0] for p in points)
    max_x = max(p[0] for p in points)
    s = min_x + max_x
    for x, y in points:
        found = False
        for x2, y2 in points:
            if x2 == s - x and y2 == y:
                found = True
                break
        if not found:
            return False
    return True
