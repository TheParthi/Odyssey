from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    a = list(nums)
    for end in range(len(a) - 1, 0, -1):
        m = 0
        for k in range(1, end + 1):
            if a[k] > a[m]:
                m = k
        a[m], a[end] = a[end], a[m]
    return a
