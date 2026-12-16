import sys
from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    sys.setrecursionlimit(max(10000, 4 * len(nums) + 100))
    a = nums[:]

    def sort(lo: int, hi: int) -> None:
        if lo >= hi:
            return
        pivot = a[hi]
        p = lo
        for k in range(lo, hi):
            if a[k] < pivot:
                a[k], a[p] = a[p], a[k]
                p += 1
        a[p], a[hi] = a[hi], a[p]
        sort(lo, p - 1)
        sort(p + 1, hi)

    sort(0, len(a) - 1)
    return a
