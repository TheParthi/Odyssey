import sys
from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    sys.setrecursionlimit(max(10000, 4 * len(nums) + 100))
    a = nums[:]

    def pass_(end: int) -> None:
        swapped = False
        for k in range(end):
            if a[k] > a[k + 1]:
                a[k], a[k + 1] = a[k + 1], a[k]
                swapped = True
        if swapped and end > 1:
            pass_(end - 1)

    pass_(len(a) - 1)
    return a
