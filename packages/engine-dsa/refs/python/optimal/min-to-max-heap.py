from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    a = nums[:]
    n = len(a)
    for s in range(n // 2 - 1, -1, -1):
        i = s
        while True:
            l, r = 2 * i + 1, 2 * i + 2
            m = i
            if l < n and a[l] > a[m]:
                m = l
            if r < n and a[r] > a[m]:
                m = r
            if m == i:
                break
            a[m], a[i] = a[i], a[m]
            i = m
    return a
