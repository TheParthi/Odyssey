from typing import Any, List, Optional


def solve(paint: List[List[int]]) -> List[int]:
    width = 1
    for seg in paint:
        width = max(width, seg[1])
    wall = [0] * width
    result = []
    for start, end in paint:
        fresh = 0
        for x in range(start, end):
            if wall[x] == 0:
                wall[x] = 1
                fresh += 1
        result.append(fresh)
    return result
