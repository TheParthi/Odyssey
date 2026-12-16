import sys
from typing import List


def solve(wt: List[int], val: List[int], W: int) -> int:
    sys.setrecursionlimit(20000)
    cap = W
    memo = [[-1] * (cap + 1) for _ in wt]

    def f(i: int, rem: int) -> int:
        if i == 0:
            return (rem // wt[0]) * val[0]
        if memo[i][rem] != -1:
            return memo[i][rem]
        r = f(i - 1, rem)
        if wt[i] <= rem:
            r = max(r, val[i] + f(i, rem - wt[i]))
        memo[i][rem] = r
        return r

    return f(len(wt) - 1, cap)
