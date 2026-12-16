from math import gcd
from typing import List


def solve(nums: List[int], k: int) -> int:
    pre = [0]
    for x in nums:
        pre.append(pre[-1] + x)
    best = 0
    groups = []
    for i, x in enumerate(nums):
        nxt = []
        for start, val in groups:
            g = gcd(val, x)
            if not nxt or nxt[-1][1] != g:
                nxt.append((start, g))
        if not nxt or nxt[-1][1] != x:
            nxt.append((i, x))
        groups = nxt
        for start, val in groups:
            if i - start + 1 >= k:
                best = max(best, (pre[i + 1] - pre[start]) * val)
    return best
