from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    a = nums[:]
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for k in range(end):
            if a[k] > a[k + 1]:
                a[k], a[k + 1] = a[k + 1], a[k]
                swapped = True
        if not swapped:
            break
    return a
