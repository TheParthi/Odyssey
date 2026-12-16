from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    a = nums[:]
    lo, hi = 0, len(a) - 1
    want = k - 1
    while True:
        pivot = a[hi]
        s = lo
        for j in range(lo, hi):
            if a[j] > pivot:
                a[s], a[j] = a[j], a[s]
                s += 1
        a[s], a[hi] = a[hi], a[s]
        if s == want:
            return a[s]
        if s < want:
            lo = s + 1
        else:
            hi = s - 1
