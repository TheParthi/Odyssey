from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    a = nums[:]
    for i in range(len(a)):
        m = i
        for j in range(i + 1, len(a)):
            if abs(a[j]) < abs(a[m]) or (abs(a[j]) == abs(a[m]) and a[j] < a[m]):
                m = j
        a[i], a[m] = a[m], a[i]
    return a
