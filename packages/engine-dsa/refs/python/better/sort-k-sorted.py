from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    a = list(nums)
    for i in range(1, len(a)):
        x = a[i]
        j = i - 1
        while j >= 0 and a[j] > x:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = x
    return a
