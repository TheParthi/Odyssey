from typing import List


def solve(ranges: List[List[int]]) -> List[List[int]]:
    n = len(ranges)
    order = sorted(range(n), key=lambda i: (ranges[i][0], -ranges[i][1]))
    contains = [0] * n
    inside = [0] * n
    max_end = 0
    for i in order:
        if ranges[i][1] <= max_end:
            inside[i] = 1
        max_end = max(max_end, ranges[i][1])
    min_end = 1000000001
    for i in reversed(order):
        if ranges[i][1] >= min_end:
            contains[i] = 1
        min_end = min(min_end, ranges[i][1])
    return [contains, inside]
