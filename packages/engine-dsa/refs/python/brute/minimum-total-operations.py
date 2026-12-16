from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    a = list(nums)
    ops = 0
    j = len(a) - 2
    while j >= 0:
        if a[j] != a[j + 1]:
            add = a[j + 1] - a[j]
            for p in range(j + 1):
                a[p] += add
            ops += 1
        j -= 1
    return ops
