from typing import List


def solve(ribbons: List[int], k: int) -> int:
    lo, hi = 0, max(ribbons)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        pieces = sum(r // mid for r in ribbons)
        if pieces >= k:
            lo = mid
        else:
            hi = mid - 1
    return lo
