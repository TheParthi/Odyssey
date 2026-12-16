from bisect import bisect_left
from typing import List


def _lis_ending(a: List[int]) -> List[int]:
    tails = []
    out = []
    for x in a:
        lo = bisect_left(tails, x)
        if lo == len(tails):
            tails.append(x)
        else:
            tails[lo] = x
        out.append(lo + 1)
    return out


def solve(arr: List[int]) -> int:
    inc = _lis_ending(arr)
    dec = _lis_ending(arr[::-1])[::-1]
    best = 0
    for i in range(len(arr)):
        best = max(best, inc[i] + dec[i] - 1)
    return best
