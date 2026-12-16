from typing import List


def solve(buckets: List[int], loss: int) -> float:
    b = sorted(buckets)
    keep = 100 - loss
    n = len(b)
    for k in range(1, n):
        below = 0
        for i in range(k):
            below += b[i]
        above = 0
        for i in range(k, n):
            above += b[i]
        level = (above * keep + below * 100) / ((n - k) * keep + k * 100)
        if b[k - 1] <= level <= b[k]:
            return level
    return float(b[0])
