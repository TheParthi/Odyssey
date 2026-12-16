import sys
from typing import List


def solve(price: List[int]) -> int:
    sys.setrecursionlimit(20000)

    def f(i: int, rem: int) -> int:
        if i == 0:
            return rem * price[0]
        r = f(i - 1, rem)
        if (i + 1) <= rem:
            r = max(r, price[i] + f(i, rem - (i + 1)))
        return r

    return f(len(price) - 1, len(price))
