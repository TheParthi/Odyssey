from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    a = sorted(nums)
    n = len(a)
    top = a[n - 1] * a[n - 2] * a[n - 3]
    mixed = a[0] * a[1] * a[n - 1]
    return max(top, mixed)
