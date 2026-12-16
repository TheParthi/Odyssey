from typing import Any, List, Optional


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    a = list(nums)
    out = []
    for type_, x, y in queries:
        if type_ == 1:
            a[x] = y
        elif type_ == 2:
            acc = 0
            for i in range(x, y + 1):
                acc ^= a[i]
            out.append(acc)
        else:
            lo, hi = x, y
            while lo < hi:
                a[lo], a[hi] = a[hi], a[lo]
                lo += 1
                hi -= 1
    return out
