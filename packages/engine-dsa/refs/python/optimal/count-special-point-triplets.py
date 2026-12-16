from typing import List


def solve(points: List[List[int]]) -> int:
    count = 0
    for x, y in points:
        seen = {}
        for px, py in points:
            d = (px - x) ** 2 + (py - y) ** 2
            before = seen.get(d, 0)
            count += 2 * before
            seen[d] = before + 1
    return count
