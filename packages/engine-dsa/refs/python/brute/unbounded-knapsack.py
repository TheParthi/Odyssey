import sys
from typing import List


def solve(wt: List[int], val: List[int], W: int) -> int:
    sys.setrecursionlimit(20000)

    def f(i: int, rem: int) -> int:
        if i == 0:
            return (rem // wt[0]) * val[0]
        r = f(i - 1, rem)
        if wt[i] <= rem:
            r = max(r, val[i] + f(i, rem - wt[i]))
        return r

    return f(len(wt) - 1, W)
