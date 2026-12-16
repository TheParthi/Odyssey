from typing import List


def solve(intervals: List[List[int]], toBeRemoved: List[int]) -> List[List[int]]:
    x, y = toBeRemoved
    res = []
    for a, b in intervals:
        if b <= x or a >= y:
            res.append([a, b])
            continue
        if a < x:
            res.append([a, x])
        if b > y:
            res.append([y, b])
    return res
