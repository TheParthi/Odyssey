from typing import List


def solve(windows: List[int], h: int) -> int:
    if len(windows) > h:
        return -1
    lo, hi = 1, max(windows)
    while lo < hi:
        mid = (lo + hi) // 2
        hours = sum(-(-x // mid) for x in windows)
        if hours <= h:
            hi = mid
        else:
            lo = mid + 1
    return lo
