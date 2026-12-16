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
    sm = [0] * (m + 1)

    def add(p, c):
        v = vals[p - 1]
        while p <= m:
            cnt[p] += c
            sm[p] += c * v
            p += p & -p

    def below(p):
        c = s = 0
        while p > 0:
            c += cnt[p]
            s += sm[p]
            p -= p & -p
        return c, s

    out = []
    total = 0
    for r in range(len(nums)):
        add(pos[nums[r]], 1)
        total += nums[r]
        if r >= k:
            add(pos[nums[r - k]], -1)
            total -= nums[r - k]
        if r >= k - 1:
            p = kth((k + 1) >> 1)
            med = vals[p - 1]
            lc, ls = below(p)
            out.append(med * lc - ls + (total - ls) - med * (k - lc))
    return out
