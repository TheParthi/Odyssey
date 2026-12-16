from typing import Any, List, Optional
from collections import deque
import heapq

def solve(nums: List[int], k: int) -> List[int]:
    vals = sorted(set(nums))
    pos = {x: j + 1 for j, x in enumerate(vals)}
    m = len(vals)
    cnt = [0] * (m + 1)
    top = 1
    while top * 2 <= m:
        top *= 2

    def kth(t):
        p = 0
        step = top
        while step > 0:
            if p + step <= m and cnt[p + step] < t:
                p += step
                t -= cnt[p]
            step >>= 1
        return p + 1

    def add(p, c):
        while p <= m:
            cnt[p] += c
            p += p & -p

    out = []
    for r in range(len(nums)):
        add(pos[nums[r]], 1)
        if r >= k:
            add(pos[nums[r - k]], -1)
        if r >= k - 1:
            out.append(vals[kth((k + 1) >> 1) - 1])
    return out
