from typing import Any, List, Optional


def solve(nums: List[int]) -> bool:
    a = sorted(nums)
    for i in range(1, len(a)):
        if a[i] != a[i - 1] + 1:
            return False
    return True
