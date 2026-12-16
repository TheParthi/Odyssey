from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    a = nums[:]

    def sink(i, size):
        while True:
            l, r = 2 * i + 1, 2 * i + 2
            m = i
            if l < size and a[l] > a[m]:
                m = l
            if r < size and a[r] > a[m]:
                m = r
            if m == i:
                return
            a[m], a[i] = a[i], a[m]
            i = m

    for s in range(len(a) // 2 - 1, -1, -1):
        sink(s, len(a))
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sink(0, end)
    return a
