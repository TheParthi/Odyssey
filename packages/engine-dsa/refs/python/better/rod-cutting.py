import sys
from typing import List


def solve(price: List[int]) -> int:
    sys.setrecursionlimit(20000)
    cap = len(price)
    memo = [[-1] * (cap + 1) for _ in price]

    def f(i: int, rem: int) -> int:
        if i == 0:
            return rem * price[0]
        if memo[i][rem] != -1:
            return memo[i][rem]
        r = f(i - 1, rem)
        if (i + 1) <= rem:
            r = max(r, price[i] + f(i, rem - (i + 1)))
        memo[i][rem] = r
        return r

    return f(len(price) - 1, cap)
