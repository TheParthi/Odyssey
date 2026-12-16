from typing import List


def solve(buckets: List[int], loss: int) -> float:
    keep = 100 - loss
    lo = float(min(buckets))
    hi = float(max(buckets))
    for _ in range(27):
        mid = (lo + hi) / 2
        gap = 0.0
        for b in buckets:
            gap += (b - mid) * keep if b > mid else (b - mid) * 100
        if gap >= 0:
            lo = mid
        else:
            hi = mid
    return lo
