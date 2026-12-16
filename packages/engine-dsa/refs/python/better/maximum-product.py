from typing import List


def solve(nums: List[int]) -> int:
    a = sorted(nums)
    n = len(a)
    best = None
    for k in range(6):
        p = 1
        for i in range(k):
            p *= a[i]
        for i in range(n - 1, n - (5 - k) - 1, -1):
            p *= a[i]
        if best is None or p > best:
            best = p
    return best
