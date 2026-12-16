from typing import List


def solve(intervals: List[List[int]], toBeRemoved: List[int]) -> List[List[int]]:
    x, y = toBeRemoved
    res = []
    for a, b in intervals:
        start = None
        for t in range(a, b):
            keep = t < x or t >= y
            if keep and start is None:
                start = t
            if not keep and start is not None:
                res.append([start, t])
                start = None
        if start is not None:
            res.append([start, b])
    return res
