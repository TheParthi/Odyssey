from typing import List


def solve(sweetness: List[int], k: int) -> int:
    lo, hi = 1, sum(sweetness) // (k + 1)
    best = 1
    while lo <= hi:
        mid = (lo + hi) // 2
        pieces = cur = 0
        for s in sweetness:
            cur += s
            if cur >= mid:
                pieces += 1
                cur = 0
        if pieces >= k + 1:
            best = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return best
