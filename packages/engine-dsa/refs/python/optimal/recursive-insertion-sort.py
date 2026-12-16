import sys
from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    sys.setrecursionlimit(max(10000, 4 * len(nums) + 100))
    a = nums[:]

    def insert(i: int) -> None:
        if i >= len(a):
            return
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
        insert(i + 1)

    insert(1)
    return a
