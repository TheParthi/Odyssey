from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    h = []
    for x in nums:
        h.append(x)
        i = len(h) - 1
        while i > 0 and h[(i - 1) >> 1] > h[i]:
            p = (i - 1) >> 1
            h[p], h[i] = h[i], h[p]
            i = p
    return h
