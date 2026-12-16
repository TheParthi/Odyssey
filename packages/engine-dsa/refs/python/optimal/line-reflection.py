from typing import List


def solve(points: List[List[int]]) -> bool:
    seen = set()
    min_x = max_x = points[0][0]
    for x, y in points:
        seen.add((x, y))
        min_x = min(min_x, x)
        max_x = max(max_x, x)
    s = min_x + max_x
    for x, y in points:
        if (s - x, y) not in seen:
            return False
    return True
