from typing import List


def solve(heights: List[int]) -> int:
    h = sorted(heights)
    lo, hi = 0, len(h) - 1
    at = total = 0
    take_high = True
    while lo <= hi:
        if take_high:
            nxt = h[hi]
            hi -= 1
        else:
            nxt = h[lo]
            lo += 1
        total += (at - nxt) ** 2
        at = nxt
        take_high = not take_high
    return total
