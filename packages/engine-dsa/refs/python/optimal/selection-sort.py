from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    a = nums[:]
    for i in range(len(a) - 1):
        m = i
        for k in range(i + 1, len(a)):
            if a[k] < a[m]:
                m = k
        a[i], a[m] = a[m], a[i]
    return a
