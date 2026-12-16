from typing import Any, List, Optional

def solve(nums: List[int], ind: int, val: int) -> List[int]:
    a = nums[:]
    a[ind] = val
    i = ind
    while i > 0 and a[(i - 1) // 2] > a[i]:
        p = (i - 1) // 2
        a[p], a[i] = a[i], a[p]
        i = p
    n = len(a)
    while True:
        l, r = 2 * i + 1, 2 * i + 2
        m = i
        if l < n and a[l] < a[m]:
            m = l
        if r < n and a[r] < a[m]:
            m = r
        if m == i:
            break
        a[m], a[i] = a[i], a[m]
        i = m
    return a
