from typing import List


def solve(nums: List[int], k: int) -> int:
    a = sorted(nums)
    lo, hi = 0, len(a) - 1
    best = -1
    while lo < hi:
        s = a[lo] + a[hi]
        if s < k:
            best = max(best, s)
            lo += 1
        else:
            hi -= 1
    return best
