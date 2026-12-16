import sys
from typing import List


def solve(coins: List[int], amount: int) -> int:
    sys.setrecursionlimit(20000)

    def f(i: int, rem: int) -> int:
        if i == 0:
            return (1 if rem % coins[0] == 0 else 0)
        r = f(i - 1, rem)
        if coins[i] <= rem:
            r += f(i, rem - coins[i])
        return r

    return f(len(coins) - 1, amount)
